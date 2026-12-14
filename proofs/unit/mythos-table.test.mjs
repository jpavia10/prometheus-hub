/* Mythos R1 world engine (V4.1 31-MYTHOS-01 and 31-MYTHOS-02): pure functions and the verified localStorage write.
   Fixtures are synthetic. The browser half of the R1 fixture (31-MYTHOS-08, 390x844 and 3440x1440) is
   tools/review/mythos_r1.py, run by .github/workflows/mythos-r1.yml. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T0 = "2026-12-14T09:00:00.000Z";
const at = (n) => new Date(Date.parse(T0) + n * 60000).toISOString();

function memStorage(init = {}) {
  const map = new Map(Object.entries(init));
  return {
    _map: map, writes: [],
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem(k, v) { this.writes.push(k); map.set(k, String(v)); },
    removeItem(k) { this.writes.push(k); map.delete(k); },
    get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null,
  };
}
function blank(extra = {}) {
  const r = M.createWorld({ id: "w-fixture", name: "The Drowned Bell", seed: 20261214, now: T0, ...extra });
  assert.ok(r.ok, JSON.stringify(r.errors));
  return r.world;
}
function play(w, action, n, opts = {}) {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${p.errors}`);
  const c = M.commit(w, w.rev, p, { now: at(n), ...opts });
  assert.ok(c.ok, `${action}: ${c.error}`);
  return c.world;
}
const TEN = [
  "I cross the causeway at low water; Torches -1",
  "go to the Drowned Chapel",
  "fact: The tide answers lies",
  "roll d20 vs 12 then Torches +2 else Weather = Storm",
  "Ione unties the boat; Torches -1",
  "toggle Bell rung",
  "Weather becomes Fog",
  "roll 2d6+1",
  "spend 1 Torches; the dark comes back",
  "return to The Salt Stair",
];
const FIELDS = [
  { label: "Torches", type: "int", default: "3", min: "0", max: "9" },
  { label: "Place", type: "string", default: "The Salt Stair" },
  { label: "Weather", type: "enum", options: "Clear, Fog, Storm" },
  { label: "Bell rung", type: "boolean" },
];

test("SHA-256 matches the standard vectors and Node's own hash", async () => {
  const { createHash } = await import("node:crypto");
  for (const s of ["", "abc", "héllo ✓ 🌊", "x".repeat(1000)]) assert.equal(M.sha256(s), createHash("sha256").update(s).digest("hex"));
});

test("MYTHOS-01: a blank world starts empty and takes typed custom fields", () => {
  const w = blank();
  assert.deepEqual([w.fields, w.values, w.facts, w.characters, w.turns, w.rev], [[], {}, [], [], 0, 1]);
  assert.equal(w.visibility, "private-local");
  let r = M.define(w, 1, { op: "addField", field: { label: "Supplies", type: "int", default: "5", min: "0" } }, { now: at(1) });
  assert.ok(r.ok, r.error);
  r = M.define(r.world, 2, { op: "addField", field: { label: "Place", type: "string", default: "Low Harbour" } }, { now: at(2) });
  assert.ok(r.ok, r.error);
  r = M.define(r.world, 3, { op: "addCharacter", name: "Vale", facts: "A pilot\nAfraid of bells" }, { now: at(3) });
  assert.ok(r.ok, r.error);
  const v = r.world;
  assert.deepEqual(v.values, { supplies: 5, place: "Low Harbour" });
  assert.deepEqual(v.fields.map((f) => [f.id, f.type]), [["supplies", "int"], ["place", "string"]]);
  assert.deepEqual(v.characters[0].facts, ["A pilot", "Afraid of bells"]);
  assert.equal(v.rev, 4);
  assert.ok(M.validateWorld(v).ok);
});

test("MYTHOS-01: every field type validates its values and bounds", () => {
  const w = blank({ fields: [...FIELDS, { label: "Depth", type: "number", default: "1.5", min: "0", max: "10" }] });
  const bad = [["torches", "banana"], ["torches", "2.5"], ["torches", "10"], ["torches", "-1"], ["weather", "Snow"], ["bell_rung", "maybe"], ["depth", "NaN"], ["depth", "Infinity"], ["depth", "11"], ["place", ""]];
  for (const [id, raw] of bad) assert.equal(M.proposeEdit(w, id, raw).ok, false, `${id}=${raw} should be refused`);
  const good = [["torches", "9", 9], ["weather", "storm", "Storm"], ["bell_rung", "yes", true], ["depth", "0.25", 0.25], ["place", "The Drowned Chapel", "The Drowned Chapel"]];
  for (const [id, raw, want] of good) {
    const p = M.proposeEdit(w, id, raw);
    assert.ok(p.ok, `${id}=${raw}: ${p.errors}`);
    assert.equal(p.changes[0].to, want);
  }
});

test("MYTHOS-01: bad field definitions are refused with a reason", () => {
  const cases = [
    { label: "Fact", type: "string", default: "x" }, { label: "Roll", type: "int" }, { id: "__proto__", label: "Proto", type: "int" },
    { id: "constructor", label: "Maker", type: "int" }, { label: "A;B", type: "int" }, { label: "Odd", type: "date" },
    { label: "Pick", type: "enum", options: "Only" }, { label: "Pick", type: "enum", options: "A, a" },
    { label: "Hp", type: "int", min: "5", max: "1" }, { label: "Hp", type: "int", default: "12", max: "10" },
    { label: "Name", type: "string", default: "" }, { label: "Ratio", type: "number", min: "low" },
  ];
  for (const c of cases) assert.ok(M.makeField(c).errors, JSON.stringify(c));
  const w = blank({ fields: [{ label: "Torches", type: "int" }] });
  assert.equal(M.define(w, w.rev, { op: "addField", field: { label: "torches", type: "int" } }).ok, false, "labels are unique ignoring case");
  const auto = M.define(w, w.rev, { op: "addField", field: { label: "Torches!", type: "int" } });
  assert.ok(auto.ok, auto.error);
  assert.equal(auto.world.fields[1].id, "torches_2", "a generated id never collides");
});

test("MYTHOS-01 proof journey: create, add resource and place, save, reload, edit resource, refuse a bad type; old canon untouched", () => {
  const canon = { "prometheus.mythos.entries": JSON.stringify([{ id: "e1", title: "Canon entry" }]), "prometheus.mythos.beats": "[]", "prometheus.mythos.motifs": "[]", "prometheus.hearth.items": "[{\"id\":\"real\"}]" };
  const ls = memStorage(canon), store = M.createStore(ls);
  let w = blank();
  assert.ok(store.save(w, 0).ok);
  w = M.define(w, w.rev, { op: "addField", field: { label: "Supplies", type: "int", default: "5", min: "0" } }).world;
  w = M.define(w, w.rev, { op: "addField", field: { label: "Place", type: "string", default: "Low Harbour" } }).world;
  assert.ok(store.save(w, 1).ok);
  const again = M.createStore(ls).load(w.id);
  assert.ok(again.ok);
  assert.deepEqual(again.world, w);
  const edit = M.proposeEdit(again.world, "supplies", "4");
  const c = M.commit(again.world, again.world.rev, edit, { now: at(5) });
  assert.ok(c.ok && store.save(c.world, again.world.rev).ok);
  const before = ls.getItem(M.KEY);
  const refused = M.proposeEdit(c.world, "supplies", "a lot");
  assert.equal(refused.ok, false);
  assert.equal(M.commit(c.world, c.world.rev, refused).ok, false);
  assert.equal(ls.getItem(M.KEY), before, "a refused edit writes nothing");
  assert.equal(M.createStore(ls).load(w.id).world.values.supplies, 4);
  for (const [k, v] of Object.entries(canon)) assert.equal(ls.getItem(k), v, `${k} unchanged`);
  assert.deepEqual([...new Set(ls.writes)], [M.KEY], "only the worlds key is ever written");
});

test("MYTHOS-02: step is deterministic and previews without changing the world", () => {
  const w = blank({ fields: FIELDS });
  const frozen = JSON.stringify(w);
  const a = M.step(w, "roll 3d6+2 vs 11 then Torches +1 else Torches -1"), b = M.step(w, "roll 3d6+2 vs 11 then Torches +1 else Torches -1");
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(w), frozen, "previewing does not mutate");
  assert.equal(a.rolls[0].dice.length, 3);
  assert.equal(a.rolls[0].total, a.rolls[0].dice.reduce((x, y) => x + y, 0) + 2);
  assert.equal(a.changes[0].to, a.rolls[0].outcome === "success" ? 4 : 2);
  const other = M.step(w, "roll 3d6+2 vs 11 then Torches +1 else Torches -1", 7);
  assert.equal(other.id === a.id, false, "the seed is part of the proposal");
  assert.deepEqual(M.step(w, "roll d20").rolls, M.step(w, "I hesitate; roll d20").rolls, "the narration around a roll can't change its result");
});

test("MYTHOS-02 R1 fixture: ten turns, replay, stale and invalid refused, one undo as a new revision, reload keeps it all", () => {
  const ls = memStorage({ "prometheus.mythos.entries": "[]" }), store = M.createStore(ls);
  const start = blank({ fields: FIELDS, characters: [{ name: "Ione", facts: "Last ferryman" }] });
  assert.ok(store.save(start, 0).ok);
  let w = start;
  const digests = [];
  TEN.forEach((a, i) => {
    const prev = w.rev;
    w = play(w, a, i + 1);
    assert.ok(store.save(w, prev).ok, store.lastError);
    digests.push(w.log[w.log.length - 1].digestAfter);
  });
  assert.equal(w.turns, 10);
  assert.equal(w.log.filter((e) => e.kind === "turn").length, 10);
  assert.ok(w.facts.includes("The tide answers lies"));
  assert.equal(w.values.place, "The Salt Stair");
  assert.equal(w.values.bell_rung, true);

  /* replay from the checkpoint gives the same digests */
  const rep = M.replay(start, w.log);
  assert.ok(rep.ok, rep.error);
  assert.deepEqual(rep.digests, digests);
  assert.equal(M.digest(rep.world), M.digest(w));

  /* stale and invalid proposals write nothing */
  const saved = ls.getItem(M.KEY);
  const old = M.step(start, "Torches +1");
  assert.equal(M.commit(w, w.rev, old).code, "stale");
  assert.equal(M.commit(w, w.rev - 1, M.step(w, "Torches +1")).code, "stale");
  const bad = M.step(w, "Torches = many");
  assert.equal(bad.ok, false);
  assert.equal(M.commit(w, w.rev, bad).code, "invalid");
  assert.equal(ls.getItem(M.KEY), saved);

  /* undo the tenth turn: a new revision that restores the ninth turn's state exactly */
  const ninth = digests[8];
  const u = M.undo(w, w.rev, { now: at(20) });
  assert.ok(u.ok, u.error);
  assert.equal(u.world.rev, w.rev + 1);
  assert.equal(M.digest(u.world), ninth);
  assert.equal(u.world.log.filter((e) => e.kind === "turn").length, 10, "history is kept");
  assert.equal(u.world.log[u.world.log.length - 1].kind, "undo");
  assert.ok(store.save(u.world, w.rev).ok);

  /* reload from storage: same world, same digest, exactly 10 original turns and 1 undo revision */
  const back = M.createStore(ls).load(w.id).world;
  assert.equal(M.digest(back), ninth);
  assert.deepEqual([back.log.filter((e) => e.kind === "turn").length, back.log.filter((e) => e.kind === "undo").length], [10, 1]);
  assert.equal(back.values.place, "the Drowned Chapel");
  assert.equal(ls.getItem("prometheus.mythos.entries"), "[]");
  /* and play continues after reload */
  const on = play(back, "Torches +1", 30);
  assert.equal(on.turns, 11);
});

