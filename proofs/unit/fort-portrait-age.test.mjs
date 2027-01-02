import test from "node:test";
import assert from "node:assert/strict";
import {
  assignNpcIdentity,
  ageAwareBio,
  resolveAgeStage,
  RENDERED_NPC_POOL,
  RENDERED_NPC_META,
  getRenderedNpcMeta,
  loadBatchManifestCached,
  clearBatchManifestCache,
  MAX_LIFE_EVENTS,
} from "../../pillars/mythos/fort/js/npc-identity.js";
import { Villagers, YEAR } from "../../pillars/mythos/fort/js/villagers.js";
import { Graves } from "../../pillars/mythos/fort/js/graves.js";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";

const T0 = Date.UTC(2026, 11, 24);
const makeTown = (list, save = null, seed = 4242) => {
  const w = {
    list,
    plot: { x0: 2125, y0: 2125 },
    town: () => w.list,
    name: () => "",
    stack: () => 0,
    steps: () => 0,
    get: () => [],
    h: () => 0,
    top: () => 0,
    climb: () => 0,
    wet: () => false,
    steep: () => false,
  };
  const r = new Realm(w, save || null, T0);
  r.graves = new Graves(r, save && save.graves, T0);
  r.people = new Villagers(r, save && save.people ? save.people : (save && save.v === 1 && Array.isArray(save.L) ? save : null), T0, seed);
  r.census();
  return { r, v: r.people, g: r.graves, w };
};

const town = (save, seed = 4242) => {
  const list = [{ id: "h1", owner: "joseph", type: "house", x: 2500, y: 2500, rotation: 0, level: 1, foot: footFor("house", 0) }];
  return makeTown(list, save, seed).v;
};

test("full rendered pool (npc_0001-0500) assignment is gender-matched and skips taken identities", () => {
  assert.equal(RENDERED_NPC_POOL.male.length + RENDERED_NPC_POOL.female.length, 500);
  const taken = new Set();
  for (let id = 1; id <= 120; id++) {
    const female = id % 2 === 0;
    const n = assignNpcIdentity(id, female, taken);
    assert.ok(n >= 1 && n <= 500);
    assert.ok((female ? RENDERED_NPC_POOL.female : RENDERED_NPC_POOL.male).includes(n));
    assert.ok(!taken.has(n), "no duplicate among living");
    taken.add(n);
  }
});

test("species and trade-aware matching prefers matching candidates", () => {
  const taken = new Set();
  const n1 = assignNpcIdentity(101, true, taken, { species: "dwarf" });
  assert.equal(getRenderedNpcMeta(n1)?.species, "dwarf");
  assert.equal(getRenderedNpcMeta(n1)?.gender, "female");

  const n2 = assignNpcIdentity(102, false, taken, { trade: "baker" });
  assert.equal(getRenderedNpcMeta(n2)?.trade, "baker");
  assert.equal(getRenderedNpcMeta(n2)?.gender, "male");
});

test("pool exhaustion reuses only from dead oldest grave first and never steals from living", () => {
  const pool = RENDERED_NPC_POOL.male;
  const deadOldest = pool[0];
  const deadNewer = pool[1];
  const living = new Set(pool.slice(2));
  /* Fresh pool is exhausted (0 and 1 are dead, 2..end are living) */
  const reused1 = assignNpcIdentity(9001, false, living, { deadOrder: [deadOldest, deadNewer] });
  assert.equal(reused1, deadOldest, "reuses oldest grave first");
  living.add(reused1);

  const reused2 = assignNpcIdentity(9002, false, living, { deadOrder: [deadOldest, deadNewer] });
  assert.equal(reused2, deadNewer, "reuses next oldest grave");
  living.add(reused2);

  /* Hard exhaustion: every single male ID is held by a living person */
  assert.equal(living.size, pool.length);
  const exhausted = assignNpcIdentity(9003, false, living, { deadOrder: [deadOldest, deadNewer] });
  assert.equal(exhausted, 0, "never steals an identity from a living person");
});

