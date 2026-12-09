import { isEmailAllowed } from "@/lib/allowed-emails";
import { auth } from "@/lib/auth";
import { demoAccountByEmail, resolveDemoLogin } from "@/lib/demo-account";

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
 * Přihlášení demo jménem a heslem `demo` přepíše na demo účet (heslo z env DEMO_PASSWORD).
 * Když demo účet v Neon Auth ještě neexistuje, rovnou ho založí (registrace s přihlášením),
 * takže nové demo role fungují bez ruční registrace.
 */
async function signIn(request: Request, context: Context, path: string[]) {
  const body = await request.clone().json().catch(() => null);
  if (!body) return auth().handler().POST(request, context);
  const email = String(body.email ?? "");
  const resolved = resolveDemoLogin(email, String(body.password ?? ""), process.env.DEMO_PASSWORD);
  if (resolved.email === email) return auth().handler().POST(request, context);

  const demoRequest = (route: string, extra: object) => {
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    const url = request.url.replace(/sign-in\/email/, route);
    return new Request(url, { method: "POST", headers, body: JSON.stringify({ ...body, ...resolved, ...extra }) });
  };
  const response = await auth().handler().POST(demoRequest("sign-in/email", {}), context);
  if (response.status !== 401) return response;

  const account = demoAccountByEmail(resolved.email);
  const signUpPath = [...path.slice(0, -2), "sign-up", "email"];
  return auth()
    .handler()
    .POST(demoRequest("sign-up/email", { name: `Demo ${account?.label ?? ""}`.trim() }), {
      params: Promise.resolve({ path: signUpPath }),
    });
}
