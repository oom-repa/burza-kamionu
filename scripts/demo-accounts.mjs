// Idempotentně založí demo účty (lib/demo-accounts.mjs) v Neon Auth a nastaví jim roli.
// Běží při buildu po migracích a seedu (npm run vercel-build); na Vercelu jen v produkčním buildu.
// Build nikdy neshodí: když se něco nepovede, vypíše varování a účet založí první přihlášení (app/api/auth).
//
// Cesta: registrační endpoint Neon Auth (Better Auth `sign-up/email`) – podporované API, heslo zahešuje
// Neon Auth sám, projde i blokujícím webhookem (demo e-maily jsou povolené). Do tabulek neon_auth se
// zapisuje jen příznak ověřeného e-mailu (kdyby bylo ověření povinné); role se ukládá do profiles.
import pg from "pg";
import { DEMO_ACCOUNTS, demoVerifiedSql } from "../lib/demo-accounts.mjs";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`demo-accounts: přeskočeno (VERCEL_ENV=${process.env.VERCEL_ENV})`);
  process.exit(0);
}

const password = process.env.DEMO_PASSWORD ?? "";
const baseUrl = (process.env.NEON_AUTH_BASE_URL ?? "").replace(/\/+$/, "");
if (!process.env.DATABASE_URL || !baseUrl || password.length < 8) {
  console.warn("demo-accounts: chybí DATABASE_URL, NEON_AUTH_BASE_URL nebo DEMO_PASSWORD (aspoň 8 znaků) – přeskočeno");
  process.exit(0);
}

// Origin z trusted domains Neon Auth (produkční adresa); lokálně localhost.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const origin = host ? `https://${host}` : "http://localhost:3000";

async function post(path, body) {
  const res = await fetch(`${baseUrl}/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, message: data?.message ?? data?.code ?? "" };
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL.replace("-pooler.", ".") });
try {
  await client.connect();
  const exists = async (email) =>
    (await client.query(`SELECT 1 FROM neon_auth."user" WHERE lower(email) = $1`, [email])).rowCount > 0;

  for (const account of DEMO_ACCOUNTS) {
    if (await exists(account.email)) {
      console.log(`demo-accounts: ${account.login} existuje`);
      continue;
    }
    const res = await post("sign-up/email", { email: account.email, password, name: `Demo ${account.label}` });
    console.log(
      res.ok || (await exists(account.email))
        ? `demo-accounts: ${account.login} založen`
        : `demo-accounts: VAROVÁNÍ ${account.login} nezaložen (HTTP ${res.status} ${res.message}) – založí ho první přihlášení`,
    );
  }

  await client.query(demoVerifiedSql());
  for (const account of DEMO_ACCOUNTS) {
    await client.query(
      `INSERT INTO profiles (user_id, role, email)
       SELECT id::text, $2, email FROM neon_auth."user" WHERE lower(email) = $1
       ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role`,
      [account.email, account.role],
    );
  }
  console.log("demo-accounts: hotovo");
} catch (error) {
  console.warn("demo-accounts: VAROVÁNÍ", error?.message ?? error, "– účty založí první přihlášení");
} finally {
  await client.end().catch(() => {});
}
