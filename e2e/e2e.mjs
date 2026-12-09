// E2E na živé adrese: registrace odesílatele a dopravce, schválení adminem, náklad Praha→Mnichov,
// filtr s rádiem + Kč/km, zájem s protinabídkou, přijetí, kontakty, návrhy, hotovo, hodnocení.
// Použití: BASE=https://... RUN=<id> node e2e.mjs fáze   (fáze: register | flow)
import { chromium } from "playwright";
const BASE = process.env.BASE, RUN = process.env.RUN, PHASE = process.argv[2];
const PW = process.env.PW;
const browser = await chromium.launch();
const ok = (m) => console.log("OK", m);
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

async function signUp(email, name) {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(`${BASE}/auth/sign-up`, { waitUntil: "networkidle" });
  await p.fill('input[name=name]', name);
  await p.fill('input[name=email]', email);
  await p.fill('input[name=password]', PW);
  await p.click("button");
  await p.waitForURL((u) => !u.pathname.startsWith("/auth"), { timeout: 30000 });
  await p.waitForLoadState("networkidle");
  return p;
}
async function signIn(email) {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(`${BASE}/auth/sign-in`, { waitUntil: "networkidle" });
  await p.fill('input[name=email]', email);
  await p.fill('input[name=password]', PW);
  await p.click("button");
  await p.waitForURL((u) => !u.pathname.startsWith("/auth"), { timeout: 30000 });
  await p.waitForLoadState("networkidle");
  return p;
}
async function company(p, typ, name) {
  await p.goto(`${BASE}/profil?typ=${typ}`, { waitUntil: "networkidle" });
  await p.fill('input[name=name]', name);
  await p.fill('input[name=ico]', "11223344");
  await p.fill('input[name=contactName]', `Kontakt ${name}`);
  await p.fill('input[name=phone]', "+420 700 000 000");
  await p.fill('input[name=city]', "Praha");
  if (typ === "carrier") { await p.fill('input[name=fleetCount]', "3"); await p.fill('input[name=fleetTypes]', "3× plachta"); }
  await p.click("button:has-text('Uložit')");
  await p.waitForURL(/\/(naklady|burza)/);
  ok(`firma ${name}`);
}

