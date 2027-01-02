/* Unit & Inspector Proof Suite for Section 3:
   Opening — Refugee Arrival & Hybrid Camp Founding (PR #2). */
import test from "node:test";
import assert from "node:assert/strict";

import {
  OpeningFoundingController,
  OPENING_OBJECTIVE_CHAIN,
  PROVISIONAL_CAMP_BUILD_COST,
  evaluateCampSite,
  suggestDefaultCampSite,
} from "../../pillars/mythos/fort/js/opening-founding.js";
import {
  renderFoundingOverlayHTML,
  renderLegacyArchiveNoticeHTML,
} from "../../pillars/mythos/fort/js/opening-founding-ui.js";
import { archiveLegacyTown, buildIncompatibilityNotice } from "../../pillars/mythos/fort/js/save-archive.js";
import { inspectObjectives } from "../../tools/fort/inspect/sim/families/family1-objectives.mjs";
import { inspectConservation } from "../../tools/fort/inspect/sim/families/family4-conservation.mjs";
import { inspectNoPopIn } from "../../tools/fort/inspect/sim/families/family7-no-popin.mjs";

function makeTestWorld({ wetSet = new Set(), steepSet = new Set(), tiles = new Map() } = {}) {
  const key = (x, y) => `${x},${y}`;
  return {
    wet: (x, y) => wetSet.has(key(x, y)),
    steep: (x, y) => steepSet.has(key(x, y)),
    name: (x, y) => tiles.get(key(x, y)) || 0,
  };
}

/* Joseph, 31 Dec 2026, 20:37: he chooses the clearing first, with nobody there; then they walk in. So a fresh town begins in site_selection (it was convoy_arriving) */
test("a fresh town begins with the clearing to choose, its convoy on the way with everything on the wagons, mixed peoples and 3-house starting population", () => {
  const ctrl = new OpeningFoundingController({ world: makeTestWorld(), bedsPerStartingHouse: 4 });
  const s = ctrl.summary();
  assert.equal(s.phase, "site_selection");
  assert.equal(s.startingPopulation, 12); // 3 houses × 4 beds
  assert.ok(s.peoplesPresent.includes("human"));
  assert.ok(s.peoplesPresent.includes("elf"));
  assert.ok(s.peoplesPresent.includes("dwarf"));
  assert.equal(s.wagonCount, 3);
  /* Nothing on ground yet — all cargo is physically on wagons */
  assert.equal(ctrl.ledger.locationQty({ kind: "yard", id: "temp_staging" }, "planks"), 0);
  assert.ok(ctrl.ledger.locationQty({ kind: "cart", id: "wagon_1" }, "planks") > 0);
  assert.equal(ctrl.ledger.checkConservation().ok, true);
});

test("hybrid founding site validation rejects wet/steep terrain and suggests a valid default clearing", () => {
  const wetSet = new Set(["2500,2500", "2501,2500"]);
  const tiles = new Map([
    ["2510,2500", "tree"],
    ["2510,2501", "tree"],
    ["2510,2502", "tree"],
    ["2510,2503", "tree"],
    ["2504,2510", "stone"],
    ["2505,2510", "stone"],
  ]);
  const world = makeTestWorld({ wetSet, tiles });

  const badSite = evaluateCampSite(world, 2500, 2500);
  assert.equal(badSite.valid, false);
  assert.ok(badSite.reasons.some((r) => /Water tile/i.test(r)));

  const suggestion = suggestDefaultCampSite(world, [2500, 2500], { searchRadius: 8, step: 4 });
  assert.equal(suggestion.suggested.valid, true);
  assert.ok(suggestion.suggested.advantages.length >= 1);
  assert.equal(suggestion.suggested.wagonBays.length, 3);
});

