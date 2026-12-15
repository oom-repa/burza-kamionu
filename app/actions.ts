"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCompany, getProfile, requireAdmin, requireAdminFor, requireCompany, requireVerified } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { db, pool } from "@/lib/db";
import { demoAccountByEmail } from "@/lib/demo-account";
import { ensureDemoData } from "@/lib/demo-data";
import { readSeedSql, resetDemoRows } from "@/lib/demo-reset";
import type { TrailerType } from "@/lib/freight";
import { allCities, findCity, getLoad } from "@/lib/queries";
import { companies, interests, loads, profiles, reviews, trucks } from "@/lib/schema";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const num = (form: FormData, key: string) => (text(form, key) === "" ? null : Number(text(form, key).replace(",", ".")));

async function cityId(name: string) {
  const city = findCity(await allCities(), name);
  if (!city) throw new Error(`Neznámé město: ${name}`);
  return city.id;
}

// --- Profil firmy (po registraci si uživatel zvolí odesílatel / dopravce) ---

export async function saveCompany(form: FormData) {
  const user = await requireUser();
  const existing = await getCompany(user.id);
  // Demo účty mají pevnou roli (lib/demo-account.ts), formulář ji nezmění.
  const demoRole = demoAccountByEmail(user.email)?.role;
  if (demoRole === "admin") throw new Error("Demo provozovatel nemá firemní profil");
  const type = existing?.type ?? demoRole ?? (text(form, "type") === "carrier" ? "carrier" : "shipper");
  if (!(await getProfile(user.id))) await db().insert(profiles).values({ userId: user.id, role: type, email: user.email });

  const values = {
    name: text(form, "name"),
    ico: text(form, "ico"),
    contactName: text(form, "contactName"),
    phone: text(form, "phone"),
    email: text(form, "email") || user.email,
    city: text(form, "city"),
    fleetCount: type === "carrier" ? num(form, "fleetCount") : null,
    fleetTypes: type === "carrier" ? text(form, "fleetTypes") : "",
  };
  if (existing) await db().update(companies).set(values).where(eq(companies.id, existing.id));
  else await db().insert(companies).values({ userId: user.id, type, verified: false, ...values });
  redirect(type === "carrier" ? "/burza" : "/naklady");
}

// --- Odesílatel ---

export async function createLoad(form: FormData) {
  const shipper = await requireVerified("shipper");
  const negotiable = form.get("negotiable") === "on";
  await db()
    .insert(loads)
    .values({
      shipperId: shipper.id,
      fromCityId: await cityId(text(form, "from")),
      toCityId: await cityId(text(form, "to")),
      loadDate: text(form, "loadDate"),
      flexDays: num(form, "flexDays") ?? 0,
      cargo: text(form, "cargo"),
      weightT: num(form, "weightT")!,
      ldm: num(form, "ldm"),
      pallets: num(form, "pallets"),
      trailerType: text(form, "trailerType") as TrailerType,
      adr: form.get("adr") === "on",
      price: negotiable ? null : num(form, "price"),
      note: text(form, "note"),
      status: "open",
    });
  redirect("/naklady?novy=1"); // ?novy=1 → otázka „Co ve formuláři chybí?“
}

/** Přijetí zájmu: náklad open → reserved (max. 1 rezervace), ostatní zájmy se odmítnou, kontakty se odkryjí. */
export async function acceptInterest(interestId: string) {
  const shipper = await requireCompany("shipper");
  const [interest] = await db().select().from(interests).where(eq(interests.id, interestId));
  await db().transaction(async (tx) => {
    const reserved = await tx
      .update(loads)
      .set({ status: "reserved" })
      .where(and(eq(loads.id, interest.loadId), eq(loads.shipperId, shipper.id), eq(loads.status, "open")))
      .returning({ id: loads.id });
    if (!reserved.length) throw new Error("Náklad už není otevřený");
    await tx.update(interests).set({ status: "accepted" }).where(eq(interests.id, interestId));
    await tx
      .update(interests)
      .set({ status: "rejected" })
      .where(and(eq(interests.loadId, interest.loadId), ne(interests.id, interestId), eq(interests.status, "pending")));
  });
  revalidatePath(`/naklad/${interest.loadId}`);
  redirect(`/naklad/${interest.loadId}?prijato=1`); // → otázka „Domluvili byste to takhle i naostro?“
}

export async function rejectInterest(interestId: string) {
  const shipper = await requireCompany("shipper");
  const [interest] = await db().select().from(interests).where(eq(interests.id, interestId));
  const row = await getLoad(interest.loadId);
  if (row?.load.shipperId !== shipper.id) throw new Error("Cizí náklad");
  await db().update(interests).set({ status: "rejected" }).where(and(eq(interests.id, interestId), eq(interests.status, "pending")));
  revalidatePath(`/naklad/${interest.loadId}`);
}

