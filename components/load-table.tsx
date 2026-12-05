import Link from "next/link";
import { CompanyBadge, StatusBadge } from "@/components/ui";
import { TRAILER_TYPES, formatDate, formatKc } from "@/lib/freight";
import type { Stats } from "@/lib/queries";
import type { City, Load } from "@/lib/schema";

export type LoadView = {
  load: Load;
  from: City;
  to: City;
  km: number;
  perKm: number | null;
  shipper?: { id: string; name: string };
  extra?: React.ReactNode;
};

/** Hustá tabulka nákladů pro dispečery: trasa, termín, náklad, cena a Kč/km. */
export function LoadTable({ rows, stats, showStatus }: { rows: LoadView[]; stats?: Map<string, Stats>; showStatus?: boolean }) {
  if (!rows.length) return <p className="text-sm text-slate-500">Žádné náklady.</p>;
  return (
    <div className="overflow-x-auto rounded border border-slate-200">
      <table className="table">
        <thead>
          <tr>
            <th>Nakládka</th>
            <th>Odkud</th>
            <th>Kam</th>
            <th className="num">km*</th>
            <th>Zboží</th>
            <th className="num">t</th>
            <th className="num">ldm / pal.</th>
            <th>Návěs</th>
            <th className="num">Cena</th>
            <th className="num">Kč/km*</th>
            {rows[0].shipper && <th>Odesílatel</th>}
            {showStatus && <th>Stav</th>}
            {rows[0].extra !== undefined && <th></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ load, from, to, km, perKm, shipper, extra }) => (
            <tr key={load.id}>
              <td className="whitespace-nowrap">
                <Link href={`/naklad/${load.id}`} className="font-medium text-blue-700 hover:underline">
                  {formatDate(load.loadDate)}
                </Link>
                {load.flexDays > 0 && <span className="text-xs text-slate-500"> ±{load.flexDays}</span>}
              </td>
              <td className="whitespace-nowrap">
                {from.name} <span className="text-xs text-slate-400">{from.country}</span>
              </td>
              <td className="whitespace-nowrap">
                {to.name} <span className="text-xs text-slate-400">{to.country}</span>
              </td>
              <td className="num">{km}</td>
              <td>
                {load.cargo}
                {load.adr && <span className="ml-1 rounded bg-orange-100 px-1 text-xs text-orange-800">ADR</span>}
              </td>
              <td className="num">{load.weightT}</td>
              <td className="num">
                {load.ldm ?? "–"} / {load.pallets ?? "–"}
              </td>
              <td>{TRAILER_TYPES[load.trailerType]}</td>
              <td className="num">{load.price == null ? "dohodou" : formatKc(load.price)}</td>
              <td className="num font-semibold">{perKm ?? "–"}</td>
              {shipper && (
                <td>
                  <CompanyBadge id={shipper.id} name={shipper.name} stats={stats?.get(shipper.id)} />
                </td>
              )}
              {showStatus && (
                <td>
                  <StatusBadge status={load.status} />
                </td>
              )}
              {extra !== undefined && <td>{extra}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const KM_NOTE = (
  <p className="mt-1 text-xs text-slate-500">* Orientačně: přímá vzdálenost × 1,3 (aproximace silnic).</p>
);
