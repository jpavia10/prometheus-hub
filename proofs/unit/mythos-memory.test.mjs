/* Mythos memories: places and people remember what happened. A memory is an ordinary fact ("<who> remembers: <what>"),
   so it is undone, branched, replayed and saved like any other; rules can test it; the storyteller makes the people in a
   scene remember how it went, and what they remember changes the next thing between them. Synthetic fixtures only. */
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
  let w = M.createWorld({ id: "w-mem", name: "The Salt Drift", seed: 4242, now: T0,
    fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 8 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-ilo", name: "Ilo" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addStat", stat: { label: "Heart", type: "int", min: -3, max: 10, default: 2 } });
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Gulls and rope." } });
  d({ op: "addPlace", item: { id: "p-reef", name: "Glass Reef", text: "Green water.", links: ["Gull Dock"] } });
  d({ op: "addRelation", item: { id: "r-trust", a: "Mara", b: "Ilo", label: "Trust", value: 1, min: -5, max: 5 } });
  d({ op: "addRule", item: { id: "ru-grudge", name: "An old grudge", when: "Ilo remembers let them down", then: "Hull -1", once: true } });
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

test("a place remembers, and says so when the party comes back", () => {
  let w = world();
  w = turn(w, "Gull Dock remembers: the hull scraped the piles here");
  assert.deepEqual(M.memoriesOf(w, "Gull Dock"), ["the hull scraped the piles here"]);
  w = turn(w, "go to Glass Reef");
  const back = M.step(w, "go to Gull Dock");
  assert.ok(back.ok);
  assert.ok(back.story.some((b) => b.kind === "place" && /Gull Dock remembers: the hull scraped the piles here/.test(b.text)), JSON.stringify(back.story));
});

test("a person's memory travels with them, is tested by rules, and is undone like any fact", () => {
  let w = world();
  w = turn(w, "Ilo remembers: Mara let them down at Gull Dock");
  assert.equal(w.values.hull, 7, "the grudge rule fired on the next turn's check");
  w = turn(w, "go to Glass Reef");
  assert.deepEqual(M.memoriesOf(w, "Ilo"), ["Mara let them down at Gull Dock"], "still remembered at another place");
  /* undo walks it back, and the memory goes with it */
  let u = w;
  for (let i = 0; i < 2; i++) { const r = M.undo(u, u.rev, { now: now() }); assert.ok(r.ok, r.error); u = r.world; }
  assert.deepEqual(M.memoriesOf(u, "Ilo"), []);
  assert.equal(u.values.hull, 8);
});

test("memories are refused with a reason when nobody can hold them, and never crash a check", () => {
  const w = world();
  const bad = M.step(w, "Marra remembers: something");
  assert.equal(bad.ok, false); assert.match(bad.errors[0], /no place or person called "Marra"/);
  const long = M.step(w, "Ilo remembers: " + "x".repeat(400));
  assert.equal(long.ok, false);
  const inCheck = M.step(w, "check Heart vs 1 with Mara then Ilo remembers: Mara stood by them else Hull -1");
  assert.ok(inCheck.ok, (inCheck.errors || []).join(" | "));
  const r = M.commit(w, w.rev, inCheck, { now: now() });
  assert.deepEqual(M.memoriesOf(r.world, "Ilo"), ["Mara stood by them"]);
  assert.equal(M.step(w, "check Heart vs 1 with Mara then Nobody remembers: x").ok, false);
});

test("the storyteller makes a partner remember how it went, and that memory moves the next bar", () => {
  let w = world();
  const plan = T.loom(w, "Mara comforts Ilo");
  const check = plan.effects.find((e) => /^check /.test(e));
  assert.match(check, /then .*Ilo remembers: Mara stood by them at Gull Dock/);
  assert.match(check, /else .*Ilo remembers: Mara let them down at Gull Dock/);
  assert.ok(plan.why.some((x) => /will remember/.test(x)));
  const base = Number(/vs (\d+)/.exec(check)[1]);
  /* the same intent after a let-down is 2 harder and says why; after being stood by, 1 easier */
  const sour = turn(w, "Ilo remembers: Mara let them down at Gull Dock");
  const p2 = T.loom(sour, "Mara comforts Ilo"), c2 = p2.effects.find((e) => /^check /.test(e));
  assert.ok(p2.why.some((x) => /let down by Mara, so the bar is 2 higher/.test(x)), p2.why.join(" | "));
  assert.match(p2.narration, /Ilo hasn't forgotten/);
  const warm = turn(w, "Ilo remembers: Mara stood by them at Gull Dock");
  const p3 = T.loom(warm, "Mara comforts Ilo");
  assert.ok(p3.why.some((x) => /standing by them, so the bar is 1 lower/.test(x)));
  assert.ok(Number(/vs (\d+)/.exec(c2)[1]) >= 2 && base > 0);
  /* the plan goes through the engine like any proposal: it previews, commits and the memory lands */
  const t = T.tell(w, REG, T.loom(w, "Mara comforts Ilo"));
  assert.ok(t.ok, (t.errors || []).join(" | "));
  const r = M.commit(w, w.rev, t.proposal, { now: now() });
  assert.ok(r.ok, r.error);
  assert.equal(M.memoriesOf(r.world, "Ilo").length, 1);
});

test("an AI storyteller sees what places and people remember, and the grammar to add one", () => {
  const w = turn(turn(world(), "Ilo remembers: Mara stood by them"), "Glass Reef remembers: a green light under the water");
  const brief = M.modelBrief(w, REG);
  assert.ok(brief.grammar.some((g) => /remembers:/.test(g)));
  assert.deepEqual(brief.memories.find((m) => m.who === "Ilo").remembers, ["Mara stood by them"]);
  assert.deepEqual(brief.memories.find((m) => m.who === "Glass Reef").remembers, ["a green light under the water"]);
  /* a model that proposes a memory for someone who doesn't exist is refused, with the reason */
  const parsed = T.parse(JSON.stringify({ narration: "A gull watches.", effects: ["The gull remembers: everything"] }));
  assert.ok(parsed.ok, parsed.error);
  const s = T.tell(w, REG, parsed.suggestion || parsed.answer || parsed.value);
  assert.equal(s.ok, false);
  assert.ok((s.errors || []).some((e) => /no place or person called "The gull"/.test(e)), JSON.stringify(s.errors));
});