test("DES-31-MYTHOS-01: int HP and string description, three turns, replay gives exact typed values and digest", () => {
  const start = blank({ fields: [{ label: "HP", type: "int", default: "10", min: "0" }, { label: "Description", type: "string", default: "A quiet shore" }] });
  let w = start;
  ["HP -3", "Description = A shore after rain", "gain 2 HP"].forEach((a, i) => { w = play(w, a, i + 1); });
  const rep = M.replay(start, w.log);
  assert.ok(rep.ok);
  assert.deepEqual(rep.world.values, { hp: 9, description: "A shore after rain" });
  assert.equal(typeof rep.world.values.hp, "number");
  assert.equal(M.digest(rep.world), M.digest(w));
  assert.equal(w.turns, 3);
});

test("DES-31-MYTHOS-02: a wrong-type value and a stale-base proposal are both refused; digest unchanged", () => {
  let w = blank({ fields: FIELDS });
  const stale = M.step(w, "Torches -1");
  w = play(w, "Weather = Fog", 1);
  const d = M.digest(w);
  assert.equal(M.commit(w, w.rev, M.step(w, "Torches = lots")).ok, false);
  assert.equal(M.commit(w, w.rev, stale).code, "stale");
  assert.equal(M.digest(w), d);
});

test("DES-31-MYTHOS-03: the same proposal twice commits once", () => {
  const w = blank({ fields: FIELDS });
  const p = M.step(w, "Torches -1");
  const once = M.commit(w, w.rev, p);
  assert.ok(once.ok);
  const twice = M.commit(once.world, once.world.rev, p);
  assert.equal(twice.code, "duplicate");
  assert.equal(once.world.rev, w.rev + 1);
});

