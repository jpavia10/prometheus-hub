import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { connectedSites, siteFor, EXTRACTION_TYPES } from "../../pillars/mythos/fort/js/extraction.js";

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
    camp: [2490, 2500],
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

test("Priority 2: adjacent quarry tiles compose into one coherent site with roles, depth tiers, phase offsets, and non-duplicated machinery", () => {
  // 3x4 = 12-tile quarry block + 1 disconnected 2-tile quarry
  const blocks = [{ id: "h1", type: "house", x: 2492, y: 2500 }];
  for (let y = 2500; y <= 2502; y++) {
    for (let x = 2500; x <= 2503; x++) {
      blocks.push({ id: `q_${x}_${y}`, type: "quarry", level: 3, x, y });
    }
  }
  // Disconnected 2-tile quarry
  blocks.push({ id: "q_far1", type: "quarry", level: 1, x: 2520, y: 2500 });
  blocks.push({ id: "q_far2", type: "quarry", level: 1, x: 2521, y: 2500 });

  const R = new Realm(makeWorld(blocks));
  R.t = 12;
  const sites = connectedSites(R, "quarry");
  assert.equal(sites.length, 2, "Adjacent tiles merge into 1 site; disconnected tiles form a second site");

  const mainSite = sites.find((s) => s.bounds.area === 12);
  const smallSite = sites.find((s) => s.bounds.area === 2);
  assert.ok(mainSite && smallSite);

  // Boundaries and geometry
  assert.equal(mainSite.bounds.width, 4);
  assert.equal(mainSite.bounds.depth, 3);
  assert.equal(mainSite.grade, 3);
  assert.equal(mainSite.tiles.filter((t) => t.role === "interior").length, 2, "3x4 quarry has 2 interior tiles");
  assert.equal(mainSite.tiles.filter((t) => t.role === "corner").length, 4, "3x4 quarry has 4 corner tiles");
  assert.ok(mainSite.tiles.some((t) => t.depthTier === 1), "Interior tiles have depthTier 1 for stepped benches");

  // Phase offsets vary across tiles (no identical sync)
  const uniquePhases = new Set(mainSite.tiles.map((t) => t.phaseOffset));
  assert.ok(uniquePhases.size >= 8, `Expected varied phase offsets across 12 tiles, got ${uniquePhases.size}`);

  // Equipment is site-level (NOT duplicated per tile): 12 tiles at grade 3 -> 2 gantries, NOT 12!
  assert.equal(mainSite.equipment.tier, "gantry");
  assert.equal(mainSite.equipment.gantries, 2);
  assert.equal(mainSite.equipment.anchors.length, 2);
  assert.equal(smallSite.equipment.tier, "hand_tools");
  assert.equal(smallSite.equipment.gantries, 0);

  // Staging apron sits on western edge closest to camp (2490, 2500)
  assert.equal(mainSite.staging.x, 2500.5, "Staging apron chooses perimeter edge nearest camp");
  assert.ok(mainSite.output.perMinute.stone > 0);
  assert.ok(mainSite.output.cycleProgress > 0 && mainSite.output.cycleProgress < 1);

  // siteFor() lookup works by block or ID
  assert.equal(siteFor(R, "q_2501_2501").siteId, mainSite.siteId);
});

test("Priority 2: under-construction tiles are excluded, yard waiting output links single-entry, and multi-industry reuse works", () => {
  const blocks = [
    { id: "h1", type: "house", x: 2490, y: 2500 },
    { id: "q1", type: "quarry", level: 4, x: 2500, y: 2500 },
    { id: "q2", type: "quarry", level: 4, x: 2501, y: 2500 },
    { id: "m1", type: "mine", level: 2, x: 2510, y: 2510 },
    { id: "m2", type: "mine", level: 2, x: 2512, y: 2510 },
    { id: "s1", type: "saltworks", level: 3, x: 2520, y: 2520 },
    { id: "s2", type: "saltworks", level: 3, x: 2521, y: 2520 },
  ];
  const R = new Realm(makeWorld(blocks));
  // Put q2 under construction
  R.works.q2 = { k: "up", t: 5, T: 60, hands: 2, eta: 55 };
  // Put waiting stone in R.yards for q1's 4x4 yard bucket
  R.yards = new Map([[`quarry|${2500 >> 2}|${2500 >> 2}`, { goods: { stone: 48 } }]]);

  const all = connectedSites(R);
  const qSite = all.find((s) => s.type === "quarry");
  const mSite = all.find((s) => s.type === "mine");
  const sSite = all.find((s) => s.type === "saltworks");

  assert.equal(qSite.bounds.area, 1, "Under-construction quarry tile excluded from active site");
  assert.equal(siteFor(R, "q2"), null, "Under-construction tile has no active site");
  assert.equal(qSite.staging.waiting.stone, 48, "Staging apron reports exact waiting yard output");
  assert.equal(qSite.equipment.tier, "crane");
  assert.equal(qSite.equipment.cranes, 1);

  assert.ok(mSite && mSite.bounds.area === 2, "Nearby mines cluster into one connected site");
  assert.equal(mSite.equipment.headframes, 1, "2-tile mine shares 1 headframe");
  assert.ok(sSite && sSite.bounds.area === 2, "Adjacent saltworks merge into one connected site");
  assert.equal(sSite.equipment.boilers, 1, "2-tile saltworks shares 1 boiler");
  assert.ok(Object.keys(EXTRACTION_TYPES).length >= 5);
});
