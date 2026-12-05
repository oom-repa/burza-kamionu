// Čistá logika burzy: číselníky, vzdálenosti, Kč/km, filtry a návrhy. Bez databáze (testy v tests/).

export const TRAILER_TYPES = {
  plachta: "Plachta",
  skrin: "Skříň",
  chladirensky: "Chladírenský",
  sklapec: "Sklápěč",
  jiny: "Jiný",
} as const;
export type TrailerType = keyof typeof TRAILER_TYPES;

export const LOAD_STATUS = {
  open: "Otevřená",
  reserved: "Rezervovaná",
  done: "Domluvená – hotovo",
  expired: "Expirovaná",
} as const;
export type LoadStatus = keyof typeof LOAD_STATUS;

export type Point = { lat: number; lng: number };

/** Přímá vzdálenost dvou bodů v km (haversine). */
export function airKm(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Orientační silniční vzdálenost: přímá vzdálenost × 1,3. */
export function roadKm(a: Point, b: Point) {
  return Math.round(airKm(a, b) * 1.3);
}

/** Kč za km (orientačně), nebo null u ceny dohodou. */
export function pricePerKm(price: number | null, km: number) {
  if (price == null || km <= 0) return null;
  return Math.round((price / km) * 10) / 10;
}

/** Vzdálenost bodu od úsečky trasy A→B v km (lokální rovinná aproximace, na stovky km stačí). */
export function kmFromRoute(p: Point, a: Point, b: Point) {
  const kmLat = 111.32;
  const kmLng = 111.32 * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  const toXY = (q: Point) => [q.lng * kmLng, q.lat * kmLat];
  const [px, py] = toXY(p);
  const [ax, ay] = toXY(a);
  const [bx, by] = toXY(b);
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

const DAY = 86_400_000;
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** Sedí datum (YYYY-MM-DD) do okna nakládky load_date ± flex_days? */
export function dateMatches(loadDate: string, flexDays: number, date: string) {
  return Math.abs(days(loadDate, date)) <= flexDays;
}

/** Náklad s doplněnými souřadnicemi měst – vstup pro filtr a návrhy. */
export type LoadRow = {
  from: Point;
  to: Point;
  loadDate: string;
  flexDays: number;
  trailerType: string;
  weightT: number;
  price: number | null;
};

export type LoadFilter = {
  from?: Point;
  fromRadius?: number;
  to?: Point;
  toRadius?: number;
  date?: string;
  trailerType?: string;
  minPrice?: number;
};

export function matchesLoadFilter(load: LoadRow, f: LoadFilter) {
  if (f.from && airKm(f.from, load.from) > (f.fromRadius ?? 50)) return false;
  if (f.to && airKm(f.to, load.to) > (f.toRadius ?? 100)) return false;
  if (f.date && !dateMatches(load.loadDate, load.flexDays, f.date)) return false;
  if (f.trailerType && load.trailerType !== f.trailerType) return false;
  if (f.minPrice && (load.price ?? 0) < f.minPrice) return false;
  return true;
}

/** Řazení nákladů: podle data nakládky, nebo podle Kč/km sestupně (cena dohodou na konec). */
export function sortLoads<T extends { loadDate: string; perKm: number | null }>(rows: T[], by: "date" | "perKm") {
  return [...rows].sort((a, b) =>
    by === "perKm" ? (b.perKm ?? -1) - (a.perKm ?? -1) : a.loadDate.localeCompare(b.loadDate),
  );
}

export type TruckRow = {
  from: Point;
  to: Point;
  date: string;
  trailerType: string;
  capacityT: number;
};

/**
 * Návrh k volnému kamionu: náklad začíná do `maxKm` od trasy kamionu, jede stejným směrem
 * (cíl nákladu je blíž cíli kamionu než jeho start), termín sedí, návěs i kapacita stačí.
 */
export function suggestsLoad(truck: TruckRow, load: LoadRow, maxKm = 50) {
  return (
    kmFromRoute(load.from, truck.from, truck.to) <= maxKm &&
    airKm(load.to, truck.to) < airKm(load.from, truck.to) &&
    dateMatches(load.loadDate, Math.max(load.flexDays, 1), truck.date) &&
    load.trailerType === truck.trailerType &&
    load.weightT <= truck.capacityT
  );
}

export type TruckFilter = { from?: Point; fromRadius?: number; to?: Point; toRadius?: number; date?: string; trailerType?: string };

export function matchesTruckFilter(truck: TruckRow, f: TruckFilter) {
  if (f.from && airKm(f.from, truck.from) > (f.fromRadius ?? 50)) return false;
  if (f.to && airKm(f.to, truck.to) > (f.toRadius ?? 100)) return false;
  if (f.date && Math.abs(days(truck.date, f.date)) > 1) return false;
  if (f.trailerType && truck.trailerType !== f.trailerType) return false;
  return true;
}

export const formatKc = (n: number) => `${n.toLocaleString("cs-CZ")} Kč`;
export const formatDate = (d: string) => {
  const [y, m, day] = d.split("-");
  return `${Number(day)}. ${Number(m)}. ${y}`;
};
