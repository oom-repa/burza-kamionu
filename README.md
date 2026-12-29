# Burza kamionů (burza-kamionu)

**Běží na:** https://burza-kamionu.vercel.app

Load board (MVP): odesílatelé vypisují náklady, dopravci volné kamiony a zpáteční trasy. Burza je páruje podle trasy (rádius km), termínu a návěsu, ukazuje orientační Kč/km a „návrhy“ nákladů po trase kamionu. Po přijetí zájmu se oběma stranám odkryjí kontakty; smlouva, přeprava i platba běží mimo systém.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo). Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Kamiony často jezdí jedním směrem naložené a zpět prázdné.

### Pro koho
Odesílatelé nákladů a dopravci, hlavně dispečeři u počítače. Provozovatel schvaluje firmy.

### Co má appka dělat
- Firemní profily (název, IČO, kontakt, město; dopravce navíc vozový park). Provozovatel registrace schvaluje, neschválená firma jen prohlíží.
- Nabídka nákladu: odkud a kam, datum nakládky s tolerancí, zboží, váha, ložné metry nebo palety, typ návěsu, ADR, cena nebo dohodou, stav (otevřená, rezervovaná, domluvená, expirovaná).
- Volný kamion: odkud, kam jede, datum, typ návěsu, volná kapacita.
- Hledání a párování je jádro: dopravce filtruje náklady podle místa s okruhem v kilometrech (tabulka měst se souřadnicemi), směru, data, návěsu a ceny; řazení podle data a ceny za kilometr. Odesílatel stejně prohlíží volné kamiony.
- Návrhy: k volnému kamionu systém nabídne náklady začínající blízko trasy ve shodném termínu.
- Zájem a domluva: dopravce projeví zájem se zprávou nebo protinabídkou, odesílatel přijme, oběma se odkryjí kontakty a náklad je rezervovaný. Po převozu se označí hotovo.
- Kontakty až po přijetí zájmu; náklad má nejvýš jednu aktivní rezervaci; nabídky po datu nakládky samy expirují.
- Cena za kilometr se počítá ze vzdušné vzdálenosti krát 1,3 a uvádí se jako orientační.
- Důvěra: počet dokončených přeprav na profilu, hodnocení palcem a komentářem.
- Provozovatel: schvalování firem, přehled aktivity, zrušení rezervace při sporu.
- Vzhled hustý, tabulkový, s rychlými filtry.

### Co záměrně není v rozsahu
- Platby a faktury, sledování polohy, přepravní doklady, mapové služby, aukce v reálném čase, napojení na jiné burzy, AI.

### Hotovo, když
1. Odesílatel vypíše náklad Praha–Mnichov; dopravce ho najde filtrem s okruhem a vidí cenu za kilometr.
2. Dopravce projeví zájem s protinabídkou, odesílatel přijme, kontakty se odkryjí.
3. Návrhy k volnému kamionu ukazují náklady po trase ve shodném termínu.
4. Po dokončení se počítá historie a hodnocení; stará nabídka expiruje.

### Kde je potenciál a co má prototyp ověřit
- Bolest je skutečná, ale řeší se dvacet let: burzy nákladů jsou vyspělý obor se silnými hráči (TIMOCOM, Trans.eu) a statisíci nabídek denně.
- Zavedený model je měsíční paušál za uživatele bez provize z přepravy.
- Vítěz bere síťový efekt; bez kritické hustoty nabídek je burza bezcenná.
- Ověřit: dává párování podle trasy použitelné výsledky?

### Rizika a hranice
- Kapitálově náročné a pomalé získávání obou stran, tenké marže.
- Smlouva, přeprava a platba běží mimo appku.
- Nápad je v archivu, zaznamenaný pro úplnost.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Demo

Stejný text ukazuje appka na stránce **O tomto demu** (`/o-demu`, odkaz z přihlašovací stránky i z hlavičky po přihlášení; `app/o-demu/page.tsx` – při změně upravit obojí).

Burza kamionů páruje náklady odesílatelů s volnými kamiony dopravců, aby kamiony nejezdily zpátky prázdné. Odesílatel vypíše náklad, dopravce ho najde podle trasy s okruhem v kilometrech a termínu a projeví zájem. Po přijetí zájmu se oběma odkryjí kontakty; smlouva, přeprava i platba běží mimo aplikaci.

