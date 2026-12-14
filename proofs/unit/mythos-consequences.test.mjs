/* Mythos consequences the storyteller sets in motion: a lie that works now comes out turns later (or at once if it
   fails); harm done to a place is remembered there and makes the next deed there harder; rest restores the most worn
   thing a rest can mend and spends a supply. Everything goes through the engine as ordinary, undoable changes.
   Synthetic fixtures only. */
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

function world(seed = 9, values = {}) {
  tick = 0;
  let w = M.createWorld({ id: "w-conseq", name: "The Salt Drift", seed, now: T0,
    fields: [{ label: "Health", type: "int", min: 0, max: 10, default: values.health ?? 4 }, { label: "Food", type: "int", min: 0, max: 9, default: values.food ?? 3 },
      { label: "Gold", type: "int", min: 0, max: 99, default: 2 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-ilo", name: "Ilo" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  for (const label of ["Wits", "Grit", "Heart"]) d({ op: "addStat", stat: { label, type: "int", min: 0, max: 10, default: 3 } });
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Gulls and rope." } });
  d({ op: "addRelation", item: { id: "r-trust", a: "Mara", b: "Ilo", label: "Trust", value: 1, min: -5, max: 5 } });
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
/* tell an intent through the storyteller and keep the turn, as the page does after Confirm */
function told(w, intent) {
  const s = T.loom(w, intent);
  assert.ok(!s.error, s.error);
  const t = T.tell(w, REG, s);
  assert.ok(t.ok, (t.errors || []).join(" | "));
  const r = M.commit(w, w.rev, t.proposal, { now: now() });
  assert.ok(r.ok, r.error);
  return { s, w: r.world, p: t.proposal };
}
const trust = (w) => w.relations.find((r) => r.id === "r-trust").value;
const remembers = (w, who) => M.memoriesOf(w, who);
/* find a seed where the told check comes out the way a test needs */
function seeded(intent, want) {
  for (let seed = 1; seed < 400; seed++) {
    const w = world(seed), s = T.loom(w, intent), t = T.tell(w, REG, s);
    const roll = (t.proposal.rolls || []).find((x) => x.outcome);
    if (roll && roll.outcome === want) return w;
  }
  throw new Error("no seed gives " + want);
}

test("a lie the storyteller tells is a check whose cost is foretold, not paid", () => {
  const s = T.loom(world(), "Mara lies to Ilo about the missing gold");
  const chk = s.effects.find((e) => /^check /.test(e));
  assert.ok(chk, s.effects.join(" | "));
  assert.match(chk, /then .*in 3 turns: Ilo remembers: Mara deceived them/);
  assert.match(chk, /in 3 turns: Mara and Ilo Trust -2/);
  assert.match(chk, /else .*Ilo remembers: Mara deceived them/);
  assert.ok(!/stood by them|let them down/.test(chk), "a lie replaces the ordinary stood-by and let-down memories");
  assert.ok(s.why.some((x) => /comes? out/.test(x)), s.why.join(" | "));
});

test("a lie that works comes out three turns later, with the bond falling then", () => {
  let w = seeded("Mara lies to Ilo about the missing gold", "success");
  const before = trust(w);
  let r = told(w, "Mara lies to Ilo about the missing gold"); w = r.w;
  assert.equal(trust(w), before, "nothing comes out yet");
  assert.ok(!remembers(w, "Ilo").some((m) => /deceived/.test(m)));
  assert.equal(M.foretold(w).length, 2);
  w = turn(w, "Mara watches the gulls");
  w = turn(w, "Ilo coils the rope");
  assert.equal(trust(w), before, "still hidden after two turns");
  w = turn(w, "Mara counts the casks");
  assert.equal(trust(w), before - 2, "it comes out on the third");
  assert.ok(remembers(w, "Ilo").some((m) => /Mara deceived them/.test(m)));
  assert.equal(M.foretold(w).length, 0);
});

test("a lie that fails is found out at once", () => {
  let w = seeded("Mara lies to Ilo about the missing gold", "failure");
  const before = trust(w);
  w = told(w, "Mara lies to Ilo about the missing gold").w;
  assert.equal(trust(w), before - 2);
  assert.ok(remembers(w, "Ilo").some((m) => /Mara deceived them/.test(m)));
  assert.equal(M.foretold(w).length, 0);
});

test("being deceived counts as a grudge: harder next time, and the offer becomes making amends", () => {
  const w = turn(world(), "Ilo remembers: Mara deceived them at Gull Dock");
  const plan = T.loom(w, "Mara asks Ilo for help with the sail");
  assert.ok(plan.why.some((x) => /bar is 2 higher/.test(x)), plan.why.join(" | "));
  assert.equal(T.offers(w, "c-mara")[0].label, "Make amends with Ilo");
});

test("harm done to a place is remembered there on success and raises the bar for that person there", () => {
  const s = T.loom(world(), "Mara smashes the harbour crates for scrap");
  assert.ok(s.effects.some((e) => /then .*Gull Dock remembers: Mara smashed things/.test(e)), s.effects.join(" | "));
  let w = seeded("Mara smashes the harbour crates for scrap", "success");
  w = told(w, "Mara smashes the harbour crates for scrap").w;
  assert.ok(remembers(w, "Gull Dock").some((m) => /Mara smashed things/.test(m)));
  const next = T.loom(w, "Mara searches the dock for a boat");
  assert.ok(next.why.some((x) => /Gull Dock remembers what Mara did here, so the bar is 1 higher/.test(x)), next.why.join(" | "));
  assert.match(next.narration, /Gull Dock remembers: Mara smashed things/);
  /* same world, same dice: only who the place remembers differs, and the bar is exactly 1 higher for the one it holds it against */
  const vs = (x) => Number(/ vs (\d+)/.exec(T.loom(x, "Mara searches the dock for a boat").effects.find((e) => /^check /.test(e)))[1]);
  assert.equal(vs(turn(world(), "Gull Dock remembers: Mara smashed things")), vs(turn(world(), "Gull Dock remembers: Ilo smashed things")) + 1);
  const other = T.loom(w, "Ilo searches the dock for a boat");
  assert.ok(!other.why.some((x) => /remembers what/.test(x)), "the place holds it against Mara, not Ilo");
});

test("burning an item one carries is spending it, not harming the place", () => {
  let w = world();
  const d = M.define(w, w.rev, { op: "addItem", item: { id: "i-oil", name: "Lamp oil", qty: 1, holder: "Mara" } }, { now: now() });
  assert.ok(d.ok, d.error); w = d.world;
  const s = T.loom(w, "Mara burns the Lamp oil to signal the ship");
  assert.ok(!s.effects.some((e) => /remembers: Mara/.test(e)), s.effects.join(" | "));
});

test("rest restores the most worn thing a rest mends, spends one supply, and needs no roll", () => {
  let w = world(9, { health: 4, food: 3 });
  const r = told(w, "Mara makes camp for the night");
  assert.deepEqual(r.s.effects, ["Health +2", "Food -1"]);
  assert.equal((r.p.rolls || []).filter((x) => x.why !== "fate").length, 0);
  assert.equal(r.w.values[r.w.fields.find((f) => f.label === "Health").id], 6);
  assert.equal(r.w.values[r.w.fields.find((f) => f.label === "Food").id], 2);
  /* never past the top */
  w = world(9, { health: 9, food: 0 });
  const top = T.loom(w, "the party rests");
  assert.deepEqual(top.effects, ["Health +1"], "only up to the top, and no food to spend");
  assert.ok(top.why.some((x) => /costs nothing/.test(x)), top.why.join(" | "));
  /* nothing to mend: told as story only */
  const fresh = T.loom(world(9, { health: 10 }), "Mara rests");
  assert.deepEqual(fresh.effects, []);
  assert.match(fresh.narration, /no one is tired/);
});

test("a tired party is offered camp, and the camp offer tells like typed words", () => {
  const w = world(9, { health: 3 });
  const o = T.offers(w, "c-mara", 6);
  const camp = o.find((x) => x.label === "Make camp");
  assert.ok(camp, o.map((x) => x.label).join(" | "));
  assert.equal(camp.kind, "rest");
  const r = told(w, camp.intent);
  assert.ok(M.validateWorld(r.w).ok);
  assert.ok(!T.offers(world(9, { health: 8 }), "c-mara", 6).some((x) => x.label === "Make camp"), "no camp when no one is worn down");
});

test("every new consequence undoes cleanly", () => {
  let w = seeded("Mara lies to Ilo about the missing gold", "success");
  const start = M.digest(w);
  w = told(w, "Mara lies to Ilo about the missing gold").w;
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(M.digest(u.world), start);
  assert.equal(M.foretold(u.world).length, 0);
});

test("another storyteller is told these consequences exist, and an answer using them is accepted as written", () => {
  const w = world();
  const text = T.prompt(w, REG, "Mara lies to Ilo");
  assert.match(text, /consequences that last/);
  assert.match(text, /deceived them/);
  const r = T.tell(w, REG, { narration: "Mara swears the gold was never there.", effects: ["in 3 turns: Ilo remembers: Mara deceived them", "in 3 turns: Mara and Ilo Trust -2", "Gull Dock remembers: Mara lied on the quay"], source: "paste" });
  assert.ok(r.ok, (r.errors || []).join(" | "));
  const k = M.commit(w, w.rev, r.proposal, { now: now() });
  assert.ok(k.ok, k.error);
  assert.equal(M.foretold(k.world).length, 2);
  assert.ok(M.memoriesOf(k.world, "Gull Dock").some((m) => /lied on the quay/.test(m)));
});
