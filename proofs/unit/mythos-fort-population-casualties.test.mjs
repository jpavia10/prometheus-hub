import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Villagers, ADULT, RECRUIT_MIN, RECRUIT_MAX } from "../../pillars/mythos/fort/js/villagers.js";

function makeWorld(blocks = []) {
  const byCoord = new Map();
  for (const b of blocks) {
    const k = `${b.x},${b.y}`;
    const arr = byCoord.get(k) || [];
    arr.push(b);
    byCoord.set(k, arr);
  }
  return {
    plot: { x0: 2450, y0: 2450, x1: 2550, y1: 2550 },
    town: () => blocks,
    name: () => null,
    bigAt: () => null,
    stack: () => [],
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    wet: () => false,
    steep: () => false,
    get: (x, y) => byCoord.get(`${x},${y}`) || [],
    grade: () => 1,
    loft: () => 0,
  };
}

test("NEON-FIX-04: zero child-only households across settlement, drafting, eviction, and death", () => {
  const blocks = [
    { id: "h1", type: "house", x: 2500, y: 2500 },
    { id: "h2", type: "house", x: 2504, y: 2500 },
    { id: "h3", type: "cottage", x: 2508, y: 2500 },
    { id: "h4", type: "cottage", x: 2512, y: 2500 },
    { id: "b1", type: "barracks", x: 2516, y: 2500 },
    { id: "f1", type: "farm", x: 2500, y: 2506 },
  ];
  const R = new Realm(makeWorld(blocks), null, Date.UTC(2026, 11, 28));
  const V = new Villagers(R, null, Date.UTC(2026, 11, 28), 42);
  R.people = V;
  V.settle(Date.UTC(2026, 11, 28));

  assert.deepEqual(V.childOnlyHomes(), [], "No child-only homes on initial settle");

  // Force a child-only home scenario by removing all adults from a home with children
  const homeWithKids = [...new Set(V.L.filter((p) => p.h && V.age(p) < ADULT).map((p) => p.h))][0];
  if (homeWithKids) {
    const adultsThere = V.L.filter((p) => p.h === homeWithKids && V.age(p) >= ADULT);
    for (const a of adultsThere) V.gone(a);
    assert.ok(V.childOnlyHomes().includes(homeWithKids), "Precondition: house became child-only");
    V.settle(Date.UTC(2026, 11, 28));
    assert.deepEqual(V.childOnlyHomes(), [], "settle() must eliminate child-only homes via rehomeOrphans()");
  }

  // Simulate sudden population drop (eviction)
  R.folk = Math.max(4, Math.floor(R.folk / 2));
  V.settle(Date.UTC(2026, 11, 28));
  assert.deepEqual(V.childOnlyHomes(), [], "No child-only homes after population shrinkage");
});

test("NEON-FIX-04: age distribution fills 9-22 range, infant/child habits & needs are age-appropriate, recruitment ages exported", () => {
  assert.equal(ADULT, 14);
  assert.equal(RECRUIT_MIN, 16);
  assert.equal(RECRUIT_MAX, 49);

  const blocks = [];
  for (let i = 0; i < 20; i++) blocks.push({ id: `h${i}`, type: "townhouse", x: 2490 + i * 2, y: 2500 });
  const R = new Realm(makeWorld(blocks), null, Date.UTC(2026, 11, 28));
  R.folk = 120;
  const V = new Villagers(R, null, Date.UTC(2026, 11, 28), 1337);
  R.people = V;
  V.settle(Date.UTC(2026, 11, 28));

  const ages = V.L.map((p) => V.age(p));
  const youthCount = ages.filter((a) => a >= 9 && a <= 22).length;
  assert.ok(youthCount >= 10, `Expected >= 10 townsfolk aged 9-22, got ${youthCount}`);

  // Check infant and child habits & needs
  const newborn = V.person(0, 0, 1, "h0");
  newborn.b = V.L[0] ? Math.floor((Date.UTC(2026, 11, 28) - Date.UTC(2026, 11, 21)) / (7 * 864e5)) + 1300 : 1301;
  assert.equal(V.age(newborn), 0);
  const infantHabit = V.habit(newborn);
  assert.ok(!/fishing|tavern|dice|oxen/i.test(infantHabit), `Newborn got adult habit: ${infantHabit}`);
  const infantCompany = V.needs(newborn).find((n) => n.k === "Company");
  assert.ok(infantCompany && !/tavern/i.test(infantCompany.t), `Newborn got tavern need text: ${infantCompany?.t}`);

  const child = V.person(1, 8, 1, "h0");
  const childHabit = V.habit(child);
  assert.ok(!/tavern|dice|Emperor/i.test(childHabit), `Child got adult habit: ${childHabit}`);
});

test("NEON-FIX-06: persistent casualty ledger preserves identity/age/role/kin across save/restore and produces recovery guidance", () => {
  const blocks = [
    { id: "h1", type: "house", x: 2500, y: 2500 },
    { id: "b1", type: "barracks", x: 2504, y: 2500 },
    { id: "f1", type: "farm", x: 2508, y: 2500 },
  ];
  const now = Date.UTC(2026, 11, 28);
  const R = new Realm(makeWorld(blocks), null, now);
  const V = new Villagers(R, null, now, 77);
  R.people = V;
  V.settle(now);

  // Create a defender tied to a real villager with family
  const soldier = R.man("sword", 0, 2504, 2500);
  const spouse = V.person(1, 26, 3, "h1");
  const fallen = V.person(0, 28, 3, "h1");
  fallen.wed = spouse.id;
  spouse.wed = fallen.id;
  fallen.m = soldier.id;

  // Start a raid and kill the defender
  R.siege = { n: 3, down: 3, took: { food: 12 }, gold: 12, lost: [], hit: [], from: [2480, 2500] };
  R.hurt(soldier, 9999, null, false);

  assert.equal(R.casualties.length, 1, "Casualty recorded in persistent R.casualties");
  const c = R.casualties[0];
  assert.equal(c.name, V.name(fallen));
  assert.equal(c.age, 28);
  assert.equal(c.unit, "sword");
  assert.equal(c.homeId, "h1");
  assert.ok(c.kin.some((k) => k.id === spouse.id && k.rel === "Wife"), "Spouse relationship preserved in casualty record");
  assert.equal(R.siege.lost.length, 1);
  assert.equal(R.siege.lost[0].age, 28);

  // Settle raid and verify recovery guidance
  R.settle();
  assert.ok(R.lastRaid, "lastRaid populated");
  assert.ok(R.lastRaid.guidance, "recoveryGuidance attached to lastRaid");
  assert.equal(R.lastRaid.guidance.severity, "critical", "Garrison wipeout triggers critical severity");
  assert.ok(R.lastRaid.guidance.steps.length >= 2, "Actionable recovery steps provided");

  // Save and restore
  const saved = R.save(now);
  const R2 = new Realm(makeWorld(blocks), saved, now);
  assert.equal(R2.casualties.length, 1, "Casualties persisted across save/restore");
  assert.equal(R2.casualties[0].name, c.name);
  assert.equal(R2.casualties[0].age, 28);
  assert.equal(R2.casualties[0].kin[0].rel, "Wife");
});
