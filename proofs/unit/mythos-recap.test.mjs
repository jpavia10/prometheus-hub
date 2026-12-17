/* Mythos "last time": the recap a returning player sees when a world with turns is opened. It reads only the kept log
   and the current state (undone turns drop out, the waiting event, what is foretold soon, open quests, where the party
   stands) and never changes the world. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T0 = "2026-12-14T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function world() {
  tick = 0;
  let w = M.createWorld({ id: "w-recap", name: "The Salt Drift", seed: 41, now: T0,
    fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 8 }, { label: "Gate open", type: "boolean", default: false }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-ilo", name: "Ilo" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Gulls and rope." } });
  d({ op: "addPlace", item: { id: "p-reef", name: "Glass Reef", text: "Green water.", links: ["Gull Dock"] } });
  d({ op: "addQuest", item: { id: "q-gate", title: "Open the gate", goal: "Gate open" } });
  d({ op: "addQuest", item: { id: "q-reef", title: "Reach the reef", goal: "at Glass Reef" } });
  return w;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, (p.errors || []).join(" | "));
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
};

test("a world with no turns has no recap, and a damaged world gets none either", () => {
  const w = world();
  assert.equal(M.recap(w), null);
  assert.equal(M.recap(null), null);
  const played = turn(w, "Mara checks the ropes; Hull -1");
  assert.equal(M.recap({ ...played, turns: "x" }), null);
});

test("the recap gives the last kept turns, newest last, in one line each", () => {
  let w = world();
  w = turn(w, "Mara checks the ropes; Hull -1");
  w = turn(w, "go to Gull Dock");
  w = turn(w, "Ilo sings to the gulls");
  w = turn(w, "go to Glass Reef");
  const r = M.recap(w);
  assert.equal(r.turns, 4);
  assert.equal(r.lastTurn, 4);
  assert.equal(r.name, "The Salt Drift");
  assert.deepEqual(r.since.map((t) => t.turn), [2, 3, 4]);
  assert.match(r.since[1].line, /Ilo sings to the gulls/);
  assert.equal(r.where, "Glass Reef");
  assert.deepEqual(r.quests, ["Open the gate"], "a quest that is done is not listed as open");
  assert.equal(M.recap(w, 1).since.length, 1);
  assert.equal(M.recap(w, 99).since.length, 4);
});

test("an undone turn drops out of the recap", () => {
  let w = world();
  w = turn(w, "Mara checks the ropes; Hull -1");
  w = turn(w, "Ilo drops the lantern overboard");
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  const r = M.recap(u.world);
  assert.equal(r.lastTurn, 1);
  assert.deepEqual(r.since.map((t) => t.turn), [1]);
  assert.ok(!r.since.some((t) => /lantern/.test(t.line)));
});

test("the recap names the event still waiting and what is foretold soon, but not what is far off", () => {
  let w = world();
  const d = M.define(w, w.rev, { op: "addEvent", item: { id: "ev-squall", title: "A squall", text: "Wind.", chance: 100, choices: [{ label: "Hold on", then: "Hull -1" }, { label: "Run for the dock", then: "go to Gull Dock" }] } }, { now: now() });
  assert.ok(d.ok, d.error); w = d.world;
  w = turn(w, "in 2 turns: Hull -2; in 9 turns: Hull -1");
  const r = M.recap(w);
  assert.deepEqual(r.waiting, { title: "A squall", choices: 2 });
  assert.equal(r.soon.length, 1);
  assert.match(r.soon[0].change, /Hull -2/);
  assert.equal(r.soon[0].in, 2);
});

test("a world whose only turns were undone has no recap", () => {
  let w = world();
  w = turn(w, "Mara checks the ropes; Hull -1");
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(M.recap(u.world), null);
});

test("reading the recap never changes the world", () => {
  let w = world();
  w = turn(w, "Mara checks the ropes; Hull -1; in 1 turn: Hull -1");
  const before = JSON.stringify(w), digest = M.digest(w);
  M.recap(w); M.recap(w, 6);
  assert.equal(JSON.stringify(w), before);
  assert.equal(M.digest(w), digest);
});

test("a long turn is cut at a word with an ellipsis", () => {
  let w = world();
  w = turn(w, "Mara " + "walks the long wet deck past the coils of rope ".repeat(5).trim());
  const line = M.recap(w).since[0].line;
  assert.ok(line.length <= 140, line.length);
  assert.match(line, /…$/);
});
