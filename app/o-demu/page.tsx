import type { Metadata } from "next";
import Link from "next/link";
import { ResetDemoButton } from "@/components/reset-demo-button";
import { currentAccount } from "@/lib/access";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_INPUT } from "@/lib/demo-account";

export const metadata: Metadata = { title: "O tomto demu – Burza kamionů" };

// Stejný text je v README (sekce „Demo“) – při změně upravit obojí.
const WORKS = [
  "Přihlášení a registrace firmy (registrace jen pro pozvané e-maily), role odesílatel / dopravce / provozovatel.",
  "Vypsání nákladu (trasa, termín s tolerancí, zboží, váha, ložné metry, palety, návěs, ADR, cena nebo dohodou).",
  "Burza nákladů: filtr podle místa nakládky a vykládky s okruhem v kilometrech, data, návěsu a ceny, řazení podle data nebo Kč/km.",
  "Volné kamiony dopravce a k nim návrhy nákladů po trase ve shodném termínu.",
  "Zájem dopravce se zprávou a protinabídkou, přijetí odesílatelem – náklad se zarezervuje a oběma se odkryjí kontakty.",
  "Označení „hotovo“ po převozu, hodnocení palcem a komentářem, počet dokončených přeprav na profilu firmy.",
  "Administrace: schvalování firem, přehled aktivity, zrušení rezervace při sporu, přegenerování demo dat.",
  "Staré nabídky po datu nakládky samy expirují. Tlačítko Zpětná vazba vpravo dole ukládá připomínky.",
];

const SIMULATED = [
  "Všechny firmy, kontakty, náklady a kamiony jsou vymyšlené. Telefony a e-maily nikam nevedou.",
  "Vzdálenost je vzdušnou čarou × 1,3 z tabulky asi 220 měst, cena za kilometr je jen orientační. Žádné mapy ani plánovač tras.",
  "Firmy se neověřují v žádném rejstříku – schválení je jen kliknutí provozovatele.",
  "Nikomu se neposílají e-maily ani upozornění; nový zájem uvidí odesílatel až po načtení stránky.",
  "Demo účty po přihlášení automaticky dostanou ukázkovou firmu a data, ať je hned co zkoušet.",
  "Demo provozovatel smí měnit jen ukázková data, skutečné účty jen čte.",
  "Mimo rozsah: smlouvy, přepravní doklady, platby a faktury, sledování polohy, napojení na jiné burzy.",
];

const STEPS = [
  "Přihlaste se jako odesílatelka Eva Svobodová a vypište náklad, např. Praha → Mnichov.",
  "Odhlaste se a přihlaste jako dopravce Jan Novák. Na Burze nákladů vyplňte Odkud „Praha“ (rádius 50 km) a Kam / směr „Mnichov“ a klikněte Hledat – uvidíte náklad i orientační Kč/km.",
  "Otevřete náklad, v části „Mám zájem“ napište zprávu a protinabídku a odešlete. V „Moje kamiony a návrhy“ ukažte náklady po trase volného kamionu.",
  "Znovu jako odesílatelka otevřete náklad v „Moje náklady“ a zájem přijměte – odkryjí se kontakty obou stran. Pak klikněte „Přeprava proběhla – označit domluveno/hotovo“ a ohodnoťte dopravce.",
  "Jako provozovatel ukažte schvalování firem a přehled aktivity. Na konci tlačítkem „Přegenerovat demo data“ vraťte demo do výchozího stavu.",
];

/** Popis dema pro člověka, který ho nestavěl: co funguje, co je simulované a jak ho za pět minut předvést. */
export default async function AboutDemoPage({ searchParams }: { searchParams: Promise<{ pregenerovano?: string }> }) {
  const account = await currentAccount();
  const isAdmin = account?.profile?.role === "admin";
  const { pregenerovano } = await searchParams;

  return (
    <div className="max-w-3xl">
      <h1 className="h1">O tomto demu</h1>
      <p className="mb-3">
        Burza kamionů páruje náklady odesílatelů s volnými kamiony dopravců, aby kamiony nejezdily zpátky prázdné.
        Odesílatel vypíše náklad, dopravce ho najde podle trasy s okruhem v kilometrech a termínu a projeví zájem.
        Po přijetí zájmu se oběma odkryjí kontakty; smlouva, přeprava i platba běží mimo aplikaci.
      </p>

      <h2 className="h2">Role</h2>
      <ul className="mb-3 list-disc pl-5 text-sm">
        <li>
          <strong>Odesílatel</strong> – vypisuje náklady, přijímá nebo odmítá zájmy dopravců, prohlíží volné kamiony.
        </li>
        <li>
          <strong>Dopravce</strong> – hledá náklady na burze, vypisuje volné kamiony a projevuje zájem.
        </li>
        <li>
          <strong>Provozovatel</strong> – schvaluje firmy, vidí aktivitu burzy a řeší spory.
        </li>
      </ul>
      <p className="mb-3 text-sm">
        Na přihlašovací stránce stačí kliknout na „Vyzkoušet jako …“, heslo všech demo účtů je{" "}
        <strong>{DEMO_PASSWORD_INPUT}</strong>:{" "}
        {DEMO_ACCOUNTS.map((a) => `${a.login} (${a.label})`).join(", ")}.
      </p>

      <h2 className="h2">Co skutečně funguje</h2>
      <ul className="mb-3 list-disc pl-5 text-sm">
        {WORKS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h2 className="h2">Co je simulované nebo chybí</h2>
      <ul className="mb-3 list-disc pl-5 text-sm">
        {SIMULATED.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h2 className="h2">Ukázka za pět minut</h2>
      <ol className="mb-4 list-decimal pl-5 text-sm">
        {STEPS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>

      <h2 className="h2">Výchozí stav dema</h2>
      <p className="mb-3 text-sm">
        Tlačítko „Přegenerovat demo data“ (v administraci a tady, jen pro provozovatele) smaže ukázkové firmy, náklady,
        kamiony, zájmy a hodnocení včetně zbytků po testování a nahraje výchozí sadu znovu – termíny vždy relativně
        k dnešku. Demo účty pro všechny role zůstanou a hned dostanou svá ukázková data.
      </p>
      {pregenerovano && <p className="mb-3 rounded bg-green-100 px-3 py-2 text-sm text-green-800">Demo data jsou přegenerovaná do výchozího stavu.</p>}
      {isAdmin ? (
        <div className="flex flex-wrap gap-3">
          <ResetDemoButton back="/o-demu" />
          <Link href="/admin" className="btn-primary px-4 py-2">
            Do administrace
          </Link>
        </div>
      ) : (
        !account && (
          <Link href="/auth/sign-in" className="btn-primary px-4 py-2">
            Vyzkoušet demo
          </Link>
        )
      )}
    </div>
  );
}
