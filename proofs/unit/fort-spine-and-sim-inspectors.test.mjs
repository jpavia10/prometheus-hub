/* Unit & regression tests for Fort Full-Scope PR #1:
   - Section 1 Engineering Spine (provisional-config, origin-ledger, save-archive, assignment-contract)
   - Section 2 Sim Inspectors Beyond Buildings (Families 1–8: bad fixtures caught + good fixtures pass)
   - Baseline non-regression comparator & live origin/main baseline verification */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  PROVISIONAL_STATUS,
  getProvisional,
  describeProvisional,
  listProvisional,
  withProvisionalOverrides,
  auditProvisionalRegistry,
} from "../../pillars/mythos/fort/js/provisional-config.js";
import { OriginLedger } from "../../pillars/mythos/fort/js/origin-ledger.js";
import {
  FORT_SAVE_SCHEMA_VERSION,
  classifySave,
  archiveLegacyTown,
  buildIncompatibilityNotice,
} from "../../pillars/mythos/fort/js/save-archive.js";
import { AssignmentRegistry } from "../../pillars/mythos/fort/js/assignment-contract.js";

import { inspectObjectives } from "../../tools/fort/inspect/sim/families/family1-objectives.mjs";
import { inspectProduction } from "../../tools/fort/inspect/sim/families/family2-production.mjs";
import { inspectHauling } from "../../tools/fort/inspect/sim/families/family3-hauling.mjs";
import { inspectConservation } from "../../tools/fort/inspect/sim/families/family4-conservation.mjs";
import { inspectRaidsAndGarrison } from "../../tools/fort/inspect/sim/families/family5-raids.mjs";
import { inspectSaveReload } from "../../tools/fort/inspect/sim/families/family6-save-reload.mjs";
import { inspectNoPopIn } from "../../tools/fort/inspect/sim/families/family7-no-popin.mjs";
import { inspectRatingsAndUnlocks, computeProvisionalDevRating } from "../../tools/fort/inspect/sim/families/family8-ratings-unlocks.mjs";
import { compareSimBaseline } from "../../tools/fort/inspect/sim/baseline.mjs";
import { runSimInspector } from "../../tools/fort/inspect/sim/runner.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASELINE_PATH = path.resolve(__dirname, "../../tools/fort/inspect/sim/baseline.json");

/* ---------- Section 1: Engineering Spine ---------- */

test("provisional-config flags all entries and supports scoped overrides", () => {
  const audit = auditProvisionalRegistry();
  assert.ok(audit.count >= 15);
  assert.equal(audit.unflaggedCount, 0);
  const entry = describeProvisional("opening.starting_wagons");
  assert.equal(entry.status, PROVISIONAL_STATUS);
  assert.ok(entry.awaitsDecision.length > 0);

  const orig = getProvisional("opening.starting_wagons");
  const inside = withProvisionalOverrides({ "opening.starting_wagons": 5 }, () =>
    getProvisional("opening.starting_wagons")
  );
  assert.equal(inside, 5);
  assert.equal(getProvisional("opening.starting_wagons"), orig);
  assert.throws(() => getProvisional("nonexistent.key"), /Unknown provisional config key/);
  assert.ok(listProvisional("Section 3").length >= 3);
});

