/* Mythos R14 Codex: a world's own kinds of thing (whatever this world has: guilds, laws, moons, ships) and the entries of
   each kind, with traits the author defines. Nothing is predefined, entry traits are ordinary authoritative state, so
   rules read them, turns change them, and undo, history, branches and older saves all hold. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T0 = "2026-12-15T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function harbor() {
  tick = 0;
  let w = M.createWorld({ id: "w-harbor", name: "Tidewater", seed: 1515, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 99, default: 5 }],
    characters: [{ id: "c-mara", name: "Mara" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; };
  d({ op: "addPlace", item: { id: "p-quay", name: "Salt Quay" } });
  d({ op: "addKind", kind: { id: "k-guild", label: "Guild", text: "Those who hold a trade." } });
  d({ op: "addTrait", kind: "k-guild", trait: { label: "Standing", type: "int", min: -5, max: 5, default: 0 } });
  d({ op: "addTrait", kind: "k-guild", trait: { label: "Mood", type: "enum", options: "calm, wary, hostile" } });
  d({ op: "addKind", kind: { id: "k-law", label: "Law" } });
  d({ op: "addEntity", entity: { id: "e-nets", kind: "Guild", name: "Netmenders", place: "Salt Quay", values: { standing: 1 } } });
  d({ op: "addEntity", entity: { id: "e-toll", kind: "k-law", name: "Harbor toll", text: "Every hull pays at the chain." } });
  return w;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p };
};
const ent = (w, id) => w.entities.find((e) => e.id === id);

test("a new world has no kinds or codex, and its digest is the one an older engine gave it", () => {
  const w = M.createWorld({ id: "w-blank", name: "Blank", seed: 7, now: T0, fields: [], characters: [] }).world;
  assert.equal(w.kinds, undefined);
  assert.equal(w.entities, undefined);
  assert.equal(M.validateWorld(w).ok, true);
  assert.ok(!/kinds|entities/.test(M.canonical(w)), "nothing codex-shaped is written into a blank world");
});

test("kinds, traits and entries are defined by the author and every entry gets each trait's starting value", () => {
  const w = harbor();
  assert.equal(M.validateWorld(w).ok, true, M.validateWorld(w).errors.join(" | "));
  assert.deepEqual(w.kinds.map((k) => k.label), ["Guild", "Law"]);
  assert.deepEqual(ent(w, "e-nets").values, { standing: 1, mood: "calm" });
  assert.equal(ent(w, "e-nets").place, "p-quay");
  assert.equal(ent(w, "e-toll").values, undefined, "a kind with no traits gives its entries none");
  const r = M.define(w, w.rev, { op: "addTrait", kind: "k-law", trait: { label: "Enforced", type: "boolean", default: true } }, { now: now() });
  assert.ok(r.ok, r.error);
  assert.deepEqual(ent(r.world, "e-toll").values, { enforced: true });
});

test("codex definitions refuse what would break the world", () => {
  const w = harbor();
  const bad = (c, re) => { const r = M.define(w, w.rev, c, { now: now() }); assert.equal(r.ok, false, c.op); assert.match(r.error, re); };
  bad({ op: "addKind", kind: { label: "guild" } }, /already a kind called/);
  bad({ op: "removeKind", id: "k-guild" }, /Netmenders is a Guild/);
  bad({ op: "addEntity", entity: { kind: "Ship", name: "Wren" } }, /Pick a kind/);
  bad({ op: "addEntity", entity: { kind: "Guild", name: "Mara" } }, /already the name/);
  bad({ op: "addEntity", entity: { kind: "Guild", name: "Ropewalk", values: { standing: 9 } } }, /Standing/);
  bad({ op: "addEntity", entity: { kind: "Guild", name: "Ropewalk", values: { wealth: 3 } } }, /no trait wealth/);
  bad({ op: "addEntity", entity: { kind: "Guild", name: "Ropewalk", place: "Nowhere" } }, /no place/);
  bad({ op: "updateTrait", kind: "k-guild", id: "standing", trait: { max: 0 } }, /Netmenders's Standing doesn't fit/);
  const forged = structuredClone(w);
  forged.entities[0].values.standing = 40;
  assert.equal(M.validateWorld(forged).ok, false, "a saved trait out of its limits is refused on load");
  const orphan = structuredClone(w);
  orphan.entities[0].kind = "k-moon";
  assert.equal(M.validateWorld(orphan).ok, false);
});

test("rules and turns read and change an entry's traits, and undo puts them back", () => {
  let w = harbor();
  let r = M.define(w, w.rev, { op: "addRule", item: { id: "ru-cold", name: "Cold shoulder", when: "Netmenders Standing <= -1", then: "Netmenders Mood: wary; Netmenders remembers: the debt went unpaid", once: true } }, { now: now() });
  assert.ok(r.ok, r.error); w = r.world;
  assert.ok(M.readCond(w, "Netmenders Standing >= 1").test(w));
  let t = turn(w, "Netmenders Standing -2");
  w = t.w;
  assert.equal(ent(w, "e-nets").values.standing, -1);
  assert.equal(ent(w, "e-nets").values.mood, "wary", "the rule reacts to the entry's trait the same turn");
  assert.deepEqual(M.memoriesOf(w, "Netmenders"), ["the debt went unpaid"], "an entry can remember");
  assert.ok(t.p.changes.some((c) => c.field === "ent.e-nets.standing" && c.label === "Netmenders Standing"));
  assert.deepEqual(M.verifyHistory(w), []);
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.deepEqual(ent(u.world, "e-nets").values, { standing: 1, mood: "calm" });
  assert.equal(M.memoriesOf(u.world, "Netmenders").length, 0);
});

test("history walks back through codex changes, and a branch carries the codex", () => {
  let w = harbor();
  w = turn(w, "Netmenders Standing +2").w;
  const mid = w.rev;
  let r = M.define(w, w.rev, { op: "removeTrait", kind: "k-guild", id: "mood" }, { now: now() });
  assert.ok(r.ok, r.error); w = r.world;
  assert.deepEqual(ent(w, "e-nets").values, { standing: 3 });
  w = turn(w, "Coin -1").w;
  assert.deepEqual(M.verifyHistory(w), []);
  const at = M.stateAt(w, mid);
  assert.ok(at.ok, at.error);
  assert.deepEqual(at.state.entities.find((e) => e.id === "e-nets").values, { standing: 3, mood: "calm" });
  const b = M.branch(w, mid, { id: "w-harbor-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.equal(M.validateWorld(b.world).ok, true);
  assert.deepEqual(ent(b.world, "e-nets").values, { standing: 3, mood: "calm" });
  assert.equal(b.world.kinds.length, 2);
});

test("removing an entry a rule still reads is refused, and removing the last kind leaves the world as it was", () => {
  let w = harbor();
  let r = M.define(w, w.rev, { op: "addRule", item: { id: "ru-n", name: "Nets", when: "Netmenders Standing >= 3", then: "Coin +1" } }, { now: now() });
  assert.ok(r.ok, r.error); w = r.world;
  r = M.define(w, w.rev, { op: "removeEntity", id: "e-nets" }, { now: now() });
  assert.equal(r.ok, false);
  const before = M.digest(M.createWorld({ id: "w-x", name: "X", seed: 1, now: T0, fields: [], characters: [] }).world);
  let x = M.createWorld({ id: "w-x", name: "X", seed: 1, now: T0, fields: [], characters: [] }).world;
  for (const c of [{ op: "addKind", kind: { id: "k-a", label: "Moon" } }, { op: "addEntity", entity: { id: "e-a", kind: "Moon", name: "Pale" } }, { op: "removeEntity", id: "e-a" }, { op: "removeKind", id: "k-a" }]) {
    const q = M.define(x, x.rev, c, { now: now() }); assert.ok(q.ok, q.error); x = q.world;
  }
  assert.equal(x.kinds, undefined);
  assert.equal(x.entities, undefined);
  assert.equal(M.digest(x), before, "an emptied codex hashes exactly as a world that never had one");
  assert.deepEqual(M.verifyHistory(x), []);
});

test("saves and reloads through the store with nothing written outside Mythos", () => {
  const mem = new Map(), writes = [];
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { writes.push(k); mem.set(k, String(v)); }, removeItem: (k) => mem.delete(k) };
  const store = M.createStore(storage);
  const w = harbor();
  const s = store.save(w, 0);
  assert.ok(s.ok, s.error);
  const back = store.load(w.id);
  assert.ok(back.ok, back.error);
  assert.equal(M.digest(back.world), M.digest(w));
  assert.ok(writes.every((k) => k.startsWith("prometheus.mythos.")), writes.join(","));
});

test("the storyteller sees the codex and can propose a change to it, which the engine still checks", () => {
  const w = harbor();
  const brief = M.modelBrief(w, null);
  assert.deepEqual(brief.codex.find((x) => x.name === "Netmenders"), { name: "Netmenders", kind: "Guild", text: undefined, at: "Salt Quay", traits: { Standing: 1, Mood: "calm" } });
  assert.ok(brief.grammar.some((g) => /Codex entry/.test(g)));
  const ok = M.fromSuggestion(w, { narration: "The menders nod as you pass.", effects: ["Netmenders Standing +1"] }, null);
  assert.ok(ok.ok, (ok.errors || []).join(" | "));
  assert.ok(ok.proposal.changes.some((c) => c.field === "ent.e-nets.standing" && c.to === 2));
  const no = M.fromSuggestion(w, { narration: "They riot.", effects: ["Netmenders Standing +9"] }, null);
  assert.equal(no.ok, false, "a change past the trait's limit is refused, not narrated into being");
});
