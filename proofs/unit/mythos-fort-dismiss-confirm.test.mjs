import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Realm, U } from "../../pillars/mythos/fort/js/realm.js";

function makeWorld() {
  return {
    plot: { x0: 100, y0: 100 },
    town: () => [{ id: "b1", type: "barracks", x: 120, y: 120, level: 1 }],
    name: () => null, get: () => [],
    h: () => 0, top: () => 2, climb: () => 1, wet: () => false, steep: () => false,
  };
}

test("fort86: army.js confirms dismissing with count, refund, Cancel, and toast", () => {
  const src = fs.readFileSync("pillars/mythos/fort/js/army.js", "utf8");
  assert.match(src, /export function dismissSummary/);
  assert.match(src, /confirmDismiss\(ids\)/);
  assert.match(src, /Dismiss \$\{s\.who\} from the army\?/);
  assert.match(src, /Yes, dismiss them/);
  assert.match(src, /left the army\./);
  assert.doesNotMatch(src, /act\("Send home", \(\) => \{ R\.dismiss/);
});

test("fort86: 25% refund math matches Realm.dismiss exactly and excludes heroes", () => {
  const R = new Realm(makeWorld());
  R.census();
  const s1 = R.man("spear", 0, 120, 120);
  const s2 = R.man("spear", 0, 121, 120);
  const s3 = R.man("spear", 0, 122, 120);
  const s4 = R.man("spear", 0, 123, 120);
  const hero = R.man("sebastian", 0, 124, 120);
  const beforeFood = R.res.food;
  const beforeWood = R.res.wood;
  const expectedFood = 4 * Math.floor((U.spear.cost.food || 0) * 0.25);
  const expectedWood = 4 * Math.floor((U.spear.cost.wood || 0) * 0.25);

  // Dismiss only the 4 spearmen (hero excluded by !U[m.u].own)
  const dismissible = [s1.id, s2.id, s3.id, s4.id, hero.id].filter((id) => !U[R.by(id).u].own);
  assert.equal(dismissible.length, 4);
  R.dismiss(dismissible);
  assert.equal(R.mine().length, 0);
  assert.ok(R.by(hero.id), "hero must remain after dismissing trained soldiers");
  assert.equal(Math.floor(R.res.food - beforeFood), expectedFood);
  assert.equal(Math.floor(R.res.wood - beforeWood), expectedWood);
});