**Role:** odesílatel (vypisuje náklady, přijímá zájmy, prohlíží volné kamiony), dopravce (hledá náklady, vypisuje volné kamiony, projevuje zájem), provozovatel (schvaluje firmy, vidí aktivitu, řeší spory). Na přihlašovací stránce stačí kliknout na „Vyzkoušet jako …“, heslo všech demo účtů je `demo`.

**Co skutečně funguje**
- Přihlášení a registrace firmy (registrace jen pro pozvané e-maily), role odesílatel / dopravce / provozovatel.
- Vypsání nákladu (trasa, termín s tolerancí, zboží, váha, ložné metry, palety, návěs, ADR, cena nebo dohodou).
- Burza nákladů: filtr podle místa nakládky a vykládky s okruhem v kilometrech, data, návěsu a ceny, řazení podle data nebo Kč/km.
- Volné kamiony dopravce a k nim návrhy nákladů po trase ve shodném termínu.
- Zájem dopravce se zprávou a protinabídkou, přijetí odesílatelem – náklad se zarezervuje a oběma se odkryjí kontakty.
- Označení „hotovo“ po převozu, hodnocení palcem a komentářem, počet dokončených přeprav na profilu firmy.
- Administrace: schvalování firem, přehled aktivity, zrušení rezervace při sporu, přegenerování demo dat.
- Staré nabídky po datu nakládky samy expirují. Tlačítko Zpětná vazba vpravo dole ukládá připomínky.

**Co je simulované nebo chybí**
- Všechny firmy, kontakty, náklady a kamiony jsou vymyšlené. Telefony a e-maily nikam nevedou.
- Vzdálenost je vzdušnou čarou × 1,3 z tabulky asi 220 měst, cena za kilometr je jen orientační. Žádné mapy ani plánovač tras.
- Firmy se neověřují v žádném rejstříku – schválení je jen kliknutí provozovatele.
- Nikomu se neposílají e-maily ani upozornění; nový zájem uvidí odesílatel až po načtení stránky.
- Demo účty po přihlášení automaticky dostanou ukázkovou firmu a data, ať je hned co zkoušet.
- Demo provozovatel smí měnit jen ukázková data, skutečné účty jen čte.
- Mimo rozsah: smlouvy, přepravní doklady, platby a faktury, sledování polohy, napojení na jiné burzy.

**Ukázka za pět minut**
1. Přihlaste se jako odesílatelka Eva Svobodová a vypište náklad, např. Praha → Mnichov.
2. Odhlaste se a přihlaste jako dopravce Jan Novák. Na Burze nákladů vyplňte Odkud „Praha“ (rádius 50 km) a Kam / směr „Mnichov“ a klikněte Hledat – uvidíte náklad i orientační Kč/km.
3. Otevřete náklad, v části „Mám zájem“ napište zprávu a protinabídku a odešlete. V „Moje kamiony a návrhy“ ukažte náklady po trase volného kamionu.
4. Znovu jako odesílatelka otevřete náklad v „Moje náklady“ a zájem přijměte – odkryjí se kontakty obou stran. Pak klikněte „Přeprava proběhla – označit domluveno/hotovo“ a ohodnoťte dopravce.
5. Jako provozovatel ukažte schvalování firem a přehled aktivity. Na konci tlačítkem „Přegenerovat demo data“ vraťte demo do výchozího stavu.

**Výchozí stav dema:** tlačítko „Přegenerovat demo data“ (v administraci a na `/o-demu`, jen pro provozovatele, i demo) po potvrzení v jedné transakci smaže data fiktivních firem ze seedu, firem demo účtů a účtů z automatických testů (`*@burza-kamionu-demo.cz`, viz `e2e/`) včetně navázaných zájmů, hodnocení a poptávek po trase, nahraje znovu `seed.sql` (termíny relativně k dnešku) a demo účtům pro všechny role hned doplní firmu a ukázková data (`lib/demo-reset.ts`, `app/actions.ts` → `resetDemo`). Data skutečných účtů a zpětná vazba zůstávají. Unit testy (`npm test`) databázi nepoužívají.

## Role a stránky