test("origin-ledger enforces conservation, origin attribution, capacity, and round-trip", () => {
  const L = new OriginLedger();
  L.setCapacity({ kind: "internal_store", id: "sawmill_1" }, "planks", 20);
  L.recordCreation({
    commodity: "planks",
    qty: 12,
    originType: "production",
    originRef: { buildingId: "sawmill_1", personId: "p_1" },
    location: { kind: "internal_store", id: "sawmill_1" },
    tick: 1,
  });
  L.recordTransfer({
    commodity: "planks",
    qty: 4,
    fromLocation: { kind: "internal_store", id: "sawmill_1" },
    toLocation: { kind: "carrier", id: "c_1" },
    carrierId: "c_1",
    tick: 2,
  });
  L.recordConsumption({
    commodity: "planks",
    qty: 4,
    fromLocation: { kind: "carrier", id: "c_1" },
    sink: "construction",
    sinkRef: { buildingId: "house_1" },
    tick: 3,
  });

  const ok = L.checkConservation({ planks: 8 });
  assert.equal(ok.ok, true);
  assert.equal(ok.leaks.length, 0);
  assert.equal(ok.violations.length, 0);

  const popIn = L.checkConservation({ planks: 15 });
  assert.equal(popIn.ok, false);
  assert.equal(popIn.leaks[0].code, "unattributed_pop_in");

  const roundTrip = OriginLedger.fromJSON(JSON.parse(JSON.stringify(L.toJSON())));
  assert.equal(roundTrip.totalHeld("planks"), 8);
  assert.equal(roundTrip.checkConservation({ planks: 8 }).ok, true);

  /* Underflow is a recorded fault, never a source/sink of phantom goods:
     transferring or consuming more than exists moves/consumes only what
     is physically there, so conservation still balances. */
  const U = new OriginLedger();
  U.recordCreation({
    commodity: "stone",
    qty: 2,
    originType: "extraction",
    originRef: { personId: "p_1" },
    location: { kind: "yard", id: "quarry_1" },
    tick: 1,
  });
  U.recordTransfer({
    commodity: "stone",
    qty: 5,
    fromLocation: { kind: "yard", id: "quarry_1" },
    toLocation: { kind: "warehouse", id: "wh_1" },
    tick: 2,
  });
  assert.equal(U.totalHeld("stone"), 2);
  U.recordConsumption({
    commodity: "stone",
    qty: 9,
    fromLocation: { kind: "warehouse", id: "wh_1" },
    sink: "construction",
    tick: 3,
  });
  assert.equal(U.totalHeld("stone"), 0);
  const uCheck = U.checkConservation();
  assert.equal(uCheck.leaks.length, 0);
  assert.ok(uCheck.violations.some((v) => v.code === "transfer_underflow"));
  assert.ok(uCheck.violations.some((v) => v.code === "consumption_underflow"));

  /* Over-capacity and unattributed production violations */
  L.recordCreation({
    commodity: "planks",
    qty: 20,
    originType: "production",
    originRef: {},
    location: { kind: "internal_store", id: "sawmill_1" },
    tick: 4,
  });
  const bad = L.checkConservation();
  assert.equal(bad.ok, false);
  assert.ok(bad.violations.some((v) => v.code === "unattributed_production"));
  assert.ok(bad.violations.some((v) => v.code === "over_capacity_store"));
});

test("save-archive classifies schemas and archives legacy saves read-only without mutation", () => {
  assert.equal(classifySave({ schemaVersion: FORT_SAVE_SCHEMA_VERSION }).status, "compatible");
  assert.equal(classifySave({ v: 1, name: "Old" }).status, "incompatible_archive");
  assert.equal(classifySave({ schemaVersion: 99 }).status, "incompatible_future");
  assert.equal(classifySave(null).status, "invalid");

  const old = { v: 1, name: "Frazier Legacy", res: { food: 300 } };
  const archive = archiveLegacyTown(old, { archivedAt: "2026-12-30T10:00:00Z" });
  old.res.food = 999; // Mutating caller object must not mutate archived snapshot
  assert.equal(archive.readOnly, true);
  assert.equal(archive.canExport, true);
  assert.equal(archive.canResumeInPlace, false);
  assert.equal(archive.snapshot.res.food, 300);

  const notice = buildIncompatibilityNotice(archive);
  assert.ok(notice.actions.includes("start_fresh"));
  assert.ok(notice.actions.includes("export_archive"));
});

