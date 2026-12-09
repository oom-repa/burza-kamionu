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
