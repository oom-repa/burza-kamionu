import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { currentAccount } from "@/lib/access";
import { db } from "@/lib/db";
import { feedback, routeRequests } from "@/lib/schema";
import { GITHUB_TIMEOUT_MS } from "@/lib/feedback-limit";

// Zpětná vazba: uloží se do tabulky feedback a zároveň (je-li token) jako issue do soukromého repa zpětné vazby.
// Token smí jen zakládat issues v tom jednom repu a nikdy neopustí server.

export const APP_NAME = "burza-kamionu";
export const REF_COOKIE = "od";

export const KIND_LABEL = {
  bug: "Chyba",
  idea: "Nápad",
  impression: "Dojem",
  answer: "Odpověď na otázku",
  route_request: "Poptávka po trase",
} as const;
export type FeedbackKind = keyof typeof KIND_LABEL;

const ROLE_LABEL: Record<string, string> = { admin: "admin", shipper: "odesílatel", carrier: "dopravce" };

/** Kontext, který posílá prohlížeč (nikdy obsah, který uživatel do appky vložil). */
export type ClientContext = { pageUrl?: string; userAgent?: string; viewport?: string; lastError?: string };

export type RouteInput = {
  fromCity: string;
  fromRadius?: number | null;
  toCity: string;
  toRadius?: number | null;
  date?: string | null;
  trailerType?: string | null;
};

export type FeedbackInput = {
  kind: FeedbackKind;
  message: string;
  question?: string;
  thumbsUp?: boolean | null;
  who?: string;
  route?: RouteInput;
} & ClientContext;

const cut = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function saveFeedback(input: FeedbackInput) {
  const [account, jar] = await Promise.all([currentAccount(), cookies()]);
  const role = account?.profile?.role ?? null;
  const row = {
    kind: input.kind,
    message: cut(input.message, 5000),
    question: cut(input.question, 300) || null,
    thumbsUp: typeof input.thumbsUp === "boolean" ? input.thumbsUp : null,
    who: cut(input.who, 200) || null,
    ref: cut(jar.get(REF_COOKIE)?.value, 100) || null,
    pageUrl: cut(input.pageUrl, 1000) || null,
    appVersion: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? process.env.APP_VERSION ?? "dev",
    userId: account?.user.id ?? null,
    userEmail: account?.user.email ?? null,
    role,
    userAgent: cut(input.userAgent, 500) || null,
    viewport: cut(input.viewport, 50) || null,
    lastError: cut(input.lastError, 2000) || null,
  };

  if (input.route && account) {
    const r = input.route;
    await db()
      .insert(routeRequests)
      .values({
        userId: account.user.id,
        companyId: account.company?.id ?? null,
        role,
        fromCity: cut(r.fromCity, 100),
        fromRadius: Number(r.fromRadius) || null,
        toCity: cut(r.toCity, 100),
        toRadius: Number(r.toRadius) || null,
        date: r.date || null,
        trailerType: cut(r.trailerType, 50) || null,
        note: row.message,
      });
  }

  const [saved] = await db().insert(feedback).values(row).returning({ id: feedback.id });
  const issueUrl = await createIssue(row, input.route).catch((error) => {
    console.error("Zpětná vazba: issue se nepodařilo založit", error);
    return null;
  });
  if (issueUrl) await db().update(feedback).set({ githubIssueUrl: issueUrl }).where(eq(feedback.id, saved.id));
  return saved.id;
}

async function createIssue(row: Omit<typeof feedback.$inferInsert, "kind"> & { kind: FeedbackKind }, route?: RouteInput) {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return null;
  const repo = process.env.FEEDBACK_GITHUB_REPO || "oom-repa/zpetna-vazba";

  const kind = KIND_LABEL[row.kind];
  const thumbs = row.thumbsUp == null ? "" : row.thumbsUp ? "👍 " : "👎 ";
  const summary = (row.message || row.question || "").replace(/\s+/g, " ").slice(0, 70);
  const role = row.role ? ROLE_LABEL[row.role] ?? row.role : "nepřihlášený";
  const routeText = route
    ? `${route.fromCity || "?"}${route.fromRadius ? ` (+${route.fromRadius} km)` : ""} → ${route.toCity || "?"}${route.toRadius ? ` (+${route.toRadius} km)` : ""}, ${route.date || "bez data"}${route.trailerType ? `, návěs ${route.trailerType}` : ""}`
    : null;

  const meta: [string, string | null | undefined][] = [
    ["Typ", kind],
    ["Otázka", row.question],
    ["Hodnocení", row.thumbsUp == null ? null : row.thumbsUp ? "👍" : "👎"],
    ["Trasa", routeText],
    ["Role", role],
    ["Účet", row.userEmail],
    ["Kdo jste", row.who],
    ["Odkaz (?od=)", row.ref],
    ["Stránka", row.pageUrl],
    ["Verze", row.appVersion],
    ["Prohlížeč", row.userAgent],
    ["Okno", row.viewport],
  ];
  const body = [
    row.message ? row.message : "_(bez textu)_",
    "",
    "| | |",
    "|---|---|",
    ...meta.filter(([, v]) => v).map(([k, v]) => `| ${k} | ${String(v).replace(/\|/g, "\\|").replace(/\n/g, " ")} |`),
    ...(row.lastError ? ["", "Poslední chyba z konzole:", "```", row.lastError, "```"] : []),
  ].join("\n");

  const post = (labels: string[]) =>
    fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": APP_NAME,
      },
      body: JSON.stringify({ title: `[${APP_NAME}] ${thumbs}${kind} (${role}): ${summary}`, body, labels }),
    });
  let res = await post([APP_NAME]);
  // Štítek může chybět a token ho nemusí smět založit – pak issue bez štítku (appka je i v názvu).
  if (res.status === 422 || res.status === 403) res = await post([]);
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${await res.text()}`);
  return ((await res.json()) as { html_url: string }).html_url;
}
