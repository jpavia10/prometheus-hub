/* Unit & Inspector Proof Suite for Section 4:
   Living Forest Ecology, Regrowth, Encroachment, Build Clearing Tasks,
   Vegetation Registry & Tree-Fall / Oxen Log-Haul Physics (PR #3). */
import test from "node:test";
import assert from "node:assert/strict";

import { ForestEcology, VegetationRegistry, TREE_SPECIES } from "../../pillars/mythos/fort/js/forest-ecology.js";
import {
  createTreeFallState,
  stepTreeFall,
  createOxenLogHaulRig,
  stepOxenLogHaul,
} from "../../pillars/mythos/fort/js/log-haul-physics.js";
import { OriginLedger } from "../../pillars/mythos/fort/js/origin-ledger.js";
import { inspectHauling } from "../../tools/fort/inspect/sim/families/family3-hauling.mjs";
import { inspectConservation } from "../../tools/fort/inspect/sim/families/family4-conservation.mjs";

test("seeded procedural forest generates mixed species, respects clearing, and round-trips without regeneration", () => {
  const f1 = new ForestEcology({ seed: 1300 });
  const count = f1.generateInitialForest({ x0: 2480, y0: 2480, width: 40, height: 40, clearingCenter: [2500, 2500], clearingRadius: 5 });
  assert.ok(count > 100);
  const speciesSeen = new Set([...f1.trees.values()].map((t) => t.species));
  assert.ok(speciesSeen.size >= 4, `Expected >=4 distinct tree species, saw ${speciesSeen.size}`);
  /* Center clearing must be clear */
  assert.equal(f1.treeAt(2500, 2500), null);

  /* Deterministic round-trip (never regenerated on reload) */
  const f2 = ForestEcology.fromJSON(JSON.parse(JSON.stringify(f1.toJSON())));
  assert.equal(f2.trees.size, f1.trees.size);
  assert.equal(f2.seed, f1.seed);
});

test("closest-tree selection and felling pass Family 3 & Family 4 with zero faults (no infinite wood)", () => {
  const forest = new ForestEcology({ seed: 42 });
  const tNear = forest.addTree({ x: 2504, y: 2500, species: "oak", stage: "mature" });
  const tFar = forest.addTree({ x: 2520, y: 2500, species: "pine", stage: "mature" });
  forest.addTree({ x: 2501, y: 2500, species: "birch", stage: "mature", inFog: true }); // hidden in fog

  const chosen = forest.selectClosestHarvestableTree(2500, 2500);
  assert.equal(chosen.id, tNear.id);

  const ledger = new OriginLedger();
  const fell = forest.fellTree(chosen.id, { workerId: "feller_1", ledger, tick: 10 });
  assert.equal(fell.ok, true);
  assert.equal(fell.logs, TREE_SPECIES.oak.logs);
  assert.equal(tNear.alive, false);
  assert.equal(tNear.stage, "stump");

  /* Re-felling the stump fails (no infinite wood) */
  const reFell = forest.fellTree(chosen.id, { workerId: "feller_1", ledger, tick: 11 });
  assert.equal(reFell.ok, false);

  /* Verify under Family 3 (hauling/closest-tree) and Family 4 (conservation) */
  const f3 = inspectHauling({
    resourceCases: [
      {
        worker: "feller_1",
        origin: [2500, 2500],
        chosen: { id: chosen.id, x: chosen.x, y: chosen.y, alive: true, inFog: false },
        trees: [
          { id: tNear.id, x: tNear.x, y: tNear.y, alive: true, inFog: false },
          { id: tFar.id, x: tFar.x, y: tFar.y, alive: true, inFog: false },
        ],
        afterFell: { stillAlive: tNear.alive },
      },
    ],
    autoHaulCheck: () => ({ hauled: true }),
  });
  assert.equal(f3.faults.length, 0);

  const f4 = inspectConservation({
    ledger,
    externalTotals: { logs: fell.logs, firewood: fell.firewood },
    panels: [],
  });
  assert.equal(f4.faults.length, 0);
});

