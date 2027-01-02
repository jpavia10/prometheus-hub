import test from "node:test";
import assert from "node:assert/strict";

import { squareTiles, filledSquareTiles, shapeTilesForPiece } from "../../pillars/mythos/fort/js/walls.js";
import { TYPES } from "../../pillars/mythos/fort/js/pieces.js";
import { GOALS } from "../../pillars/mythos/fort/js/realm.js";
import { effectiveBuilding } from "../../pillars/mythos/fort/js/inventory.js";
import {
  CAMP_FOOTPRINTS,
  BAYS,
  SHED,
  KERBS,
  CART_PARKS, CARTSTOP,
  campClearanceReport,
} from "../../pillars/mythos/fort/js/camp-raising.js";

test("PR41 Item 4: quarry 4x4 square brush fills all 16 tiles (fixes hollow 12-tile ring bug); wall square remains perimeter ring", () => {
  /* Hollow perimeter (walls, palisades, fences) */
  const wallSq = shapeTilesForPiece("square", [10, 10], [13, 13], Boolean(TYPES.wall.link));
  assert.equal(wallSq.length, 12);
  assert.deepEqual(wallSq, squareTiles(10, 10, 13, 13));

  /* Filled 4x4 quarry (thin=false because quarry has no TYPES.quarry.link) */
  assert.equal(Boolean(TYPES.quarry.link), false);
  const quarrySq = shapeTilesForPiece("square", [10, 10], [13, 13], Boolean(TYPES.quarry.link));
  assert.equal(quarrySq.length, 16);
  assert.deepEqual(quarrySq, filledSquareTiles(10, 10, 13, 13));

  /* Interior tiles (11,11), (12,11), (11,12), (12,12) are present */
  const set = new Set(quarrySq.map(([x, y]) => `${x},${y}`));
  for (let y = 10; y <= 13; y++) {
    for (let x = 10; x <= 13; x++) {
      assert.ok(set.has(`${x},${y}`), `missing interior/edge quarry tile (${x},${y})`);
    }
  }
});

test("PR41 Item 4: quarry4 objective counts built quarry tiles only, excluding under-construction R.works sites", () => {
  const quarryGoal = GOALS.find((g) => g.id === "quarry4");
  assert.ok(quarryGoal);
  assert.equal(quarryGoal.n, 16);

  /* Simulate 16 placed quarry tiles where 4 are still under construction in R.works */
  const town = [];
  const works = {};
  for (let i = 0; i < 16; i++) {
    const id = `q_${i}`;
    town.push({ id, type: "quarry", x: 10 + (i % 4), y: 10 + Math.floor(i / 4), level: 1 });
    if (i >= 12) works[id] = { k: "up", t: 0, T: 20 };
  }
  const R = { works };
  const builtHas = {};
  for (const b0 of town) {
    const b = effectiveBuilding(R, b0);
    if (!b) continue;
    builtHas[b.type] = (builtHas[b.type] || 0) + 1;
  }

  /* Only 12 built -> objective NOT yet complete */
  assert.equal(quarryGoal.count(builtHas), 12);
  assert.ok(quarryGoal.count(builtHas) < quarryGoal.n);

  /* Finish remaining 4 -> 16 built -> objective complete */
  for (let i = 12; i < 16; i++) delete works[`q_${i}`];
  const builtHasAfter = {};
  for (const b0 of town) {
    const b = effectiveBuilding(R, b0);
    if (!b) continue;
    builtHasAfter[b.type] = (builtHasAfter[b.type] || 0) + 1;
  }
  assert.equal(quarryGoal.count(builtHasAfter), 16);
});

test("PR41 Item 2: founding camp footprints have zero canopy/tent/cart/wagon/stockpile/bay overlaps", () => {
  const report = campClearanceReport();
  assert.equal(report.ok, true, `Found camp overlaps: ${JSON.stringify(report.overlaps)}`);
  assert.equal(report.overlaps.length, 0);
  assert.ok(report.minGap > 0.05, `Expected positive minGap > 0.05 tiles, got ${report.minGap}`);

  /* Every under-shed dry-goods bay fits strictly inside SHED [x0, x1] */
  for (const key of ["leaf", "tools", "honey", "eggs", "beans", "meat", "cheese", "smoked", "clothes", "cloth", "fruit", "food"]) {
    const b = BAYS[key];
    const halfW = (b.c * b.u) / 2;
    assert.ok(b.x - halfW >= SHED.x0 - 1e-6, `${key} clips left SHED post`);
    assert.ok(b.x + halfW <= SHED.x1 + 1e-6, `${key} clips right SHED post (${b.x + halfW} > ${SHED.x1})`);
  }

  // Iron and the coffer now unload in the stone yard, west of the passage.
  for (const key of ["iron", "gold"]) {
    const b=BAYS[key];
    assert.ok(b.x+b.c*b.u/2 < -1.02 && b.x-b.c*b.u/2 > -1.72);
  }
  // The founders bring one real handcart and park it west of the passage.
  const carts = CAMP_FOOTPRINTS.filter((f) => f.kind === "cart");
  assert.equal(carts.length, 1);
  assert.deepEqual(CART_PARKS, [CARTSTOP.slice(0,2)]);
  assert.deepEqual([carts[0].x,carts[0].y,carts[0].yaw], CARTSTOP);
  for (const key of ["brick", "ashlar"]) {
    const b=BAYS[key];
    assert.ok(b.x-b.c*b.u/2>=-2.5 && b.x+b.c*b.u/2<CARTSTOP[0]-carts[0].w/2);
    assert.ok(b.y-b.r*b.v/2>=.5 && b.y+b.r*b.v/2<=1.5);
  }
  assert.ok(KERBS.every((k) => k.length === 5 && k.every(Number.isFinite)));
});
