import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { KM_NOTE, LoadTable } from "@/components/load-table";
import { requireCompany } from "@/lib/access";
import { db } from "@/lib/db";
import { TRAILER_TYPES, formatDate, suggestsLoad } from "@/lib/freight";
import { citiesById, companyStats, expireOld, openLoads, routeOf } from "@/lib/queries";
import { trucks } from "@/lib/schema";

/** „Návrhy“: k volnému kamionu náklady začínající do X km od jeho trasy ve shodném termínu. */
export default async function SuggestionsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ km?: string }> }) {
  const carrier = await requireCompany("carrier");
  const { id } = await params;
  const maxKm = Number((await searchParams).km) || 50;
  await expireOld();
  const [truck] = await db().select().from(trucks).where(and(eq(trucks.id, id), eq(trucks.carrierId, carrier.id)));
  if (!truck) notFound();

  const [rows, cityMap, stats] = await Promise.all([openLoads(), citiesById(), companyStats()]);
  const route = routeOf(cityMap, truck.fromCityId, truck.toCityId);
  const truckRow = { ...truck, from: route.from, to: route.to };
  const suggestions = rows
    .map(({ load, shipper }) => ({ load, shipper, ...routeOf(cityMap, load.fromCityId, load.toCityId, load.price) }))
    .filter((v) => suggestsLoad(truckRow, { ...v.load, from: v.from, to: v.to }, maxKm))
    .sort((a, b) => (b.perKm ?? -1) - (a.perKm ?? -1));

  return (
    <div>
      <h1 className="h1">
        Návrhy pro kamion {route.from.name} → {route.to.name}, {formatDate(truck.date)}
      </h1>
      <p className="mb-3 text-sm text-slate-600">
        {TRAILER_TYPES[truck.trailerType]}, volno {truck.capacityT} t. Náklady se stejným návěsem, které se vejdou, začínají do{" "}
        <b>{maxKm} km</b> od trasy, jedou stejným směrem a jejich termín nakládky (± dny, min. 1 den) zahrnuje datum kamionu.
      </p>
      <form className="mb-3 flex items-end gap-2">
        <label className="label">
          Max. km od trasy
          <input name="km" type="number" min={0} defaultValue={maxKm} className="input w-28" />
        </label>
        <button className="btn">Přepočítat</button>
      </form>
      <LoadTable rows={suggestions} stats={stats} />
      {KM_NOTE}
    </div>
  );
}
