// Demo účty pro zájemce, jeden pro každou roli: přihlášení `demo1`…`demo3`, heslo `demo`.
// Čisté JS bez závislostí, ať ho použije appka (lib/demo-account.ts) i build (scripts/demo-accounts.mjs).
// E-maily jsou jen technické (doména .invalid nikdy nedoručí poštu), uživatel je nevidí ani nezadává.

export const DEMO_ACCOUNTS = /** @type {const} */ ([
  { login: "demo1", email: "demo1@burza-kamionu-demo.invalid", role: "carrier", label: "dopravce", description: "hledá náklady, má volné kamiony a projevuje zájem" },
  { login: "demo2", email: "demo2@burza-kamionu-demo.invalid", role: "shipper", label: "odesílatel", description: "vypisuje náklady a přijímá zájmy dopravců" },
  { login: "demo3", email: "demo3@burza-kamionu-demo.invalid", role: "admin", label: "provozovatel", description: "schvaluje firmy a vidí aktivitu burzy" },
]);

/** Původní sdílené jméno `demo` – alias pro provozovatele (na přihlašovací stránce se už neukazuje). */
export const DEMO_ALIAS_LOGIN = "demo";
export const DEMO_ALIAS_ROLE = "admin";

/**
 * SQL, které demo účty v Neon Auth označí jako ověřené (kdyby Neon Auth vyžadoval ověření e-mailu).
 * Sloupec se hledá v information_schema, takže při jiném schématu nic nerozbije. E-maily jsou konstanty z kódu.
 */
export function demoVerifiedSql() {
  const emails = DEMO_ACCOUNTS.map((a) => `'${a.email}'`).join(", ");
  return `DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'neon_auth' AND table_name = 'user' AND column_name = 'emailVerified') THEN
    UPDATE neon_auth."user" SET "emailVerified" = true WHERE lower(email) IN (${emails}) AND "emailVerified" IS NOT TRUE;
  ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'neon_auth' AND table_name = 'user' AND column_name = 'email_verified') THEN
    UPDATE neon_auth."user" SET email_verified = true WHERE lower(email) IN (${emails}) AND email_verified IS NOT TRUE;
  END IF;
END $$;`;
}