test("real-time unloading and camp construction conserves 100% of cargo with zero pop-in and strict build gating", () => {
  const world = makeTestWorld();
  const ctrl = new OpeningFoundingController({ world, bedsPerStartingHouse: 4, entryPoint: [2490, 2500] });

  /* Blocked before founding completes */
  assert.equal(ctrl.canPlaceBuilding("lumber").allowed, false);
  assert.equal(ctrl.canPlaceBuilding("sawmill").allowed, false);

  /* Confirm valid site */
  const conf = ctrl.confirmCampSite(2500, 2500);
  assert.equal(conf.ok, true);
  assert.equal(ctrl.phase, "wagons_pathing");

  /* Step 1s: still pathing, NOT instant */
  ctrl.step(1);
  assert.notEqual(ctrl.phase, "camp_complete");

  /* Step until camp finishes (pathing + unloading + 45s build time) */
  for (let i = 0; i < 65; i++) ctrl.step(1);
  assert.equal(ctrl.phase, "camp_complete");
  assert.equal(ctrl.summary().campBuildPct, 100);
  assert.deepEqual(ctrl.summary().remainingOnWagons, {});

  /* Verify 100% conservation under Family 4 */
  const cons = inspectConservation({ ledger: ctrl.ledger });
  assert.equal(cons.faults.length, 0);

  /* Verify camp materials were consumed into construction sink */
  for (const [c, need] of Object.entries(PROVISIONAL_CAMP_BUILD_COST)) {
    assert.equal(ctrl.ledger.consumed[c], need);
  }

  /* Verify strict post-camp build order: lumber -> sawmill -> 3 houses */
  assert.equal(ctrl.canPlaceBuilding("lumber", {}).allowed, true);
  assert.equal(ctrl.canPlaceBuilding("sawmill", {}).allowed, false);
  assert.equal(ctrl.canPlaceBuilding("sawmill", { lumber: 1 }).allowed, true);
  assert.equal(ctrl.canPlaceBuilding("house", { lumber: 1 }).allowed, false);
  assert.equal(ctrl.canPlaceBuilding("house", { lumber: 1, sawmill: 1 }).allowed, true);
});

test("living camp idle behavior rotates visible routines without inventing any resources", () => {
  const ctrl = new OpeningFoundingController({ world: makeTestWorld() });
  /* nobody is there before he has chosen: the living camp is the one they have set up */
  for (let i = 0; i < 30; i++) ctrl.step(1);
  assert.equal(ctrl.phase, "site_selection");
  assert.ok(ctrl.refugees.every((r) => r.state === "riding_convoy"));
  ctrl.confirmCampSite(2500, 2500);
  for (let i = 0; i < 70; i++) ctrl.step(1);
  assert.equal(ctrl.phase, "camp_complete");
  const beforeRoutines = ctrl.refugees.map((r) => r.routine);
  const beforeCreated = { ...ctrl.ledger.created };

  /* Player does nothing for 30s */
  for (let i = 0; i < 30; i++) ctrl.step(1);
  const afterRoutines = ctrl.refugees.map((r) => r.routine);
  assert.notDeepEqual(afterRoutines, beforeRoutines);

  /* Zero pop-in verified by Family 7 */
  const noPop = inspectNoPopIn({
    simRun: {
      before: beforeCreated,
      after: { ...ctrl.ledger.created },
      ledger: ctrl.ledger,
    },
  });
  assert.equal(noPop.faults.length, 0);
});

test("OPENING_OBJECTIVE_CHAIN passes Family 1 with zero faults and completes in exact order", () => {
  const f1 = inspectObjectives({ goals: OPENING_OBJECTIVE_CHAIN, realm: { has: {}, opening: { phase: "site_selection" } } });
  assert.equal(f1.faults.length, 0);

  const r1 = { has: {}, opening: { phase: "camp_complete" } };
  assert.equal(OPENING_OBJECTIVE_CHAIN[0].ok(r1.has, r1), true);
  assert.equal(OPENING_OBJECTIVE_CHAIN[1].ok(r1.has, r1), false);

  const r2 = { has: { lumber: 1, sawmill: 1, house: 3 }, opening: { phase: "camp_complete" } };
  assert.equal(OPENING_OBJECTIVE_CHAIN[1].ok(r2.has, r2), true);
  assert.equal(OPENING_OBJECTIVE_CHAIN[2].ok(r2.has, r2), true);
  assert.equal(OPENING_OBJECTIVE_CHAIN[3].count(r2.has, r2), 3);
});

