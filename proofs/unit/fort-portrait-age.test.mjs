import test from "node:test";
import assert from "node:assert/strict";
import { assignNpcIdentity, ageAwareBio, resolveAgeStage, RENDERED_NPC_POOL } from "../../pillars/mythos/fort/js/npc-identity.js";
import { Villagers } from "../../pillars/mythos/fort/js/villagers.js";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";
const T0 = Date.UTC(2026, 11, 24);
const town = (save) => { const list = [{ id: "h1", owner: "joseph", type: "house", x: 2500, y: 2500, rotation: 0, level: 1, foot: footFor("house", 0) }];
  const w = { list, plot: { x0: 2125, y0: 2125 }, town: () => w.list, name: () => "", stack: () => 0, steps: () => 0, get: () => [], h: () => 0, top: () => 0, climb: () => 0, wet: () => false, steep: () => false };
  const r = new Realm(w, null, T0); r.people = new Villagers(r, save, T0); r.census(); return r.people; };

test("identity assignment is gender-matched and skips taken identities", () => {
  const taken = new Set();
  for (let id = 1; id <= 60; id++) {
    const female = id % 2 === 0;
    const n = assignNpcIdentity(id, female, taken);
    assert.ok((female ? RENDERED_NPC_POOL.female : RENDERED_NPC_POOL.male).includes(n));
    assert.ok(!taken.has(n), "no duplicate among living");
    taken.add(n);
  }
});

test("portrait stage follows current age", () => {
  assert.equal(resolveAgeStage(1), "child");
  assert.equal(resolveAgeStage(15), "teenager");
  assert.equal(resolveAgeStage(24), "young_adult");
  assert.equal(resolveAgeStage(40), "adult");
  assert.equal(resolveAgeStage(68), "old_age");
});

test("biography differs at entry age 1 vs 15 and records life events", () => {
  const rec = { name: "Alden of Ashbrook", originRegion: "Ashbrook Crossing", tradeArchetype: "carpenter", shortBio: "Fled the eastern timber levies.", family: "a joiner's household", skills: ["joinery"], desires: ["a workshop of his own"] };
  const baby = ageAwareBio(rec, 1, 1, ["born here in 1300"]);
  const teenGrewHere = ageAwareBio(rec, 15, 1, ["born here in 1300"]);
  const teenArrived = ageAwareBio(rec, 15, 15, ["arrived by caravan in 1314 aged 15"]);
  assert.match(baby, /No trade or skills yet/);
  assert.match(teenGrewHere, /grew up here/);
  assert.match(teenArrived, /childhood already lived/);
  assert.notEqual(baby, teenGrewHere);
  assert.match(teenArrived, /arrived by caravan/);
});

test("villager identity, entry age and events persist through save/restore", () => {
  const v = town(null);
  const p = v.L[0]; p.ea = 15;
  assert.ok(p.npc >= 1 && p.npc <= 280);
  assert.equal(p.ea, 15);
  p.ev.push("arrived by caravan in 1300 aged 15");
  const saved = v.save();
  const v2 = town(saved);
  const q = v2.by(p.id);
  assert.equal(q.npc, p.npc);
  assert.equal(q.ea, 15);
  assert.deepEqual(q.ev, p.ev);
});
