import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { cancelReservation, verifyCompany } from "@/app/actions";
import { KM_NOTE, LoadTable } from "@/components/load-table";
import { ResetDemoButton } from "@/components/reset-demo-button";
import { CompanyBadge } from "@/components/ui";
import { requireAdmin } from "@/lib/access";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/freight";
import { citiesById, companyStats, expireOld, routeOf } from "@/lib/queries";
import { companies, loads, routeRequests } from "@/lib/schema";

/** Provozovatel: schvalování firem, přehled aktivity, ruční řešení sporů (zrušení rezervace). */
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ pregenerovano?: string }> }) {
  await requireAdmin();
  await expireOld();
  const [allCompanies, recentLoads, cityMap, stats, counts, requests] = await Promise.all([
    db().select().from(companies).orderBy(companies.verified, desc(companies.createdAt)),
    db().select().from(loads).orderBy(desc(loads.createdAt)).limit(30),
    citiesById(),
    companyStats(),
    db().execute<{ label: string; n: number }>(sql`
      SELECT 'Firmy ke schválení' AS label, count(*) FILTER (WHERE NOT verified) AS n FROM companies
      UNION ALL SELECT 'Otevřené náklady', count(*) FROM loads WHERE status = 'open'
      UNION ALL SELECT 'Rezervované náklady', count(*) FROM loads WHERE status = 'reserved'
      UNION ALL SELECT 'Dokončené přepravy', count(*) FROM loads WHERE status = 'done'
      UNION ALL SELECT 'Expirované náklady', count(*) FROM loads WHERE status = 'expired'
      UNION ALL SELECT 'Volné kamiony', count(*) FROM trucks WHERE status = 'active'
      UNION ALL SELECT 'Zájmy za 7 dní', count(*) FROM interests WHERE created_at > now() - interval '7 days'
      UNION ALL SELECT 'Poptávky po trase za 7 dní', count(*) FROM route_requests WHERE created_at > now() - interval '7 days'`),
    db().select().from(routeRequests).orderBy(desc(routeRequests.createdAt)).limit(20),
  ]);
  const names = new Map(allCompanies.map((c) => [c.id, c.name]));
  const { pregenerovano } = await searchParams;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="h1 mr-auto">Administrace</h1>
        <ResetDemoButton back="/admin" />
      </div>
      {pregenerovano && <p className="mb-3 rounded bg-green-100 px-3 py-2 text-sm text-green-800">Demo data jsou přegenerovaná do výchozího stavu.</p>}
      <div className="mb-4 flex flex-wrap gap-2">
        {counts.rows.map((c) => (
          <div key={c.label} className="card min-w-32 text-center">
            <div className="text-xl font-bold">{c.n}</div>
            <div className="text-xs text-slate-500">{c.label}</div>
          </div>
        ))}
      </div>

      <h2 className="h2">Firmy</h2>
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="table">
          <thead>
            <tr>
              <th>Firma</th>
              <th>Typ</th>
              <th>IČO</th>
              <th>Kontakt</th>
              <th>Město</th>
              <th>Vozy</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {allCompanies.map((c) => (
              <tr key={c.id}>
                <td>
                  <CompanyBadge id={c.id} name={c.name} stats={stats.get(c.id)} />
                </td>
                <td>{c.type === "carrier" ? "dopravce" : "odesílatel"}</td>
                <td>{c.ico}</td>
                <td className="text-xs">
                  {c.contactName}, {c.phone}, {c.email}
                </td>
                <td>{c.city}</td>
                <td className="text-xs">{c.type === "carrier" && `${c.fleetCount} · ${c.fleetTypes}`}</td>
                <td>
                  {c.verified ? (
                    <span className="text-xs text-green-700">ověřená ✓</span>
                  ) : (
                    <form action={verifyCompany.bind(null, c.id)}>
                      <button className="btn-primary">Schválit</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="h2">Poslední náklady</h2>
      <LoadTable
        showStatus
        rows={recentLoads.map((load) => ({
          load,
          shipper: { id: load.shipperId, name: names.get(load.shipperId) ?? "" },
          ...routeOf(cityMap, load.fromCityId, load.toCityId, load.price),
          extra:
            load.status === "reserved" ? (
              <form action={cancelReservation.bind(null, load.id)}>
                <button className="btn text-red-700">Zrušit rezervaci</button>
              </form>
            ) : (
              <Link href={`/naklad/${load.id}`} className="text-xs text-blue-700">
                detail
              </Link>
            ),
        }))}
        stats={stats}
      />
      {KM_NOTE}

      <h2 className="h2">Poptávky po trase (prázdné hledání)</h2>
      {requests.length === 0 ? (
        <p className="text-sm text-slate-500">Zatím žádné.</p>
      ) : (
        <div className="overflow-x-auto rounded border border-slate-200">
          <table className="table">
            <thead>
              <tr>
                <th>Kdy</th>
                <th>Firma</th>
                <th>Trasa</th>
                <th>Termín</th>
                <th>Upřesnění</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{r.createdAt.toLocaleDateString("cs-CZ")}</td>
                  <td>{(r.companyId && names.get(r.companyId)) || "–"}</td>
                  <td>
                    {r.fromCity || "?"}
                    {r.fromRadius ? ` (+${r.fromRadius} km)` : ""} → {r.toCity || "?"}
                    {r.toRadius ? ` (+${r.toRadius} km)` : ""}
                  </td>
                  <td>{r.date ? formatDate(r.date) : "–"}</td>
                  <td>{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
