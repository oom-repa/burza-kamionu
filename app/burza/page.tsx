import Link from "next/link";
import { KM_NOTE, LoadTable } from "@/components/load-table";
import { CityDatalist } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { TRAILER_TYPES, matchesLoadFilter, sortLoads } from "@/lib/freight";
import { allCities, companyStats, expireOld, findCity, openLoads, routeOf } from "@/lib/queries";

type Params = { od?: string; odR?: string; kam?: string; kamR?: string; datum?: string; navs?: string; minCena?: string; razeni?: string };

/** Jádro burzy: dopravce filtruje otevřené náklady podle trasy s rádiem, termínu, návěsu a ceny. */
export default async function LoadBoardPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireUser();
  await expireOld();
  const p = await searchParams;
  const [rows, cityList, stats] = await Promise.all([openLoads(), allCities(), companyStats()]);
  const cityMap = new Map(cityList.map((c) => [c.id, c]));
  const from = findCity(cityList, p.od);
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
          <input name="od" list="cities" defaultValue={p.od} className="input" />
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
            {p.od && !from && ` · město „${p.od}“ neznáme`}
            {p.kam && !to && ` · město „${p.kam}“ neznáme`}
          </span>
        </div>
      </form>
      <LoadTable rows={sorted} stats={stats} />
      {KM_NOTE}
    </div>
  );
}
