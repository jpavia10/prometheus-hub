/* Inspector Family 4: Economy conservation (Section 2.4, Core Law 5).
   Checks:
   - OriginLedger conservation (created - consumed === held across locations).
   - Over-capacity accounting (no store or panel reading > capacity).
   - Rate-vs-halted panel contradictions (no building panel simultaneously
     reporting positive output rate and "Halted" for the same good). */
import { OriginLedger } from "../../../../../pillars/mythos/fort/js/origin-ledger.js";
import { buildingInventoryData } from "../../../../../pillars/mythos/fort/js/building-inventory.js";
import { createSimTown, makeBldg, stepSim, TOWN_X, TOWN_Y } from "../harness.mjs";

export function inspectConservation({ ledger = null, externalTotals = null, panels = null } = {}) {
  const faults = [];

  /* 1. OriginLedger conservation check */
  if (ledger) {
    const res = ledger.checkConservation(externalTotals);
    for (const l of res.leaks) {
      faults.push({
        family: 4,
        code: l.code,
        severity: "critical",
        commodity: l.commodity,
        measured: l.delta,
        message: `Conservation leak on ${l.commodity}: ${l.code} (delta ${l.delta}).`,
      });
    }
    for (const v of res.violations) {
      faults.push({
        family: 4,
        code: v.code,
        severity: "high",
        commodity: v.commodity,
        message: v.message,
      });
    }
  }

  /* 2. Panel honesty check: over-capacity & rate-vs-halted contradictions */
  const checkPanels = panels || (() => {
    const sim = createSimTown([
      makeBldg("lumber", TOWN_X, TOWN_Y),
      makeBldg("sawmill", TOWN_X + 5, TOWN_Y),
      makeBldg("quarry", TOWN_X + 10, TOWN_Y),
      makeBldg("warehouse", TOWN_X - 6, TOWN_Y),
      makeBldg("granary", TOWN_X - 6, TOWN_Y + 5),
      ...Array.from({ length: 8 }, (_, i) => makeBldg("house", TOWN_X - 12, TOWN_Y - 8 + i * 2)),
    ]);
    stepSim(sim.R, 30);
    const out = [];
    for (const b of sim.list) {
      try {
        const data = buildingInventoryData(b, sim.R);
        if (data) out.push({ id: b.id, type: b.type, data });
      } catch (_) {}
    }
    return out;
  })();

  for (const p of checkPanels) {
    const d = p.data || p;
    const used = typeof d.used === "number" ? d.used : null;
    const cap = typeof d.cap === "number" ? d.cap : null;
    if (used !== null && cap !== null && cap > 0 && used > cap + 1e-3 && !d.overflowLabeled) {
      faults.push({
        family: 4,
        code: "panel_over_capacity_unlabeled",
        severity: "high",
        building: p.id || d.id || "building",
        measured: used,
        required: cap,
        message: `${p.id || d.id} panel reads ${used} stored against cap ${cap} without honest overflow label.`,
      });
    }
    const isHalted = Boolean(d.halted) || /halted/i.test(String(d.status || d.statusLine || ""));
    const rate = typeof d.ratePerMin === "number" ? d.ratePerMin : 0;
    if (isHalted && rate > 1e-3) {
      faults.push({
        family: 4,
        code: "panel_rate_vs_halted_contradiction",
        severity: "high",
        building: p.id || d.id || "building",
        measured: rate,
        message: `${p.id || d.id} panel simultaneously shows "+${rate}/min" and "Halted".`,
      });
    }
  }

  return {
    family: 4,
    name: "economy_conservation",
    faults,
  };
}
