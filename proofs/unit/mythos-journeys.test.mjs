/* Mythos journeys: a world can say what the road costs ("every journey: Food -1") and what can happen on it (an event
   only drawn on the road). A journey is a turn on which the party goes from one place to another; arriving at the
   first place from nowhere is not one. Worlds without journey rules or road events play exactly as before.
   Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T0 = "2026-12-14T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function world(extra = []) {
  tick = 0;
  let w = M.createWorld({ id: "w-road", name: "The Long Shore", seed: 41, now: T0,
    fields: [{ label: "Food", type: "int", min: 0, max: 10, default: 6 }],
    characters: [{ id: "c-mara", name: "Mara" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Gulls and rope." } });
  d({ op: "addPlace", item: { id: "p-reef", name: "Glass Reef", text: "Green water.", links: ["Gull Dock"] } });
  for (const c of extra) d(c);
  return w;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, (p.errors || []).join(" | "));
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p };
};
const food = (w) => w.values[w.fields.find((f) => f.label === "Food").id];
const toll = { op: "addRule", item: { id: "ru-toll", name: "The road", when: "every journey", then: "Food -1", text: "The road eats into the stores." } };

test("journey phrases read as a journey; a bare word or a destination does not", () => {
  for (const t of ["every journey", "on a journey", "each journey", "the party travels", "Whenever the party travels", "someone sets out", "on the road"]) {
    assert.equal(M.isJourney(t), true, t);
    assert.deepEqual(M.readTrigger(world(), t), { kind: "journey" }, t);
  }
  for (const t of ["journey", "every turn", "the party travels to Glass Reef", "at Glass Reef", ""]) assert.equal(M.isJourney(t), false, t);
});

test("a journey rule runs on each journey, not on a turn that stays put, and not on arriving from nowhere", () => {
  let { w } = turn(world([toll]), "go to Gull Dock");
  assert.equal(food(w), 6, "the first arrival is not a journey");
  let r = turn(w, "go to Glass Reef"); w = r.w;
  assert.equal(food(w), 5);
  assert.ok(r.p.story.some((b) => b.kind === "rule" && /road eats/.test(b.text)));
  r = turn(w, "Mara looks at the water"); w = r.w;
  assert.equal(food(w), 5, "staying is free");
  r = turn(w, "go to Gull Dock"); w = r.w;
  assert.equal(food(w), 4, "the way back is a journey too");
  assert.equal(M.validateWorld(w).ok, true);
  assert.deepEqual(M.verifyHistory(w), []);
});

test("an event that only happens on the road is drawn on a journey and never while staying", () => {
  const ev = { op: "addEvent", item: { id: "ev-squall", title: "Squall on the road", chance: 100, when: "on a journey", text: "Rain comes sideways." } };
  let { w } = turn(world([ev]), "go to Gull Dock");
  assert.equal((w.marks || {}).pending, undefined, "arriving from nowhere draws no road event");
  let r = turn(w, "Mara mends a net"); w = r.w;
  assert.ok(!r.p.story.some((b) => b.kind === "event"), "no road event while staying");
  r = turn(w, "go to Glass Reef");
  assert.ok(r.p.story.some((b) => b.kind === "event" && /Squall on the road/.test(b.text)));
  assert.equal(M.validateWorld(r.w).ok, true);
});

test("travel suggestions name what a journey costs, and stop once a once-only toll is spent", () => {
  const once = { op: "addRule", item: { id: "ru-gate", name: "Gate fee", when: "the party travels", then: "Food -2", once: true } };
  let { w } = turn(world([toll, once]), "go to Gull Dock");
  const go = M.suggestActions(w, 20).filter((s) => s.kind === "travel");
  assert.deepEqual(go.map((s) => s.cost), ["Food -1; Food -2"]);
  w = turn(w, "go to Glass Reef").w;
  assert.equal(food(w), 3);
  assert.deepEqual(M.suggestActions(w, 20).filter((s) => s.kind === "travel").map((s) => s.cost), ["Food -1"]);
  assert.equal(M.journeyCost(w), "Food -1");
});

test("a world without journey rules suggests and plays exactly as before", () => {
  let { w } = turn(world(), "go to Gull Dock");
  const go = M.suggestActions(w, 20).filter((s) => s.kind === "travel");
  assert.deepEqual(go, [{ label: "Go to Glass Reef", action: "go to Glass Reef", kind: "travel" }]);
  w = turn(w, "go to Glass Reef").w;
  assert.equal(food(w), 6);
  assert.equal(M.journeyCost(w), "");
});

test("undoing a journey gives back what the road took", () => {
  let { w } = turn(world([toll]), "go to Gull Dock");
  w = turn(w, "go to Glass Reef").w;
  assert.equal(food(w), 5);
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(food(u.world), 6);
  assert.equal(u.world.marks.at, "p-dock");
});

test("a damaged journey rule is still refused like any other rule", () => {
  const w = world([toll]);
  const bad = structuredClone(w);
  bad.rules[0].then = "Gold -1";
  assert.equal(M.validateWorld(bad).ok, false);
});