- **Odesílatel** (`/naklady`, `/naklady/novy`, `/kamiony`): vypsání nákladu, zájmy dopravců (přijmout / odmítnout), „hotovo“ po převozu, hodnocení; prohlížení volných kamionů.
- **Dopravce** (`/burza`, `/moje-kamiony`, `/zajmy`): filtr nákladů (odkud + rádius, kam + rádius, datum, návěs, min. cena; řazení podle data nebo Kč/km), „Mám zájem“ se zprávou a protinabídkou, volné kamiony s návrhy nákladů po trase, historie zájmů.
- **Admin** (`/admin`): schvalování firem (neschválená firma jen prohlíží), přehled aktivity, zrušení rezervace při sporu.
- `/naklad/[id]` detail nákladu, `/firma/[id]` profil firmy (dokončené přepravy, palce, komentáře).

Po registraci si uživatel na `/profil` zvolí odesílatel / dopravce a vyplní firmu. Admina nastaví `npm run db:make-admin -- <email>` (uživatel se nejdřív zaregistruje).

## Zpětná vazba

- Tlačítko **Zpětná vazba** vpravo dole na každé stránce (i bez přihlášení): typ Chyba / Nápad / Dojem, text s diktováním (Web Speech API), nepovinné „Kdo jste“ (demo účet je sdílený). Automaticky se přiloží adresa stránky, verze (commit), účet a role, prohlížeč, velikost okna a poslední chyba z konzole.
- Otázky ve správnou chvíli (palec + nepovinná věta, nejvýš jednou za návštěvu, jdou zavřít): odesílatel po vypsání nákladu „Co ve formuláři chybí?“, po přijetí zájmu „Domluvili byste to takhle i naostro?“.
- Prázdný výsledek na `/burza` → „Jakou trasu a termín hledáte?“ a uložení jako **poptávka po trase** (tabulka `route_requests`, seznam pod burzou a v administraci).
- Odkaz pro konkrétního člověka: `?od=jmeno` se uloží do cookie a přidá ke všemu, co pošle. Proto filtr burzy používá parametr `odkud`, ne `od`.
- Ukládá se do tabulky `feedback` (`migrations/003_feedback.sql`) a s env `FEEDBACK_GITHUB_TOKEN` zároveň jako issue do soukromého repa `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `burza-kamionu`. Token zná jen server (`lib/feedback.ts`, `app/api/feedback`).

## Struktura

- `lib/freight.ts` – čistá logika: číselníky, vzdálenost (haversine × 1,3), Kč/km, filtry, návrhy po trase (testy v `tests/`)
- `app/actions.ts` – všechny zápisy (server actions); oprávnění podle role a vlastníka se kontrolují tady (`lib/access.ts`) – „RLS“ ze zadání vynucená na serveru
- `lib/queries.ts` – čtení, expirace starých nabídek (při načtení výpisů), statistiky důvěry
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); `002_cities.sql` – číselník ~220 měst se souřadnicemi
- `seed.sql` – fiktivní demo data (3 odesílatelé, 3 dopravci, 12 nákladů, 5 kamionů, termíny relativně k dnešku); nahrává se automaticky při buildu
- `lib/demo-accounts.mjs` + `scripts/demo-accounts.mjs` – demo účty pro každou roli a jejich automatické založení při buildu
- `lib/demo-reset.ts` – „Přegenerovat demo data“ (smazání ukázkových dat a zbytků testů, nový seed)
- `lib/demo-data.ts` – po přihlášení doplní chybějící roli (odesílatel) a fiktivní schválenou firmu, odesílateli 2 vlastní náklady (jeden se zájmem dopravce), dopravci 2 kamiony; demo účtům srovná pevnou roli a přidá data navíc (viz Nasazení)
- Přijetí zájmu je atomické: `UPDATE loads … WHERE status = 'open'` + unikátní index na přijatý zájem (max. 1 rezervace)

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:seed && npm run db:demo-accounts
npm run dev
npm test && npm run lint && npm run build
```

Docker: `docker build -t burza-kamionu . && docker run -p 3000:3000 --env-file .env.local burza-kamionu` (při startu proběhnou migrace, seed a založení demo účtů).

## Ověření na živé adrese

