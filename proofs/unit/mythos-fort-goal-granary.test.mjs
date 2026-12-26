import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GOALS, costOf, HOLDS } from "../../pillars/mythos/fort/js/realm.js";

test("fort110: goal chain teaches granary immediately after fields without altering economy constants", () => {
  const fieldsIdx = GOALS.findIndex((g) => g.id === "fields");
  const granaryIdx = GOALS.findIndex((g) => g.id === "granary");
  assert.ok(fieldsIdx >= 0, "fields goal present");
  assert.equal(granaryIdx, fieldsIdx + 1, "granary goal comes right after fields");
  assert.equal(new Set(GOALS.map((g) => g.id)).size, GOALS.length, "goal IDs stay unique");
  assert.ok(GOALS[granaryIdx].ok({ granary: 1 }));
  assert.ok(!GOALS[granaryIdx].ok({}));

  // Economy constants untouched (Joseph ruling: food cap 700 STAYS)
  const realmSrc = fs.readFileSync("pillars/mythos/fort/js/realm.js", "utf8");
  assert.match(realmSrc, /BASE\s*=\s*c\(900,\s*900,\s*700/);
  assert.equal(HOLDS.granary.food, 900);
  const gCost = costOf("granary", 1);
  assert.ok(gCost.wood > 0 && gCost.stone > 0);
});

test("fort110: main.js NEXT maps granary goal directly to granary piece", () => {
  const mainSrc = fs.readFileSync("pillars/mythos/fort/js/main.js", "utf8");
  assert.match(mainSrc, /fields:\s*"farm",\s*granary:\s*"granary"/);
});
