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

  const liar = memStorage({ [M.KEY]: keep });
  liar.setItem = function (k, v) { this._map.set(k, v.slice(0, 20)); };
  const r2 = M.createStore(liar).save(play(tabB, "Torches +1", 2), tabB.rev);
  assert.equal(r2.code, "write");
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
