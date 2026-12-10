import Link from "next/link";
import { FeedbackQuestion } from "@/components/feedback";
import { KM_NOTE, LoadTable } from "@/components/load-table";
import { requireCompany } from "@/lib/access";
import { citiesById, expireOld, interestCounts, routeOf, shipperLoads } from "@/lib/queries";

/** Odesílatel: všechny jeho náklady (historie) se stavem a počtem nových zájmů. */
export default async function MyLoadsPage({ searchParams }: { searchParams: Promise<{ novy?: string }> }) {
  const { novy } = await searchParams;
  const shipper = await requireCompany("shipper");
  await expireOld();
  const [rows, cityMap] = await Promise.all([shipperLoads(shipper.id), citiesById()]);
  const counts = await interestCounts(rows.map((l) => l.id));

  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <h1 className="h1 mb-0">Moje náklady</h1>
        {shipper.verified && (
          <Link href="/naklady/novy" className="btn-primary">
            + Vypsat náklad
          </Link>
        )}
      </div>
      {novy && <FeedbackQuestion id="naklad-formular" question="Náklad je vypsaný. Co ve formuláři chybí?" />}
      {!shipper.verified && <p className="note">Firma čeká na schválení provozovatelem. Pak můžete vypisovat náklady.</p>}
      <LoadTable
        showStatus
        rows={rows.map((load) => ({
          load,
          ...routeOf(cityMap, load.fromCityId, load.toCityId, load.price),
          extra: counts.get(load.id) ? (
            <Link href={`/naklad/${load.id}`} className="rounded bg-green-600 px-1.5 py-0.5 text-xs font-semibold text-white">
              {counts.get(load.id)} zájem
            </Link>
          ) : null,
        }))}
      />
      {KM_NOTE}
    </div>
  );
}
