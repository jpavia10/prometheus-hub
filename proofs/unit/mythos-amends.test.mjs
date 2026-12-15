/* Mythos amends: an apology to someone who holds a grudge can close it. The newest memory between two people is the
   one that counts, so a grudge can be mended, and a new betrayal opens it again. A failed apology breaks nothing new.
   Everything goes through the engine as ordinary, undoable changes. Synthetic fixtures only. */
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

function world(seed = 9, grudge = true) {
  tick = 0;
  let w = M.createWorld({ id: "w-amends", name: "The Salt Drift", seed, now: T0,
    fields: [{ label: "Food", type: "int", min: 0, max: 9, default: 3 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-ilo", name: "Ilo" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  for (const label of ["Wits", "Heart"]) d({ op: "addStat", stat: { label, type: "int", min: 0, max: 10, default: 3 } });
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Gulls and rope." } });
  d({ op: "addRelation", item: { id: "r-trust", a: "Mara", b: "Ilo", label: "Trust", value: -1, min: -5, max: 5 } });
  let r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Gull Dock"), { now: now() });
  assert.ok(r.ok, r.error); w = r.world;
  if (grudge) w = turn(w, "Ilo remembers: Mara let them down at Gull Dock");
  return w;
}
function turn(w, action) {
  const p = M.step(w, action);
  assert.ok(p.ok, (p.errors || []).join(" | "));
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
function told(w, intent) {
  const s = T.loom(w, intent);
  assert.ok(!s.error, s.error);
  const t = T.tell(w, REG, s);
  assert.ok(t.ok, (t.errors || []).join(" | "));
  const r = M.commit(w, w.rev, t.proposal, { now: now() });
  assert.ok(r.ok, r.error);
  return { s, w: r.world, p: t.proposal };
}
function seeded(intent, want, grudge = true) {
  for (let seed = 1; seed < 400; seed++) {
    const w = world(seed, grudge), t = T.tell(w, REG, T.loom(w, intent));
    const roll = (t.proposal.rolls || []).find((x) => x.outcome);
    if (roll && roll.outcome === want) return w;
  }
  throw new Error("no seed gives " + want);
}
const trust = (w) => w.relations.find((r) => r.id === "r-trust").value;
const offers = (w) => T.offers(w, "c-mara", 6).map((o) => o.label);

test("an apology to someone holding a grudge offers to close it, and a failure breaks nothing new", () => {
  const w = world();
  assert.ok(offers(w).includes("Make amends with Ilo"));
  const s = T.loom(w, "Mara apologizes to Ilo");
  const fx = s.effects.join(" | ");
  assert.match(fx, /then .*Ilo remembers: Mara made amends at Gull Dock/);
  assert.match(fx, /Mara and Ilo Trust \+1/);
  assert.doesNotMatch(fx, /let them down|Trust -1|stood by/);
  assert.ok(s.why.some((x) => /holds a grudge/.test(x) && /put to rest/.test(x)));
  assert.ok(s.why.some((x) => /bar is 2 higher/.test(x)), "the grudge still makes the apology itself harder");
});

test("an apology that lands closes the grudge: no more amends offered, no grudge bar, and the story says so", () => {
  const { w } = told(seeded("Mara apologizes to Ilo", "success"), "Mara apologizes to Ilo");
  assert.equal(M.memoriesOf(w, "Ilo").slice(-1)[0], "Mara made amends at Gull Dock");
  assert.equal(trust(w), 0);
  assert.ok(!offers(w).includes("Make amends with Ilo"));
  const next = T.loom(w, "Mara comforts Ilo");
  assert.ok(!next.why.some((x) => /bar is 2 higher/.test(x)));
  assert.match(next.narration, /Ilo has let the old hurt go/);
});

test("a failed apology leaves the grudge and the bond as they were", () => {
  const { w } = told(seeded("Mara apologizes to Ilo", "failure"), "Mara apologizes to Ilo");
  assert.equal(trust(w), -1);
  assert.ok(!M.memoriesOf(w, "Ilo").some((m) => /made amends/.test(m)));
  assert.ok(offers(w).includes("Make amends with Ilo"));
});

test("the newest memory counts: a betrayal after amends opens the grudge again", () => {
  let { w } = told(seeded("Mara apologizes to Ilo", "success"), "Mara apologizes to Ilo");
  w = turn(w, "Ilo remembers: Mara deceived them");
  /* R20: a grudge reopened after amends is offered as what it is, a repeat apology (see mythos-apology.test.mjs) */
  assert.ok(offers(w).includes("Make amends with Ilo once more"));
  assert.ok(T.loom(w, "Mara comforts Ilo").why.some((x) => /bar is 2 higher/.test(x)));
});

test("standing by someone after a grudge also outweighs it, as the newest memory", () => {
  let w = world();
  w = turn(w, "Ilo remembers: Mara stood by them");
  assert.ok(!offers(w).includes("Make amends with Ilo"));
  assert.ok(T.loom(w, "Mara comforts Ilo").why.some((x) => /bar is 1 lower/.test(x)));
});

test("an apology with nothing to forgive is story only (R20: it used to be staked like an ordinary kindness)", () => {
  const s = T.loom(world(9, false), "Mara apologizes to Ilo");
  assert.deepEqual(s.effects, []);
  assert.ok(s.why.some((x) => /nothing to forgive/.test(x)), s.why.join(" | "));
});

test("undoing the apology brings the grudge back", () => {
  const { w } = told(seeded("Mara apologizes to Ilo", "success"), "Mara apologizes to Ilo");
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.ok(offers(u.world).includes("Make amends with Ilo"));
  assert.equal(trust(u.world), -1);
});

test("a model storyteller is told that amends can close a grudge", () => {
  const brief = JSON.stringify(T.prompt(world(), REG, "Mara apologizes to Ilo"));
  assert.match(brief, /made amends/);
});