test("a forged proposal can't smuggle a value past validation", () => {
  const w = blank({ fields: FIELDS });
  const p = M.step(w, "Torches -1");
  const forged = { ...p, changes: [{ field: "torches", label: "Torches", from: 3, to: 99 }] };
  assert.equal(M.commit(w, w.rev, forged).ok, true, "commit recomputes from the action, so the forged numbers are ignored");
  assert.equal(M.commit(w, w.rev, forged).world.values.torches, 2);
  const forged2 = { ...p, digestAfter: "0".repeat(64) };
  assert.equal(M.commit(w, w.rev, forged2).code, "mismatch");
});

test("undo walks back turns and edits in order and stops at a change to the fields", () => {
  let w = blank({ fields: FIELDS });
  assert.equal(M.undo(w, w.rev).ok, false, "nothing to undo on a new world");
  w = play(w, "Torches -1", 1);
  w = M.commit(w, w.rev, M.proposeEdit(w, "weather", "Storm")).world;
  w = play(w, "fact: Fog hides the bell; Torches -1", 3);
  const d0 = w.log.map((e) => e.digestAfter);
  w = M.undo(w, w.rev).world;
  assert.equal(M.digest(w), d0[2]);
  assert.deepEqual(w.facts, []);
  w = M.undo(w, w.rev).world;
  assert.equal(M.digest(w), d0[1]);
  w = M.undo(w, w.rev).world;
  assert.equal(M.digest(w), d0[0]);
  assert.equal(M.undo(w, w.rev).ok, false);
  let x = play(blank({ fields: FIELDS }), "Torches -1", 1);
  x = M.define(x, x.rev, { op: "addField", field: { label: "Gold", type: "int" } }).world;
  const stop = M.undo(x, x.rev);
  assert.equal(stop.ok, false);
  assert.match(stop.error, /fields changed/);
});

test("effects only reach this world's own fields: real-record names are refused, nothing else is read or written", () => {
  const w = blank({ fields: FIELDS });
  for (const a of ["prometheus.hearth.items = sold", "Kin = deleted", "set prometheus.midas.book to 0", "toggle prometheus.kin.people"]) {
    assert.equal(M.step(w, a).ok, false, a);
  }
  const src = readFileSync(new URL("../../pillars/mythos/table-engine.js", import.meta.url), "utf8");
  for (const word of ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon", "eval(", "new Function", "import("]) assert.equal(src.includes(word), false, `engine has no ${word}`);
});

test("verified write: a stale save from another tab, a damaged store and a failed write all keep the last good bytes", () => {
  const ls = memStorage(), a = M.createStore(ls), b = M.createStore(ls);
  let w = blank({ fields: FIELDS });
  assert.ok(a.save(w, 0).ok);
  const tabA = play(w, "Torches -1", 1), tabB = play(w, "Torches +1", 1);
  assert.ok(b.save(tabB, 1).ok);
  const keep = ls.getItem(M.KEY);
  const stale = a.save(tabA, 1);
  assert.equal(stale.code, "stale");
  assert.equal(ls.getItem(M.KEY), keep);

  const damaged = memStorage({ [M.KEY]: "{not json" });
  assert.equal(M.createStore(damaged).save(blank(), 0).code, "unreadable");
  assert.equal(damaged.getItem(M.KEY), "{not json");
  const newer = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 2, worlds: [] }) });
  assert.equal(M.createStore(newer).save(blank(), 0).code, "unreadable");

  const full = memStorage({ [M.KEY]: keep });
  full.setItem = function (k, v) { if (v !== keep) { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; } this._map.set(k, v); };
  const r = M.createStore(full).save(play(tabB, "Torches +1", 2), tabB.rev);
  assert.equal(r.code, "write");
  assert.match(r.error, /full/);
  assert.equal(full.getItem(M.KEY), keep);

  /* storage that silently drops the write: the old bytes are provably still there */
  const drop = memStorage({ [M.KEY]: keep });
  drop.setItem = function (k) { this.writes.push(k); };
  const r2 = M.createStore(drop).save(play(tabB, "Torches +1", 2), tabB.rev);
  assert.equal(r2.code, "write");
  assert.equal(drop.getItem(M.KEY), keep);
  assert.equal(drop.writes.length, 1, "no rollback write");

  /* storage that keeps something else: nothing is written over it and nothing claims the last save is kept */
  const liar = memStorage({ [M.KEY]: keep });
  liar.setItem = function (k, v) { this.writes.push(k); this._map.set(k, v.slice(0, 20)); };
  const r3 = M.createStore(liar).save(play(tabB, "Torches +1", 2), tabB.rev);
  assert.equal(r3.code, "uncertain");
  assert.doesNotMatch(r3.error, /is kept/);
  assert.equal(liar.writes.length, 1, "no blind rollback");
});

/* ---------- PR #50 review (ChatGPT, 14 Dec): red tests for every finding ---------- */
function tenTurnWorld() {
  let w = blank({ fields: FIELDS, characters: [{ name: "Ione", facts: "Keeps the ferry" }] });
  TEN.forEach((a, i) => { w = play(w, a, i + 1); });
  const u = M.undo(w, w.rev, { now: at(11) });
  assert.ok(u.ok, u.error);
  return play(u.world, "fact: The bell remembers", 12);
}
function* paths(v, path = []) {
  yield path;
  if (v && typeof v === "object") for (const k of Object.keys(v)) yield* paths(v[k], path.concat(k));
}
function setPath(root, path, val) {
  if (!path.length) return val;
  const copy = JSON.parse(JSON.stringify(root));
  let o = copy;
  for (const k of path.slice(0, -1)) o = o[k];
  o[path[path.length - 1]] = val;
  return copy;
}

test("finding: malformed nested data anywhere in a world is refused with a reason and never throws", () => {
  const w = tenTurnWorld();
  assert.ok(M.validateWorld(w).ok);
  /* the reviewer's cases */
  for (const bad of [{ ...w, fields: [null] }, { ...w, fields: [null, w.fields[0]] }, { ...w, fields: [w.fields[0], null] },
    { ...w, fields: [{ id: 1 }] }, { ...w, characters: [null] }, { ...w, facts: [{}] }, { ...w, log: [null] }, { ...w, values: null }]) {
    const v = M.validateWorld(bad);
    assert.equal(v.ok, false); assert.ok(v.errors.length && typeof v.errors[0] === "string");
  }
  /* every node of a real ten-turn world, swapped for each kind of junk */
  const junk = [null, [], {}, "x", -1, 1e308, true, [null], { __proto__: null }];
  let tried = 0, refused = 0;
  for (const path of paths(w)) {
    if (!path.length) continue;
    for (const j of junk) {
      const bad = setPath(w, path, j);
      let v;
      assert.doesNotThrow(() => { v = M.validateWorld(bad); }, `threw at ${path.join(".")}`);
      tried++; if (!v.ok) refused++;
    }
  }
  assert.ok(tried > 1500 && refused / tried > 0.97, `${refused} of ${tried} refused`);
  /* a getter that throws can't crash it either */
  const trap = JSON.parse(JSON.stringify(w));
  Object.defineProperty(trap.fields[0], "label", { get() { throw new Error("boom"); }, enumerable: true });
  assert.equal(M.validateWorld(trap).ok, false);
  /* the store reports malformed rows as damaged; list, load and import never throw */
  const ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [{ ...w, id: "w-broken", fields: [null] }, null, 7, w] }) });
  const st = M.createStore(ls);
  const l = st.list();
  assert.equal(l.ok, true); assert.equal(l.worlds.length, 1); assert.equal(l.damaged.length, 3);
  assert.equal(st.load("nope").ok, false);
  assert.equal(M.importWorld(JSON.stringify({ ...w, log: [{ rev: 1, kind: "turn", changes: [null] }] })).ok, false);
  assert.equal(ls.writes.length, 0);
});

