import type { Role } from "./schema.ts";

/**
 * Demo účty pro zájemce, jeden pro každou roli (přihlášení jménem z `login` a heslem `demo`).
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth) před přihlášením
 * přeloží demo jméno a `demo` na e-mail demo účtu. Společné heslo účtů je jen v env `DEMO_PASSWORD`.
 * Role demo účtů je pevná (lib/demo-data.ts ji nastaví, app/actions.ts ji nedovolí změnit).
 */
export const DEMO_PASSWORD_INPUT = "demo";

export const DEMO_ACCOUNTS = [
  { login: "demo-odesilatel", email: "demo-odesilatel@burza-kamionu-demo.cz", role: "shipper", label: "odesílatel", description: "vypisuje náklady a přijímá zájmy dopravců" },
  { login: "demo-dopravce", email: "demo-dopravce@burza-kamionu-demo.cz", role: "carrier", label: "dopravce", description: "hledá náklady, má volné kamiony a projevuje zájem" },
  { login: "demo", email: "demo@burza-kamionu-demo.cz", role: "admin", label: "provozovatel", description: "schvaluje firmy a vidí aktivitu burzy" },
] as const satisfies readonly { login: string; email: string; role: Role; label: string; description: string }[];

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

/** Původní sdílený demo účet (dnes provozovatel). */
export const DEMO_LOGIN = "demo";
export const DEMO_EMAIL = "demo@burza-kamionu-demo.cz";

/** Demo účet podle e-mailu, nebo null. */
export function demoAccountByEmail(email: string | null | undefined): DemoAccount | null {
  const address = (email ?? "").trim().toLowerCase();
  return DEMO_ACCOUNTS.find((account) => account.email === address) ?? null;
}

/** Demo jméno + `demo` → e-mail demo účtu a `demoPassword`; jinak (i bez `demoPassword`) beze změny. */
export function resolveDemoLogin(
  email: string,
  password: string,
  demoPassword: string | undefined,
): { email: string; password: string } {
  const login = email.trim().toLowerCase();
  const account = DEMO_ACCOUNTS.find((a) => a.login === login);
  if (demoPassword && account && password === DEMO_PASSWORD_INPUT) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}