/** Po převozu: rezervovaný náklad → domluvená/hotovo. */
export async function markDone(loadId: string) {
  const shipper = await requireCompany("shipper");
  await db()
    .update(loads)
    .set({ status: "done" })
    .where(and(eq(loads.id, loadId), eq(loads.shipperId, shipper.id), eq(loads.status, "reserved")));
  revalidatePath(`/naklad/${loadId}`);
}

// --- Dopravce ---

export async function createTruck(form: FormData) {
  const carrier = await requireVerified("carrier");
  await db()
    .insert(trucks)
    .values({
      carrierId: carrier.id,
      fromCityId: await cityId(text(form, "from")),
      toCityId: await cityId(text(form, "to")),
      date: text(form, "date"),
      trailerType: text(form, "trailerType") as TrailerType,
      capacityT: num(form, "capacityT")!,
      ldm: num(form, "ldm"),
      note: text(form, "note"),
      status: "active",
    });
  redirect("/moje-kamiony");
}

export async function closeTruck(truckId: string) {
  const carrier = await requireCompany("carrier");
  await db()
    .update(trucks)
    .set({ status: "closed" })
    .where(and(eq(trucks.id, truckId), eq(trucks.carrierId, carrier.id)));
  revalidatePath("/moje-kamiony");
}

/** „Mám zájem“ + zpráva a případná protinabídka ceny. Jeden zájem na náklad a dopravce. */
export async function expressInterest(loadId: string, form: FormData) {
  const carrier = await requireVerified("carrier");
  const row = await getLoad(loadId);
  if (row?.load.status !== "open") throw new Error("Náklad už není otevřený");
  await db()
    .insert(interests)
    .values({ loadId, carrierId: carrier.id, message: text(form, "message"), priceCounter: num(form, "priceCounter"), status: "pending" })
    .onConflictDoNothing();
  revalidatePath(`/naklad/${loadId}`);
}

// --- Hodnocení po dokončení (obě strany) ---

export async function addReview(loadId: string, form: FormData) {
  const me = await requireCompany();
  const row = await getLoad(loadId);
  if (row?.load.status !== "done") throw new Error("Přeprava není dokončená");
  const [accepted] = await db()
    .select()
    .from(interests)
    .where(and(eq(interests.loadId, loadId), eq(interests.status, "accepted")));
  const target = me.id === row.load.shipperId ? accepted.carrierId : me.id === accepted.carrierId ? row.load.shipperId : null;
  if (!target) throw new Error("Nejste účastníkem přepravy");
  await db()
    .insert(reviews)
    .values({ loadId, authorId: me.id, targetId: target, positive: text(form, "positive") === "up", comment: text(form, "comment") })
    .onConflictDoNothing();
  revalidatePath(`/naklad/${loadId}`);
}

// --- Admin ---

export async function verifyCompany(companyId: string) {
  await requireAdminFor([companyId]);
  await db().update(companies).set({ verified: true }).where(eq(companies.id, companyId));
  revalidatePath("/admin");
}

/** Ruční řešení sporu: zrušení rezervace, náklad se vrací na burzu. */
export async function cancelReservation(loadId: string) {
  // Zrušení se týká odesílatele i dopravců se zájmem o náklad.
  const [load] = await db().select({ shipperId: loads.shipperId }).from(loads).where(eq(loads.id, loadId));
  const carriers = await db().select({ id: interests.carrierId }).from(interests).where(eq(interests.loadId, loadId));
  await requireAdminFor([...(load ? [load.shipperId] : []), ...carriers.map((c) => c.id)]);
  await db().transaction(async (tx) => {
    await tx.update(loads).set({ status: "open" }).where(and(eq(loads.id, loadId), eq(loads.status, "reserved")));
    await tx
      .update(interests)
      .set({ status: "cancelled" })
      .where(and(eq(interests.loadId, loadId), eq(interests.status, "accepted")));
  });
  revalidatePath("/admin");
}

/**
 * „Přegenerovat demo data“: smaže ukázková data a zbytky testů a nahraje výchozí sadu znovu (lib/demo-reset.ts),
 * demo účtům hned doplní firmu a data. Týká se jen ukázkových dat, proto smí i demo provozovatel.
 */
export async function resetDemo(form: FormData) {
  await requireAdmin();
  const client = await pool().connect();
  let accounts;
  try {
    accounts = await resetDemoRows(client, await readSeedSql());
  } finally {
    client.release();
  }
  for (const account of accounts) await ensureDemoData(account);
  revalidatePath("/", "layout");
  redirect(text(form, "back") === "/o-demu" ? "/o-demu?pregenerovano=1" : "/admin?pregenerovano=1");
}
