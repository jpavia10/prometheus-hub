/* Mythos items: things the party carries, hands to each other, leaves in places and uses up. Every move is an ordinary
   change to the authoritative state, so it is previewed, committed, undone, replayed and branched like any other. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T = require("../../pillars/mythos/table-teller.js");
const T0 = "2026-12-14T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function isle() {
  tick = 0;
  let w = M.createWorld({ id: "w-isle", name: "Ember Isle", seed: 4242, now: T0,
    fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 8 }, { label: "Gate open", type: "boolean" }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-ilo", name: "Ilo" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addStat", stat: { label: "Wits", type: "int", min: -3, max: 10, default: 2 } });
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Salt and gulls." } });
  d({ op: "addPlace", item: { id: "p-sand", name: "Black Sand", text: "Warm underfoot.", links: ["Gull Dock"] } });
  d({ op: "addItem", item: { id: "i-glass", name: "Spyglass", holder: "Mara" } });
  d({ op: "addItem", item: { id: "i-oil", name: "Lamp oil", qty: 2 } });
  d({ op: "addItem", item: { id: "i-key", name: "Keeper's key", holder: "Black Sand", text: "Iron, salt-bitten." } });
  d({ op: "addRule", item: { id: "ru-warm", name: "Warm key", when: "has Keeper's key", then: "fact: The keeper is alive", once: true, text: "The key is warm." } });
  d({ op: "addQuest", item: { id: "q-gate", title: "Open the gate", goal: "Gate open" } });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Gull Dock"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${p.errors.join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p };
};
const item = (w, id) => w.items.find((x) => x.id === id);

test("items move between the pack, characters and places, and every move is a shown change", () => {
  let w = isle(), r;
  assert.equal(M.validateWorld(w).ok, true);
  let p = M.step(w, "get the Keeper's key");
  assert.equal(p.ok, false);
  assert.match(p.errors[0], /Keeper's key is at Black Sand/);
  r = turn(w, "go to Black Sand"); w = r.w;
  r = turn(w, "pick up the keeper's key"); w = r.w;
  assert.equal(item(w, "i-key").holder, undefined);
  assert.equal(item(w, "i-key").qty, 1, "picking up what lies here doesn't make a second one");
  assert.deepEqual(r.p.changes.map((c) => c.field).sort(), ["held.i-key", "rule.ru-warm"].sort());
  assert.ok(r.p.story.some((b) => b.kind === "item" && /goes into the pack/.test(b.text)));
  assert.ok(r.p.story.some((b) => b.kind === "rule" && b.text === "The key is warm."), "a has-condition rule fires the turn the key is carried");
  assert.ok(w.facts.includes("The keeper is alive"));
  r = turn(w, "give the Keeper's key to Ilo"); w = r.w;
  assert.equal(item(w, "i-key").holder, "c-ilo");
  assert.ok(M.readCond(w, "Ilo has Keeper's key").test(w));
  assert.equal(M.readCond(w, "Mara has Keeper's key").test(w), false);
  p = M.step(w, "take the Keeper's key from Mara");
  assert.equal(p.ok, false);
  assert.match(p.errors[0], /with Ilo/);
  r = turn(w, "take the Keeper's key from Ilo"); w = r.w;
  assert.equal(item(w, "i-key").holder, undefined);
  r = turn(w, "drop the Lamp oil"); w = r.w;
  assert.equal(item(w, "i-oil").holder, "p-sand");
  assert.equal(M.suggestActions(w, 20).filter((s) => s.kind === "item").map((s) => s.action).join(), "get the Lamp oil");
  r = turn(w, "go to Gull Dock"); w = r.w;
  p = M.step(w, "use the Lamp oil");
  assert.equal(p.ok, false);
  assert.match(p.errors[0], /at Black Sand, not with the party/);
  r = turn(w, "use the Spyglass"); w = r.w;
  assert.equal(item(w, "i-glass").qty, 0);
  assert.ok(r.p.story.some((b) => /The last Spyglass is used/.test(b.text)));
  p = M.step(w, "use the Spyglass");
  assert.equal(p.ok, false);
  assert.match(p.errors[0], /no Spyglass to use/);
  r = turn(w, "find a Spyglass"); w = r.w;
  assert.equal(item(w, "i-glass").qty, 1);
  assert.equal(item(w, "i-glass").holder, undefined, "a found item lands in the pack, not with whoever held the last one");
  r = turn(w, "Spyglass +2"); w = r.w;
  assert.equal(item(w, "i-glass").qty, 3);
  p = M.step(w, "Spyglass -4");
  assert.equal(p.ok, false, "a count never goes below zero");
  assert.equal(M.verifyHistory(w).length, 0);
});

test("ten turns with items replay to the same digests, and undo is a new revision that puts the item back", () => {
  const w0 = isle();
  let w = w0;
  for (const a of ["go to Black Sand", "get the Keeper's key", "give the Keeper's key to Mara", "drop the Lamp oil", "use the Spyglass",
    "check Wits vs 8 with Ilo then find a Spyglass else Hull -1", "get the Lamp oil", "use the Lamp oil", "go to Gull Dock", "Gate open = yes"]) w = turn(w, a).w;
  assert.equal(w.turns, 10);
  assert.ok((w.marks.done || []).includes("q-gate"));
  const rp = M.replay(w0, w.log);
  assert.equal(rp.ok, true, rp.error);
  assert.equal(M.digest(rp.world), M.digest(w));
  const before = M.stateAt(w, w.rev - 2);
  assert.equal(before.ok, true, before.error);
  const u = M.undo(w, w.rev, { now: now() });
  assert.equal(u.ok, true, u.error);
  assert.equal(u.world.rev, w.rev + 1);
  const ex = M.importWorld(JSON.stringify(M.exportWorld(u.world)));
  assert.equal(ex.ok, true, ex.error);
  assert.equal(M.digest(ex.world), M.digest(u.world));
  assert.deepEqual(ex.world.items, u.world.items);
  const stale = M.commit(w, w.rev, M.step(w, "use the Lamp oil"), { now: now() });
  assert.equal(stale.ok, true);
  const again = M.commit(stale.world, w.rev, M.step(w, "use the Lamp oil"), { now: now() });
  assert.equal(again.ok, false, "a proposal made against an old revision is refused");
});

test("a branch carries its items and moves them without touching the world it came from", () => {
  let w = isle();
  w = turn(w, "go to Black Sand").w;
  w = turn(w, "get the Keeper's key").w;
  const b = M.branch(w, w.rev, { now: now(), id: "w-branch" });
  assert.equal(b.ok, true, b.error);
  let bw = b.world;
  assert.deepEqual(bw.items, w.items);
  bw = turn(bw, "drop the Keeper's key").w;
  bw = turn(bw, "use the Lamp oil").w;
  assert.equal(item(bw, "i-key").holder, "p-sand");
  assert.equal(item(w, "i-key").holder, undefined);
  assert.equal(item(w, "i-oil").qty, 2);
});

test("definitions keep items whole: names, holders, places and characters", () => {
  const w = isle();
  const bad = (c, re) => { const r = M.define(w, w.rev, c, { now: now() }); assert.equal(r.ok, false); assert.match(r.error, re); };
  bad({ op: "removePlace", id: "p-sand" }, /Keeper's key lies at Black Sand/);
  bad({ op: "removeCharacter", id: "c-mara" }, /Mara holds the Spyglass/);
  bad({ op: "addItem", item: { name: "Spyglass" } }, /share a name|already|Two items/);
  bad({ op: "addItem", item: { name: "Hull" } }, /both a field and an item/);
  bad({ op: "addItem", item: { name: "Rope", holder: "Nowhere Bay" } }, /no one or nowhere/);
  bad({ op: "addItem", item: { name: "Rope", qty: -1 } }, /count is 0 to/);
  const ok = M.define(w, w.rev, { op: "updateItem", id: "i-glass", item: { name: "Spyglass", holder: "" } }, { now: now() });
  assert.equal(ok.ok, true, ok.error);
  assert.equal(item(ok.world, "i-glass").holder, undefined);
  const gone = M.define(ok.world, ok.world.rev, { op: "removeItem", id: "i-oil" }, { now: now() });
  assert.equal(gone.ok, true, gone.error);
  assert.equal(M.verifyHistory(gone.world).length, 0);
});

test("damaged items are refused on load", () => {
  const w = isle();
  const damaged = (patch) => { const x = JSON.parse(JSON.stringify(w)); patch(x); return M.validateWorld(x); };
  assert.equal(damaged((x) => { x.items[0].holder = "c-ghost"; }).ok, false);
  assert.equal(damaged((x) => { x.items[0].qty = 1.5; }).ok, false);
  assert.equal(damaged((x) => { x.items[0].glow = true; }).ok, false);
  assert.equal(damaged((x) => { x.items = []; }).ok, false);
});

test("the storyteller sees items: it picks up what lies here, hands things over, finds them by searching and spends what is burned", () => {
  let w = isle();
  w = turn(w, "go to Black Sand").w;
  const pick = T.loom(w, "pick up the keeper's key");
  assert.deepEqual(pick.effects, ["get the Keeper's key"]);
  const search = T.loom(w, "Mara searches the sand");
  assert.match(search.effects[0], /^check Wits vs \d+ with Mara then get the Keeper's key/);
  const give = T.loom(w, "Mara gives the Spyglass to Ilo");
  assert.deepEqual(give.effects, ["give the Spyglass to Ilo"]);
  const burn = T.loom(w, "Ilo burns the Lamp oil to signal the ship");
  assert.equal(burn.effects[0], "use the Lamp oil");
  assert.ok(burn.why.some((x) => /helps, so the bar is 2 lower/.test(x)));
  for (const s of [pick, search, give, burn]) {
    const t = T.tell(w, null, s);
    assert.equal(t.ok, true, (t.errors || []).join(" | "));
  }
  const brief = M.modelBrief(w, null);
  assert.deepEqual(brief.items.map((x) => `${x.name}:${x.count}:${x.with}`), ["Spyglass:1:Mara", "Lamp oil:2:the party", "Keeper's key:1:at Black Sand"]);
  assert.ok(brief.grammar.some((g) => /give <Item> to <Name>/.test(g)));
  const dropped = T.parse('{"narration":"The tide turns.","effects":["give the Spyglass to Nobody"]}');
  const told = T.tell(w, null, dropped.suggestion);
  assert.equal(told.ok, false, "a storyteller can't hand an item to someone who isn't in the world");
});