test("finding: a damaged or different copy at the same revision is never written over, by save or remove", () => {
  const w = tenTurnWorld(), next = play(w, "Torches +1", 13);
  const cases = {
    damaged: { ...w, values: { ...w.values, torches: "lots" } },            /* same id and rev, corrupt value */
    history: { ...w, log: w.log.map((e, i) => (i === 3 ? { ...e, digestAfter: "" } : e)) }, /* same id and rev, corrupt log */
    schema: { ...w, schemaVersion: 2 },                                      /* same id and rev, unsupported */
  };
  for (const [name, row] of Object.entries(cases)) {
    const bytes = JSON.stringify({ schemaVersion: 1, worlds: [row] }), ls = memStorage({ [M.KEY]: bytes }), st = M.createStore(ls);
    const r = st.save(next, w.rev);
    assert.equal(r.ok, false, name); assert.equal(r.code, "damaged", name);
    assert.equal(st.remove(w.id, w.rev).code, "damaged", name);
    assert.equal(ls.getItem(M.KEY), bytes, name); assert.equal(ls.writes.length, 0, name);
  }
  /* a valid copy with the same id and revision that took a different path: the save doesn't descend from it */
  const fork = play(w, "Torches +2", 13), other = play(fork, "fact: A different night", 14);
  const otherAtSameRev = M.undo(other, other.rev, { now: at(15) }).world; /* rev 15 */
  const mine = play(play(next, "fact: x", 14), "fact: y", 15);             /* also rev 15 */
  const descendant = play(mine, "fact: z", 16);
  const bytes = JSON.stringify({ schemaVersion: 1, worlds: [otherAtSameRev] }), ls = memStorage({ [M.KEY]: bytes }), st = M.createStore(ls);
  assert.equal(otherAtSameRev.rev, mine.rev);
  assert.equal(st.save(descendant, mine.rev).code, "lineage");
  assert.equal(st.remove(w.id, otherAtSameRev.rev, M.digest(mine)).code, "lineage");
  assert.equal(ls.getItem(M.KEY), bytes); assert.equal(ls.writes.length, 0);
  /* and a world with a different seed or birth time under the same id is not this world */
  const twin = { ...JSON.parse(bytes).worlds[0] };
  const ls2 = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
  assert.equal(M.createStore(ls2).save({ ...next, seed: next.seed + 1 }, w.rev).ok, false);
  assert.ok(twin);
});

test("finding: two saved worlds with the same id refuse every write and are listed as damaged", () => {
  const w = tenTurnWorld(), next = play(w, "Torches +1", 13), solo = blank({ id: "w-solo", fields: FIELDS });
  const bytes = JSON.stringify({ schemaVersion: 1, worlds: [w, solo, { ...w }] }), ls = memStorage({ [M.KEY]: bytes }), st = M.createStore(ls);
  assert.equal(st.readDoc().duplicates.join(), w.id);
  const l = st.list();
  assert.deepEqual(l.worlds.map((x) => x.id), ["w-solo"]);
  assert.equal(l.damaged.length, 2); assert.match(l.damaged[0].error, /share this id/);
  assert.equal(st.load(w.id).ok, false);
  assert.equal(st.save(next, w.rev).code, "conflict");
  assert.equal(st.save(play(solo, "Torches +1", 1), solo.rev).code, "conflict");
  assert.equal(st.save(blank({ id: "w-new" }), 0).code, "conflict");
  assert.equal(st.remove(w.id, w.rev).code, "conflict");
  assert.equal(ls.getItem(M.KEY), bytes); assert.equal(ls.writes.length, 0);
});

test("finding: interleaved writers are detected, and nothing is ever written back over another writer", () => {
  const w = tenTurnWorld();
  const base = JSON.stringify({ schemaVersion: 1, worlds: [w] });
  const theirs = play(w, "Torches +2", 13), mine = play(w, "Torches +1", 13);
  const theirBytes = JSON.stringify({ schemaVersion: 1, worlds: [theirs] });

  /* 1. another tab writes after we read but before we write: refused as stale, no write */
  const ls1 = memStorage({ [M.KEY]: base });
  let reads = 0;
  const get1 = ls1.getItem;
  ls1.getItem = (k) => { if (k === M.KEY && ++reads === 2) ls1._map.set(k, theirBytes); return get1(k); };
  const r1 = M.createStore(ls1).save(mine, w.rev);
  assert.equal(r1.code, "stale"); assert.equal(ls1.writes.length, 0); assert.equal(ls1._map.get(M.KEY), theirBytes);

  /* 2. another tab writes between our write and our read-back: reported uncertain, their bytes are left alone */
  const ls2 = memStorage({ [M.KEY]: base });
  ls2.setItem = function (k, v) { this.writes.push(k); this._map.set(k, v); this._map.set(k, theirBytes); };
  const r2 = M.createStore(ls2).save(mine, w.rev);
  assert.equal(r2.code, "uncertain"); assert.match(r2.error, /may not have been saved/);
  assert.equal(ls2.writes.length, 1, "exactly our one write, no rollback");
  assert.equal(ls2._map.get(M.KEY), theirBytes);

  /* 3. the same for remove */
  const ls3 = memStorage({ [M.KEY]: base });
  ls3.setItem = function (k, v) { this.writes.push(k); this._map.set(k, theirBytes); };
  assert.equal(M.createStore(ls3).remove(w.id, w.rev).code, "uncertain");
  assert.equal(ls3._map.get(M.KEY), theirBytes); assert.equal(ls3.writes.length, 1);
});

