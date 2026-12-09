import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_EMAIL, demoAccountByEmail, demoAccountByLogin, resolveDemoLogin } from "../lib/demo-account.ts";
import { demoVerifiedSql } from "../lib/demo-accounts.mjs";

test("personalizované účty pro každou roli; heslo demo se přeloží na DEMO_PASSWORD", () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => [a.login, a.role, a.name]),
    [
      ["dopravce.novak", "carrier", "Jan Novák"],
      ["odesilatel.svoboda", "shipper", "Eva Svobodová"],
      ["provozovatel", "admin", "Provozovatel burzy"],
    ],
  );
  for (const a of DEMO_ACCOUNTS) assert.match(a.login, /^[a-z]+(\.[a-z]+)?$/);
  assert.deepEqual(resolveDemoLogin("dopravce.novak", "demo", "x"), { email: "dopravce.novak@burza-kamionu-demo.invalid", password: "x" });
  assert.deepEqual(resolveDemoLogin(" Odesilatel.Svoboda ", "demo", "x"), { email: "odesilatel.svoboda@burza-kamionu-demo.invalid", password: "x" });
  assert.deepEqual(resolveDemoLogin("provozovatel", "demo", "x"), { email: "provozovatel@burza-kamionu-demo.invalid", password: "x" });
});

test("demo1…demo3 jsou skryté aliasy nových účtů", () => {
  assert.equal(demoAccountByLogin("demo1")?.login, "dopravce.novak");
  assert.equal(demoAccountByLogin(" DEMO2 ")?.login, "odesilatel.svoboda");
  assert.equal(demoAccountByLogin("demo3")?.login, "provozovatel");
  assert.deepEqual(resolveDemoLogin("demo1", "demo", "x"), { email: "dopravce.novak@burza-kamionu-demo.invalid", password: "x" });
});

test("e-maily původních účtů demoN se dál berou jako demo účty se stejnou rolí", () => {
  assert.equal(demoAccountByEmail("demo1@burza-kamionu-demo.invalid")?.role, "carrier");
  assert.equal(demoAccountByEmail("demo2@burza-kamionu-demo.invalid")?.role, "shipper");
  assert.equal(demoAccountByEmail("demo3@burza-kamionu-demo.invalid")?.role, "admin");
});

test("původní demo / demo je alias provozovatele", () => {
  assert.equal(DEMO_EMAIL, "provozovatel@burza-kamionu-demo.invalid");
  assert.deepEqual(resolveDemoLogin("demo", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.equal(demoAccountByLogin("demo")?.role, "admin");
  assert.equal(demoAccountByEmail(DEMO_EMAIL)?.role, "admin");
});

test("technické e-maily jsou unikátní a na nedoručitelné doméně", () => {
  const emails = DEMO_ACCOUNTS.map((a) => a.email);
  assert.equal(new Set(emails).size, emails.length);
  assert.ok(emails.every((e) => e.endsWith(".invalid")));
  assert.equal(demoAccountByEmail(" Dopravce.Novak@Burza-Kamionu-Demo.invalid ")?.role, "carrier");
  assert.equal(demoAccountByEmail("jan@firma.cz"), null);
  assert.equal(demoAccountByLogin("demo4"), null);
});

test("bez hesla v env nebo s jinými údaji beze změny", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", undefined), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo1", "demo", ""), { email: "demo1", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "jine", "x"), { email: "demo", password: "jine" });
  assert.deepEqual(resolveDemoLogin("demo2", "jine", "x"), { email: "demo2", password: "jine" });
  assert.deepEqual(resolveDemoLogin("provozovatel", "jine", "x"), { email: "provozovatel", password: "jine" });
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "tajneheslo", "x"), { email: "jan@firma.cz", password: "tajneheslo" });
});

test("SQL pro ověřený e-mail se týká jen demo účtů", () => {
  const sql = demoVerifiedSql();
  for (const a of DEMO_ACCOUNTS) assert.ok(sql.includes(`'${a.email}'`));
  assert.equal(sql.match(/UPDATE/g)?.length, 2);
  assert.ok(sql.includes("information_schema.columns"));
});