`e2e/e2e.mjs` (Playwright, spouští se mimo repo s `npm i playwright`): `BASE=… RUN=… PW=… DEMO=… ADMIN=… node e2e.mjs register`, pak admin přes `db:make-admin` a `node e2e.mjs flow` (náklad Praha→Mnichov, filtr s rádiem a Kč/km, návrhy, zájem s protinabídkou, přijetí a kontakty, hotovo, hodnocení). `e2e/cancel.mjs` – admin zruší rezervaci. Hesla jen v proměnných prostředí. Testy zakládají účty `*@burza-kamionu-demo.cz`; jejich data po sobě uklidí tlačítko „Přegenerovat demo data“.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

Registrace jen pro pozvané: e-maily nebo domény (`@firma.cz`) z env `ALLOWED_EMAILS` (čárkami, typ *plain*; prázdné = nikdo, přihlášení existujících účtů funguje dál). Kontrolu v `app/api/auth` jde obejít přímým voláním Neon Auth, proto ji skutečně vynucuje blokující webhook Neon Auth `user.before_create` na `https://<adresa appky>/api/neon-auth-webhook` (*Settings → Better Auth → Webhooks*).

Demo pro zájemce – personalizovaný účet pro každou roli (`lib/demo-accounts.mjs`), heslo pro všechny `demo`; na přihlašovací stránce jsou jako tlačítka „Vyzkoušet jako …“ (např. „Dopravce Jan Novák – dopravce.novak“):

| Přihlašovací jméno | Role | Jméno v appce | Data po přihlášení |
|---|---|---|---|
| `dopravce.novak` | dopravce | Jan Novák, Novák Trans s.r.o. | schválená firma, 2 volné kamiony, zájem o 2 náklady ze seedu |
| `odesilatel.svoboda` | odesílatel | Eva Svobodová, Svoboda Stavebniny s.r.o. | schválená firma, 3 vypsané náklady, na jeden zájem dopravce s protinabídkou |
| `provozovatel` | provozovatel (admin) | Provozovatel burzy | administrace; měnit smí jen ukázková data (firmy demo účtů a seedu), skutečné účty jen čte (`lib/demo-guard.ts`) |

Skryté aliasy (na stránce se neukazují): `demo` / `demo` → provozovatel, `demo1` → `dopravce.novak`, `demo2` → `odesilatel.svoboda`, `demo3` → `provozovatel`. Původní účty `demoN` v databázi zůstávají a dál se berou jako demo účty (pevná role, ukázková data), přihlášení ale vede na nové účty.

Jak to funguje – nic se nedělá ručně:
- **Přihlášení:** server (`app/api/auth`) přeloží demo jméno na skrytý technický e-mail `<jméno>@burza-kamionu-demo.invalid` (uživatel ho nevidí ani nezadává) a heslo `demo` na společné heslo z env `DEMO_PASSWORD` (ve Vercelu typ sensitive, dostupné při buildu i za běhu).
- **Založení účtů při buildu:** `npm run vercel-build` po migracích nahraje idempotentní `seed.sql` a spustí `scripts/demo-accounts.mjs`. Ten chybějící demo účty založí přes registrační endpoint Neon Auth (`<NEON_AUTH_BASE_URL>/sign-up/email`, Origin = produkční adresa z trusted domains; heslo zahešuje Neon Auth), označí jejich e-mail jako ověřený (kdyby Neon Auth ověření vyžadoval) a v `profiles` nastaví jejich roli. Existující účty nechá být. Build nikdy neshodí, jen vypíše varování. Na Vercelu běží jen v produkčním buildu (jako migrace).
- **Pojistka při prvním přihlášení:** když demo účet v Neon Auth chybí (např. build ho nezaložil), přihlášení ho rovnou založí a přihlásí; když čeká na ověření e-mailu, označí ho jako ověřený.
- **Role a data:** role demo účtů je napevno v kódu (build ji zapíše do `profiles`, `lib/demo-data.ts` ji při každém načtení srovná, změnit ji nejde); personalizovanou firmu (název, kontaktní osoba) a ukázková data účtu doplní `lib/demo-data.ts` při prvním načtení. Demo e-maily projdou kontrolou `ALLOWED_EMAILS` i webhookem.
- Ručně jde totéž spustit `npm run db:seed && npm run db:demo-accounts` (s proměnnými z `.env.local`).
