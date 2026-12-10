import { notFound } from "next/navigation";
import { acceptInterest, addReview, cancelReservation, expressInterest, markDone, rejectInterest } from "@/app/actions";
import { FeedbackQuestion } from "@/components/feedback";
import { CompanyBadge, Contact, StatusBadge } from "@/components/ui";
import { getCompany, isAdmin } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { TRAILER_TYPES, formatDate, formatKc } from "@/lib/freight";
import { citiesById, companyStats, expireOld, getLoad, loadInterests, loadReviews, routeOf } from "@/lib/queries";

/** Detail nákladu. Kontakty se odkryjí až po přijetí zájmu, a jen oběma stranám (a adminovi). */
export default async function LoadPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ prijato?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { prijato } = await searchParams;
  await expireOld();
  const row = await getLoad(id);
  if (!row) notFound();
  const { load, shipper } = row;

  const [me, admin, cityMap, allInterests, reviews, stats] = await Promise.all([
    getCompany(user.id),
    isAdmin(user.id),
    citiesById(),
    loadInterests(id),
    loadReviews(id),
    companyStats(),
  ]);
  const r = routeOf(cityMap, load.fromCityId, load.toCityId, load.price);
  const isOwner = me?.id === shipper.id;
  const accepted = allInterests.find((i) => i.interest.status === "accepted");
  const isAcceptedCarrier = !!accepted && accepted.carrier.id === me?.id;
  const mine = allInterests.find((i) => i.carrier.id === me?.id);
  const revealed = load.status === "reserved" || load.status === "done";
  const canReview = load.status === "done" && (isOwner || isAcceptedCarrier) && !reviews.some((x) => x.authorId === me?.id);
  // Odesílatel a admin vidí všechny zájmy, dopravce jen svůj.
  const visibleInterests = isOwner || admin ? allInterests : mine ? [mine] : [];

  return (
    <div className="max-w-4xl">
      <h1 className="h1 flex flex-wrap items-center gap-2">
        {r.from.name} → {r.to.name} <StatusBadge status={load.status} />
      </h1>
      <div className="card mb-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
        <Field label="Nakládka">
          {formatDate(load.loadDate)}
          {load.flexDays > 0 && ` ± ${load.flexDays} dny`}
        </Field>
        <Field label="Vzdálenost (orient.)">{r.km} km</Field>
        <Field label="Cena">{load.price == null ? "dohodou" : formatKc(load.price)}</Field>
        <Field label="Kč/km (orient.)">
          <b>{r.perKm ?? "–"}</b>
        </Field>
        <Field label="Zboží">{load.cargo}</Field>
        <Field label="Váha / ldm / palety">
          {load.weightT} t / {load.ldm ?? "–"} / {load.pallets ?? "–"}
        </Field>
        <Field label="Návěs">
          {TRAILER_TYPES[load.trailerType]}
          {load.adr && " · ADR"}
        </Field>
        <Field label="Odesílatel">
          <CompanyBadge id={shipper.id} name={shipper.name} stats={stats.get(shipper.id)} />
        </Field>
        {load.note && (
          <div className="col-span-full">
            <Field label="Poznámka">{load.note}</Field>
          </div>
        )}
      </div>

      {revealed && accepted && (isOwner || isAcceptedCarrier || admin) && (
        <div className="card mb-4 border-green-300 bg-green-50">
          <h2 className="mb-1 font-semibold text-green-900">Kontakty – domluvte se přímo</h2>
          {(isAcceptedCarrier || admin) && <Contact c={shipper} />}
          {(isOwner || admin) && <Contact c={accepted.carrier} />}
          {accepted.interest.priceCounter != null && (
            <p className="mt-1 text-sm">Dohodnutá protinabídka: {formatKc(accepted.interest.priceCounter)}</p>
          )}
        </div>
      )}

      {prijato && isOwner && load.status === "reserved" && (
        <FeedbackQuestion id="prijeti-zajmu" question="Domluvili byste to takhle i naostro?" />
      )}

      {isOwner && load.status === "reserved" && (
        <form action={markDone.bind(null, load.id)} className="mb-4">
          <button className="btn-primary">Přeprava proběhla – označit domluveno/hotovo</button>
        </form>
      )}
      {admin && load.status === "reserved" && (
        <form action={cancelReservation.bind(null, load.id)} className="mb-4">
          <button className="btn border-red-300 text-red-700">Zrušit rezervaci (spor)</button>
        </form>
      )}

      {me?.type === "carrier" && load.status === "open" && !mine && (
        me.verified ? (
          <form action={expressInterest.bind(null, load.id)} className="card mb-4 flex flex-col gap-2">
            <h2 className="font-semibold">Mám zájem</h2>
            <textarea name="message" rows={2} placeholder="Zpráva odesílateli (vůz, SPZ, kdy můžete nakládat…)" className="input" />
            <label className="label w-60">
              Protinabídka ceny (Kč, nepovinné)
              <input name="priceCounter" type="number" min={0} step={100} className="input" />
            </label>
            <button className="btn-primary self-start">Mám zájem</button>
          </form>
        ) : (
          <p className="note">Zájem můžete projevit po schválení firmy provozovatelem.</p>
        )
      )}

      {visibleInterests.length > 0 && (
        <>
          <h2 className="h2">Zájem dopravců</h2>
          <div className="overflow-x-auto rounded border border-slate-200">
            <table className="table">
              <thead>
                <tr>
                  <th>Dopravce</th>
                  <th>Zpráva</th>
                  <th className="num">Protinabídka</th>
                  <th>Stav</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visibleInterests.map(({ interest, carrier }) => (
                  <tr key={interest.id}>
                    <td>
                      <CompanyBadge id={carrier.id} name={carrier.name} stats={stats.get(carrier.id)} />
                      <div className="text-xs text-slate-500">
                        {carrier.city} · {carrier.fleetCount} vozů {carrier.fleetTypes && `(${carrier.fleetTypes})`}
                      </div>
                    </td>
                    <td>{interest.message}</td>
                    <td className="num">{interest.priceCounter == null ? "–" : formatKc(interest.priceCounter)}</td>
                    <td>{{ pending: "čeká", accepted: "přijato ✓", rejected: "odmítnuto", cancelled: "zrušeno" }[interest.status]}</td>
                    <td className="whitespace-nowrap">
                      {isOwner && load.status === "open" && interest.status === "pending" && (
                        <span className="flex gap-1">
                          <form action={acceptInterest.bind(null, interest.id)}>
                            <button className="btn-primary">Přijmout</button>
                          </form>
                          <form action={rejectInterest.bind(null, interest.id)}>
                            <button className="btn">Odmítnout</button>
                          </form>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {load.status === "done" && (
        <>
          <h2 className="h2">Hodnocení</h2>
          {reviews.map((rv) => (
            <p key={rv.id} className="text-sm">
              {rv.positive ? "👍" : "👎"} {rv.authorId === shipper.id ? "Odesílatel" : "Dopravce"}: {rv.comment}
            </p>
          ))}
          {canReview && (
            <form action={addReview.bind(null, load.id)} className="card mt-2 flex flex-col gap-2">
              <div className="flex gap-4 text-sm">
                <label>
                  <input type="radio" name="positive" value="up" defaultChecked /> 👍 Spokojenost
                </label>
                <label>
                  <input type="radio" name="positive" value="down" /> 👎 Problém
                </label>
              </div>
              <input name="comment" placeholder={`Komentář k ${isOwner ? "dopravci" : "odesílateli"}`} className="input" />
              <button className="btn-primary self-start">Ohodnotit</button>
            </form>
          )}
        </>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-slate-500">{label}</div>
      <div>{children}</div>
    </div>
  );
}
