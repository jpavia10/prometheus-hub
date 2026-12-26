import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";

function makeWorld(blocks = []) {
  const map = new Map();
  for (const b of blocks) map.set(`${b.x},${b.y}`, b);
  return {
    plot: { x0: 100, y0: 100 },
    town: () => blocks,
    name: (x, y) => map.get(`${Math.floor(x)},${Math.floor(y)}`)?.type || null,
    get: (x, y) => { const b = map.get(`${Math.floor(x)},${Math.floor(y)}`); return b ? [b] : []; },
    h: () => 0, top: () => 2, climb: () => 1, wet: () => false, steep: () => false,
  };
}

test("fort85: idle knight > 20 tiles away intercepts active raid and does not leash back", () => {
  const blocks = [
    { id: "b1", type: "house", x: 120, y: 120, level: 1 },
    { id: "b2", type: "stable", x: 122, y: 120, level: 1 },
  ];
  const R = new Realm(makeWorld(blocks));
  R.census();
  const k = R.man("knight", 0, 120.5, 120.5);
  k.eye = 0;
  const r = R.man("raider", 1, 145.5, 120.5);
  r.raid = 1;
  R.siege = { n: 1, down: 0, took: {}, gold: 0, lost: [], hit: [], from: [145, 120] };

  R.think(k, 0.1);
  assert.equal(k.aim, r.id, "idle knight must target active raider 25 tiles away");
  assert.equal(k.st, "hunt");

  // Move knight > k.sight * 1.6 (9.6 tiles) from px/py during active raid — must NOT leash back
  k.x = 135.5;
  R.think(k, 0.1);
  assert.equal(k.aim, r.id, "knight must not leash back while pursuing an active raider");
  assert.equal(k.st, "hunt");
});

test("fort85: non-raid lair guard far away does NOT pull idle knight across town", () => {
  const R = new Realm(makeWorld([{ id: "b1", type: "house", x: 120, y: 120, level: 1 }]));
  R.census();
  const k = R.man("knight", 0, 120.5, 120.5);
  k.eye = 0;
  const g = R.man("raider", 1, 145.5, 120.5);
  g.lair = 1; // lair guard, not a raid
  R.siege = { n: 1, down: 0, took: {}, gold: 0, lost: [], hit: [], from: [145, 120] };

  R.think(k, 0.1);
  assert.equal(k.aim || 0, 0, "lair guard must not trigger town-wide raid rally");
});

test("fort85: newly trained soldier without rally flag defaults to perimeter patrol", () => {
  const blocks = [
    { id: "b1", type: "house", x: 120, y: 120, level: 1 },
    { id: "b2", type: "barracks", x: 124, y: 120, level: 1 },
  ];
  const R = new Realm(makeWorld(blocks));
  R.census();
  R.queue["b2"] = [{ u: "spear", left: 0.05 }];
  R.drill(0.1);
  const m = R.mine()[0];
  assert.ok(m, "soldier should spawn from drill()");
  assert.ok(Array.isArray(m.beat) && m.beat.length === 2, "newly trained soldier should default to perimeter patrol beat");
});

test("fort85: army.js prompts when no patrol is set and offers Patrol edge", () => {
  const src = fs.readFileSync("pillars/mythos/fort/js/army.js", "utf8");
  assert.match(src, /No patrol is set/);
  assert.match(src, /Patrol edge/);
  assert.match(src, /R\.patrolEdge/);
});
