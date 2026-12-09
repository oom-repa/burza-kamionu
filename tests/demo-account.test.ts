import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_EMAIL, demoAccountByEmail, resolveDemoLogin } from "../lib/demo-account.ts";

test("demo / demo se přeloží na demo účet provozovatele s heslem z env", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.equal(demoAccountByEmail(DEMO_EMAIL)?.role, "admin");
});

test("každá role má vlastní demo jméno", () => {
  assert.deepEqual(resolveDemoLogin("demo-odesilatel", "demo", "x"), { email: "demo-odesilatel@burza-kamionu-demo.cz", password: "x" });
  assert.deepEqual(resolveDemoLogin("demo-dopravce", "demo", "x"), { email: "demo-dopravce@burza-kamionu-demo.cz", password: "x" });
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => a.role).sort(),
    ["admin", "carrier", "shipper"],
  );
  assert.equal(demoAccountByEmail(" Demo-Dopravce@burza-kamionu-demo.cz ")?.role, "carrier");
  assert.equal(demoAccountByEmail("jan@firma.cz"), null);
});

test("bez hesla v env nebo s jinými údaji beze změny", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", undefined), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "jine", "x"), { email: "demo", password: "jine" });
  assert.deepEqual(resolveDemoLogin("demo-dopravce", "jine", "x"), { email: "demo-dopravce", password: "jine" });
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "tajneheslo", "x"), { email: "jan@firma.cz", password: "tajneheslo" });
});
