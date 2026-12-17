/* Mythos scene offers: each person in the scene offers a few told intents read from the world as it stands (who they
   are bound to, what that person remembers of them, where they are, what is worn down). Offers change nothing by
   themselves; each goes to the storyteller like typed words. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T = require("../../pillars/mythos/table-teller.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = "2026-12-14T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function world() {
  tick = 0;
  let w = M.createWorld({ id: "w-scene", name: "The Salt Drift", seed: 9, now: T0,
    fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 6 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-ilo", name: "Ilo" }, { id: "c-pell", name: "Pell" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  for (const label of ["Wits", "Grit", "Heart"]) d({ op: "addStat", stat: { label, type: "int", min: 0, max: 10, default: 3 } });
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Gulls and rope." } });
  d({ op: "addRelation", item: { id: "r-trust", a: "Mara", b: "Ilo", label: "Trust", value: 1, min: -5, max: 5 } });
  d({ op: "addRelation", item: { id: "r-rival", a: "Mara", b: "Pell", label: "Rivalry", value: -2, min: -5, max: 5 } });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Gull Dock"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, (p.errors || []).join(" | "));
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
};

test("a person offers what fits the scene: their bonds first, then the place, then what is worn down", () => {
  const w = world();
  const o = T.offers(w, "c-mara");
  assert.deepEqual(o.map((x) => x.label), ["Comfort Ilo", "Talk it out with Pell", "Search Gull Dock", "Mend the Hull"]);
  assert.deepEqual(o.map((x) => x.kind), ["heart", "heart", "mind", "body"]);
  assert.ok(o.every((x) => typeof x.intent === "string" && x.intent.startsWith("Mara ")));
});

test("what someone remembers changes the offer: a let-down becomes making amends", () => {
  const w = turn(world(), "Ilo remembers: Mara let them down at Gull Dock");
  const o = T.offers(w, "c-mara");
  assert.equal(o[0].label, "Make amends with Ilo");
  assert.equal(o[0].intent, "Mara apologizes to Ilo");
  assert.match(o[0].why, /let down/);
  /* and the storyteller reads that intent as a heart check whose bar is raised by the grudge */
  const plan = T.loom(w, o[0].intent);
  assert.ok(plan.why.some((x) => /bar is 2 higher/.test(x)), plan.why.join(" | "));
});

test("every offer goes through the storyteller and the engine like typed words, and changes nothing by itself", () => {
  const w = world();
  const before = M.digest(w);
  for (const c of w.characters) for (const o of T.offers(w, c.id)) {
    const s = T.loom(w, o.intent);
    assert.ok(!s.error, o.intent + ": " + s.error);
    const t = T.tell(w, REG, s);
    assert.ok(t.ok, o.intent + ": " + (t.errors || []).join(" | "));
    const r = M.commit(w, w.rev, t.proposal, { now: now() });
    assert.ok(r.ok, o.intent + ": " + r.error);
    assert.ok(M.validateWorld(r.world).ok);
  }
  assert.equal(M.digest(w), before, "offers and previews leave the world as it was");
});

test("nothing is offered while an event waits, for someone unknown, or past the limit", () => {
  let w = world();
  const d = M.define(w, w.rev, { op: "addEvent", item: { id: "ev-squall", title: "A squall", text: "Wind.", chance: 100, choices: [{ label: "Hold on", then: "Hull -1" }] } }, { now: now() });
  assert.ok(d.ok, d.error);
  w = d.world;
  const r = { world: turn(w, "look around") };
  assert.equal(r.world.marks.pending, "ev-squall");
  assert.deepEqual(T.offers(r.world, "c-mara"), []);
  assert.deepEqual(T.offers(world(), "c-nobody"), []);
  assert.equal(T.offers(world(), "c-mara", 2).length, 2);
});

test("with no place and no stats, offers stay honest: only bonds", () => {
  const w = M.createWorld({ id: "w-bare", name: "Bare", seed: 1, now: T0, fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 5 }],
    characters: [{ id: "c-a", name: "Ash" }, { id: "c-b", name: "Bree" }] }).world;
  assert.deepEqual(T.offers(w, "c-a"), []);
});
