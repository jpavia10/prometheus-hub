/* Inspector Family 6: Save/reload multi-state round-trip (Section 2.6, Core Law 9).
   Checks 4 distinct states:
   1. Fresh town round-trip (Realm save -> Realm load).
   2. Mid-production town round-trip (after active sim stepping).
   3. Mid-haul / in-flight cargo + fallback-on-trip assignment round-trip
      (OriginLedger + AssignmentRegistry JSON round-trip).
   4. Legacy incompatible save archiving via save-archive.js (read-only archive,
      no silent deletion or mutation, explicit incompatibility notice). */
import { OriginLedger } from "../../../../../pillars/mythos/fort/js/origin-ledger.js";
import { AssignmentRegistry } from "../../../../../pillars/mythos/fort/js/assignment-contract.js";
import {
  classifySave,
  archiveLegacyTown,
  buildIncompatibilityNotice,
  FORT_SAVE_SCHEMA_VERSION,
} from "../../../../../pillars/mythos/fort/js/save-archive.js";
import { createSimTown, makeBldg, stepSim, snapshotRes, TOWN_X, TOWN_Y } from "../harness.mjs";

function diffNumbers(before, after, tol = 1e-4) {
  const diffs = [];
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  for (const k of keys) {
    const a = Number(before?.[k] || 0);
    const b = Number(after?.[k] || 0);
    if (Math.abs(a - b) > tol) {
      diffs.push({ key: k, before: a, after: b, delta: +(b - a).toFixed(4) });
    }
  }
  return diffs;
}

