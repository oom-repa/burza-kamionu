import type { Role } from "./schema.ts";
import { DEMO_ACCOUNTS as ACCOUNTS, DEMO_ALIAS_LOGIN, DEMO_ALIAS_ROLE } from "./demo-accounts.mjs";

/**
 * Demo účty pro zájemce, jeden pro každou roli: `demo1` dopravce, `demo2` odesílatel, `demo3` provozovatel,
 * heslo vždy `demo`. Původní `demo` je alias pro provozovatele.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth) před přihlášením
 * přeloží demo jméno a `demo` na technický e-mail účtu a společné heslo z env `DEMO_PASSWORD`.
 * Účty zakládá build (scripts/demo-accounts.mjs) a pojistkou i první přihlášení (app/api/auth).
 * Role demo účtů je pevná (lib/demo-data.ts ji nastaví, app/actions.ts ji nedovolí změnit).
 */
export const DEMO_PASSWORD_INPUT = "demo";

export const DEMO_ACCOUNTS = ACCOUNTS satisfies readonly { login: string; email: string; role: Role; label: string; description: string }[];

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

/** Původní sdílené jméno `demo` → účet provozovatele. */
export const DEMO_LOGIN = DEMO_ALIAS_LOGIN;
export const DEMO_EMAIL = DEMO_ACCOUNTS.find((a) => a.role === DEMO_ALIAS_ROLE)!.email;

/** Demo účet podle e-mailu, nebo null. */
export function demoAccountByEmail(email: string | null | undefined): DemoAccount | null {
  const address = (email ?? "").trim().toLowerCase();
  return DEMO_ACCOUNTS.find((account) => account.email === address) ?? null;
}

/** Demo účet podle přihlašovacího jména (`demo1`…, i alias `demo`), nebo null. */
export function demoAccountByLogin(login: string): DemoAccount | null {
  const name = login.trim().toLowerCase();
  if (name === DEMO_LOGIN) return demoAccountByEmail(DEMO_EMAIL);
  return DEMO_ACCOUNTS.find((account) => account.login === name) ?? null;
}

/** Demo jméno + `demo` → e-mail demo účtu a `demoPassword`; jinak (i bez `demoPassword`) beze změny. */
export function resolveDemoLogin(
  email: string,
  password: string,
  demoPassword: string | undefined,
): { email: string; password: string } {
  const account = demoAccountByLogin(email);
  if (demoPassword && account && password === DEMO_PASSWORD_INPUT) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}