const TAG = `${RUN}-${Date.now() % 100000}`;
const S = `shipper-${RUN}@burza-kamionu-demo.cz`, C = `carrier-${RUN}@burza-kamionu-demo.cz`;
try {
  if (PHASE === "register") {
    await company(await signUp(S, "Odesílatel"), "shipper", `Demo Odesílatel ${RUN}`);
    await company(await signUp(C, "Dopravce"), "carrier", `Demo Dopravce ${RUN}`);
    try { await company(await signUp(process.env.DEMO, "Demo"), "shipper", "Demo Logistika s.r.o."); } catch { console.log("demo účet už existuje"); }
    await signUp(process.env.ADMIN, "Admin");
    ok("registrace");
  } else {
    // admin schválí firmy
    const a = await signIn(process.env.ADMIN);
    await a.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    while (await a.locator("button:has-text('Schválit')").count()) {
      await a.locator("button:has-text('Schválit')").first().click();
      await a.waitForTimeout(1500);
    }
    ok("admin schválil firmy");

    // 1. odesílatel vypíše Praha → Mnichov
    const s = await signIn(S);
    await s.goto(`${BASE}/naklady/novy`, { waitUntil: "networkidle" });
    await s.fill('input[name=from]', "Praha");
    await s.fill('input[name=to]', "Mnichov");
    await s.fill('input[name=loadDate]', day(5));
    await s.fill('input[name=flexDays]', "1");
    await s.fill('input[name=cargo]', `E2E zboží ${TAG}`);
    await s.fill('input[name=weightT]', "12");
    await s.fill('input[name=price]', "20000");
    await s.click("button:has-text('Zveřejnit')");
    await s.waitForURL(/\/naklady(\?novy=1)?$/);
    if (!(await s.content()).includes(`E2E zboží ${TAG}`)) throw new Error("náklad není v mých nákladech");
    ok("náklad Praha→Mnichov vypsán");

    // dopravce najde filtrem Kladno + 40 km, vidí Kč/km
    const c = await signIn(C);
    await c.goto(`${BASE}/burza?odkud=Kladno&odR=40&kam=Mnichov&kamR=50&navs=plachta&razeni=kckm`, { waitUntil: "networkidle" });
    const row = c.locator("tr", { hasText: `E2E zboží ${TAG}` });
    await row.waitFor();
    const cells = await row.locator("td").allInnerTexts();
    console.log("řádek:", cells.join(" | "));
    ok(`dopravce našel náklad filtrem s rádiem; Kč/km = ${cells[9]}`);
    await c.goto(`${BASE}/burza?odkud=Brno&odR=40`, { waitUntil: "networkidle" });
    if ((await c.content()).includes(`E2E zboží ${TAG}`)) throw new Error("filtr Brno by ho neměl ukázat");
    ok("filtr Brno 40 km náklad nevrací");

    // 3. návrhy k volnému kamionu Praha → Mnichov
    await c.goto(`${BASE}/moje-kamiony`, { waitUntil: "networkidle" });
    await c.fill('input[name=from]', "Praha");
    await c.fill('input[name=to]', "Mnichov");
    await c.fill('input[name=date]', day(5));
    await c.fill('input[name=capacityT]', "24");
    await c.click("button:has-text('Vypsat volný kamion')");
    await c.waitForTimeout(3000);
    await c.goto(`${BASE}/moje-kamiony`, { waitUntil: "networkidle" });
    const href = await c.locator('a[href^="/moje-kamiony/"]').first().getAttribute("href");
    console.log("návrhy:", href);
    await c.goto(`${BASE}${href}`, { waitUntil: "networkidle" });
    if (!(await c.content()).includes(`E2E zboží ${TAG}`)) throw new Error("náklad chybí v návrzích");
    ok("návrhy k volnému kamionu ukazují náklad po trase");

    // 2. zájem s protinabídkou
    await c.goto(`${BASE}/burza?odkud=Praha&odR=10&kam=Mnichov`, { waitUntil: "networkidle" });
    await c.locator("tr", { hasText: `E2E zboží ${TAG}` }).locator("a").first().click();
    await c.waitForURL(/\/naklad\//);
    const loadUrl = c.url();
    await c.fill('textarea[name=message]', "Naložíme ráno, plachta 13,6 m.");
    await c.fill('input[name=priceCounter]', "21500");
    await c.click("button:has-text('Mám zájem')");
    await c.locator("text=čeká").waitFor();
    if ((await c.content()).includes("+420 700")) throw new Error("kontakty viditelné před přijetím");
    ok("zájem s protinabídkou odeslán, kontakty skryté");

    await s.goto(loadUrl, { waitUntil: "networkidle" });
    await s.click("button:has-text('Přijmout')");
    await s.locator("text=Kontakty – domluvte se přímo").waitFor();
    ok("odesílatel přijal, vidí kontakt dopravce");
    await c.goto(loadUrl, { waitUntil: "networkidle" });
    await c.locator("text=Kontakty – domluvte se přímo").waitFor();
    if (!(await c.content()).includes(`Kontakt Demo Odesílatel ${RUN}`)) throw new Error("dopravce nevidí kontakt odesílatele");
    ok("dopravce vidí kontakt odesílatele");

    // 4. hotovo + hodnocení
    await s.goto(loadUrl, { waitUntil: "networkidle" });
    await s.click("button:has-text('označit domluveno/hotovo')");
    await s.locator("button:has-text('Ohodnotit')").waitFor();
    await s.fill('input[name=comment]', "Super dopravce");
    await s.click("button:has-text('Ohodnotit')");
    await s.locator("text=Super dopravce").waitFor();
    await c.goto(loadUrl, { waitUntil: "networkidle" });
    await c.fill('input[name=comment]', "Rychlá nakládka");
    await c.click("button:has-text('Ohodnotit')");
    await c.locator("text=Rychlá nakládka").waitFor();
    ok("hotovo a obě hodnocení");
    await c.goto(`${BASE}/zajmy`, { waitUntil: "networkidle" });
    if (!(await c.content()).includes("Přijato")) throw new Error("historie dopravce");
    await c.locator("a", { hasText: `Demo Dopravce ${RUN}` }).count();
    ok("historie dopravce");
    await s.goto(`${BASE}/naklady`, { waitUntil: "networkidle" });
    console.log("stavy odesílatele:", (await s.locator("tbody tr").allInnerTexts()).map((t) => t.replace(/\s+/g, " ")).join(" || "));
    ok("historie odesílatele");
  }
} catch (e) {
  console.log("FAIL", e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