test("assignment-contract enforces death vacancy and finish-current-trip-then-return", () => {
  const reg = new AssignmentRegistry();
  reg.assign("quarry_1", "w_1");
  reg.assign("quarry_1", "w_2");
  assert.equal(reg.activeWorkersAt("quarry_1").length, 2);

  /* Halt -> both fall back to idle pool */
  const released = reg.onBuildingHalted("quarry_1");
  assert.equal(released.length, 2);
  assert.equal(reg.hasActiveWorker("quarry_1"), false);
  assert.equal(reg.idleFallbackWorkers().length, 2);

  /* w_1 starts a hauling trip; quarry resumes -> w_2 returns immediately, w_1 finishes trip first */
  assert.equal(reg.startFallbackTrip("w_1"), true);
  const resumed = reg.onBuildingResumed("quarry_1");
  assert.deepEqual(resumed.returnedNow, ["w_2"]);
  assert.deepEqual(resumed.finishTripFirst, ["w_1"]);
  assert.deepEqual(reg.activeWorkersAt("quarry_1"), ["w_2"]);

  /* w_1 finishes trip -> automatically returns to quarry_1 */
  reg.completeFallbackTrip("w_1");
  assert.deepEqual(reg.activeWorkersAt("quarry_1").sort(), ["w_1", "w_2"]);

  /* Death clears assignment immediately */
  reg.onWorkerDeath("w_1");
  assert.deepEqual(reg.activeWorkersAt("quarry_1"), ["w_2"]);
  assert.equal(reg.byPerson.has("w_1"), false);

  /* Round-trip */
  const reg2 = AssignmentRegistry.fromJSON(JSON.parse(JSON.stringify(reg.toJSON())));
  assert.deepEqual(reg2.activeWorkersAt("quarry_1"), ["w_2"]);
});

/* ---------- Section 2: Sim Inspectors (Bad Fixtures Caught + Good Fixtures Pass) ---------- */

test("Family 1 (objectives): catches broken goals and passes compliant goals", () => {
  const badGoals = [
    { id: "dup", ok: () => true, gift: { wood: 10 } },
    { id: "dup", ok: () => false },
    { id: "no_pred" },
    { id: "throws", ok: () => { throw new Error("boom"); } },
  ];
  const bad = inspectObjectives({ goals: badGoals });
  const codes = new Set(bad.faults.map((f) => f.code));
  assert.ok(codes.has("objective_completes_without_condition"));
  assert.ok(codes.has("objective_gift_pop_in"));
  assert.ok(codes.has("objective_duplicate_id"));
  assert.ok(codes.has("objective_no_condition"));
  assert.ok(codes.has("objective_condition_throws"));

  const goodGoals = [
    { id: "shelter", ok: (has) => (has.house || 0) >= 1, visibleArrival: true },
    { id: "timber", count: (has) => has.lumber || 0, n: 1 },
  ];
  const good = inspectObjectives({ goals: goodGoals });
  assert.equal(good.faults.length, 0);
});

test("Family 2 (production): catches zero-worker output, unhalted full, and broken fallback; passes compliant", () => {
  const bad = inspectProduction({
    customZeroWorkerCheck: () => ({ deltas: { stone: 5 } }),
    customHaltCheck: () => ({ building: "lumber_1", haltedAtCap: false, resumedAfterClear: false }),
    customFallbackCheck: () => ({ enteredIdleOnHalt: false, finishedTripBeforeReturn: false }),
  });
  const codes = new Set(bad.faults.map((f) => f.code));
  assert.ok(codes.has("output_without_worker"));
  assert.ok(codes.has("producer_failed_to_halt_at_cap"));
  assert.ok(codes.has("producer_failed_to_resume"));
  assert.ok(codes.has("blocked_worker_did_not_fallback"));
  assert.ok(codes.has("worker_aborted_trip_on_resume"));

  const good = inspectProduction({
    customZeroWorkerCheck: () => ({ deltas: { stone: 0, planks: 0 } }),
    customHaltCheck: () => ({ building: "lumber_1", haltedAtCap: true, resumedAfterClear: true }),
    customFallbackCheck: () => ({ enteredIdleOnHalt: true, finishedTripBeforeReturn: true }),
  });
  assert.equal(good.faults.length, 0);
});

