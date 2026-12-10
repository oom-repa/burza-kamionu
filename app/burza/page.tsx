import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { RouteRequestForm } from "@/components/feedback";
import { KM_NOTE, LoadTable } from "@/components/load-table";
import { CityDatalist } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TRAILER_TYPES, formatDate, matchesLoadFilter, sortLoads } from "@/lib/freight";
import { allCities, companyStats, expireOld, findCity, openLoads, routeOf } from "@/lib/queries";
import { routeRequests } from "@/lib/schema";

type Params = { odkud?: string; odR?: string; kam?: string; kamR?: string; datum?: string; navs?: string; minCena?: string; razeni?: string };

/** Jádro burzy: dopravce filtruje otevřené náklady podle trasy s rádiem, termínu, návěsu a ceny. */
export default async function LoadBoardPage({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireUser();
  await expireOld();
  const p = await searchParams;
  const [rows, cityList, stats, myRequests] = await Promise.all([
    openLoads(),
    allCities(),
    companyStats(),
    db().select().from(routeRequests).where(eq(routeRequests.userId, user.id)).orderBy(desc(routeRequests.createdAt)).limit(10),
  ]);
  const cityMap = new Map(cityList.map((c) => [c.id, c]));
  const from = findCity(cityList, p.odkud);
  const to = findCity(cityList, p.kam);
  const filter = {
    from,
    fromRadius: Number(p.odR) || 50,
    to,
    toRadius: Number(p.kamR) || 100,
    date: p.datum || undefined,
    trailerType: p.navs || undefined,
    minPrice: Number(p.minCena) || undefined,
  };

  const views = rows
    .map(({ load, shipper }) => ({ load, shipper, loadDate: load.loadDate, ...routeOf(cityMap, load.fromCityId, load.toCityId, load.price) }))
    .filter((v) => matchesLoadFilter({ ...v.load, from: v.from, to: v.to }, filter));
  const sorted = sortLoads(views, p.razeni === "kckm" ? "perKm" : "date");

  return (
    <div>
      <h1 className="h1">Burza nákladů</h1>
      <form className="card mb-3 grid grid-cols-2 items-end gap-2 sm:grid-cols-5 lg:grid-cols-10">
        <CityDatalist />
        <label className="label col-span-2">
          Odkud
          <input name="odkud" list="cities" defaultValue={p.odkud} className="input" />
        </label>
        <label className="label">
          rádius km
          <input name="odR" type="number" min={0} defaultValue={p.odR ?? 50} className="input" />
        </label>
        <label className="label col-span-2">
          Kam / směr
          <input name="kam" list="cities" defaultValue={p.kam} className="input" />
        </label>
        <label className="label">
          rádius km
          <input name="kamR" type="number" min={0} defaultValue={p.kamR ?? 100} className="input" />
        </label>
        <label className="label">
          Datum
          <input name="datum" type="date" defaultValue={p.datum} className="input" />
        </label>
        <label className="label">
          Návěs
          <select name="navs" defaultValue={p.navs ?? ""} className="input">
            <option value="">vše</option>
            {Object.entries(TRAILER_TYPES).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Min. cena Kč
          <input name="minCena" type="number" min={0} step={500} defaultValue={p.minCena} className="input" />
        </label>
        <label className="label">
          Řazení
          <select name="razeni" defaultValue={p.razeni ?? "datum"} className="input">
            <option value="datum">podle data</option>
            <option value="kckm">podle Kč/km</option>
          </select>
        </label>
        <div className="col-span-full flex items-center gap-2">
          <button className="btn-primary">Hledat</button>
          <Link href="/burza" className="btn">
            Zrušit filtr
          </Link>
          <span className="text-xs text-slate-500">
            {sorted.length} z {rows.length} otevřených nákladů
            {p.odkud && !from && ` · město „${p.odkud}“ neznáme`}
            {p.kam && !to && ` · město „${p.kam}“ neznáme`}
          </span>
        </div>
      </form>
      {sorted.length === 0 && (
        <RouteRequestForm
          route={{
            fromCity: from?.name ?? p.odkud ?? "",
            fromRadius: filter.fromRadius,
            toCity: to?.name ?? p.kam ?? "",
            toRadius: filter.toRadius,
            date: p.datum ?? "",
            trailerType: p.navs ?? "",
          }}
        />
      )}
      <LoadTable rows={sorted} stats={stats} />
      {KM_NOTE}
      {myRequests.length > 0 && (
        <>
          <h2 className="h2">Moje poptávky po trase</h2>
          <ul className="text-sm">
            {myRequests.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/burza?${new URLSearchParams({ odkud: r.fromCity, odR: String(r.fromRadius ?? 50), kam: r.toCity, kamR: String(r.toRadius ?? 100), ...(r.date ? { datum: r.date } : {}), ...(r.trailerType ? { navs: r.trailerType } : {}) })}`}
                  className="text-blue-700 hover:underline"
                >
                  {r.fromCity || "kamkoli"} → {r.toCity || "kamkoli"}
                </Link>
                {r.date && ` · ${formatDate(r.date)}`}
                {r.note && <span className="text-slate-500"> · {r.note}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
