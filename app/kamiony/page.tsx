import Link from "next/link";
import { KM_NOTE } from "@/components/load-table";
import { TruckTable } from "@/components/truck-table";
import { CityDatalist } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { TRAILER_TYPES, matchesTruckFilter } from "@/lib/freight";
import { activeTrucks, allCities, companyStats, expireOld, findCity, routeOf } from "@/lib/queries";

type Params = { odkud?: string; odR?: string; kam?: string; kamR?: string; datum?: string; navs?: string };

/** Odesílatel prohlíží volné kamiony (symetricky k burze nákladů). */
export default async function TrucksPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireUser();
  await expireOld();
  const p = await searchParams;
  const [rows, cityList, stats] = await Promise.all([activeTrucks(), allCities(), companyStats()]);
  const cityMap = new Map(cityList.map((c) => [c.id, c]));
  const filter = {
    from: findCity(cityList, p.odkud),
    fromRadius: Number(p.odR) || 50,
    to: findCity(cityList, p.kam),
    toRadius: Number(p.kamR) || 100,
    date: p.datum || undefined,
    trailerType: p.navs || undefined,
  };
  const views = rows
    .map(({ truck, carrier }) => ({ truck, carrier, ...routeOf(cityMap, truck.fromCityId, truck.toCityId) }))
    .filter((v) => matchesTruckFilter({ ...v.truck, from: v.from, to: v.to }, filter))
    .sort((a, b) => a.truck.date.localeCompare(b.truck.date));

  return (
    <div>
      <h1 className="h1">Volné kamiony</h1>
      <form className="card mb-3 grid grid-cols-2 items-end gap-2 sm:grid-cols-4 lg:grid-cols-8">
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
          Kam
          <input name="kam" list="cities" defaultValue={p.kam} className="input" />
        </label>
        <label className="label">
          rádius km
          <input name="kamR" type="number" min={0} defaultValue={p.kamR ?? 100} className="input" />
        </label>
        <label className="label">
          Datum (±1 den)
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
        <div className="col-span-full flex gap-2">
          <button className="btn-primary">Hledat</button>
          <Link href="/kamiony" className="btn">
            Zrušit filtr
          </Link>
        </div>
      </form>
      <TruckTable rows={views} stats={stats} />
      {KM_NOTE}
    </div>
  );
}