test("finding: with Web Locks, two writers from the same base are serialized; one wins, the other is told it's stale", async () => {
  const w = tenTurnWorld(), ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
  /* a minimal exclusive lock manager with the Web Locks request() shape; it yields between holders like a real one */
  const queues = new Map();
  const locks = { request(name, opts, fn) {
    const prev = queues.get(name) || Promise.resolve();
    const run = prev.then(() => new Promise((res) => setTimeout(res, 1))).then(() => fn());
    queues.set(name, run.catch(() => {}));
    return run;
  } };
  const tabA = M.createStore(ls, { locks }), tabB = M.createStore(ls, { locks });
  assert.equal(tabA.hasLocks, true);
  const a = play(w, "Torches +2", 13), b = play(w, "Torches +1", 13);
  const order = [];
  const [ra, rb] = await Promise.all([
    tabA.exclusive((o) => { order.push("A"); assert.equal(o.locked, true); return tabA.save(a, w.rev); }),
    tabB.exclusive((o) => { order.push("B"); return tabB.save(b, w.rev); }),
  ]);
  assert.deepEqual(order, ["A", "B"]);
  assert.equal(ra.ok, true); assert.equal(rb.code, "stale");
  assert.equal(tabA.load(w.id).world.values.torches, a.values.torches);
  assert.equal(ls.writes.length, 1);
  /* without a lock manager it still runs, and says the race wasn't prevented */
  const plainStore = M.createStore(ls, { locks: null });
  assert.equal(plainStore.hasLocks, false);
  assert.equal(await plainStore.exclusive((o) => o.locked), false);
});

test("finding: damaged history is refused before undo or replay can rely on it", () => {
  const w = tenTurnWorld();
  assert.ok(M.validateWorld(w).ok);
  const last = w.log.length - 1, turnIdx = w.log.findIndex((e) => e.kind === "turn" && e.changes.length && e.rev < w.rev - 3);
  const factIdx = w.log.findIndex((e) => e.kind === "turn" && e.factsAdded.length);
  const undoIdx = w.log.findIndex((e) => e.kind === "undo");
  const edit = (i, patch) => ({ ...w, log: w.log.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const tampered = {
    "missing last digest": edit(last, { digestAfter: undefined }),
    "empty middle digest": edit(turnIdx, { digestAfter: "" }),
    "missing earlier digest": edit(turnIdx, { digestBefore: undefined }),
    "broken chain": edit(turnIdx, { digestBefore: "0".repeat(64) }),
    "changed earlier value, digests kept": edit(turnIdx, { changes: w.log[turnIdx].changes.map((c) => ({ ...c, from: typeof c.from === "number" ? c.from + 1 : c.from })) }),
    "fact quietly dropped from the record": edit(factIdx, { factsAdded: [] }),
    "undo pointing elsewhere": edit(undoIdx, { undoes: w.log[undoIdx].undoes - 1 }),
    "undo with altered mirror": edit(undoIdx, { factsRemoved: ["Something else"] }),
    "a revision missing": { ...w, log: w.log.filter((_, j) => j !== turnIdx) },
    "turn numbers out of order": edit(turnIdx, { turn: 99 }),
    "dice that don't add up": edit(w.log.findIndex((e) => e.rolls && e.rolls.length), { rolls: [{ expr: "1d20", dice: [3], mod: 0, total: 20, vs: 12, outcome: "success" }] }),
    "unknown entry property": edit(turnIdx, { injected: "x" }),
    "narration rewritten": edit(turnIdx, { narration: "Something that never happened" }),
    "dice record removed": edit(w.log.findIndex((e) => e.rolls && e.rolls.length), { rolls: [] }),
    "record hash missing": edit(turnIdx, { hash: undefined }),
    "start of the log cut off": { ...w, log: w.log.slice(2) },
  };
  for (const [name, bad] of Object.entries(tampered)) {
    if (bad.log.some((e) => e && e.digestAfter === undefined)) bad.log = bad.log.map((e) => JSON.parse(JSON.stringify(e)));
    const v = M.validateWorld(bad);
    assert.equal(v.ok, false, name);
    assert.equal(M.undo(bad, bad.rev).ok, false, name);
    assert.equal(M.step(bad, "Torches +1").ok, false, name);
    const ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [bad] }) }), st = M.createStore(ls);
    assert.equal(st.list().worlds.length, 0, name);
    assert.equal(st.save(play(w, "Torches +1", 13), w.rev).code, "damaged", name);
    assert.equal(ls.writes.length, 0, name);
  }
  /* the untouched world replays from its creation entry to the same digests */
  const created = M.createWorld({ id: w.id, name: w.name, seed: w.seed, now: T0, fields: FIELDS, characters: [{ id: w.characters[0].id, name: "Ione", facts: "Keeps the ferry" }] }).world;
  const rp = M.replay(created, w.log.slice(1));
  assert.ok(rp.ok, rp.error); assert.equal(M.digest(rp.world), M.digest(w));
});


test("imports are checked, get a new id and never carry prototype keys or bad values", () => {
  let w = play(blank({ fields: FIELDS }), "Torches -1", 1);
  const file = JSON.stringify(M.exportWorld(w));
  const im = M.importWorld(file);
  assert.ok(im.ok);
  assert.notEqual(im.world.id, w.id);
  assert.equal(M.digest(im.world), M.digest(w));
  const evil = JSON.parse(JSON.stringify(w));
  evil.values = JSON.parse('{"torches":2,"place":"x","weather":"Clear","bell_rung":false,"__proto__":{"polluted":1}}');
  assert.equal(M.importWorld(evil).ok, false);
  assert.equal({}.polluted, undefined);
  const nan = JSON.parse(file); nan.world.values.torches = "2";
  assert.equal(M.importWorld(nan).ok, false);
  const tampered = JSON.parse(file); tampered.world.values.torches = 1;
  assert.equal(M.importWorld(tampered).ok, false, "a value edited outside the table fails its digest");
});

test("Mythos's own Export/Import round-trips the worlds: every key it reads is JSON, and a reloaded copy plays on", () => {
  const st = memStorage();
  const S = M.createStore(st);
  const w = M.createWorld({ name: "Glass Delta", seed: 3, now: "2026-12-14T00:00:00.000Z", fields: [{ label: "Oars", type: "int", default: "2", min: "0" }] }).world;
  assert.equal(S.save(w, 0).ok, true);
  S.setActive(w.id);
  const p = M.step(w, "Oars -1");
  const c = M.commit(w, w.rev, p, { now: "2026-12-14T00:01:00.000Z" });
  assert.equal(S.save(c.world, w.rev).ok, true);
  // PK.store("mythos").dump() JSON-parses every prometheus.mythos.* key; load() writes JSON.stringify(value) back.
  const dump = {};
  for (const [k, v] of st._map) if (k.startsWith("prometheus.mythos.")) dump[k] = JSON.parse(v);
  const st2 = memStorage(Object.fromEntries(Object.entries(dump).map(([k, v]) => [k, JSON.stringify(v)])));
  const S2 = M.createStore(st2);
  assert.equal(S2.active(), w.id);
  const back = S2.load(w.id);
  assert.equal(back.ok, true);
  assert.equal(M.digest(back.world), M.digest(c.world));
  assert.equal(back.world.values.oars, 1);
  // an older raw (non-JSON) active id still reads
  assert.equal(M.createStore(memStorage({ [M.ACTIVE_KEY]: "w-raw" })).active(), "w-raw");
});

