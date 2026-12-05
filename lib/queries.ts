import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { pricePerKm, roadKm } from "@/lib/freight";
import { cities, companies, interests, loads, reviews, trucks, type City } from "@/lib/schema";

/** Expirace: otevřené náklady po posledním dni nakládky a kamiony po datu. Volá se před výpisy. */
export async function expireOld() {
  await db()
    .update(loads)
    .set({ status: "expired" })
    .where(and(eq(loads.status, "open"), sql`${loads.loadDate} + ${loads.flexDays} < current_date`));
  await db()
    .update(trucks)
    .set({ status: "expired" })
    .where(and(eq(trucks.status, "active"), lt(trucks.date, sql`current_date`)));
}

export async function allCities() {
  return db().select().from(cities).orderBy(cities.name);
}

export async function citiesById() {
  return new Map((await allCities()).map((c) => [c.id, c]));
}

/** Město podle názvu (bez ohledu na velikost písmen), nebo undefined. */
export function findCity(list: City[], name: string | undefined) {
  const q = name?.trim().toLocaleLowerCase("cs");
  return q ? list.find((c) => c.name.toLocaleLowerCase("cs") === q) : undefined;
}

export type Stats = { done: number; up: number; down: number };

/** Důvěra: počet dokončených přeprav a palce pro každou firmu. */
export async function companyStats() {
  const { rows } = await db().execute<{ id: string; done: number; up: number; down: number }>(sql`
    SELECT c.id,
      (SELECT count(*) FROM loads l WHERE l.shipper_id = c.id AND l.status = 'done')
      + (SELECT count(*) FROM interests i JOIN loads l ON l.id = i.load_id
         WHERE i.carrier_id = c.id AND i.status = 'accepted' AND l.status = 'done') AS done,
      (SELECT count(*) FROM reviews r WHERE r.target_id = c.id AND r.positive) AS up,
      (SELECT count(*) FROM reviews r WHERE r.target_id = c.id AND NOT r.positive) AS down
    FROM companies c`);
  return new Map<string, Stats>(rows.map((r) => [r.id, { done: Number(r.done), up: Number(r.up), down: Number(r.down) }]));
}

/** Otevřené náklady na burze – s názvem firmy, bez kontaktů. */
export function openLoads() {
  return db()
    .select({ load: loads, shipper: { id: companies.id, name: companies.name, city: companies.city } })
    .from(loads)
    .innerJoin(companies, eq(companies.id, loads.shipperId))
    .where(eq(loads.status, "open"));
}

export function activeTrucks() {
  return db()
    .select({ truck: trucks, carrier: { id: companies.id, name: companies.name, city: companies.city } })
    .from(trucks)
    .innerJoin(companies, eq(companies.id, trucks.carrierId))
    .where(eq(trucks.status, "active"));
}

export function shipperLoads(shipperId: string) {
  return db().select().from(loads).where(eq(loads.shipperId, shipperId)).orderBy(desc(loads.loadDate));
}

export function carrierTrucks(carrierId: string) {
  return db().select().from(trucks).where(eq(trucks.carrierId, carrierId)).orderBy(desc(trucks.date));
}

/** Zájmy dopravce s náklady (historie dopravce). */
export function carrierInterests(carrierId: string) {
  return db()
    .select({ interest: interests, load: loads, shipper: companies.name })
    .from(interests)
    .innerJoin(loads, eq(loads.id, interests.loadId))
    .innerJoin(companies, eq(companies.id, loads.shipperId))
    .where(eq(interests.carrierId, carrierId))
    .orderBy(desc(interests.createdAt));
}

/** Počty zájmů k nákladům (pro přehled odesílatele). */
export async function interestCounts(loadIds: string[]) {
  if (!loadIds.length) return new Map<string, number>();
  const rows = await db()
    .select({ loadId: interests.loadId, n: sql<number>`count(*)::int` })
    .from(interests)
    .where(and(inArray(interests.loadId, loadIds), eq(interests.status, "pending")))
    .groupBy(interests.loadId);
  return new Map(rows.map((r) => [r.loadId, r.n]));
}

export async function getLoad(id: string) {
  const [row] = await db()
    .select({ load: loads, shipper: companies })
    .from(loads)
    .innerJoin(companies, eq(companies.id, loads.shipperId))
    .where(eq(loads.id, id));
  return row ?? null;
}

export function loadInterests(loadId: string) {
  return db()
    .select({ interest: interests, carrier: companies })
    .from(interests)
    .innerJoin(companies, eq(companies.id, interests.carrierId))
    .where(eq(interests.loadId, loadId))
    .orderBy(interests.createdAt);
}

export function loadReviews(loadId: string) {
  return db().select().from(reviews).where(eq(reviews.loadId, loadId));
}

export function companyReviews(companyId: string) {
  return db()
    .select({ review: reviews, author: companies.name })
    .from(reviews)
    .innerJoin(companies, eq(companies.id, reviews.authorId))
    .where(eq(reviews.targetId, companyId))
    .orderBy(desc(reviews.createdAt));
}

/** Trasa podle id měst: města, orientační km a Kč/km. */
export function routeOf(cityMap: Map<number, City>, fromId: number, toId: number, price: number | null = null) {
  const from = cityMap.get(fromId)!;
  const to = cityMap.get(toId)!;
  const km = roadKm(from, to);
  return { from, to, km, perKm: pricePerKm(price, km) };
}