test("building over a tree enforces staged clearing (fell -> stump removal -> haul clear -> ready)", () => {
  const forest = new ForestEcology({ seed: 7 });
  const t = forest.addTree({ x: 10, y: 10, species: "beech", stage: "mature" });

  const req = forest.requestClearForBuild(10, 10);
  assert.equal(req.needsClearing, true);
  assert.equal(req.task.phase, "pending_fell");
  assert.equal(forest.isTileClearForStaging(10, 10), false);

  forest.fellTree(t.id, { workerId: "w_1" });
  assert.equal(req.task.phase, "pending_stump_removal");
  assert.equal(forest.isTileClearForStaging(10, 10), false);

  assert.equal(forest.removeStump(10, 10), true);
  assert.equal(req.task.phase, "pending_haul_clear");
  assert.equal(forest.isTileClearForStaging(10, 10), false);

  assert.equal(forest.markClearingHauled(10, 10), true);
  assert.equal(req.task.phase, "clear_ready");
  assert.equal(forest.isTileClearForStaging(10, 10), true);
});

test("stump regrows through sapling -> young -> mature and mature forest encroaches seasonally", () => {
  const forest = new ForestEcology({ seed: 99 });
  const t = forest.addTree({ x: 5, y: 5, species: "cedar", stage: "stump" });
  assert.equal(t.alive, false);

  forest.advanceDays(4);
  assert.equal(t.stage, "sapling");
  assert.equal(t.alive, true);

  forest.advanceDays(4);
  assert.equal(t.stage, "young");

  forest.advanceDays(4);
  assert.equal(t.stage, "mature");

  /* Seasonal encroachment spawns saplings on adjacent unblocked tiles */
  const spawned = forest.advanceSeason({ isBlocked: () => false, rng: () => 0.01 });
  assert.ok(spawned.length >= 1);
  assert.ok(forest.trees.size >= 2);
});

test("VegetationRegistry tracks building landscaping separately and grows over seasons", () => {
  const veg = new VegetationRegistry();
  const ivy = veg.declare({ buildingId: "cottage_1", x: 12, y: 14, kind: "ivy", sinceDay: 10 });
  assert.equal(veg.growthFactorAt(ivy, 10), 0);
  assert.equal(veg.growthFactorAt(ivy, 40), 0.5);
  assert.equal(veg.growthFactorAt(ivy, 100), 1);
});

test("tree-fall and oxen/rope/log haul fake physics model bounce, dust, yaw lag, tension, and strain", () => {
  const fall = createTreeFallState({ treeId: "tree_1", fallDirRad: 0.5 });
  let sawBounce = false;
  let sawDust = false;
  for (let i = 0; i < 80; i++) {
    stepTreeFall(fall, 0.05);
    if (fall.bounced) sawBounce = true;
    if (fall.dustBurst > 0) sawDust = true;
  }
  assert.equal(fall.settled, true);
  assert.equal(sawBounce, true);
  assert.equal(sawDust, true);

  const rig = createOxenLogHaulRig({ oxenPos: [0, 0], oxenHeading: 0, ropeLength: 2.0, logMass: 1.5, baseSpeed: 2.4 });
  /* Turn 90 degrees uphill: oxen slow under strain, rope tightens, log yaw lags behind oxen heading */
  for (let i = 0; i < 12; i++) {
    stepOxenLogHaul(rig, { targetHeading: Math.PI / 2, terrainRoughness: 0.5, slope: 0.3, dt: 0.05 });
  }
  assert.ok(rig.effectiveSpeed < rig.baseSpeed, "Oxen must slow down under load/slope strain");
  assert.ok(rig.ropeTension > 0, "Rope must show tension while hauling");
  assert.ok(Math.abs(rig.oxenHeading - rig.logYaw) > 0.05, "Log yaw must lag behind turning oxen (non-rigid)");
  assert.ok(rig.dustIntensity > 0, "Hauling log across rough ground must emit dust");
});