test("a long game: the log trims to its limit, the hash chain still checks, undo and saves keep working", () => {
  let w = blank({ fields: FIELDS });
  const ls = memStorage(), st = M.createStore(ls);
  assert.ok(st.save(w, 0).ok);
  for (let i = 0; i < M.LIMITS.log + 20; i++) {
    const base = w.rev;
    w = play(w, i % 2 ? "Torches -1; the lamp gutters" : "Torches +1; roll d6", i + 1);
    assert.ok(st.save(w, base).ok);
  }
  assert.equal(w.log.length, M.LIMITS.log);
  assert.ok(w.log[0].rev > 1);
  const fresh = JSON.parse(ls.getItem(M.KEY)).worlds[0];
  assert.ok(M.validateWorld(fresh).ok);
  const u = M.undo(fresh, fresh.rev);
  assert.ok(u.ok, u.error);
  assert.ok(st.save(u.world, fresh.rev).ok);
  /* a damaged entry deep in the trimmed log is still caught */
  const bad = { ...fresh, log: fresh.log.map((e, j) => (j === 250 ? { ...e, narration: "rewritten" } : e)) };
  assert.equal(M.validateWorld(bad).ok, false);
});

/* Two tabs over one localStorage where each tab caches what it read and only sees the other's writes when they are
   passed along (as browsers do). A minimal IndexedDB stand-in with real transaction ordering backs the ledger. */
/* A minimal exclusive lock manager with the Web Locks request() shape; it yields between holders like a real one. */
function fakeLocks() {
  const queues = new Map();
  return { request(name, opts, fn) {
    const prev = queues.get(name) || Promise.resolve();
    const run = prev.then(() => new Promise((res) => setTimeout(res, 1))).then(() => fn());
    queues.set(name, run.catch(() => {}));
    return run;
  } };
}
function laggedTabs(initial, lag) {
  const disk = new Map(Object.entries(initial)), tabs = [];
  const pass = (from) => { if (lag !== undefined) for (const t of tabs) if (t !== from) setTimeout(() => t.sync(), lag); };
  const tab = () => {
    const cache = new Map(disk);
    const t = { writes: [], cache,
      getItem: (k) => (cache.has(k) ? cache.get(k) : null),
      setItem(k, v) { this.writes.push(k); cache.set(k, String(v)); disk.set(k, String(v)); pass(t); },
      removeItem(k) { this.writes.push(k); cache.delete(k); disk.delete(k); pass(t); },
      sync() { cache.clear(); for (const [k, v] of disk) cache.set(k, v); } };
    tabs.push(t);
    return t;
  };
  return { disk, tab };
}
function fakeIndexedDB() {
  const stores = new Map();
  let queue = Promise.resolve();
  return { open() {
    const req = {};
    setTimeout(() => {
      const db = { createObjectStore(n) { stores.set(n, new Map()); },
        transaction(n) {
          const t = {}, data = stores.get(n);
          queue = queue.then(() => new Promise((done) => setTimeout(() => {
            const os = { get(id) { const g = {}; setTimeout(() => { g.result = data.get(id); g.onsuccess && g.onsuccess(); setTimeout(() => { t.oncomplete && t.oncomplete(); done(); }, 0); }, 0); return g; },
              put(v) { data.set(v.id, { ...v }); } };
            t._os = os; t._ready && t._ready();
          }, 0)));
          t.objectStore = () => ({ get: (id) => { const g = {}; (t._os ? Promise.resolve() : new Promise((r) => { t._ready = r; })).then(() => { const inner = t._os.get(id); inner.onsuccess = () => { g.result = inner.result; g.onsuccess && g.onsuccess(); }; }); return g; },
            put: (v) => t._os.put(v) });
          return t;
        } };
      if (!stores.size) { req.result = db; req.onupgradeneeded && req.onupgradeneeded(); }
      req.result = db; req.onsuccess && req.onsuccess();
    }, 0);
    return req;
  } };
}

test("finding: two real-looking tabs with cached storage — without the ledger an update is lost; with it exactly one commit wins", async () => {
  const w = tenTurnWorld(), start = { [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) };
  const a = play(w, "Torches +2", 13), b = play(w, "Torches +1; fact: Tab B was here", 13);

  /* the hazard, shown: both tabs read revision 12 from their own caches and both "succeed" */
  const bad = laggedTabs(start), A0 = bad.tab(), B0 = bad.tab();
  const r0 = [M.createStore(A0, { locks: null, ledger: null }).save(a, w.rev), M.createStore(B0, { locks: null, ledger: null }).save(b, w.rev)];
  assert.ok(r0[0].ok && r0[1].ok, "both believe they saved");
  assert.equal(JSON.parse(bad.disk.get(M.KEY)).worlds[0].values.torches, b.values.torches, "tab A's turn was silently lost");

  /* the fix: the ledger lets exactly one of them through, even though tab B's cache still shows revision 12 */
  const good = laggedTabs(start), A = good.tab(), B = good.tab(), ledger = M.idbLedger(fakeIndexedDB());
  const sa = M.createStore(A, { locks: null, ledger }), sb = M.createStore(B, { locks: null, ledger });
  const [ra, rb] = await Promise.all([sa.saveSerial(a, w.rev), sb.saveSerial(b, w.rev)]);
  assert.deepEqual([ra.ok, rb.ok].sort(), [false, true]);
  const loser = ra.ok ? rb : ra, winner = ra.ok ? a : b;
  assert.equal(loser.code, "stale"); assert.equal(loser.ledgered, true);
  assert.equal(JSON.parse(good.disk.get(M.KEY)).worlds[0].values.torches, winner.values.torches);
  assert.equal(A.writes.length + B.writes.length, 1, "one write in total");
  /* once the change reaches the losing tab it plays on from the new revision */
  (ra.ok ? B : A).sync();
  const st = ra.ok ? sb : sa, fresh = st.load(w.id).world;
  assert.equal(fresh.rev, w.rev + 1);
  assert.ok((await st.saveSerial(play(fresh, "fact: Then the other tab", 14), fresh.rev)).ok);
});


/* ---------- the document ledger: PR #50 re-review (two tabs, different worlds; missing locks, ledger, expiry, uncertain writes) ---------- */
const docOf = (_, disk) => JSON.parse(disk.get(M.KEY));
function twoWorlds() {
  const a = tenTurnWorld();
  const r = M.createWorld({ id: "w-second", name: "The Salt Orchard", seed: 7, now: T0, fields: FIELDS, characters: [{ name: "Ione", facts: "Keeps the ferry" }] });
  assert.ok(r.ok);
  return { a, b: r.world };
}
const QUICK = { wait: 400 };

