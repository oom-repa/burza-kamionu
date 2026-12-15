import type { Metadata } from "next";
import Link from "next/link";
import { currentAccount } from "@/lib/access";
import { FeedbackWidget } from "@/components/feedback";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const metadata: Metadata = { title: "Burza kamionů" };

const NAV = {
  shipper: [
    ["/naklady", "Moje náklady"],
    ["/naklady/novy", "Vypsat náklad"],
    ["/kamiony", "Volné kamiony"],
  ],
  carrier: [
    ["/burza", "Burza nákladů"],
    ["/moje-kamiony", "Moje kamiony a návrhy"],
    ["/zajmy", "Moje zájmy"],
  ],
  admin: [
    ["/admin", "Administrace"],
    ["/burza", "Náklady"],
    ["/kamiony", "Kamiony"],
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const account = await currentAccount();
  const role = account?.profile?.role;

  return (
    <html lang="cs">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-slate-900 text-slate-100">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
            <Link href="/" className="font-bold text-white">
              🚚 Burza kamionů
            </Link>
            {role &&
              NAV[role].map(([href, label]) => (
                <Link key={href} href={href} className="text-sm text-slate-300 hover:text-white">
                  {label}
                </Link>
              ))}
            <span className="ml-auto flex gap-3 text-sm text-slate-300">
              <Link href="/o-demu" className="hover:text-white">
                O tomto demu
              </Link>
              {account ? (
                <>
                  {account.company ? (
                    <Link href="/profil">{account.company.name}</Link>
                  ) : (
                    account.user.name && <span>{account.user.name}</span>
                  )}
                  <SignOutButton />
                </>
              ) : (
                <Link href="/auth/sign-in">Přihlásit</Link>
              )}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-4 pb-16">{children}</main>
        <FeedbackWidget />
      </body>
    </html>
  );
}
