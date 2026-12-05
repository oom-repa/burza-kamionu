import Link from "next/link";
import { closeTruck, createTruck } from "@/app/actions";
import { KM_NOTE } from "@/components/load-table";
import { TruckTable } from "@/components/truck-table";
import { CityDatalist } from "@/components/ui";
import { requireCompany } from "@/lib/access";
import { TRAILER_TYPES } from "@/lib/freight";
import { carrierTrucks, citiesById, expireOld, routeOf } from "@/lib/queries";

/** Dopravce: vypsání volného kamionu a jeho kamiony s odkazem na návrhy nákladů. */
export default async function MyTrucksPage() {
  const carrier = await requireCompany("carrier");
  await expireOld();
  const [rows, cityMap] = await Promise.all([carrierTrucks(carrier.id), citiesById()]);

  return (
    <div>
      <h1 className="h1">Moje kamiony</h1>
      {carrier.verified ? (
        <form action={createTruck} className="card mb-4 grid grid-cols-2 items-end gap-2 sm:grid-cols-4 lg:grid-cols-8">
          <CityDatalist />
          <label className="label col-span-2">
            Odkud / aktuální pozice
            <input name="from" list="cities" required className="input" />
          </label>
          <label className="label col-span-2">
            Kam jede
            <input name="to" list="cities" required className="input" />
          </label>
          <label className="label">
            Datum
            <input name="date" type="date" required className="input" />
          </label>
          <label className="label">
            Návěs
            <select name="trailerType" className="input">
              {Object.entries(TRAILER_TYPES).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="label">
            Volno t
            <input name="capacityT" type="number" step="0.1" min={0.1} required className="input" />
          </label>
          <label className="label">
            Volno ldm
            <input name="ldm" type="number" step="0.1" min={0} className="input" />
          </label>
          <label className="label col-span-full sm:col-span-6">
            Poznámka
            <input name="note" className="input" />
          </label>
          <button className="btn-primary col-span-2">Vypsat volný kamion</button>
        </form>
      ) : (
        <p className="note">Firma čeká na schválení provozovatelem. Pak můžete vypisovat kamiony a hlásit zájem o náklady.</p>
      )}
      <TruckTable
        rows={rows.map((truck) => ({
          truck,
          ...routeOf(cityMap, truck.fromCityId, truck.toCityId),
          extra:
            truck.status === "active" ? (
              <span className="flex gap-1">
                <Link href={`/moje-kamiony/${truck.id}`} className="btn-primary">
                  Návrhy
                </Link>
                <form action={closeTruck.bind(null, truck.id)}>
                  <button className="btn">Obsazeno</button>
                </form>
              </span>
            ) : (
              <span className="text-xs text-slate-500">{truck.status === "closed" ? "obsazený" : "expirovaný"}</span>
            ),
        }))}
      />
      {KM_NOTE}
    </div>
  );
}
