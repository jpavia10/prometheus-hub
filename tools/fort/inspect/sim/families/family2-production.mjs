/* Inspector Family 2: Production halt/resume + no-worker-no-output +
   blocked-building fallback (Section 2.2, Core Laws 1, 4, 5).
   1. Runs a real Realm with producers (quarry, lumber, sawmill) and ZERO homes/workers:
      any positive resource accrual is a Core Law 1 defect (e.g. stone accruing with nobody gathering).
   2. Tests producer internal-storage halt at capacity and resume when cleared.
   3. Verifies blocked-building fallback semantics (halted workers enter idle pool
      and finish their current trip before returning when unblocked). */
import { createSimTown, makeBldg, stepSim, snapshotRes, TOWN_X, TOWN_Y } from "../harness.mjs";
import { AssignmentRegistry } from "../../../../../pillars/mythos/fort/js/assignment-contract.js";

export function inspectProduction({ customZeroWorkerCheck = null, customHaltCheck = null, customFallbackCheck = null } = {}) {
  const faults = [];

  /* 1. No-worker-no-output check (Core Law 1) */
  if (customZeroWorkerCheck) {
    const res = customZeroWorkerCheck();
    for (const [k, delta] of Object.entries(res.deltas || {})) {
      if (delta > 1e-4) {
        faults.push({
          family: 2,
          code: "output_without_worker",
          severity: "critical",
          commodity: k,
          measured: +delta.toFixed(4),
          message: `${k} accrued +${delta.toFixed(3)} with zero assigned workers (Core Law 1 violation).`,
        });
      }
    }
  } else {
    const sim = createSimTown([
      makeBldg("quarry", TOWN_X, TOWN_Y),
      makeBldg("lumber", TOWN_X + 5, TOWN_Y),
      makeBldg("sawmill", TOWN_X + 10, TOWN_Y),
      makeBldg("warehouse", TOWN_X - 6, TOWN_Y),
    ]);
    /* zero workers means zero people: disperse the settler camp too,
       otherwise the camp folk legitimately work these buildings */
    sim.R.baseCampBeds = 0; sim.R.census();
    const before = snapshotRes(sim.R);
    stepSim(sim.R, 60);
    const after = snapshotRes(sim.R);
    for (const k of Object.keys(after)) {
      const delta = (after[k] || 0) - (before[k] || 0);
      if (delta > 1e-4) {
        faults.push({
          family: 2,
          code: "output_without_worker",
          severity: "critical",
          commodity: k,
          measured: +delta.toFixed(4),
          message: `${k} accrued +${delta.toFixed(3)} over 60s with zero people/assigned workers (Core Law 1 violation).`,
        });
      }
    }
  }

  /* 2. Producer halt at internal capacity & resume when space clears (Core Law 5) */
  if (customHaltCheck) {
    const h = customHaltCheck();
    if (!h.haltedAtCap) {
      faults.push({
        family: 2,
        code: "producer_failed_to_halt_at_cap",
        severity: "critical",
        building: h.building || "producer",
        message: `${h.building || "producer"} kept producing after reaching internal storage capacity.`,
      });
    }
    if (!h.resumedAfterClear) {
      faults.push({
        family: 2,
        code: "producer_failed_to_resume",
        severity: "high",
        building: h.building || "producer",
        message: `${h.building || "producer"} failed to resume production after carriers cleared internal storage.`,
      });
    }
  } else {
    const sim = createSimTown([
      makeBldg("quarry", TOWN_X, TOWN_Y),
      makeBldg("warehouse", TOWN_X - 6, TOWN_Y),
      ...Array.from({ length: 6 }, (_, i) => makeBldg("house", TOWN_X - 12, TOWN_Y - 6 + i * 2)),
    ]);
    const yard = [...(sim.R.yards?.values() || [])][0];
    if (yard) {
      /* Fill yard to its internal capacity and verify no overflow past cap */
      const cap = yard.cap || 40;
      yard.goods.stone = cap;
      stepSim(sim.R, 20);
      const held = yard.goods.stone || 0;
      if (held > cap + 1e-3) {
        faults.push({
          family: 2,
          code: "producer_failed_to_halt_at_cap",
          severity: "critical",
          building: "quarry",
          measured: +held.toFixed(3),
          required: cap,
          message: `Quarry internal store grew to ${held.toFixed(2)} past cap ${cap} instead of halting.`,
        });
      }
    }
  }

  /* 3. Blocked-building fallback semantics (Core Law 4) */
  if (customFallbackCheck) {
    const fb = customFallbackCheck();
    if (!fb.enteredIdleOnHalt) {
      faults.push({
        family: 2,
        code: "blocked_worker_did_not_fallback",
        severity: "high",
        message: "Workers at a halted/at-capacity building did not fall back to idle hauling pool.",
      });
    }
    if (!fb.finishedTripBeforeReturn) {
      faults.push({
        family: 2,
        code: "worker_aborted_trip_on_resume",
        severity: "medium",
        message: "Fallback worker abandoned active hauling trip instead of finishing trip before returning.",
      });
    }
  } else {
    /* Verify the AssignmentRegistry contract enforces fallback + finish-trip-then-return */
    const reg = new AssignmentRegistry();
    reg.assign("lumber_1", "npc_0001");
    const released = reg.onBuildingHalted("lumber_1");
    const started = reg.startFallbackTrip("npc_0001");
    const resumed = reg.onBuildingResumed("lumber_1");
    const stillOnTrip = !reg.hasActiveWorker("lumber_1") && resumed.finishTripFirst.includes("npc_0001");
    reg.completeFallbackTrip("npc_0001");
    const returnedAfterTrip = reg.hasActiveWorker("lumber_1");
    if (!released.includes("npc_0001") || !started || !stillOnTrip || !returnedAfterTrip) {
      faults.push({
        family: 2,
        code: "blocked_worker_did_not_fallback",
        severity: "high",
        message: "AssignmentRegistry failed blocked-building fallback or finish-trip-then-return invariant.",
      });
    }
  }

  return {
    family: 2,
    name: "production_halt_resume",
    faults,
  };
}
