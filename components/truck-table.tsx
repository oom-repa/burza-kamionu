import { CompanyBadge } from "@/components/ui";
import { TRAILER_TYPES, formatDate } from "@/lib/freight";
import type { Stats } from "@/lib/queries";
import type { City, Truck } from "@/lib/schema";

export type TruckView = { truck: Truck; from: City; to: City; km: number; carrier?: { id: string; name: string }; extra?: React.ReactNode };

export function TruckTable({ rows, stats }: { rows: TruckView[]; stats?: Map<string, Stats> }) {
  if (!rows.length) return <p className="text-sm text-slate-500">Žádné kamiony.</p>;
  return (
    <div className="overflow-x-auto rounded border border-slate-200">
      <table className="table">
        <thead>
          <tr>
            <th>Datum</th>
            <th>Odkud / pozice</th>
            <th>Kam jede</th>
            <th className="num">km*</th>
            <th>Návěs</th>
            <th className="num">Volno t</th>
            <th className="num">Volno ldm</th>
            <th>Poznámka</th>
            {rows[0].carrier && <th>Dopravce</th>}
            {rows[0].extra !== undefined && <th></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ truck, from, to, km, carrier, extra }) => (
            <tr key={truck.id}>
              <td className="whitespace-nowrap">{formatDate(truck.date)}</td>
              <td className="whitespace-nowrap">{from.name}</td>
              <td className="whitespace-nowrap">{to.name}</td>
              <td className="num">{km}</td>
              <td>{TRAILER_TYPES[truck.trailerType]}</td>
              <td className="num">{truck.capacityT}</td>
              <td className="num">{truck.ldm ?? "–"}</td>
              <td className="text-xs text-slate-600">{truck.note}</td>
              {carrier && (
                <td>
                  <CompanyBadge id={carrier.id} name={carrier.name} stats={stats?.get(carrier.id)} />
                </td>
              )}
              {extra !== undefined && <td className="whitespace-nowrap">{extra}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
