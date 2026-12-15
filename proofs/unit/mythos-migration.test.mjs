/* Mythos integration candidate: worlds saved by every earlier Living Table engine (R1 engine through R13) still open,
   verify, keep their whole history and play on, and the table never touches Mythos's older Lore, Arcs and Motifs
   records while it does. The saves are synthetic, built by tools/review/mythos_stage_saves.mjs from each historic
   table-engine.js (git show), and committed as proofs/unit/fixtures/mythos-stage-saves.json. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const F = require("./fixtures/mythos-stage-saves.json");
const LATER = "2026-12-15T01:00:00.000Z";
// Mythos's older records (Lore & Drafts, Story Arc Board, Motifs) and another pillar's record, as a player might have them
const OTHER = { "prometheus.mythos.entries": JSON.stringify([{ id: "e1", title: "The Drowned Bell", body: "canon" }]),
  "prometheus.mythos.arcs": "[]", "prometheus.athenaeum.ideas": "[]" };

function memStorage(init) {
  const map = new Map(Object.entries(init));
  return { map, writes: [], getItem: (k) => (map.has(k) ? map.get(k) : null), setItem(k, v) { this.writes.push(k); map.set(k, String(v)); },
    removeItem(k) { this.writes.push(k); map.delete(k); }, get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null };
}

test("the fixture covers every distinct engine that shipped, in dependency order", () => {
  assert.deepEqual(F.stages.map((s) => s.stage),
    ["r1-engine", "r2-engine", "r5-items", "r6-registry", "r7-memory", "r8-omens", "r10-recap", "r12-journeys"]);
  for (const s of F.stages) assert.ok(s.turns >= 10 && s.played.includes("(undo)"), s.stage);
});

for (const s of F.stages) {
  test(`a world saved by the ${s.stage} engine opens, verifies and plays on, and nothing else is written`, () => {
    const ls = memStorage({ ...s.storage, ...OTHER }), store = M.createStore(ls);
    const loaded = store.load(`w-${s.stage}`);
    assert.ok(loaded.ok, loaded.error || loaded.code);
    const w = loaded.world;
    assert.ok(M.validateWorld(w).ok, (M.validateWorld(w).errors || []).join(" | "));
    assert.deepEqual(M.verifyHistory(w), [], "history chain");
    assert.equal(M.digest(w), s.digest, "the fictional state reads exactly as that build saved it");
    assert.equal([w.rev, w.turns].join(), [s.rev, s.turns].join());

    // every past turn can still be inspected and branched from
    const mid = Math.max(2, Math.floor(w.rev / 2));
    assert.ok(M.stateAt(w, mid), "state at an earlier revision");
    const b = M.branch(w, mid, { now: LATER, id: `w-${s.stage}-branch` });
    assert.ok(b.ok, b.error);
    assert.notEqual(b.world.id, w.id);

    // and the story carries on in the new build
    const p = M.step(w, "go to Glass Reef");
    assert.ok(p.ok, (p.errors || []).join(" | "));
    const c = M.commit(w, w.rev, p, { now: LATER });
    assert.ok(c.ok, c.error);
    const saved = store.save(c.world, w.rev);
    assert.ok(saved.ok, saved.error);
    const again = M.createStore(ls).load(w.id);
    assert.ok(again.ok);
    assert.equal(again.world.rev, w.rev + 1);
    assert.deepEqual(M.verifyHistory(again.world), []);

    // the table writes only its own record; Lore, Arcs and other pillars are byte-for-byte as they were
    assert.deepEqual([...new Set(ls.writes)], [M.KEY]);
    for (const [k, v] of Object.entries(OTHER)) assert.equal(ls.map.get(k), v, k);
  });
}

test("a save from the future or a damaged save is refused and left exactly as it was", () => {
  const s = F.stages.at(-1), raw = s.storage[M.KEY];
  const newer = JSON.stringify({ ...JSON.parse(raw), schemaVersion: M.SCHEMA + 1 });
  for (const bad of [newer, raw.slice(0, raw.length >> 1)]) {
    const ls = memStorage({ [M.KEY]: bad, ...OTHER }), store = M.createStore(ls);
    const w = M.createWorld({ id: "w-new", name: "Fresh", seed: 1, now: LATER }).world;
    const r = store.save(w, 0);
    assert.equal(r.ok, false);
    assert.equal(r.code, "unreadable");
    assert.equal(ls.map.get(M.KEY), bad);
    assert.deepEqual(ls.writes, []);
  }
});
