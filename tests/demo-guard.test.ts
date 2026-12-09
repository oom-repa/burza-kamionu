import assert from "node:assert/strict";
import { test } from "node:test";
import { demoAdminMayChange } from "../lib/demo-guard.ts";

test("demo provozovatel smí měnit jen firmy demo účtů a seedu", () => {
  assert.equal(demoAdminMayChange([{ userId: "seed-carrier-1", email: null }]), true);
  assert.equal(demoAdminMayChange([{ userId: "u1", email: "demo1@burza-kamionu-demo.invalid" }, { userId: "seed-shipper-2", email: null }]), true);
  assert.equal(demoAdminMayChange([{ userId: "u2", email: "jan@firma.cz" }]), false);
  assert.equal(demoAdminMayChange([{ userId: "u1", email: "demo2@burza-kamionu-demo.invalid" }, { userId: "u2", email: "jan@firma.cz" }]), false);
  assert.equal(demoAdminMayChange([{ userId: "u3", email: null }]), false);
  assert.equal(demoAdminMayChange([{ userId: "u4", email: "dopravce.novak@burza-kamionu-demo.invalid" }]), true);
});
