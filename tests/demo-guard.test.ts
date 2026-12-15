import assert from "node:assert/strict";
import { test } from "node:test";
import { demoAdminMayChange, isResettableOwner } from "../lib/demo-guard.ts";

test("demo provozovatel smí měnit jen firmy demo účtů a seedu", () => {
  assert.equal(demoAdminMayChange([{ userId: "seed-carrier-1", email: null }]), true);
  assert.equal(demoAdminMayChange([{ userId: "u1", email: "demo1@burza-kamionu-demo.invalid" }, { userId: "seed-shipper-2", email: null }]), true);
  assert.equal(demoAdminMayChange([{ userId: "u2", email: "jan@firma.cz" }]), false);
  assert.equal(demoAdminMayChange([{ userId: "u1", email: "demo2@burza-kamionu-demo.invalid" }, { userId: "u2", email: "jan@firma.cz" }]), false);
  assert.equal(demoAdminMayChange([{ userId: "u3", email: null }]), false);
  assert.equal(demoAdminMayChange([{ userId: "u4", email: "dopravce.novak@burza-kamionu-demo.invalid" }]), true);
});

test("přegenerování maže seed, demo účty a zbytky e2e testů, skutečné účty ne", () => {
  assert.equal(isResettableOwner({ userId: "seed-shipper-1", email: null }), true);
  assert.equal(isResettableOwner({ userId: "u1", email: "provozovatel@burza-kamionu-demo.invalid" }), true);
  assert.equal(isResettableOwner({ userId: "u1", email: "demo3@burza-kamionu-demo.invalid" }), true);
  assert.equal(isResettableOwner({ userId: "u2", email: "Carrier-run1@burza-kamionu-demo.cz" }), true);
  assert.equal(isResettableOwner({ userId: "u3", email: "jan@firma.cz" }), false);
  assert.equal(isResettableOwner({ userId: "u4", email: null }), false);
});
