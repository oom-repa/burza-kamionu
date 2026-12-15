import { readFile } from "node:fs/promises";
import path from "node:path";
import { DEMO_ACCOUNTS } from "./demo-accounts.mjs";
import { isResettableOwner } from "./demo-guard.ts";

// „Přegenerovat demo data“: v jedné transakci smaže ukázková data (firmy seedu a demo účtů) a zbytky
// automatických testů (lib/demo-guard.ts) včetně všeho, co na ně navazuje, a znovu nahraje seed.sql
// (termíny relativně k dnešku). Data skutečných účtů a zpětná vazba zůstávají.
// Firmy a ukázková data demo účtů pak doplní lib/demo-data.ts (volá app/actions.ts hned po přegenerování).

type Client = { query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

/** Text seed.sql (do serverového balíčku ho přidává outputFileTracingIncludes v next.config.ts, v Dockeru leží v /app). */
export function readSeedSql() {
  return readFile(path.join(process.cwd(), "seed.sql"), "utf8");
}

/** Smaže demo data a nahraje seed; vrátí profily demo účtů, kterým je potřeba znovu doplnit firmu a data. */
export async function resetDemoRows(client: Client, seedSql: string) {
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('burza-kamionu-demo-reset'))");
    const owners = (await client.query(
      "SELECT c.id, c.user_id, p.email FROM companies c LEFT JOIN profiles p ON p.user_id = c.user_id",
    )).rows as { id: string; user_id: string; email: string | null }[];
    const profiles = (await client.query("SELECT user_id, email FROM profiles")).rows as { user_id: string; email: string }[];
    const companyIds = owners.filter((o) => isResettableOwner({ userId: o.user_id, email: o.email })).map((o) => o.id);
    const userIds = profiles.filter((p) => isResettableOwner({ userId: p.user_id, email: p.email })).map((p) => p.user_id);

    const demoLoads = "SELECT id FROM loads WHERE shipper_id = ANY($1::uuid[])";
    // Náklad skutečné firmy rezervovaný demo dopravcem se vrací na burzu.
    await client.query(
      `UPDATE loads SET status = 'open' WHERE status = 'reserved'
         AND id IN (SELECT load_id FROM interests WHERE status = 'accepted' AND carrier_id = ANY($1::uuid[]))`,
      [companyIds],
    );
    await client.query(
      `DELETE FROM reviews WHERE load_id IN (${demoLoads}) OR author_id = ANY($1::uuid[]) OR target_id = ANY($1::uuid[])`,
      [companyIds],
    );
    await client.query(`DELETE FROM interests WHERE load_id IN (${demoLoads}) OR carrier_id = ANY($1::uuid[])`, [companyIds]);
    await client.query("DELETE FROM trucks WHERE carrier_id = ANY($1::uuid[])", [companyIds]);
    await client.query("DELETE FROM loads WHERE shipper_id = ANY($1::uuid[])", [companyIds]);
    await client.query("DELETE FROM route_requests WHERE company_id = ANY($1::uuid[]) OR user_id = ANY($2::text[])", [
      companyIds,
      userIds,
    ]);
    await client.query("DELETE FROM companies WHERE id = ANY($1::uuid[])", [companyIds]);
    await client.query(seedSql);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  }

  const emails = DEMO_ACCOUNTS.map((a) => a.email);
  const accounts = (await client.query("SELECT user_id, email FROM profiles WHERE lower(email) = ANY($1::text[])", [emails]))
    .rows as { user_id: string; email: string }[];
  return accounts.map((p) => ({
    id: p.user_id,
    email: p.email,
    name: DEMO_ACCOUNTS.find((a) => a.email === p.email.toLowerCase())?.name ?? "",
  }));
}
