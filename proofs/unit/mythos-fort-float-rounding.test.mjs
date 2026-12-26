import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";

function makeWorld() {
  return {
    plot: { x0: 100, y0: 100 },
    town: () => [{ id: "h1", type: "house", x: 120, y: 120, level: 1 }],
    name: () => null, get: () => [],
    h: () => 0, top: () => 2, climb: () => 1, wet: () => false, steep: () => false,
  };
}

test("fort88: Realm.plunder never emits fractional float amounts (FM-7 0.1253... gold repro)", () => {
  const R = new Realm(makeWorld());
  R.census();
  R.res.gold = 0.1253085118228099;
  R.res.food = 12.789123;
  R.res.wood = 4.999999;
  R.siege = { n: 1, down: 0, took: {}, gold: 0, lost: [], hit: [], from: [120, 120] };
  const r = R.man("raider", 1, 120, 120);
  r.busy = 0.1;

  R.plunder(r, 0.2);
  const ev = R.events.find((e) => e.type === "robbed");
  assert.ok(ev, "robbed event should emit");
  for (const [k, v] of Object.entries(ev.took)) {
    assert.equal(v, Math.floor(v), `took.${k} must be an integer, got ${v}`);
  }
  assert.equal(ev.took.gold, 0, "sub-1 fractional gold must floor to 0, not 0.1253...");
  assert.equal(ev.took.food, 6, "food plunder must be an exact integer");
  assert.equal(ev.took.wood, 4, "wood plunder must floor 4.999999 -> 4");
});

test("fort88: army.js robbed toast uses words() with Math.floor(n) > 0 and no raw float interpolation", () => {
  const src = fs.readFileSync("pillars/mythos/fort/js/army.js", "utf8");
  assert.match(src, /else if \(e\.type === "robbed"\) this\.toast\(`Raiders took \$\{words\(e\.took\) \|\| "nothing"\}/);
  assert.match(src, /export const words = \(o\) => \{ const L = Object\.entries\(o \|\| \{\}\)\.map\(\(\[r, n\]\) => \[r, Math\.floor\(n\)\]\)\.filter\(\(\[, n\]\) => n > 0\)/);
  assert.doesNotMatch(src, /Raiders took \$\{Object\.entries\(e\.took\)/);
});
