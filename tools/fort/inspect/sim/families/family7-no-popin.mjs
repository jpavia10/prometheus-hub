/* Inspector Family 7: No-pop-in over simulated horizon (Section 2.7, Core Laws 2–3).
   Runs a live headless Realm horizon (default 180s) or inspects a supplied
   { before, after, ledger } run, flagging ANY positive resource, gold, research,
   or population delta that is not backed by an explicit visible-origin event in
   OriginLedger. On origin/main today, passive accrual without OriginLedger
   attribution is caught honestly as a live baseline fault. */
import { createSimTown, makeBldg, stepSim, snapshotRes, TOWN_X, TOWN_Y } from "../harness.mjs";

export function inspectNoPopIn({ horizonSec = 180, simRun = null } = {}) {
  const faults = [];

  if (simRun) {
    const before = simRun.before || {};
    const after = simRun.after || {};
    const ledger = simRun.ledger || null;
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const k of keys) {
      const delta = (after[k] || 0) - (before[k] || 0);
      if (delta > 1e-4) {
        const ledgerNet = ledger
          ? (ledger.created[k] || 0) - (ledger.consumed[k] || 0)
          : 0;
        if (delta - ledgerNet > 1e-4) {
          faults.push({
            family: 7,
            code: "unattributed_horizon_delta",
            severity: "critical",
            commodity: k,
            measured: +(delta - ledgerNet).toFixed(4),
            message: `${k} increased by +${delta.toFixed(3)} over horizon with only +${ledgerNet.toFixed(3)} backed by visible-origin ledger events.`,
          });
        }
      }
    }
    if (ledger) {
      const cons = ledger.checkConservation();
      for (const v of cons.violations) {
        faults.push({
          family: 7,
          code: v.code,
          severity: "high",
          commodity: v.commodity,
          message: v.message,
        });
      }
    }
    return { family: 7, name: "no_pop_in_horizon", faults };
  }

  /* Live origin/main headless simulation horizon */
  const sim = createSimTown([
    makeBldg("lumber", TOWN_X, TOWN_Y),
    makeBldg("sawmill", TOWN_X + 5, TOWN_Y),
    makeBldg("quarry", TOWN_X + 10, TOWN_Y),
    makeBldg("warehouse", TOWN_X - 5, TOWN_Y),
    makeBldg("house", TOWN_X - 10, TOWN_Y),
    makeBldg("house", TOWN_X - 10, TOWN_Y + 3),
    makeBldg("house", TOWN_X - 10, TOWN_Y + 6),
    makeBldg("house", TOWN_X - 10, TOWN_Y + 9),
  ]);
  const before = snapshotRes(sim.R);
  stepSim(sim.R, horizonSec, 0.25);
  const after = snapshotRes(sim.R);

  /* Check whether Realm emits an OriginLedger; on origin/main it does not yet */
  const ledger = sim.R.originLedger || null;
  for (const [k, afterVal] of Object.entries(after)) {
    const delta = afterVal - (before[k] || 0);
    if (delta > 1e-3) {
      const ledgerNet = ledger
        ? (ledger.created[k] || 0) - (ledger.consumed[k] || 0)
        : 0;
      if (delta - ledgerNet > 1e-3) {
        faults.push({
          family: 7,
          code: "unattributed_horizon_delta",
          severity: "critical",
          commodity: k,
          horizonSec,
          measured: +(delta - ledgerNet).toFixed(3),
          message: `Over ${horizonSec}s live sim, ${k} increased by +${delta.toFixed(3)} without visible-origin OriginLedger attribution (Core Law 2/3).`,
        });
      }
    }
  }

  return {
    family: 7,
    name: "no_pop_in_horizon",
    horizonSec,
    faults,
  };
}