test("OpeningFoundingController survives save/reload round-trip mid-unload without conservation drift", () => {
  const world = makeTestWorld();
  const ctrl = new OpeningFoundingController({ world, entryPoint: [2496, 2500] });
  ctrl.confirmCampSite(2500, 2500);
  for (let i = 0; i < 12; i++) ctrl.step(1);

  const saved = JSON.parse(JSON.stringify(ctrl.toJSON()));
  const restored = OpeningFoundingController.fromJSON(saved, { world });
  assert.equal(restored.phase, ctrl.phase);
  assert.equal(restored.campBuildProgressSec, ctrl.campBuildProgressSec);
  assert.equal(restored.ledger.checkConservation().ok, true);

  for (let i = 0; i < 55; i++) restored.step(1);
  assert.equal(restored.phase, "camp_complete");
  assert.equal(restored.ledger.checkConservation().ok, true);
});

test("phone-first founding overlay and legacy archive notice render clean semantic HTML", () => {
  const world = makeTestWorld();
  const ctrl = new OpeningFoundingController({ world });
  const site = evaluateCampSite(world, 2500, 2500);
  const html = renderFoundingOverlayHTML(ctrl, site);
  assert.ok(html.includes("Choose Camp Clearing"));
  assert.ok(html.includes("Valid Clearing"));
  assert.ok(html.includes("9 refugees"));
  assert.ok(html.includes("Timber &amp; Sawn Wood Wagon"));

  const archive = archiveLegacyTown({ v: 1, name: "Old Frazier" });
  const noticeHtml = renderLegacyArchiveNoticeHTML(buildIncompatibilityNotice(archive));
  assert.ok(noticeHtml.includes("Old Frazier archived (read-only)"));
  assert.ok(noticeHtml.includes('data-action="export_archive"'));
  assert.ok(noticeHtml.includes('data-action="start_fresh"'));
});

/* fort239 regression: fort238's approach wood flanked the clearing so
   densely that trees stood through the whole camp footprint — the
   suggested site and every nearby tap were red and the camp could not
   be founded, with no reason named. The clearing is carved out of the
   wood, brush alone never blocks, and survey scans until it can mark
   a site that can actually be founded. */
test("approach wood leaves the suggested clearing foundable, timber nearby", async () => {
  const { approachWood } = await import("../../pillars/mythos/fort/js/opening-shot.js");
  const { groves, treesIn } = await import("../../pillars/mythos/fort/js/woods.js");
  const entry = [2473, 2483];
  const land = { grove: groves([2500, 2500]), heightAt: () => 2, plotAt: () => true, tile: () => 0, tRoad: null };
  land.forestAt = (x, y) => land.grove(x, y);
  approachWood(land, { journey: {}, established: false, entryPoint: entry });
  const roadAt = (x, y) => land.trailTrees?.(x, y) ? 4 : 10;
  const trees = [];
  for (let cy = 60; cy <= 63; cy++) for (let cx = 60; cx <= 63; cx++) trees.push(...treesIn(land, cx, cy, roadAt).trees);
  const world = {
    refugeeStart: true, entryPoint: entry, plot: { x0: 2125, y0: 2125 },
    wet: () => false, steep: () => false, name: () => 0,
    trees: (x, y, r) => trees.filter((t) => Math.hypot(t.x - x, t.y - y) <= r).map((t) => ({ ...t, g: 1 })),
  };
  const ctrl = new OpeningFoundingController({ world });
  ctrl.survey();
  assert.equal(ctrl.previewSite.valid, true, `suggested site must be foundable, got ${ctrl.previewSite.reasons}`);
  assert.ok(ctrl.previewSite.advantages.some((a) => /timber/i.test(a)), "timber still nearby");
  assert.equal(ctrl.confirmCampSite(ctrl.previewSite.x, ctrl.previewSite.y).ok, true);
  /* a site in the wood itself is still refused, with the reason named */
  const ctrl2 = new OpeningFoundingController({ world });
  const bad = ctrl2.checkSite(2475, 2483);
  assert.equal(bad.valid, false);
  assert.ok(bad.reasons.some((r) => /trees stand/i.test(r)));
  /* brush alone never blocks a camp */
  const shrubWorld = { ...world, trees: () => [{ k: "shrub", s: 1.15, g: 1, x: 2485.5, y: 2484.5 }] };
  const ctrl3 = new OpeningFoundingController({ world: shrubWorld });
  assert.equal(ctrl3.checkSite(2485, 2483).valid, true);
});
