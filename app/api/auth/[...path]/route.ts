import { isEmailAllowed } from "@/lib/allowed-emails";
import { auth } from "@/lib/auth";
import { demoAccountByEmail, resolveDemoLogin } from "@/lib/demo-account";
import { demoVerifiedSql } from "@/lib/demo-accounts.mjs";
import { db } from "@/lib/db";
import { sql } from "drizzle-orm";

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  const { path } = await context.params;
  const route = path.join("/");
  // Registrace jen pro e-maily z env ALLOWED_EMAILS; přihlášení existujících účtů beze změny.
  if (route.endsWith("sign-up/email")) {
    const body = await request.clone().json().catch(() => ({}));
    if (!isEmailAllowed(String(body.email ?? ""), process.env.ALLOWED_EMAILS)) {
      return Response.json({ message: "Registrace je jen pro pozvané" }, { status: 403 });
    }
  }
  if (route.endsWith("sign-in/email")) return signIn(request, context, path);
  return auth().handler().POST(request, context);
}

/**
 * Přihlášení demo jménem (`dopravce.novak`…, skryté aliasy `demo1`… a `demo`) a heslem `demo` přepíše na demo účet (heslo z env DEMO_PASSWORD).
 * Pojistka k zakládání při buildu (scripts/demo-accounts.mjs): když demo účet v Neon Auth chybí, rovnou ho
 * založí (registrace s přihlášením); kdyby Neon Auth vyžadoval ověření e-mailu, označí ho jako ověřený.
 */
async function signIn(request: Request, context: Context, path: string[]) {
  const body = await request.clone().json().catch(() => null);
  if (!body) return auth().handler().POST(request, context);
  const email = String(body.email ?? "");
  const resolved = resolveDemoLogin(email, String(body.password ?? ""), process.env.DEMO_PASSWORD);
  if (resolved.email === email) return auth().handler().POST(request, context);

  const account = demoAccountByEmail(resolved.email);
  const send = (route: "sign-in" | "sign-up") => {
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    const extra = route === "sign-up" ? { name: account?.name ?? "Demo" } : {};
    const demoRequest = new Request(request.url.replace(/sign-in\/email/, `${route}/email`), {
      method: "POST",
      headers,
      body: JSON.stringify({ ...body, ...resolved, ...extra }),
    });
    return auth()
      .handler()
      .POST(demoRequest, { params: Promise.resolve({ path: [...path.slice(0, -2), route, "email"] }) });
  };

  const response = await send("sign-in");
  if (response.ok) return response;
  if (response.status === 401) {
    const created = await send("sign-up");
    await markDemoVerified();
    if (created.ok && created.headers.has("set-cookie")) return created;
  } else if (response.status === 403) {
    await markDemoVerified(); // účet existuje, ale čeká na ověření e-mailu
  } else {
    return response;
  }
  return send("sign-in");
}

async function markDemoVerified() {
  try {
    await db().execute(sql.raw(demoVerifiedSql()));
  } catch (error) {
    console.error("demo účty: označení e-mailu jako ověřeného selhalo", error);
  }
}