test("Family 3 (hauling): catches non-closest tree, chopping air, fog tree, and stalled haul; passes compliant", () => {
  const bad = inspectHauling({
    resourceCases: [
      {
        worker: "feller_1",
        origin: [0, 0],
        chosen: { id: "far_tree", x: 50, y: 0, alive: true, inFog: false },
        trees: [
          { id: "near_tree", x: 3, y: 0, alive: true, inFog: false },
          { id: "far_tree", x: 50, y: 0, alive: true, inFog: false },
        ],
        afterFell: { stillAlive: true },
      },
      {
        worker: "feller_2",
        origin: [0, 0],
        chosen: { id: "ghost_tree", x: 2, y: 0, alive: false, inFog: true },
        trees: [],
      },
    ],
    autoHaulCheck: () => ({ hauled: false }),
  });
  const codes = new Set(bad.faults.map((f) => f.code));
  assert.ok(codes.has("not_closest_resource"));
  assert.ok(codes.has("felled_tree_not_removed"));
  assert.ok(codes.has("chopping_empty_air"));
  assert.ok(codes.has("resource_from_fog"));
  assert.ok(codes.has("hauling_did_not_boot"));

  const good = inspectHauling({
    resourceCases: [
      {
        worker: "feller_1",
        origin: [0, 0],
        chosen: { id: "near_tree", x: 3, y: 0, alive: true, inFog: false },
        trees: [
          { id: "near_tree", x: 3, y: 0, alive: true, inFog: false },
          { id: "far_tree", x: 50, y: 0, alive: true, inFog: false },
        ],
        afterFell: { stillAlive: false },
      },
    ],
    autoHaulCheck: () => ({ hauled: true }),
  });
  assert.equal(good.faults.length, 0);
});

test("Family 4 (conservation): catches ledger leak, unlabeled over-cap, and halted+rate contradiction; passes compliant", () => {
  const L = new OriginLedger();
  L.recordCreation({
    commodity: "stone",
    qty: 10,
    originType: "extraction",
    originRef: { buildingId: "quarry_1", personId: "p_1" },
    location: { kind: "internal_store", id: "quarry_1" },
  });
  const bad = inspectConservation({
    ledger: L,
    externalTotals: { stone: 25 },
    panels: [
      { id: "quarry_1", used: 30, cap: 20, halted: true, ratePerMin: 4.5 },
    ],
  });
  const codes = new Set(bad.faults.map((f) => f.code));
  assert.ok(codes.has("unattributed_pop_in"));
  assert.ok(codes.has("panel_over_capacity_unlabeled"));
  assert.ok(codes.has("panel_rate_vs_halted_contradiction"));

  const good = inspectConservation({
    ledger: L,
    externalTotals: { stone: 10 },
    panels: [
      { id: "quarry_1", used: 10, cap: 20, halted: false, ratePerMin: 4.5 },
      { id: "lumber_1", used: 20, cap: 20, halted: true, ratePerMin: 0 },
    ],
  });
  assert.equal(good.faults.length, 0);
});

test("Family 5 (raids/garrison): catches villager combat deaths, unarmed off-duty, bad shelter, and dead worker assigned", () => {
  const badReg = new AssignmentRegistry();
  badReg.assign("sawmill_1", "dead_1"); // intentionally NOT calling onWorkerDeath
  const bad = inspectRaidsAndGarrison({
    raidReport: {
      villagerCombatDeaths: 2,
      offDutySoldiersDeployed: true,
      offDutyArmedFirst: false,
      deadAssignedWorkers: ["dead_1"],
    },
    garrisonCases: [
      {
        villagerId: "v_1",
        chosenId: "shed_1",
        candidates: [
          { id: "shed_1", distance: 6, defenseQuality: 1 },
          { id: "keep_1", distance: 8, defenseQuality: 9 },
        ],
      },
    ],
    assignmentCheck: { registry: badReg, deadIds: ["dead_1"] },
  });
  const codes = new Set(bad.faults.map((f) => f.code));
  assert.ok(codes.has("villager_killed_as_combatant"));
  assert.ok(codes.has("off_duty_soldier_unarmed_combat"));
  assert.ok(codes.has("garrison_ignored_defensive_building"));
  assert.ok(codes.has("dead_worker_still_assigned"));

  const good = inspectRaidsAndGarrison();
  assert.equal(good.faults.length, 0);
});