test("ledger re-review: two tabs saving different worlds at once, no Web Locks — both kept when the copies catch up", async () => {
  const { a, b } = twoWorlds(), start = { [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [a, b] }) };
  const a2 = play(a, "Torches +2", 13), b2 = M.commit(b, b.rev, M.proposeEdit(b, "torches", 5), { now: at(1) }).world;
  /* the hazard, shown: without the ledger, per-world checks pass in both tabs and one tab's world is wiped by the other's document */
  const bad = laggedTabs(start), A0 = bad.tab(), B0 = bad.tab();
  const r0 = [M.createStore(A0, { locks: null, ledger: null }).save(a2, a.rev), M.createStore(B0, { locks: null, ledger: null }).save(b2, b.rev)];
  assert.ok(r0[0].ok && r0[1].ok, "both believe they saved");
  const lost = docOf(0, bad.disk);
  assert.equal(lost.worlds.find((w) => w.id === a.id).rev, a.rev, "tab A's turn on world A was silently lost");
  /* the fix: one claim per document, so the second tab waits for the first tab's bytes and writes on top of them */
  for (const locks of [null, undefined]) {
    const lk = locks === null ? null : fakeLocks();
    const good = laggedTabs(start, 25), A = good.tab(), B = good.tab(), ledger = M.idbLedger(fakeIndexedDB());
    const sa = M.createStore(A, { locks: lk, ledger, ...QUICK }), sb = M.createStore(B, { locks: lk, ledger, ...QUICK });
    const [ra, rb] = await Promise.all([sa.saveSerial(a2, a.rev), sb.saveSerial(b2, b.rev)]);
    assert.ok(ra.ok && rb.ok, JSON.stringify([ra.code, rb.code]));
    const d = docOf(0, good.disk);
    assert.equal(d.worlds.find((w) => w.id === a.id).rev, a2.rev, "world A kept");
    assert.equal(d.worlds.find((w) => w.id === b.id).rev, b2.rev, "world B kept");
    assert.equal(d.seq, 2); assert.equal(A.writes.length + B.writes.length, 2);
  }
});

test("ledger re-review: when a tab's copy never catches up, the second save is refused and nothing is overwritten", async () => {
  const { a, b } = twoWorlds(), start = { [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [a, b] }) };
  const a2 = play(a, "Torches +2", 13), b2 = M.commit(b, b.rev, M.proposeEdit(b, "torches", 5), { now: at(1) }).world;
  const good = laggedTabs(start /* never passed along */), A = good.tab(), B = good.tab(), ledger = M.idbLedger(fakeIndexedDB());
  const sa = M.createStore(A, { locks: null, ledger, ...QUICK }), sb = M.createStore(B, { locks: null, ledger, ...QUICK });
  const [ra, rb] = await Promise.all([sa.saveSerial(a2, a.rev), sb.saveSerial(b2, b.rev)]);
  assert.deepEqual([ra.ok, rb.ok].sort(), [false, true]);
  const loser = ra.ok ? rb : ra, loserTab = ra.ok ? B : A, winner = ra.ok ? a2 : b2;
  assert.equal(loser.code, "stale"); assert.equal(loserTab.writes.length, 0, "the refused tab wrote nothing");
  const d = docOf(0, good.disk);
  assert.equal(d.worlds.find((w) => w.id === winner.id).rev, winner.rev);
  assert.equal(d.worlds.length, 2, "the other world is still there, untouched");
  /* once the change reaches it, the refused tab saves on top */
  loserTab.sync();
  const st = ra.ok ? sb : sa;
  assert.ok((await st.saveSerial(ra.ok ? b2 : a2, ra.ok ? b.rev : a.rev)).ok);
  const d2 = docOf(0, good.disk);
  assert.equal(d2.worlds.find((w) => w.id === a.id).rev, a2.rev); assert.equal(d2.worlds.find((w) => w.id === b.id).rev, b2.rev);
});

test("ledger re-review: unsupported capabilities fail closed — no IndexedDB, or IndexedDB that errors, writes nothing", async () => {
  const w = tenTurnWorld(), next = play(w, "Torches +1", 13);
  const broken = { open() { const r = {}; setTimeout(() => { r.error = new Error("denied"); r.onerror && r.onerror(); }, 0); return r; } };
  const blocked = { open() { const r = {}; setTimeout(() => r.onblocked && r.onblocked(), 0); return r; } };
  for (const [name, ledger, locks] of [["no IndexedDB", null, null], ["no IndexedDB, with locks", null, fakeLocks()], ["IndexedDB errors", M.idbLedger(broken), null], ["IndexedDB blocked", M.idbLedger(blocked), fakeLocks()]]) {
    const ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
    const st = M.createStore(ls, { locks, ledger });
    const r = await st.saveSerial(next, w.rev);
    assert.equal(r.ok, false, name); assert.equal(r.code, "unguarded", name); assert.equal(ls.writes.length, 0, name);
    assert.equal((await st.removeSerial(w.id, w.rev, M.digest(w))).code, "unguarded", name); assert.equal(ls.writes.length, 0, name);
  }
  assert.equal(M.idbLedger(undefined), null); assert.equal(M.idbLedger({}), null);
});

test("ledger re-review: claim expiry — a tab that closed mid-save blocks briefly, then its claim lapses; a landed write is recognised", async () => {
  const w = tenTurnWorld(), ledger = M.idbLedger(fakeIndexedDB());
  const ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
  let skew = 0;
  const st = M.createStore(ls, { locks: null, ledger, now: () => Date.now() + skew, ...QUICK });
  const next = play(w, "Torches +1", 13);
  /* another tab claimed the document and closed before writing */
  assert.ok((await ledger.claim(M.KEY, { seq: 0, tag: null }, { seq: 1, tag: "save-ghost" }, Date.now())).ok);
  const r1 = await st.saveSerial(next, w.rev);
  assert.equal(r1.code, "contended"); assert.equal(ls.writes.length, 0);
  skew = M.CLAIM_TTL + 1;
  assert.ok((await st.saveSerial(next, w.rev)).ok, "the lapsed claim is taken over");
  assert.equal(ls.writes.length, 1);
  /* a tab wrote and closed before recording it: its mark is on the stored bytes, so the next save goes straight on */
  const doc = JSON.parse(ls.getItem(M.KEY)), after = play(next, "Torches +1", 14);
  assert.ok((await ledger.claim(M.KEY, { seq: doc.seq, tag: doc.tag }, { seq: doc.seq + 1, tag: "save-landed" }, Date.now() + skew)).ok);
  ls._map.set(M.KEY, JSON.stringify({ ...doc, seq: doc.seq + 1, tag: "save-landed" }));
  assert.ok((await st.saveSerial(after, next.rev)).ok, "no wait for a write that already landed");
  /* a claim on an older document that lapsed is not a licence: this tab's copy must carry the last mark */
  const rec = await ledger.peek(M.KEY);
  assert.equal(rec.pending, false); assert.equal(rec.tag, JSON.parse(ls.getItem(M.KEY)).tag);
});

