import Link from "next/link";
import { requireCompany } from "@/lib/access";
import { formatDate, formatKc } from "@/lib/freight";
import { carrierInterests, citiesById, routeOf } from "@/lib/queries";
import { StatusBadge } from "@/components/ui";

const INTEREST_STATUS = { pending: "Čeká", accepted: "Přijato ✓", rejected: "Odmítnuto", cancelled: "Zrušeno adminem" };

/** Historie dopravce: všechny jeho zájmy o náklady. */
export default async function MyInterestsPage() {
  const carrier = await requireCompany("carrier");
  const [rows, cityMap] = await Promise.all([carrierInterests(carrier.id), citiesById()]);

  return (
    <div>
      <h1 className="h1">Moje zájmy a přepravy</h1>
      {!rows.length && <p className="text-sm text-slate-500">Zatím žádné. Náklady najdete na burze.</p>}
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded border border-slate-200">
          <table className="table">
            <thead>
              <tr>
                <th>Nakládka</th>
                <th>Trasa</th>
                <th>Odesílatel</th>
                <th className="num">Cena</th>
                <th className="num">Moje nabídka</th>
                <th>Zájem</th>
                <th>Náklad</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ interest, load, shipper }) => {
                const r = routeOf(cityMap, load.fromCityId, load.toCityId);
                return (
                  <tr key={interest.id}>
                    <td>
                      <Link href={`/naklad/${load.id}`} className="font-medium text-blue-700 hover:underline">
                        {formatDate(load.loadDate)}
                      </Link>
                    </td>
                    <td>
                      {r.from.name} → {r.to.name}
                    </td>
                    <td>{shipper}</td>
                    <td className="num">{load.price == null ? "dohodou" : formatKc(load.price)}</td>
                    <td className="num">{interest.priceCounter == null ? "–" : formatKc(interest.priceCounter)}</td>
                    <td>{INTEREST_STATUS[interest.status]}</td>
                    <td>
                      <StatusBadge status={load.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
