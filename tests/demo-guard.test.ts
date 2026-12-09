import assert from "node:assert/strict";
import { test } from "node:test";
import { demoAdminMayChange } from "../lib/demo-guard.ts";

test("demo provozovatel smí měnit jen firmy demo účtů a seedu", () => {
  assert.equal(demoAdminMayChange([{ userId: "seed-carrier-1", email: null }]), true);
  assert.equal(demoAdminMayChange([{ userId: "u1", email: "demo-dopravce@burza-kamionu-demo.cz" }, { userId: "seed-shipper-2", email: null }]), true);
  assert.equal(demoAdminMayChange([{ userId: "u2", email: "jan@firma.cz" }]), false);
  assert.equal(demoAdminMayChange([{ userId: "u1", email: "demo-odesilatel@burza-kamionu-demo.cz" }, { userId: "u2", email: "jan@firma.cz" }]), false);
  assert.equal(demoAdminMayChange([{ userId: "u3", email: null }]), false);
});