test("portrait stage follows current age across all boundary transitions 12->13->18->31->55", () => {
  assert.equal(resolveAgeStage(0), "child");
  assert.equal(resolveAgeStage(1), "child");
  assert.equal(resolveAgeStage(12), "child");
  assert.equal(resolveAgeStage(13), "teenager");
  assert.equal(resolveAgeStage(15), "teenager");
  assert.equal(resolveAgeStage(17), "teenager");
  assert.equal(resolveAgeStage(18), "young_adult");
  assert.equal(resolveAgeStage(24), "young_adult");
  assert.equal(resolveAgeStage(30), "young_adult");
  assert.equal(resolveAgeStage(31), "adult");
  assert.equal(resolveAgeStage(40), "adult");
  assert.equal(resolveAgeStage(54), "adult");
  assert.equal(resolveAgeStage(55), "old_age");
  assert.equal(resolveAgeStage(68), "old_age");
});

test("biography differs at entry age 1 vs 15, records life events, and never contradicts live kin/home/trade", () => {
  const rec = {
    name: "Alden of Ashbrook",
    originRegion: "Ashbrook Crossing",
    tradeArchetype: "carpenter",
    shortBio: "Fled the eastern timber levies.",
    family: "a joiner's household",
    skills: ["joinery"],
    desires: ["a workshop of his own"],
  };
  const baby = ageAwareBio(rec, 1, 1, ["born here in 1300"]);
  const teenGrewHere = ageAwareBio(rec, 15, 1, ["born here in 1300"]);
  const teenArrived = ageAwareBio(rec, 15, 15, ["arrived by caravan in 1314 aged 15"]);
  const elder = ageAwareBio(rec, 64, 22, ["arrived by caravan in 1300 aged 22"]);
  assert.match(baby, /No trade or skills yet/);
  assert.match(teenGrewHere, /grew up here/);
  assert.match(teenArrived, /childhood already lived/);
  assert.match(elder, /elder/);
  assert.notEqual(baby, teenGrewHere);
  assert.match(teenArrived, /arrived by caravan/);

  const liveBio = ageAwareBio(rec, 34, 20, ["began working as a baker in 1305"], {
    firstName: "William",
    trade: "Baker",
    homeLabel: "Townhouse",
    spouseName: "Agnes",
    childrenCount: 2,
    parentsNames: [],
  });
  assert.match(liveBio, /Trade: baker/);
  assert.match(liveBio, /married to Agnes/);
  assert.match(liveBio, /2 children/);
  assert.match(liveBio, /lives at the townhouse/);
  assert.doesNotMatch(liveBio, /joiner's household/);
});

test("villager identity, entry age, and capped life events persist through save/restore, job change, marriage, and army service", () => {
  const list = [
    { id: "h1", owner: "joseph", type: "house", x: 2500, y: 2500, rotation: 0, level: 1, foot: footFor("house", 0) },
    { id: "l1", owner: "joseph", type: "lumber", x: 2506, y: 2500, rotation: 0, level: 1, foot: footFor("lumber", 0) },
    { id: "b1", owner: "joseph", type: "barracks", x: 2514, y: 2500, rotation: 0, level: 1, foot: footFor("barracks", 0) },
  ];
  const { r, v } = makeTown(list);
  const p = v.L[0];
  const origNpc = p.npc;
  p.ea = 15;
  assert.ok(origNpc >= 1 && origNpc <= 500);
  v.addLifeEvent(p, "arrived by caravan in 1300 aged 15");
  for (let i = 0; i < 25; i++) v.addLifeEvent(p, `milestone ${i}`);
  assert.ok(p.ev.length <= MAX_LIFE_EVENTS, "life events capped");

  /* Job change & marriage preserve npc identity */
  p.w = "l1";
  p.wed = v.L[1] ? v.L[1].id : 0;
  assert.equal(p.npc, origNpc);

  /* Army training/service preserves npc identity */
  Object.assign(r.res, { wood: 900, food: 900, iron: 900, gold: 900 });
  r.train(list[2], "sword");
  r.census();
  const trainee = v.L.find((q) => q.m === -1);
  assert.ok(trainee);
  const traineeNpc = trainee.npc;
  for (let i = 0; i < 900 && r.mine().length < 1; i++) r.step(0.1);
  for (let i = 0; i < 15; i++) r.step(0.1);
  const sold = r.mine()[0];
  assert.ok(sold);
  const soldier = v.L.find((q) => q.m === sold.id);
  assert.equal(soldier.npc, traineeNpc, "army service preserves identity");
  assert.ok(soldier.ev.some((e) => /soldier/i.test(e)), "army service logged in life events");
  r.dismiss([sold.id]);
  assert.equal(soldier.npc, traineeNpc, "dismissal preserves identity");
  assert.ok(soldier.ev.some((e) => /returned home/i.test(e)), "return logged in life events");

  /* Save & reload preserve npc, ea, ev */
  const saved = v.save();
  const v2 = town(saved);
  const q = v2.by(p.id);
  assert.equal(q.npc, origNpc);
  assert.equal(q.ea, 15);
  assert.deepEqual(q.ev, p.ev);
});

test("pre-fort226 save migration assigns identity once and preserves current age as entry age", () => {
  /* Legacy row format (14 elements, no npc/ea/ev) */
  const legacySave = {
    v: 1,
    id: 5,
    seed: 12345,
    L: [
      [1, 0, 2, 3, 1270.2, "h1", 0, 2, 0, 0, 4, 90, 0, 0],
      [2, 1, 5, 3, 1272.4, "h1", 0, 1, 0, 0, 7, 88, 0, 0],
      [3, 1, 8, 3, 1295.1, "h1", 0, 0, 2, 1, 1, 92, 0, 0],
    ],
    log: [],
  };
  const v = town(legacySave);
  const p1 = v.by(1), p2 = v.by(2), p3 = v.by(3);
  assert.ok(p1.npc >= 1 && p1.npc <= 500);
  assert.ok(p2.npc >= 1 && p2.npc <= 500);
  assert.ok(p3.npc >= 1 && p3.npc <= 500);
  assert.equal(new Set([p1.npc, p2.npc, p3.npc]).size, 3);
  assert.ok(RENDERED_NPC_POOL.male.includes(p1.npc));
  assert.ok(RENDERED_NPC_POOL.female.includes(p2.npc));
  assert.ok(p1.ea >= 28 && p1.ea <= 32, `expected adult entry age, got ${p1.ea}`);
  assert.ok(p3.ea >= 4 && p3.ea <= 6, `expected child entry age, got ${p3.ea}`);

  /* Saving & reloading after migration keeps the exact same assigned identities */
  const v2 = town(v.save());
  assert.equal(v2.by(1).npc, p1.npc);
  assert.equal(v2.by(2).npc, p2.npc);
  assert.equal(v2.by(3).npc, p3.npc);
});

test("death and grave retain portrait identity and life story across save/restore", () => {
  const list = [
    { id: "h1", owner: "joseph", type: "house", x: 2500, y: 2500, rotation: 0, level: 1, foot: footFor("house", 0) },
    { id: "c1", owner: "joseph", type: "chapel", x: 2508, y: 2500, rotation: 0, level: 1, foot: footFor("chapel", 0) },
  ];
  const { r, v, g } = makeTown(list);
  const p = v.L[0];
  const origNpc = p.npc;
  p.ea = 21;
  v.addLifeEvent(p, "arrived by caravan in 1300 aged 21");
  const grave = g.die(p);
  assert.ok(grave);
  assert.equal(grave.npc, origNpc, "grave preserves portrait identity");
  assert.equal(grave.ea, 21);
  assert.ok(grave.ev.some((e) => /arrived by caravan/.test(e)));
  assert.ok(grave.ev.some((e) => /died in/.test(e)));

  const saved = JSON.parse(JSON.stringify(r.save(T0)));
  const { g: g2 } = makeTown(list, saved);
  assert.equal(g2.L.length, 1);
  assert.equal(g2.L[0].npc, origNpc);
  assert.equal(g2.L[0].ea, 21);
  assert.deepEqual(g2.L[0].ev, grave.ev);
  const said = g2.says(g2.L[0]);
  assert.equal(said.npc, origNpc);
  assert.ok(said.ev.length >= 2);
});

test("lazy batch manifest loader caches each batch fetch", async () => {
  clearBatchManifestCache();
  let calls = 0;
  const fetcher = async (key) => {
    calls++;
    return { batchId: `batch-${key}`, identities: [] };
  };
  const m1 = await loadBatchManifestCached(3, fetcher);
  const m2 = await loadBatchManifestCached(3, fetcher);
  assert.equal(calls, 1, "second load served from cache");
  assert.equal(m1, m2);
  clearBatchManifestCache();
});

test("300-person synthetic town has zero duplicate living identities and 100% gender match", () => {
  const list = [];
  for (let i = 0; i < 60; i++) {
    list.push({
      id: "th" + i,
      owner: "joseph",
      type: "townhouse",
      x: 2450 + (i % 15) * 4,
      y: 2450 + Math.floor(i / 15) * 4,
      rotation: 0,
      level: 1,
      foot: footFor("townhouse", 0),
    });
  }
  const { v } = makeTown(list, null, 77777);
  assert.equal(v.L.length, 300, `expected 300 villagers, got ${v.L.length}`);
  const seen = new Set();
  for (const p of v.L) {
    assert.ok(p.npc >= 1 && p.npc <= 500, `villager ${p.id} missing rendered identity`);
    assert.ok(!seen.has(p.npc), `duplicate living identity npc_${p.npc}`);
    seen.add(p.npc);
    const pool = p.s ? RENDERED_NPC_POOL.female : RENDERED_NPC_POOL.male;
    assert.ok(pool.includes(p.npc), `gender mismatch on villager ${p.id} -> npc_${p.npc}`);
  }
  /* Advance 13 years and verify age stages update cleanly for all 300 villagers */
  const beforeStages = v.L.map((p) => resolveAgeStage(v.age(p)));
  v.tick(1, T0 + YEAR * 13);
  const afterStages = v.L.map((p) => resolveAgeStage(v.age(p)));
  assert.ok(beforeStages.some((st, i) => st !== afterStages[i]), "age stages advance over time");
});

test("RENDERED_NPC_META covers all 500 rendered identities (Batches 001-013) and matches pool gender split", () => {
  const allIds = [...RENDERED_NPC_POOL.male, ...RENDERED_NPC_POOL.female];
  assert.equal(allIds.length, 500);
  assert.equal(new Set(allIds).size, 500);
  for (let n = 1; n <= 500; n++) {
    const meta = RENDERED_NPC_META[n];
    assert.ok(Array.isArray(meta) && meta.length === 3, `Missing RENDERED_NPC_META for npc_${String(n).padStart(4, "0")}`);
    const [isFemale, species, trade] = meta;
    assert.ok(isFemale === 0 || isFemale === 1);
    assert.ok(typeof species === "string" && species.length > 0);
    assert.ok(typeof trade === "string" && trade.length > 0);
    if (isFemale === 1) {
      assert.ok(RENDERED_NPC_POOL.female.includes(n), `npc_${n} female meta missing from female pool`);
    } else {
      assert.ok(RENDERED_NPC_POOL.male.includes(n), `npc_${n} male meta missing from male pool`);
    }
  }
});
