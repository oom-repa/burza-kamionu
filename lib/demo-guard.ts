import { demoAccountByEmail } from "./demo-account.ts";

/**
 * Demo provozovatel (`demo`) je veřejný přístup: číst smí vše, ale měnit jen ukázková data,
 * tj. firmy demo účtů a fiktivní firmy ze seedu (`user_id` začíná `seed-`).
 * `owners` = vlastníci firem, kterých se akce týká (user_id a e-mail z profiles).
 */
export function isDemoOwner(owner: { userId: string; email: string | null }): boolean {
  return owner.userId.startsWith("seed-") || demoAccountByEmail(owner.email) !== null;
}

export function demoAdminMayChange(owners: { userId: string; email: string | null }[]): boolean {
  return owners.every(isDemoOwner);
}

/** Doména účtů z automatických testů na živé adrese (e2e/e2e.mjs) – jejich data jsou testovací zbytky. */
export const TEST_EMAIL_DOMAIN = "@burza-kamionu-demo.cz";

/**
 * Data, která „Přegenerovat demo data“ smaže a nahraje znovu: ukázková data (seed a demo účty)
 * a zbytky automatických testů. Skutečné účty zůstávají.
 */
export function isResettableOwner(owner: { userId: string; email: string | null }): boolean {
  return isDemoOwner(owner) || (owner.email ?? "").trim().toLowerCase().endsWith(TEST_EMAIL_DOMAIN);
}