export function inspectSaveReload({ customRoundTrip = null, legacySave = null } = {}) {
  const faults = [];

  if (customRoundTrip) {
    const diffs = diffNumbers(customRoundTrip.beforeRes, customRoundTrip.afterRes);
    for (const d of diffs) {
      faults.push({
        family: 6,
        code: "save_reload_resource_drift",
        severity: "critical",
        state: customRoundTrip.name || "custom",
        commodity: d.key,
        measured: d.delta,
        message: `Save/reload drift in ${customRoundTrip.name || "custom"} on ${d.key}: before=${d.before}, after=${d.after}.`,
      });
    }
    if (customRoundTrip.inFlightBefore !== customRoundTrip.inFlightAfter) {
      faults.push({
        family: 6,
        code: "save_reload_inflight_cargo_lost",
        severity: "critical",
        state: customRoundTrip.name || "custom",
        message: `In-flight cargo changed across save/reload: before=${customRoundTrip.inFlightBefore}, after=${customRoundTrip.inFlightAfter}.`,
      });
    }
    if (customRoundTrip.legacySilentlyReset) {
      faults.push({
        family: 6,
        code: "legacy_save_silently_reset",
        severity: "critical",
        message: "Incompatible legacy save was silently reset instead of archived read-only.",
      });
    }
    return { family: 6, name: "save_reload_roundtrip", faults };
  }

  /* State 1: Fresh town round-trip */
  {
    const sim1 = createSimTown([
      makeBldg("house", TOWN_X, TOWN_Y),
      makeBldg("warehouse", TOWN_X + 4, TOWN_Y),
    ]);
    const before = snapshotRes(sim1.R);
    const saved = structuredClone(sim1.R.save());

    const sim2 = createSimTown([
      makeBldg("house", TOWN_X, TOWN_Y),
      makeBldg("warehouse", TOWN_X + 4, TOWN_Y),
    ]);
    if (typeof sim2.R.load === "function") {
      sim2.R.load(saved);
      const after = snapshotRes(sim2.R);
      for (const d of diffNumbers(before, after)) {
        faults.push({
          family: 6,
          code: "save_reload_resource_drift",
          severity: "high",
          state: "fresh_town",
          commodity: d.key,
          measured: d.delta,
          message: `Fresh town save/reload drift on ${d.key}: before=${d.before}, after=${d.after}.`,
        });
      }
    }
  }

  /* State 2: Mid-production town round-trip */
  {
    const bldgs = [
      makeBldg("lumber", TOWN_X, TOWN_Y),
      makeBldg("sawmill", TOWN_X + 5, TOWN_Y),
      makeBldg("warehouse", TOWN_X - 5, TOWN_Y),
      makeBldg("house", TOWN_X - 10, TOWN_Y),
      makeBldg("house", TOWN_X - 10, TOWN_Y + 3),
    ];
    const sim1 = createSimTown(bldgs);
    stepSim(sim1.R, 20);
    const before = snapshotRes(sim1.R);
    const dayBefore = sim1.R.day;
    const saved = structuredClone(sim1.R.save());

    const sim2 = createSimTown(bldgs);
    if (typeof sim2.R.load === "function") {
      sim2.R.load(saved);
      const after = snapshotRes(sim2.R);
      for (const d of diffNumbers(before, after)) {
        faults.push({
          family: 6,
          code: "save_reload_resource_drift",
          severity: "high",
          state: "mid_production",
          commodity: d.key,
          measured: d.delta,
          message: `Mid-production save/reload drift on ${d.key}: before=${d.before}, after=${d.after}.`,
        });
      }
      if (Math.abs((sim2.R.day || 0) - (dayBefore || 0)) > 1e-4) {
        faults.push({
          family: 6,
          code: "save_reload_clock_drift",
          severity: "high",
          state: "mid_production",
          message: `Mid-production save/reload day drift: before=${dayBefore}, after=${sim2.R.day}.`,
        });
      }
    }
  }

  /* State 3: Mid-haul in-flight cargo + fallback-on-trip assignment round-trip */
  {
    const L = new OriginLedger();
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
    const L2 = OriginLedger.fromJSON(JSON.parse(JSON.stringify(L.toJSON())));
    const check = L2.checkConservation();
    if (!check.ok || L2.locationQty({ kind: "carrier", id: "c_1" }, "planks") !== 4) {
      faults.push({
        family: 6,
        code: "save_reload_inflight_cargo_lost",
        severity: "critical",
        state: "mid_haul",
        message: "OriginLedger in-flight carrier cargo did not survive JSON round-trip.",
      });
    }

    const reg = new AssignmentRegistry();
    reg.assign("sawmill_1", "p_1");
    reg.onBuildingHalted("sawmill_1");
    reg.startFallbackTrip("p_1");
    reg.onBuildingResumed("sawmill_1");
    const reg2 = AssignmentRegistry.fromJSON(JSON.parse(JSON.stringify(reg.toJSON())));
    const rec = reg2.byPerson.get("p_1");
    if (!rec || rec.state !== "fallback_on_trip" || rec.returnPending !== true) {
      faults.push({
        family: 6,
        code: "save_reload_assignment_state_lost",
        severity: "high",
        state: "mid_haul",
        message: "AssignmentRegistry fallback_on_trip + returnPending state lost across round-trip.",
      });
    }
  }

  /* State 4: Legacy save archiving contract (Core Law 9) */
  {
    const oldSave = legacySave || { v: 1, name: "Old Frazier", res: { planks: 50, food: 400 } };
    const cls = classifySave(oldSave);
    if (cls.status !== "incompatible_archive") {
      faults.push({
        family: 6,
        code: "legacy_save_not_archived",
        severity: "high",
        message: `Expected legacy v${oldSave.v} save to classify as incompatible_archive, got ${cls.status}.`,
      });
    } else {
      const archive = archiveLegacyTown(oldSave, { archivedAt: "2026-12-30T12:00:00Z" });
      const notice = buildIncompatibilityNotice(archive);
      if (!archive.readOnly || !archive.canExport || archive.canResumeInPlace !== false) {
        faults.push({
          family: 6,
          code: "legacy_archive_contract_broken",
          severity: "high",
          message: "Archived legacy town must be readOnly=true, canExport=true, canResumeInPlace=false.",
        });
      }
      if (!notice.actions.includes("export_archive") || !notice.actions.includes("start_fresh")) {
        faults.push({
          family: 6,
          code: "legacy_notice_missing_actions",
          severity: "medium",
          message: "Legacy incompatibility notice must offer export_archive and start_fresh.",
        });
      }
    }
    const curCls = classifySave({ schemaVersion: FORT_SAVE_SCHEMA_VERSION });
    if (curCls.status !== "compatible") {
      faults.push({
        family: 6,
        code: "current_save_not_compatible",
        severity: "critical",
        message: `Current schema v${FORT_SAVE_SCHEMA_VERSION} did not classify as compatible.`,
      });
    }
  }

  return {
    family: 6,
    name: "save_reload_roundtrip",
    faults,
  };
}
