import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/access";
import { currentUser } from "@/lib/auth";
import { ensureDemoData } from "@/lib/demo-data";

const HOME = { shipper: "/naklady", carrier: "/burza", admin: "/admin" };

export default async function Home() {
  // Přihlášený bez role, firmy nebo vlastních položek dostane ukázková data (lib/demo-data.ts).
  const user = await currentUser();
  if (user) await ensureDemoData(user);
  const account = await currentAccount();
  if (account) redirect(account.profile ? HOME[account.profile.role] : "/profil");

  return (
    <div className="py-12 text-center">
      <h1 className="text-3xl font-bold">Žádný kamion zpátky prázdný</h1>
      <p className="mx-auto mt-4 max-w-xl text-slate-600">
        Odesílatelé vypisují náklady, dopravci volné kamiony a zpáteční trasy. Burza je spáruje podle trasy,
        termínu a návěsu a ukáže orientační Kč/km. Smlouva, přeprava i platba běží mimo systém.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/auth/sign-up" className="btn-primary px-4 py-2">
          Registrace firmy
        </Link>
        <Link href="/auth/sign-in" className="btn px-4 py-2">
          Přihlášení
        </Link>
      </div>
      <p className="mt-6">
        <Link href="/o-demu" className="text-sm text-blue-700">
          O tomto demu – co funguje a jak ho předvést
        </Link>
      </p>
    </div>
  );
}
