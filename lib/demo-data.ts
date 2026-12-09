import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { demoAccountByEmail } from "@/lib/demo-account";
import { cities, companies, interests, loads, profiles, trucks } from "@/lib/schema";

// Ukázková data pro každého uživatele: kdo nemá roli a firmu, dostane výchozí roli odesílatele
// s vyplněnou (fiktivní, schválenou) firmou; odesílatel bez nákladů dostane 2 vlastní náklady
// (na jeden už projevil zájem dopravce ze seedu), dopravce bez kamionů 2 volné kamiony.
// Burza ostatních firem je sdílená ze seed.sql. Admin nic nedostává.
// Demo účty (lib/demo-account.ts) mají pevnou roli a personalizovanou firmu: odesílatelka Eva Svobodová
// (Svoboda Stavebniny s.r.o., náklad navíc), dopravce Jan Novák (Novák Trans s.r.o., navíc projevené zájmy
// o náklady ze seedu) a provozovatel (admin).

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
  const demo = demoAccountByEmail(user.email);
  if (demo) await ensureDemoRole(user, demo.role);
  if (await hasOwnItems(db(), await ownCompany(db(), user.id))) return;

  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`);
    const [profile] = await tx.select().from(profiles).where(eq(profiles.userId, user.id));
    if (profile?.role === "admin") return;
    if (!profile) await tx.insert(profiles).values({ userId: user.id, role: "shipper", email: user.email });
    const type = profile?.role === "carrier" ? "carrier" : "shipper";

    let company = await ownCompany(tx, user.id);
    if (!company) {
      // Demo účet dostane svou personalizovanou firmu (lib/demo-accounts.mjs), ostatní ukázkovou.
      const own = demo?.company;
      [company] = await tx
        .insert(companies)
        .values({
          userId: user.id,
          type,
          name: own?.name ?? (type === "carrier" ? "Ukázková doprava s.r.o." : "Ukázkový sklad s.r.o."),
          ico: own?.ico ?? "99999999",
          contactName: demo?.name ?? (user.name || "Ukázkový dispečer"),
          phone: own?.phone ?? "+420 600 000 099",
          email: user.email,
          city: own?.city ?? "Praha",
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
      if (demo) await addCarrierInterests(tx, company.id);
      return;
    }

    const [first] = await tx
      .insert(loads)
      .values([
        { shipperId: company.id, fromCityId: city("Praha"), toCityId: city("Mnichov"), loadDate: inDays(4), flexDays: 1, cargo: "Nábytek na paletách", weightT: 12, ldm: 8, pallets: 20, trailerType: "plachta", adr: false, price: 16500, note: "Ukázkový náklad – boční nakládka", status: "open" },
        { shipperId: company.id, fromCityId: city("Brno"), toCityId: city("Vídeň"), loadDate: inDays(7), flexDays: 2, cargo: "Krabice s elektronikou", weightT: 6, ldm: 4.8, pallets: 12, trailerType: "skrin", adr: false, price: null, note: "Cena dohodou", status: "open" },
      ])
      .returning({ id: loads.id });
    if (demo) {
      await tx.insert(loads).values({ shipperId: company.id, fromCityId: city("Lipsko"), toCityId: city("Praha"), loadDate: inDays(5), flexDays: 1, cargo: "Strojní díly v bednách", weightT: 9, ldm: 6, pallets: 14, trailerType: "plachta", adr: false, price: 11000, note: "", status: "open" });
    }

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

/** Demo účet má pevnou roli: profil se vždy srovná na roli z lib/demo-account.ts. */
async function ensureDemoRole(user: { id: string; email: string }, role: "admin" | "shipper" | "carrier") {
  await db()
    .insert(profiles)
    .values({ userId: user.id, role, email: user.email })
    .onConflictDoUpdate({ target: profiles.userId, set: { role } });
}

/** Demo dopravce: zájem (jeden s protinabídkou) o dva otevřené náklady ze seedu, ať je vidět historie zájmů. */
async function addCarrierInterests(tx: Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0], carrierId: string) {
  const open = await tx
    .select({ id: loads.id, price: loads.price })
    .from(loads)
    .innerJoin(companies, eq(companies.id, loads.shipperId))
    .where(and(eq(loads.status, "open"), sql`${loads.loadDate} >= current_date`, sql`${companies.userId} LIKE 'seed-%'`))
    .orderBy(asc(loads.loadDate))
    .limit(2);
  if (open.length === 0) return;
  await tx.insert(interests).values(
    open.map((load, i) => ({
      loadId: load.id,
      carrierId,
      message: i === 0 ? "Máme volný vůz po trase, naložíme ráno." : "Můžeme za trochu nižší cenu, jedeme tím směrem.",
      priceCounter: i === 1 && load.price ? Math.round(Number(load.price) * 0.95) : null,
      status: "pending" as const,
    })),
  );
}
