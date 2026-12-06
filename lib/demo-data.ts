import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { cities, companies, interests, loads, profiles, trucks } from "@/lib/schema";

// Ukázková data pro každého uživatele: kdo nemá roli a firmu, dostane výchozí roli odesílatele
// s vyplněnou (fiktivní, schválenou) firmou; odesílatel bez nákladů dostane 2 vlastní náklady
// (na jeden už projevil zájem dopravce ze seedu), dopravce bez kamionů 2 volné kamiony.
// Burza ostatních firem je sdílená ze seed.sql. Admin nic nedostává.

type Query = Pick<ReturnType<typeof db>, "select">;

async function ownCompany(q: Query, userId: string) {
  const [company] = await q.select().from(companies).where(eq(companies.userId, userId));
  return company ?? null;
}

async function hasOwnItems(q: Query, company: { id: string; type: string } | null) {
  if (!company) return false;
  const [row] =
    company.type === "carrier"
      ? await q.select({ id: trucks.id }).from(trucks).where(eq(trucks.carrierId, company.id)).limit(1)
      : await q.select({ id: loads.id }).from(loads).where(eq(loads.shipperId, company.id)).limit(1);
  return Boolean(row);
}

/** Idempotentní: zámek podle uživatele + kontrola v jedné transakci, takže ani souběžné načtení nezdvojí data. */
export async function ensureDemoData(user: { id: string; name: string; email: string }) {
  if (await hasOwnItems(db(), await ownCompany(db(), user.id))) return;

  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`);
    const [profile] = await tx.select().from(profiles).where(eq(profiles.userId, user.id));
    if (profile?.role === "admin") return;
    if (!profile) await tx.insert(profiles).values({ userId: user.id, role: "shipper", email: user.email });
    const type = profile?.role === "carrier" ? "carrier" : "shipper";

    let company = await ownCompany(tx, user.id);
    if (!company) {
      [company] = await tx
        .insert(companies)
        .values({
          userId: user.id,
          type,
          name: type === "carrier" ? "Ukázková doprava s.r.o." : "Ukázkový sklad s.r.o.",
          ico: "99999999",
          contactName: user.name || "Ukázkový dispečer",
          phone: "+420 600 000 099",
          email: user.email,
          city: "Praha",
          fleetCount: type === "carrier" ? 3 : null,
          fleetTypes: type === "carrier" ? "2× plachta, 1× skříň" : "",
          verified: true,
        })
        .returning();
    }
    if (await hasOwnItems(tx, company)) return;

    const cityRows = await tx
      .select({ id: cities.id, name: cities.name })
      .from(cities)
      .where(inArray(cities.name, ["Praha", "Brno", "Mnichov", "Vídeň", "Drážďany", "Lipsko"]));
    const city = (name: string) => cityRows.find((c) => c.name === name)?.id ?? cityRows[0].id;
    const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

    if (company.type === "carrier") {
      await tx.insert(trucks).values([
        { carrierId: company.id, fromCityId: city("Mnichov"), toCityId: city("Praha"), date: inDays(3), trailerType: "plachta", capacityT: 24, ldm: 13.6, note: "Zpáteční cesta, celý vůz volný", status: "active" },
        { carrierId: company.id, fromCityId: city("Praha"), toCityId: city("Vídeň"), date: inDays(6), trailerType: "skrin", capacityT: 20, ldm: 13.6, note: "", status: "active" },
      ]);
      return;
    }

    const [first] = await tx
      .insert(loads)
      .values([
        { shipperId: company.id, fromCityId: city("Praha"), toCityId: city("Mnichov"), loadDate: inDays(4), flexDays: 1, cargo: "Nábytek na paletách", weightT: 12, ldm: 8, pallets: 20, trailerType: "plachta", adr: false, price: 16500, note: "Ukázkový náklad – boční nakládka", status: "open" },
        { shipperId: company.id, fromCityId: city("Brno"), toCityId: city("Vídeň"), loadDate: inDays(7), flexDays: 2, cargo: "Krabice s elektronikou", weightT: 6, ldm: 4.8, pallets: 12, trailerType: "skrin", adr: false, price: null, note: "Cena dohodou", status: "open" },
      ])
      .returning({ id: loads.id });

    // Zájem dopravce ze seedu o první náklad (s protinabídkou), ať je co přijmout.
    const [carrier] = await tx
      .select({ id: companies.id })
      .from(companies)
      .where(and(eq(companies.type, "carrier"), eq(companies.verified, true), ne(companies.userId, user.id)))
      .orderBy(asc(companies.createdAt))
      .limit(1);
    if (carrier) {
      await tx.insert(interests).values({ loadId: first.id, carrierId: carrier.id, message: "Jedeme ve čtvrtek prázdní na Mnichov, naložíme ráno.", priceCounter: 15500, status: "pending" });
    }
  });
}