test("ledger re-review: interrupted and uncertain writes — refused writes release at once, an uncertain one holds its claim", async () => {
  const w = tenTurnWorld(), next = play(w, "Torches +1", 13);
  /* storage full: nothing landed, the claim is handed back so a retry needn't wait */
  { const ledger = M.idbLedger(fakeIndexedDB()), ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
    const real = ls.setItem;
    ls.setItem = function () { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; };
    const st = M.createStore(ls, { locks: null, ledger, ...QUICK });
    assert.equal((await st.saveSerial(next, w.rev)).code, "write");
    assert.equal((await ledger.peek(M.KEY)).pending, false);
    ls.setItem = real;
    assert.ok((await st.saveSerial(next, w.rev)).ok); }
  /* the write may have landed but couldn't be read back: reported uncertain, and the claim stays until the bytes settle it */
  { const ledger = M.idbLedger(fakeIndexedDB()), ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
    const real = ls.getItem; let reads = 0;
    ls.getItem = (k) => { if (ls.writes.length && reads++ === 0) throw new Error("gone"); return real(k); };
    const st = M.createStore(ls, { locks: null, ledger, ...QUICK });
    const r = await st.saveSerial(next, w.rev);
    assert.equal(r.code, "uncertain");
    const rec = await ledger.peek(M.KEY);
    assert.equal(rec.pending, true, "an uncertain write keeps its claim");
    /* the write did land; the bytes carry the claim's mark, so the next save (this tab or another) goes on at once */
    const st2 = M.createStore(ls, { locks: null, ledger, ...QUICK });
    assert.equal(st2.load(w.id).world.rev, next.rev);
    assert.ok((await st2.saveSerial(play(next, "Torches +1", 14), next.rev)).ok); }
  /* another writer's bytes got in between: uncertain, and nothing more is written */
  { const ledger = M.idbLedger(fakeIndexedDB()), ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
    const theirs = JSON.stringify({ schemaVersion: 1, seq: 9, tag: "save-theirs", worlds: [w] });
    ls.setItem = function (k) { this.writes.push(k); this._map.set(k, theirs); };
    const r = await M.createStore(ls, { locks: null, ledger, ...QUICK }).saveSerial(next, w.rev);
    assert.equal(r.code, "uncertain"); assert.equal(ls.writes.length, 1); assert.equal(ls._map.get(M.KEY), theirs); }
  /* a tab that stalls between its claim and its write writes nothing and hands the claim back */
  { const ledger = M.idbLedger(fakeIndexedDB()), ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
    let calls = 0;
    const st = M.createStore(ls, { locks: null, ledger, now: () => Date.now() + (calls++ > 1 ? M.CLAIM_TTL : 0), ...QUICK });
    assert.equal((await st.saveSerial(next, w.rev)).code, "slow");
    assert.equal(ls.writes.length, 0); assert.equal((await ledger.peek(M.KEY)).pending, false); }
});

test("ledger re-review: a document changed outside the ledger (a restored backup) is refused until a page load adopts it", async () => {
  const w = tenTurnWorld(), next = play(w, "Torches +1", 13), ledger = M.idbLedger(fakeIndexedDB());
  const ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
  let skew = 0;
  const st = M.createStore(ls, { locks: null, ledger, now: () => Date.now() + skew, ...QUICK });
  assert.ok((await st.saveSerial(next, w.rev)).ok);
  /* a full-deck restore puts back the older document without the last mark */
  ls._map.set(M.KEY, JSON.stringify({ schemaVersion: 1, worlds: [w] }));
  const again = play(w, "Torches +2", 13);
  assert.equal((await st.saveSerial(again, w.rev)).code, "stale", "within moments it could be a lagging copy");
  assert.equal((await st.adopt()).ok, false, "and a page load right after a save doesn't adopt it either");
  skew = M.SETTLE + 1;
  const r = await st.saveSerial(again, w.rev);
  assert.equal(r.code, "diverged"); assert.equal(ls.writes.length, 1, "still only the first write");
  assert.ok((await st.adopt()).ok);
  assert.ok((await st.saveSerial(again, w.rev)).ok);
  assert.equal(st.load(w.id).world.values.torches, again.values.torches);
});

test("ledger re-review: a damaged save record (seq or tag) is refused, and legacy documents without one still save", async () => {
  const w = tenTurnWorld(), next = play(w, "Torches +1", 13);
  for (const bad of [{ seq: -1 }, { seq: 1.5 }, { seq: "2" }, { tag: 7 }, { tag: "<script>" }, { tag: "x".repeat(65) }]) {
    const ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w], ...bad }) });
    const st = M.createStore(ls, { locks: null, ledger: M.idbLedger(fakeIndexedDB()), ...QUICK });
    assert.equal((await st.saveSerial(next, w.rev)).code, "unreadable", JSON.stringify(bad));
    assert.equal(st.save(next, w.rev).code, "unreadable"); assert.equal(ls.writes.length, 0);
    assert.equal(st.list().ok, false);
  }
  const ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [w] }) });
  assert.ok((await M.createStore(ls, { locks: null, ledger: M.idbLedger(fakeIndexedDB()) }).saveSerial(next, w.rev)).ok);
  const d = JSON.parse(ls.getItem(M.KEY));
  assert.equal(d.seq, 1); assert.match(d.tag, /^save-[0-9a-f]+$/);
});

test("Undo Close regression: a crafted log [{rev, kind:'turn'}] is refused by validateWorld, importWorld and undo; nothing throws or writes", () => {
  const w = tenTurnWorld();
  const crafted = { ...w, rev: 1, log: [{ rev: 1, kind: "turn" }] };
  assert.doesNotThrow(() => M.validateWorld(crafted));
  assert.equal(M.validateWorld(crafted).ok, false);
  const u = M.undo(crafted, crafted.rev); assert.equal(u.ok, false);
  const imp = M.importWorld(JSON.stringify(crafted)); assert.equal(imp.ok, false);
  const ls = memStorage({ [M.KEY]: JSON.stringify({ schemaVersion: 1, worlds: [crafted] }) }), st = M.createStore(ls);
  assert.equal(st.list().worlds.length, 0); assert.equal(st.list().damaged.length, 1);
  assert.equal(st.save(play(w, "Torches +1", 13), w.rev).code, "damaged");
  assert.equal(ls.writes.length, 0);
});