test("Family 6 (save/reload): catches drift, lost cargo, and silent reset; passes live 4-state suite", () => {
  const bad = inspectSaveReload({
    customRoundTrip: {
      name: "broken_save",
      beforeRes: { planks: 20 },
      afterRes: { planks: 12 },
      inFlightBefore: 4,
      inFlightAfter: 0,
      legacySilentlyReset: true,
    },
  });
  const codes = new Set(bad.faults.map((f) => f.code));
  assert.ok(codes.has("save_reload_resource_drift"));
  assert.ok(codes.has("save_reload_inflight_cargo_lost"));
  assert.ok(codes.has("legacy_save_silently_reset"));

  const good = inspectSaveReload();
  assert.equal(good.faults.length, 0);
});

test("Family 7 (no-pop-in): catches unattributed delta and passes fully ledger-backed horizon", () => {
  const L = new OriginLedger();
  L.recordCreation({
    commodity: "logs",
    qty: 5,
    originType: "extraction",
    originRef: { buildingId: "lumber_1", personId: "p_1" },
    location: { kind: "internal_store", id: "lumber_1" },
  });

  const bad = inspectNoPopIn({
    simRun: { before: { logs: 0, gold: 0 }, after: { logs: 5, gold: 100 }, ledger: L },
  });
  assert.equal(bad.faults.length, 1);
  assert.equal(bad.faults[0].code, "unattributed_horizon_delta");
  assert.equal(bad.faults[0].commodity, "gold");

  const good = inspectNoPopIn({
    simRun: { before: { logs: 0 }, after: { logs: 5 }, ledger: L },
  });
  assert.equal(good.faults.length, 0);
});

test("Family 8 (ratings/unlocks/provisional): catches mismatch, monotonic rating, bypass, and premature king attention", () => {
  const healthy = { wealth: 200, population: 10, buildings: 5, upgrades: 1 };
  const afterLoss = { wealth: 200, population: 7, buildings: 3, upgrades: 0 };
  const hScore = computeProvisionalDevRating(healthy);
  const bad = inspectRatingsAndUnlocks({
    ratingCheck: {
      healthy,
      displayedHealthy: hScore + 50,
      afterLoss,
      displayedAfterLoss: hScore + 50,
    },
    unlockCases: [{ id: "castle", devRating: 100, requiredDev: 400, unlocked: true }],
    kingAttentionCase: { devRating: 100, kingAttentionTriggered: true },
  });
  const codes = new Set(bad.faults.map((f) => f.code));
  assert.ok(codes.has("dev_rating_formula_mismatch"));
  assert.ok(codes.has("dev_rating_monotonic_violation"));
  assert.ok(codes.has("unlock_gate_bypassed"));
  assert.ok(codes.has("king_attention_premature"));

  const good = inspectRatingsAndUnlocks();
  assert.equal(good.faults.length, 0);
  assert.ok(good.provisionalCount >= 15);
});

/* ---------- Baseline Comparator & Live Non-Regression ---------- */

test("compareSimBaseline passes on equal or improved counts and fails on regressions", () => {
  const base = {
    totalFaults: 10,
    byFamily: { family_1_objective_chain: 8, family_2_production_halt_resume: 2 },
    byCode: { objective_gift_pop_in: 8, output_without_worker: 2 },
  };
  const improved = {
    totalFaults: 8,
    byFamily: { family_1_objective_chain: 8, family_2_production_halt_resume: 0 },
    byCode: { objective_gift_pop_in: 8 },
  };
  const regressed = {
    totalFaults: 11,
    byFamily: { family_1_objective_chain: 8, family_2_production_halt_resume: 3 },
    byCode: { objective_gift_pop_in: 8, output_without_worker: 3 },
  };

  assert.equal(compareSimBaseline(base, base).ok, true);
  assert.equal(compareSimBaseline(improved, base).ok, true);
  assert.equal(compareSimBaseline(improved, base).deltaTotal, -2);
  const reg = compareSimBaseline(regressed, base);
  assert.equal(reg.ok, false);
  assert.ok(reg.regressions.length >= 1);
});

test("live 8-family sim inspector matches saved baseline.json without regression", () => {
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
  const report = runSimInspector({ horizonSec: baseline.horizonSec });
  const cmp = compareSimBaseline(report.summary, baseline.summary);
  assert.equal(cmp.ok, true, `Baseline regression detected: ${JSON.stringify(cmp.regressions)}`);
  assert.equal(report.provisional.unflaggedCount, 0);
});
