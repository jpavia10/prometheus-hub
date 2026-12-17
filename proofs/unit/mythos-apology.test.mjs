/* Mythos R20: what an apology means. Its meaning comes from what the world recorded: the wrong (a lie, a theft, being
   let down), whether it is a first offence or a repeat after earlier amends, how long ago it happened, the bond between
   the two, where they stand, and what the one apologising carries. Social deeds are staked on the relationship, never
   on coin or supplies; an apology with nothing to forgive is story only. Synthetic fixtures only. */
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

/* a small invented world: something to gain (Coin), something to spend (Food), two people, two places, two things */
function world({ seed = 9, trust = -1, memories = [], at = "Gull Dock", idle = 0 } = {}) {
  tick = 0;
  let w = M.createWorld({ id: "w-apology", name: "The Salt Drift", seed, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 99, default: 3 }, { label: "Food", type: "int", min: 0, max: 9, default: 4 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-ilo", name: "Ilo" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  for (const label of ["Wits", "Heart"]) d({ op: "addStat", stat: { label, type: "int", min: 0, max: 10, default: 3 } });
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Gulls and rope." } });
  d({ op: "addPlace", item: { id: "p-steps", name: "Salt Steps", text: "Worn stone." } });
  d({ op: "addRelation", item: { id: "r-trust", a: "Mara", b: "Ilo", label: "Trust", value: trust, min: -5, max: 5 } });
  d({ op: "addItem", item: { id: "i-lantern", name: "Lantern" } });
  d({ op: "addItem", item: { id: "i-shell", name: "Shell" } });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", at), { now: now() });
  assert.ok(r.ok, r.error); w = r.world;
  for (const m of memories) w = turn(w, m);
  for (let i = 0; i < idle; i++) w = turn(w, "Ilo watches the gulls");
  return w;
}
function turn(w, action) {
  const p = M.step(w, action);
  assert.ok(p.ok, (p.errors || []).join(" | "));
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
/* the storyteller's plan must read as ordinary engine grammar and commit like any turn */
function told(w, intent) {
  const s = T.loom(w, intent);
  assert.ok(!s.error, s.error);
  const t = T.tell(w, REG, s);
  assert.ok(t.ok, (t.errors || []).join(" | ") + " :: " + s.effects.join(" | "));
  assert.deepEqual(t.dropped || [], []);
  const r = M.commit(w, w.rev, t.proposal, { now: now() });
  assert.ok(r.ok, r.error);
  return { s, w: r.world, roll: (t.proposal.rolls || []).find((x) => x.outcome) };
}
/* the first seed whose roll comes out as wanted; everything else about the world is the same */
function seeded(opts, intent, want) {
  for (let seed = 1; seed < 400; seed++) {
    const w = world({ ...opts, seed }), t = T.tell(w, REG, T.loom(w, intent));
    const roll = (t.proposal.rolls || []).find((x) => x.outcome);
    if (roll && roll.outcome === want) return w;
  }
  throw new Error("no seed gives " + want);
}
const check = (s) => s.effects.find((e) => /^check /.test(e)) || "";
const vs = (s) => Number(/ vs (\d+)/.exec(check(s))[1]);
const thenOf = (s) => /then (.*?)(?: else |$)/.exec(check(s))[1];
const elseOf = (s) => (/ else (.*)$/.exec(check(s)) || [])[1] || "";
const trust = (w) => w.relations.find((r) => r.id === "r-trust").value;
const labels = (w) => T.offers(w, "c-mara", 6).map((o) => o.label);
const said = (s, re) => s.why.some((x) => re.test(x));
const LETDOWN = "Ilo remembers: Mara let them down at Gull Dock";
const DECEIVED = "Ilo remembers: Mara deceived them at Gull Dock";

test("social deeds are staked on the relationship: no coin won and no food spent, for any seed", () => {
  for (let seed = 1; seed <= 30; seed++) {
    for (const [memories, intent] of [[[LETDOWN], "Mara apologizes to Ilo"], [[], "Mara comforts Ilo"], [[LETDOWN], "Mara comforts Ilo"], [[], "Mara talks with Ilo"]]) {
      const s = T.loom(world({ seed, memories }), intent);
      assert.doesNotMatch(s.effects.join(" | "), /\bCoin\b|\bFood\b/, `${intent} (seed ${seed}): ${s.effects.join(" | ")}`);
    }
  }
  const s = T.loom(world({ memories: [LETDOWN] }), "Mara comforts Ilo");
  assert.ok(said(s, /how they stand with each other/), s.why.join(" | "));
  /* a material stake appears only when the player names it */
  assert.match(T.loom(world(), "Mara bargains with Ilo for Coin").effects.join(" | "), /Coin \+/);
  /* and a deed that isn't between two people still has its material stakes */
  assert.match(T.loom(world(), "Mara searches the crates").effects.join(" | "), /Coin \+|Food -/);
});

test("a first offence: the apology can close the grudge and warm the bond; refused, it breaks nothing", () => {
  const s = T.loom(world({ memories: [LETDOWN] }), "Mara apologizes to Ilo");
  assert.match(thenOf(s), /Ilo remembers: Mara made amends at Gull Dock/);
  assert.match(thenOf(s), /Mara and Ilo Trust \+1/);
  assert.equal(elseOf(s), "");
  assert.ok(said(s, /holds a grudge/) && said(s, /nothing more is broken/));
  assert.ok(!said(s, /sorry counts for less/));
  assert.deepEqual(labels(world({ memories: [LETDOWN] })).filter((l) => /amends/.test(l)), ["Make amends with Ilo"]);
});

test("a repeat offence after amends: harder, and even accepted it means less; refused, it costs trust", () => {
  const memories = [LETDOWN, "Ilo remembers: Mara made amends at Gull Dock", "Ilo remembers: Mara let them down at Salt Steps"];
  const w = world({ memories });
  assert.ok(labels(w).includes("Make amends with Ilo once more"));
  assert.ok(!labels(w).includes("Make amends with Ilo"));
  const s = T.loom(w, "Mara apologizes to Ilo once more");
  assert.ok(said(s, /made amends once before and then wronged Ilo again, so sorry counts for less: the bar is 2 higher/), s.why.join(" | "));
  assert.match(thenOf(s), /Ilo remembers: Mara made amends again at Gull Dock/);
  assert.doesNotMatch(thenOf(s), /Trust \+1/);
  assert.match(elseOf(s), /Mara and Ilo Trust -1/);
  /* the same wrong as a first offence sets a lower bar on the same world revision and seed */
  const first = world({ memories: [LETDOWN, "Ilo remembers: Mara watched the gulls", "Ilo remembers: Mara let them down at Salt Steps"] });
  const s1 = T.loom(first, "Mara apologizes to Ilo once more");
  assert.equal(vs(s) - vs(s1), 2 - 1, "repeat +2, against +1 for a second unmended wrong when nothing was ever mended");
  /* played out: accepted, the grudge closes without the bond rising; refused, the bond falls */
  const won = told(seeded({ memories }, "Mara apologizes to Ilo once more", "success"), "Mara apologizes to Ilo once more");
  assert.equal(M.memoriesOf(won.w, "Ilo").slice(-1)[0], "Mara made amends again at Gull Dock");
  assert.equal(trust(won.w), -1);
  assert.ok(!labels(won.w).some((l) => /amends/.test(l)));
  const lost = told(seeded({ memories }, "Mara apologizes to Ilo once more", "failure"), "Mara apologizes to Ilo once more");
  assert.equal(trust(lost.w), -2);
  assert.ok(labels(lost.w).includes("Make amends with Ilo once more"));
});

test("a lie is harder to forgive than being let down", () => {
  const lie = T.loom(world({ memories: [DECEIVED] }), "Mara apologizes to Ilo");
  const fail = T.loom(world({ memories: [LETDOWN] }), "Mara apologizes to Ilo");
  assert.ok(said(lie, /remembers being deceived by Mara, so the bar is 2 higher/));
  assert.ok(said(lie, /A lie is harder to forgive/));
  assert.ok(!said(fail, /A lie is harder to forgive/));
  assert.ok(said(fail, /remembers being let down by Mara/));
});

test("a deep rift: an accepted apology only begins the repair, and a second sincere try can close it", () => {
  const opts = { trust: -4, memories: [DECEIVED] };
  const s = T.loom(world(opts), "Mara apologizes to Ilo");
  assert.match(thenOf(s), /Ilo remembers: Mara began to make amends at Gull Dock/);
  assert.doesNotMatch(thenOf(s), /made amends/);
  assert.ok(said(s, /a deep rift: if Ilo accepts the words, the repair only begins/), s.why.join(" | "));
  let { w } = told(seeded(opts, "Mara apologizes to Ilo", "success"), "Mara apologizes to Ilo");
  assert.equal(trust(w), -3);
  /* the grudge is still open, but softened: the offer and the next bar say so */
  assert.ok(labels(w).includes("Try again to make amends with Ilo"));
  assert.ok(T.loom(w, "Mara comforts Ilo").why.some((x) => /begun to make amends, so the bar is 1 higher/.test(x)));
  const again = T.loom(w, "Mara apologizes again to Ilo");
  assert.ok(said(again, /already accepted a first apology .* meets them halfway: the bar is 2 lower/), again.why.join(" | "));
  assert.match(thenOf(again), /Ilo remembers: Mara made amends at Gull Dock/);
  assert.ok(said(again, /finishing what the first apology began/));
  /* play the second try until it lands (each failure is its own recorded turn) */
  for (let i = 0; i < 30 && !labels(w).every((l) => !/amends/.test(l)); i++) w = told(w, "Mara apologizes again to Ilo").w;
  assert.equal(M.memoriesOf(w, "Ilo").slice(-1)[0], "Mara made amends at Gull Dock");
  assert.ok(!labels(w).some((l) => /amends/.test(l)));
});

test("still holding what was taken raises the bar; giving it back lowers it, and it changes hands only if accepted", () => {
  const opts = { memories: ["Ilo remembers: Mara stole the Lantern from them at Gull Dock"] };
  const w = world(opts);
  assert.ok(labels(w).includes("Give back the Lantern and make amends with Ilo"));
  const keep = T.loom(w, "Mara apologizes to Ilo");
  assert.ok(said(keep, /still has the Lantern the wrong was about, so the bar is 2 higher/), keep.why.join(" | "));
  assert.doesNotMatch(check(keep), /give the Lantern/);
  const offer = T.offers(w, "c-mara", 6).find((o) => /Give back/.test(o.label));
  const back = T.loom(w, offer.intent);
  assert.ok(said(back, /gives back the Lantern the wrong was about, so the bar is 3 lower/), back.why.join(" | "));
  assert.match(thenOf(back), /give the Lantern to Ilo/);
  const won = told(seeded(opts, offer.intent, "success"), offer.intent).w;
  assert.equal(won.items.find((x) => x.id === "i-lantern").holder, "c-ilo");
  assert.equal(M.memoriesOf(won, "Ilo").slice(-1)[0], "Mara made amends at Gull Dock");
  const lost = told(seeded(opts, offer.intent, "failure"), offer.intent).w;
  assert.equal(lost.items.find((x) => x.id === "i-lantern").holder || "", "", "a refused apology keeps its gift");
});

test("a gift offered with the words helps a little but doesn't buy forgiveness", () => {
  const s = T.loom(world({ memories: [LETDOWN] }), "Mara apologizes to Ilo and offers the Shell");
  assert.ok(said(s, /offers the Shell with the words; a gift helps a little \(the bar is 1 lower\)/), s.why.join(" | "));
  assert.match(thenOf(s), /give the Shell to Ilo/);
  assert.ok(!said(s, /The Shell helps, so the bar is 2 lower/), "the old blanket discount for carried things doesn't apply");
});

test("circumstances: where it happened and how long ago it was are read from the world", () => {
  const there = T.loom(world({ memories: [LETDOWN] }), "Mara apologizes to Ilo");
  assert.ok(said(there, /says it at Gull Dock, where it happened, so the bar is 1 lower/));
  const elsewhere = T.loom(world({ memories: [LETDOWN], at: "Salt Steps" }), "Mara apologizes to Ilo");
  assert.ok(!said(elsewhere, /where it happened/));
  /* the turn of the wrong comes from the log: at once is easier, long after is harder */
  assert.ok(said(there, /has only just happened|only a turn ago/), there.why.join(" | "));
  const stale = T.loom(world({ memories: [LETDOWN], idle: 11 }), "Mara apologizes to Ilo");
  assert.ok(said(stale, /left to fester for 11 turns, so the bar is 1 higher/), stale.why.join(" | "));
  /* undoing the wrong removes it from the record, and with it the grudge */
  const w = world({ memories: [LETDOWN] });
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.deepEqual(T.loom(u.world, "Mara apologizes to Ilo").effects, []);
});

test("nothing to forgive is story only: no grudge, already forgiven, trusted, or no one to hear it", () => {
  const cases = [
    [world(), /nothing to forgive/],
    [world({ memories: [LETDOWN, "Ilo remembers: Mara made amends at Gull Dock"] }), /already forgave Mara/],
    [world({ memories: [LETDOWN, "Ilo remembers: Mara stood by them"] }), /holds nothing against them/],
    [world({ memories: [LETDOWN] }), null],
  ];
  for (const [w, re] of cases.slice(0, 3)) {
    const s = T.loom(w, "Mara apologizes to Ilo");
    assert.deepEqual(s.effects, [], s.effects.join(" | "));
    assert.ok(said(s, re) && said(s, /story only/), s.why.join(" | "));
    assert.ok(T.tell(w, REG, s).ok);
  }
  const alone = T.loom(cases[3][0], "Mara says sorry");
  assert.deepEqual(alone.effects, []);
  assert.ok(said(alone, /No one here is named/));
});

test("the same world and intent always give the same apology, and every plan reads as engine grammar", () => {
  const scenes = [
    [{ memories: [LETDOWN] }, "Mara apologizes to Ilo"],
    [{ memories: [DECEIVED], trust: -4 }, "Mara makes amends with Ilo"],
    [{ memories: [LETDOWN, "Ilo remembers: Mara made amends", DECEIVED] }, "Mara asks Ilo for forgiveness"],
    [{ memories: ["Ilo remembers: Mara stole the Lantern from them"] }, "Mara gives back the Lantern to Ilo and apologizes"],
    [{ memories: [LETDOWN] }, "Mara hands the Shell to Ilo and says sorry"],
    [{ memories: [LETDOWN], trust: 5 }, "Mara apologizes to Ilo"],
    [{ memories: [LETDOWN], trust: -5 }, "Mara apologizes to Ilo"],
  ];
  for (const [opts, intent] of scenes) {
    const a = T.loom(world(opts), intent), b = T.loom(world(opts), intent);
    assert.deepEqual(a, b, intent);
    assert.ok(check(a), `${intent}: ${a.effects.join(" | ")}`);
    told(world(opts), intent);
    for (let seed = 1; seed <= 8; seed++) { const w = world({ ...opts, seed }); assert.ok(T.tell(w, REG, T.loom(w, intent)).ok, intent); }
  }
  /* handing something over while apologising is part of the apology, not a plain hand-over */
  assert.match(thenOf(T.loom(world({ memories: [LETDOWN] }), "Mara hands the Shell to Ilo and says sorry")), /give the Shell to Ilo/);
  /* a bond already at its ceiling or floor isn't pushed past it */
  assert.doesNotMatch(check(T.loom(world({ memories: [LETDOWN], trust: 5 }), "Mara apologizes to Ilo")), /Trust \+1/);
});

test("a model storyteller is told what an apology can mean", () => {
  const text = T.prompt(world({ memories: [LETDOWN] }), REG, "Mara apologizes to Ilo");
  assert.match(text, /began to make amends/);
  assert.match(text, /nothing to forgive changes nothing/);
  assert.match(text, /not coin or supplies/);
});
