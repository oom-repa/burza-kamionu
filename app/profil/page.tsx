import Link from "next/link";
import { saveCompany } from "@/app/actions";
import { currentAccount } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { demoAccountByEmail } from "@/lib/demo-account";

// Po registraci si uživatel zvolí, zda je odesílatel, nebo dopravce, a vyplní firmu; tady ji pak i upravuje.
export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ typ?: string }> }) {
  const user = await requireUser();
  const account = await currentAccount();
  if (account?.profile?.role === "admin") return <p>Admin nemá firemní profil.</p>;

  const company = account?.company;
  // Demo účet má pevnou roli, volba „Kdo jste?“ se mu nenabízí.
  const demo = demoAccountByEmail(user.email);
  const type = company?.type ?? (demo && demo.role !== "admin" ? demo.role : (await searchParams).typ);

  if (type !== "shipper" && type !== "carrier") {
    return (
      <div className="mx-auto max-w-md text-center">
        <h1 className="h1">Kdo jste?</h1>
        <div className="flex flex-col gap-3">
          <Link href="/profil?typ=shipper" className="btn-primary py-3 text-base">
            Odesílatel – vypisuji náklady
          </Link>
          <Link href="/profil?typ=carrier" className="btn py-3 text-base">
            Dopravce – mám volné kamiony
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={saveCompany} className="mx-auto flex max-w-md flex-col gap-3">
      <input type="hidden" name="type" value={type} />
      <h1 className="h1">Profil firmy – {type === "carrier" ? "dopravce" : "odesílatel"}</h1>
      {company && !company.verified && (
        <p className="note">Firma čeká na schválení provozovatelem burzy. Do té doby můžete jen prohlížet.</p>
      )}
      {company?.verified && <p className="rounded bg-green-50 p-2 text-sm text-green-800">Firma je ověřená ✓</p>}
      {demo && <p className="note">Demo účet – role ({demo.label}) je pevná, ostatní údaje firmy upravit jdou.</p>}
      <label className="label">
        Název firmy
        <input name="name" required defaultValue={company?.name} className="input" />
      </label>
      <label className="label">
        IČO
        <input name="ico" required pattern="[0-9]{8}" defaultValue={company?.ico} className="input" />
      </label>
      <label className="label">
        Kontaktní osoba
        <input name="contactName" required defaultValue={company?.contactName} className="input" />
      </label>
      <label className="label">
        Telefon
        <input name="phone" type="tel" required defaultValue={company?.phone} className="input" />
      </label>
      <label className="label">
        E-mail
        <input name="email" type="email" defaultValue={company?.email ?? user.email} className="input" />
      </label>
      <label className="label">
        Město
        <input name="city" required defaultValue={company?.city} className="input" />
      </label>
      {type === "carrier" && (
        <>
          <label className="label">
            Počet vozů
            <input name="fleetCount" type="number" min={1} required defaultValue={company?.fleetCount ?? ""} className="input" />
          </label>
          <label className="label">
            Typy vozů / návěsů
            <input name="fleetTypes" placeholder="např. 5× plachta, 2× chladírenský" defaultValue={company?.fleetTypes} className="input" />
          </label>
        </>
      )}
      <button className="btn-primary py-2">Uložit</button>
    </form>
  );
}
