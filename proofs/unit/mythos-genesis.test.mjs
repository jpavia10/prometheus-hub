/* Mythos genesis: a world spoken into being from nothing. Plain words read into the engine's own definitions; nothing is
   prefilled; the result is an ordinary world with a verifiable history that the storyteller can tell at once. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const G = require("../../pillars/mythos/table-genesis.js");
const T = require("../../pillars/mythos/table-teller.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const NOW = "2026-12-14T09:00:00.000Z";

test("plain words read as fields of every kind, and bad ones say why", () => {
  const ok = (l) => { const r = G.readField(l); assert.ok(r.ok, `${l}: ${r.error}`); return r.field; };
  assert.deepEqual(ok("Oxygen 0 to 100, starts at 80"), { label: "Oxygen", type: "int", min: 0, max: 100, default: 80 });
  assert.deepEqual(ok("Heat -5 to 5"), { label: "Heat", type: "int", min: -5, max: 5, default: 5 });
  assert.deepEqual(ok("Debt from 0 to 100 starting at 20"), { label: "Debt", type: "int", min: 0, max: 100, default: 20 });
  assert.deepEqual(ok("Supplies 4"), { label: "Supplies", type: "int", min: 0, default: 4 });
  assert.deepEqual(ok("Favor"), { label: "Favor", type: "int", min: 0, default: 0 });
  assert.equal(ok("Map found yes/no").type, "boolean");
  assert.equal(ok("Door open?").label, "Door open");
  assert.deepEqual(ok("Season: thaw, bloom, ember, frost").options, ["thaw", "bloom", "ember", "frost"]);
  assert.deepEqual(ok("Tide one of low, high"), { label: "Tide", type: "enum", options: ["low", "high"], default: "low" });
  assert.deepEqual(ok("Mood = calm and wary"), { label: "Mood", type: "string", default: "calm and wary" });
  for (const [l, why] of [["Bad 5 to 1", /smaller/], ["x".repeat(41), /longer than 40/], ["Fact 3", /command word/], ["", /Write something/]]) {
    const r = G.readField(l);
    assert.equal(r.ok, false, l); assert.match(r.error, why);
  }
  assert.deepEqual(G.readPerson("Ione: the last ferryman"), { name: "Ione", facts: "the last ferryman" });
  assert.deepEqual(G.readPerson("Captain Odo - hears engines"), { name: "Captain Odo", facts: "hears engines" });
  assert.deepEqual(G.readPerson("Wren"), { name: "Wren", facts: "" });
});

test("a world built from answers is ordinary: valid, verifiable, at its first place, and nothing more than was said", () => {
  const a = { name: "Hollowmere", truth: "Rivers flow uphill.", counts: "Light 0 to 10, starts 6\nMap found yes/no\nSeason: thaw, frost",
    place: { name: "The Bell Market", text: "A bronze bell rings by itself.", next: "Salt Steps" }, people: "Ione: the last ferryman\nWren",
    stats: "Nerve, Wits", law: { when: "every turn", then: "Light -1" } };
  const b = G.build(a, { now: NOW, id: "w-holl", seed: 9 });
  assert.ok(b.ok, b.error);
  const w = b.world;
  assert.deepEqual(M.validateWorld(w), { ok: true, errors: [] });
  assert.deepEqual(M.verifyHistory(w), []);
  assert.equal(w.turns, 0);
  assert.deepEqual(w.fields.map((f) => [f.label, w.values[f.id]]), [["Light", 6], ["Map found", false], ["Season", "thaw"]]);
  assert.deepEqual(w.characters.map((c) => [c.name, c.stats]), [["Ione", { nerve: 1, wits: 1 }], ["Wren", { nerve: 1, wits: 1 }]]);
  assert.deepEqual(w.places.map((p) => p.name), ["The Bell Market", "Salt Steps"]);
  assert.equal(w.places.find((p) => p.id === w.marks.at).name, "The Bell Market");
  assert.deepEqual(w.rules.map((r) => [r.when, r.then]), [["every turn", "Light -1"]]);
  assert.equal((w.events || []).length + (w.quests || []).length + (w.relations || []).length, 0, "nothing the owner didn't say");
  assert.equal(b.said.length, 9);
  // the same answers build the same world (places and laws get fresh ids, like any author's)
  const again = G.build(a, { now: NOW, id: "w-holl", seed: 9 });
  assert.deepEqual(again.said, b.said);
  assert.deepEqual(again.world.values, w.values);
  // the law runs, and the storyteller can tell the new world at once
  const t = T.tell(w, REG, T.loom(w, "Ione searches the market"));
  assert.ok(t.ok, (t.errors || []).join());
  const r = M.commit(w, w.rev, t.proposal, { now: NOW });
  assert.ok(r.ok, r.error);
  assert.ok(r.world.values.light <= 5, "the first law answered the told turn");
  const plainTurn = M.commit(w, w.rev, M.step(w, "The bell rings once"), { now: NOW });
  assert.equal(plainTurn.world.values.light, 5, "the first law answers every turn, exactly as written");
});

test("the barest world is just a name; every part can be left out", () => {
  const b = G.build({ name: "Nothing Yet" }, { now: NOW });
  assert.ok(b.ok, b.error);
  assert.deepEqual([b.world.fields.length, b.world.characters.length, (b.world.places || []).length, (b.world.rules || []).length], [0, 0, 0, 0]);
  assert.deepEqual(M.verifyHistory(b.world), []);
  assert.deepEqual(b.said, []);
});

test("each bad answer points back to its own card", () => {
  assert.deepEqual(G.build({}), { ok: false, step: "name", error: "The world needs a name." });
  assert.equal(G.build({ name: "x", counts: "Light 3\nlight 4" }).step, "counts");
  assert.equal(G.build({ name: "x", counts: "Bad 9 to 2" }).step, "counts");
  assert.equal(G.build({ name: "x", law: { when: "whenever", then: "Light -1" } }).step, "law");
  assert.equal(G.build({ name: "x", law: { when: "every turn" } }).step, "law");
  assert.equal(G.build({ name: "x", counts: "Light 3", law: { when: "every turn", then: "Gold +1" } }).step, "law");
  assert.equal(G.build({ name: "x", place: { name: "A", next: "A" } }).step, "place");
});

test("law suggestions come only from what the owner has already said", () => {
  const s = G.lawSparks({ counts: "Light 0 to 10\nMap found?", place: { name: "Dock" } });
  assert.deepEqual(s.when, ["every turn", "every 3 turns", "Light <= 0", "Map found", "at Dock"]);
  assert.deepEqual(s.then, ["Light -1", "toggle Map found", "fact: The world remembers"]);
  assert.ok(G.STEPS[0].id === "void" && G.STEPS.at(-1).id === "begin");
  for (const v of Object.values(G.SPARKS)) assert.ok(v.length >= 3);
});
