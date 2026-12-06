# Burza kamionů (burza-kamionu)

Load board (MVP): odesílatelé vypisují náklady, dopravci volné kamiony a zpáteční trasy. Burza je páruje podle trasy (rádius km), termínu a návěsu, ukazuje orientační Kč/km a „návrhy“ nákladů po trase kamionu. Po přijetí zájmu se oběma stranám odkryjí kontakty; smlouva, přeprava i platba běží mimo systém. Zadání: https://trello.com/c/rfpFg53L

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo). Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

## Role a stránky

- **Odesílatel** (`/naklady`, `/naklady/novy`, `/kamiony`): vypsání nákladu, zájmy dopravců (přijmout / odmítnout), „hotovo“ po převozu, hodnocení; prohlížení volných kamionů.
- **Dopravce** (`/burza`, `/moje-kamiony`, `/zajmy`): filtr nákladů (odkud + rádius, kam + rádius, datum, návěs, min. cena; řazení podle data nebo Kč/km), „Mám zájem“ se zprávou a protinabídkou, volné kamiony s návrhy nákladů po trase, historie zájmů.
- **Admin** (`/admin`): schvalování firem (neschválená firma jen prohlíží), přehled aktivity, zrušení rezervace při sporu.
- `/naklad/[id]` detail nákladu, `/firma/[id]` profil firmy (dokončené přepravy, palce, komentáře).

Po registraci si uživatel na `/profil` zvolí odesílatel / dopravce a vyplní firmu. Admina nastaví `npm run db:make-admin -- <email>` (uživatel se nejdřív zaregistruje).

## Struktura

- `lib/freight.ts` – čistá logika: číselníky, vzdálenost (haversine × 1,3), Kč/km, filtry, návrhy po trase (testy v `tests/`)
- `app/actions.ts` – všechny zápisy (server actions); oprávnění podle role a vlastníka se kontrolují tady (`lib/access.ts`) – „RLS“ ze zadání vynucená na serveru
- `lib/queries.ts` – čtení, expirace starých nabídek (při načtení výpisů), statistiky důvěry
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); `002_cities.sql` – číselník ~220 měst se souřadnicemi
- `seed.sql` – fiktivní demo data (3 odesílatelé, 3 dopravci, 12 nákladů, 5 kamionů, termíny relativně k dnešku)
- `lib/demo-data.ts` – po přihlášení doplní chybějící roli (odesílatel) a fiktivní schválenou firmu, odesílateli 2 vlastní náklady (jeden se zájmem dopravce), dopravci 2 kamiony
- Přijetí zájmu je atomické: `UPDATE loads … WHERE status = 'open'` + unikátní index na přijatý zájem (max. 1 rezervace)

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:seed
npm run dev
npm test && npm run lint && npm run build
```

Docker: `docker build -t burza-kamionu . && docker run -p 3000:3000 --env-file .env.local burza-kamionu` (při startu proběhnou migrace).

## Ověření na živé adrese

`e2e/e2e.mjs` (Playwright, spouští se mimo repo s `npm i playwright`): `BASE=… RUN=… PW=… DEMO=… ADMIN=… node e2e.mjs register`, pak admin přes `db:make-admin` a `node e2e.mjs flow` (náklad Praha→Mnichov, filtr s rádiem a Kč/km, návrhy, zájem s protinabídkou, přijetí a kontakty, hotovo, hodnocení). `e2e/cancel.mjs` – admin zruší rezervaci. Hesla jen v proměnných prostředí.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

Registrace jen pro pozvané: e-maily nebo domény (`@firma.cz`) z env `ALLOWED_EMAILS` (čárkami, typ *plain*; prázdné = nikdo, přihlášení existujících účtů funguje dál). Kontrolu v `app/api/auth` jde obejít přímým voláním Neon Auth, proto ji skutečně vynucuje blokující webhook Neon Auth `user.before_create` na `https://<adresa appky>/api/neon-auth-webhook` (*Settings → Better Auth → Webhooks*).

Demo pro zájemce: přihlášení jménem `demo` a heslem `demo` server přeloží na demo účet `demo@burza-kamionu-demo.cz` (`lib/demo-account.ts`); jeho heslo je jen v env `DEMO_PASSWORD` (ve Vercelu typ sensitive).
