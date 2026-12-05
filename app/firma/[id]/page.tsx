import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { companyReviews, companyStats } from "@/lib/queries";
import { companies } from "@/lib/schema";

/** Veřejný profil firmy na burze: důvěra (dokončené přepravy, hodnocení), bez kontaktů. */
export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const [company] = await db().select().from(companies).where(eq(companies.id, id));
  if (!company) notFound();
  const [stats, reviews] = await Promise.all([companyStats(), companyReviews(id)]);
  const s = stats.get(id) ?? { done: 0, up: 0, down: 0 };

  return (
    <div className="max-w-2xl">
      <h1 className="h1">
        {company.name} {company.verified && <span className="text-base text-green-700">✓ ověřená</span>}
      </h1>
      <p className="mb-3 text-sm text-slate-600">
        {company.type === "carrier" ? "Dopravce" : "Odesílatel"} · {company.city} · IČO {company.ico}
        {company.type === "carrier" && ` · ${company.fleetCount} vozů ${company.fleetTypes && `(${company.fleetTypes})`}`}
      </p>
      <div className="mb-4 flex gap-3">
        <div className="card text-center">
          <div className="text-2xl font-bold">{s.done}</div>
          <div className="text-xs text-slate-500">dokončených přeprav</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold">👍 {s.up}</div>
          <div className="text-xs text-slate-500">kladných</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold">👎 {s.down}</div>
          <div className="text-xs text-slate-500">záporných</div>
        </div>
      </div>
      <h2 className="h2">Hodnocení</h2>
      {!reviews.length && <p className="text-sm text-slate-500">Zatím žádné.</p>}
      {reviews.map(({ review, author }) => (
        <p key={review.id} className="border-b border-slate-100 py-1 text-sm">
          {review.positive ? "👍" : "👎"} <b>{author}</b>: {review.comment}
        </p>
      ))}
    </div>
  );
}
