import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_EMAIL, demoAccountByEmail, demoAccountByLogin, resolveDemoLogin } from "../lib/demo-account.ts";
import { demoVerifiedSql } from "../lib/demo-accounts.mjs";

test("demo1…demo3 = dopravce, odesílatel, provozovatel; heslo demo se přeloží na DEMO_PASSWORD", () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => [a.login, a.role]),
    [["demo1", "carrier"], ["demo2", "shipper"], ["demo3", "admin"]],
  );
  assert.deepEqual(resolveDemoLogin("demo1", "demo", "x"), { email: "demo1@burza-kamionu-demo.invalid", password: "x" });
  assert.deepEqual(resolveDemoLogin(" DEMO2 ", "demo", "x"), { email: "demo2@burza-kamionu-demo.invalid", password: "x" });
  assert.deepEqual(resolveDemoLogin("demo3", "demo", "x"), { email: "demo3@burza-kamionu-demo.invalid", password: "x" });
});

test("původní demo / demo je alias provozovatele", () => {
  assert.equal(DEMO_EMAIL, "demo3@burza-kamionu-demo.invalid");
  assert.deepEqual(resolveDemoLogin("demo", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.equal(demoAccountByLogin("demo")?.role, "admin");
  assert.equal(demoAccountByEmail(DEMO_EMAIL)?.role, "admin");
});

test("technické e-maily jsou unikátní a na nedoručitelné doméně", () => {
  const emails = DEMO_ACCOUNTS.map((a) => a.email);
  assert.equal(new Set(emails).size, emails.length);
  assert.ok(emails.every((e) => e.endsWith(".invalid")));
  assert.equal(demoAccountByEmail(" Demo1@Burza-Kamionu-Demo.invalid ")?.role, "carrier");
  assert.equal(demoAccountByEmail("jan@firma.cz"), null);
  assert.equal(demoAccountByLogin("demo4"), null);
});

test("bez hesla v env nebo s jinými údaji beze změny", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", undefined), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo1", "demo", ""), { email: "demo1", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "jine", "x"), { email: "demo", password: "jine" });
  assert.deepEqual(resolveDemoLogin("demo2", "jine", "x"), { email: "demo2", password: "jine" });
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "tajneheslo", "x"), { email: "jan@firma.cz", password: "tajneheslo" });
});

test("SQL pro ověřený e-mail se týká jen demo účtů", () => {
  const sql = demoVerifiedSql();
  for (const a of DEMO_ACCOUNTS) assert.ok(sql.includes(`'${a.email}'`));
  assert.equal(sql.match(/UPDATE/g)?.length, 2);
  assert.ok(sql.includes("information_schema.columns"));
});
