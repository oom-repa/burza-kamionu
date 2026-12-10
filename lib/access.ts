import { eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { currentUser, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { demoAccountByEmail } from "@/lib/demo-account";
import { demoAdminMayChange } from "@/lib/demo-guard";
import { companies, profiles } from "@/lib/schema";

// Oprávnění (v zadání „RLS“) se hlídají tady a v app/actions.ts:
// odesílatel spravuje jen své náklady, dopravce jen své kamiony a zájmy, admin vše.

export async function getProfile(userId: string) {
  const [profile] = await db().select().from(profiles).where(eq(profiles.userId, userId));
  return profile ?? null;
}

export async function getCompany(userId: string) {
  const [company] = await db().select().from(companies).where(eq(companies.userId, userId));
  return company ?? null;
}

/** Přihlášený uživatel s profilem a firmou (obojí může chybět – pak dokončí registraci na /profil). */
export async function currentAccount() {
  const user = await currentUser();
  if (!user) return null;
  const [profile, company] = await Promise.all([getProfile(user.id), getCompany(user.id)]);
  return { user, profile, company };
}

/** Firma přihlášeného uživatele daného typu; bez firmy → /profil. */
export async function requireCompany(type?: "shipper" | "carrier") {
  const user = await requireUser();
  const company = await getCompany(user.id);
  if (!company || (type && company.type !== type)) redirect("/profil");
  return company;
}

/** Totéž, ale firma musí být schválená adminem (zápisy na burzu). */
export async function requireVerified(type: "shipper" | "carrier") {
  const company = await requireCompany(type);
  if (!company.verified) throw new Error("Firma zatím není schválená");
  return company;
}

export async function isAdmin(userId: string) {
  return (await getProfile(userId))?.role === "admin";
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!(await isAdmin(user.id))) throw new Error("Jen pro admina");
  return user;
}

/** Admin smí měnit firmy `companyIds`; demo provozovatel jen ukázková data (lib/demo-guard.ts). */
export async function requireAdminFor(companyIds: string[]) {
  const user = await requireAdmin();
  if (!demoAccountByEmail(user.email)) return user;
  const owners = companyIds.length
    ? await db()
        .select({ userId: companies.userId, email: profiles.email })
        .from(companies)
        .leftJoin(profiles, eq(profiles.userId, companies.userId))
        .where(inArray(companies.id, companyIds))
    : [];
  if (!demoAdminMayChange(owners)) throw new Error("Demo provozovatel nemůže měnit skutečné účty a jejich data");
  return user;
}
