import Link from "next/link";
import { allCities, type Stats } from "@/lib/queries";
import { LOAD_STATUS, type LoadStatus } from "@/lib/freight";

/** Našeptávač měst pro všechna pole s list="cities". */
export async function CityDatalist() {
  const cities = await allCities();
  return (
    <datalist id="cities">
      {cities.map((c) => (
        <option key={c.id} value={c.name} />
      ))}
    </datalist>
  );
}

/** Název firmy s počtem dokončených přeprav a palci. */
export function CompanyBadge({ id, name, stats }: { id: string; name: string; stats?: Stats }) {
  return (
    <Link href={`/firma/${id}`} className="whitespace-nowrap hover:underline">
      {name}{" "}
      <span className="text-xs text-slate-500">
        ✓{stats?.done ?? 0} · 👍{stats?.up ?? 0} 👎{stats?.down ?? 0}
      </span>
    </Link>
  );
}

const STATUS_COLOR: Record<LoadStatus, string> = {
  open: "bg-green-100 text-green-800",
  reserved: "bg-amber-100 text-amber-800",
  done: "bg-blue-100 text-blue-800",
  expired: "bg-slate-200 text-slate-600",
};

export function StatusBadge({ status }: { status: LoadStatus }) {
  return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_COLOR[status]}`}>{LOAD_STATUS[status]}</span>;
}

export function Contact({ c }: { c: { name: string; contactName: string; phone: string; email: string; ico: string } }) {
  return (
    <div className="text-sm">
      <b>{c.name}</b> (IČO {c.ico}) · {c.contactName} · <a href={`tel:${c.phone}`}>{c.phone}</a> ·{" "}
      <a href={`mailto:${c.email}`} className="text-blue-700">
        {c.email}
      </a>
    </div>
  );
}
