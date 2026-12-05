import assert from "node:assert/strict";
import { test } from "node:test";
import { airKm, dateMatches, matchesLoadFilter, pricePerKm, roadKm, sortLoads, suggestsLoad } from "../lib/freight.ts";

const praha = { lat: 50.0755, lng: 14.4378 };
const kladno = { lat: 50.1473, lng: 14.1029 };
const plzen = { lat: 49.7384, lng: 13.3736 };
const mnichov = { lat: 48.1351, lng: 11.582 };
const brno = { lat: 49.1951, lng: 16.6068 };

test("vzdálenost Praha–Mnichov a Kč/km", () => {
  assert.ok(Math.abs(airKm(praha, mnichov) - 300) < 10);
  const km = roadKm(praha, mnichov);
  assert.ok(km > 370 && km < 410);
  assert.equal(pricePerKm(19500, 390), 50);
  assert.equal(pricePerKm(null, 390), null);
});

test("filtr nákladů s rádiem", () => {
  const load = { from: praha, to: mnichov, loadDate: "2027-01-10", flexDays: 2, trailerType: "plachta", weightT: 12, price: 18000 };
  assert.ok(matchesLoadFilter(load, { from: kladno, fromRadius: 40 }));
  assert.ok(!matchesLoadFilter(load, { from: brno, fromRadius: 50 }));
  assert.ok(matchesLoadFilter(load, { to: mnichov, date: "2027-01-12", trailerType: "plachta", minPrice: 15000 }));
  assert.ok(!matchesLoadFilter(load, { date: "2027-01-13" }));
  assert.ok(!matchesLoadFilter(load, { minPrice: 20000 }));
  assert.ok(dateMatches("2027-01-10", 0, "2027-01-10"));
});

test("řazení podle Kč/km dává cenu dohodou na konec", () => {
  const rows = [
    { loadDate: "2027-01-02", perKm: null },
    { loadDate: "2027-01-03", perKm: 45 },
    { loadDate: "2027-01-01", perKm: 52 },
  ];
  assert.deepEqual(sortLoads(rows, "perKm").map((r) => r.perKm), [52, 45, null]);
  assert.deepEqual(sortLoads(rows, "date").map((r) => r.loadDate), ["2027-01-01", "2027-01-02", "2027-01-03"]);
});

test("návrhy: náklad po trase kamionu ve shodném termínu", () => {
  const truck = { from: praha, to: mnichov, date: "2027-01-10", trailerType: "plachta", capacityT: 24 };
  const base = { loadDate: "2027-01-10", flexDays: 0, trailerType: "plachta", weightT: 10, price: 9000 };
  assert.ok(suggestsLoad(truck, { ...base, from: plzen, to: mnichov }));
  assert.ok(!suggestsLoad(truck, { ...base, from: brno, to: mnichov }), "Brno je mimo trasu");
  assert.ok(!suggestsLoad(truck, { ...base, from: plzen, to: praha }), "opačný směr");
  assert.ok(!suggestsLoad(truck, { ...base, from: plzen, to: mnichov, loadDate: "2027-01-15" }), "jiný termín");
  assert.ok(!suggestsLoad(truck, { ...base, from: plzen, to: mnichov, weightT: 30 }), "nevejde se");
});
