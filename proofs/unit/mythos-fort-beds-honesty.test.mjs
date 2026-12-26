import test from "node:test";
import assert from "node:assert/strict";
import { beds, bedsLine } from "../../pillars/mythos/fort/js/foreman.js";

const mkRealm = (totalBeds, n, out) => ({
  beds: totalBeds,
  people: {
    L: Array.from({ length: n }, (_, i) => ({ h: i < out ? null : "house_1" })),
  },
});

test("bedsLine distinguishes home beds from camp spots when people are unhoused", () => {
  const R = mkRealm(9, 9, 6);
  const b = beds(R);
  assert.equal(b.homes, 3);
  assert.equal(b.camp, 6);
  assert.equal(bedsLine(R), "3 home beds for 9 people (6 in camp)");
  assert.notEqual(bedsLine(R), "Beds 9 of 9");
});

test("bedsLine uses singular 'bed' when only 1 home bed exists", () => {
  const R = mkRealm(7, 7, 6);
  assert.equal(bedsLine(R), "1 home bed for 7 people (6 in camp)");
});

test("bedsLine preserves standard formats when everyone is housed or over capacity", () => {
  assert.equal(bedsLine(mkRealm(20, 14, 0)), "Beds 14 of 20");
  assert.equal(bedsLine(mkRealm(20, 26, 12)), "20 beds for 26 people");
});
