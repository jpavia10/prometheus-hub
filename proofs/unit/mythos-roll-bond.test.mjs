/* A roll's branch may move a bond between two people ("Mara and Sefa Trust +1"): the "and" there names two people,
   not two changes. Branches whose parts read only apart ("Coin +1 and Oil -1") still split as before. Synthetic only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T0 = "2026-12-15T12:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function pair() {
  tick = 0;
  let w = M.createWorld({ id: "w-pair", name: "Pair", seed: 3, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 9, default: 3 }, { label: "Oil", type: "int", min: 0, max: 9, default: 3 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-sefa", name: "Sefa" }] }).world;
  const r = M.define(w, w.rev, { op: "addRelation", item: { id: "rl-trust", a: "Mara", b: "Sefa", label: "Trust", value: 0, min: -5, max: 5 } }, { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}

test("a roll's branch can move a bond between two people", () => {
  const w = pair();
  const p = M.step(w, "roll d20 vs 1 then Mara and Sefa Trust +1, Coin +1");
  assert.ok(p.ok, (p.errors || []).join(" | "));
  assert.ok(p.changes.some((c) => /trust/i.test(c.field) && c.to === 1), "the bond moved");
  assert.ok(p.changes.some((c) => c.field === "coin" && c.to === 4));
});

test("parts that read only apart still split on and", () => {
  const p = M.step(pair(), "roll d20 vs 1 then Coin +1 and Oil -1");
  assert.ok(p.ok, (p.errors || []).join(" | "));
  assert.deepEqual(p.changes.map((c) => [c.field, c.to]).sort(), [["coin", 4], ["oil", 2]]);
});
