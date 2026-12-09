// Demo účty pro zájemce, jeden pro každou roli: přihlašovací jméno = role (+ příjmení u firem), heslo `demo`.
// Čisté JS bez závislostí, ať ho použije appka (lib/demo-account.ts) i build (scripts/demo-accounts.mjs).
// E-maily jsou jen technické (doména .invalid nikdy nedoručí poštu), uživatel je nevidí ani nezadává.
// `aliases` = skrytá přihlašovací jména (původní `demo1`…`demo3` a `demo`), na přihlašovací stránce se neukazují.
// `legacyEmails` = technické e-maily původních účtů `demoN`; v databázi zůstávají a dál se berou jako demo účty
// (pevná role, demo provozovatel smí měnit jejich data), přihlášení už ale vede na nové účty.

export const DEMO_ACCOUNTS = /** @type {const} */ ([
  {
    login: "dopravce.novak",
    email: "dopravce.novak@burza-kamionu-demo.invalid",
    aliases: ["demo1"],
    legacyEmails: ["demo1@burza-kamionu-demo.invalid"],
    role: "carrier",
    label: "dopravce",
    name: "Jan Novák",
    title: "Dopravce Jan Novák",
    description: "hledá náklady, má volné kamiony a projevuje zájem",
    company: { name: "Novák Trans s.r.o.", ico: "99999901", phone: "+420 600 000 091", city: "Praha" },
  },
  {
    login: "odesilatel.svoboda",
    email: "odesilatel.svoboda@burza-kamionu-demo.invalid",
    aliases: ["demo2"],
    legacyEmails: ["demo2@burza-kamionu-demo.invalid"],
    role: "shipper",
    label: "odesílatel",
    name: "Eva Svobodová",
    title: "Odesílatelka Eva Svobodová",
    description: "vypisuje náklady a přijímá zájmy dopravců",
    company: { name: "Svoboda Stavebniny s.r.o.", ico: "99999902", phone: "+420 600 000 092", city: "Praha" },
  },
  {
    login: "provozovatel",
    email: "provozovatel@burza-kamionu-demo.invalid",
    aliases: ["demo3", "demo"],
    legacyEmails: ["demo3@burza-kamionu-demo.invalid"],
    role: "admin",
    label: "provozovatel",
    name: "Provozovatel burzy",
    title: "Provozovatel burzy",
    description: "schvaluje firmy a vidí aktivitu burzy",
    company: null,
  },
]);

/** Původní sdílené jméno `demo` – skrytý alias provozovatele. */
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
