// Admin: zrušení rezervace (spor) – náklad se vrátí na burzu.
import { chromium } from "playwright";
const { BASE, PW } = process.env;
const b = await chromium.launch();
async function signIn(email) {
  const p = await (await b.newContext()).newPage();
  await p.goto(`${BASE}/auth/sign-in`, { waitUntil: "networkidle" });
  await p.fill("input[name=email]", email); await p.fill("input[name=password]", PW); await p.click("button");
  await p.waitForURL((u) => !u.pathname.startsWith("/auth")); await p.waitForLoadState("networkidle");
  return p;
}
const cargo = "E2E zboží r1-71730";
const c = await signIn("carrier-r1@burza-kamionu-demo.cz");
await c.goto(`${BASE}/burza`, { waitUntil: "networkidle" });
await c.locator("tr", { hasText: cargo }).locator("a").first().click();
await c.waitForURL(/\/naklad\//); const url = c.url();
await c.fill("textarea[name=message]", "spor test"); await c.click("button:has-text('Mám zájem')");
await c.locator("text=čeká").waitFor();
const s = await signIn("shipper-r1@burza-kamionu-demo.cz");
await s.goto(url, { waitUntil: "networkidle" }); await s.click("button:has-text('Přijmout')");
await s.locator("text=Kontakty – domluvte se přímo").waitFor();
const a = await signIn("admin@burza-kamionu-demo.cz");
await a.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
await a.locator("tr", { hasText: cargo }).locator("button:has-text('Zrušit rezervaci')").click();
await a.waitForTimeout(2000);
await a.goto(url, { waitUntil: "networkidle" });
console.log((await a.content()).includes("Otevřená") ? "OK admin zrušil rezervaci, náklad je znovu otevřený" : "FAIL");
await b.close();
