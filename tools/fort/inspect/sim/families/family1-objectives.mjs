/* Inspector Family 1: Objective-chain completion (Section 2.1).
   Audits GOALS in realm.js (and optional custom goal chains in unit tests):
   - Every objective must have a valid predicate (`ok` or `count` + `n > 0`).
   - No objective should vacuously complete on a completely empty town unless
     explicitly marked `allowEmpty`.
   - Every objective's condition must not throw when evaluated via Realm.goalNow's
     (R.has, R) signature.
   - Objective IDs must be unique (no duplicate IDs blocking successors).
   - Flags `gift` pop-in rewards (resources granted directly without visible
     arrival/origin event per Core Law 2). */
import { GOALS } from "../../../../../pillars/mythos/fort/js/realm.js";
import { createSimTown } from "../harness.mjs";

export function inspectObjectives({ goals = GOALS, realm = null } = {}) {
  const faults = [];
  const R = realm || createSimTown([]).R;
  const hasMap = R.has || {};
  const seenIds = new Set();

  for (let i = 0; i < goals.length; i++) {
    const g = goals[i];
    if (!g || !g.id) {
      faults.push({
        family: 1,
        code: "objective_missing_id",
        severity: "critical",
        index: i,
        message: `Objective at index ${i} has no id.`,
      });
      continue;
    }

    if (seenIds.has(g.id)) {
      faults.push({
        family: 1,
        code: "objective_duplicate_id",
        severity: "high",
        objectiveId: g.id,
        message: `Duplicate objective id "${g.id}" can shadow or block successor completion.`,
      });
    }
    seenIds.add(g.id);

    const hasOk = typeof g.ok === "function";
    const hasCount = typeof g.count === "function" && typeof g.n === "number" && g.n > 0;
    if (!hasOk && !hasCount) {
      faults.push({
        family: 1,
        code: "objective_no_condition",
        severity: "critical",
        objectiveId: g.id,
        message: `Objective "${g.id}" has neither an ok(has, R) predicate nor a valid count(has, R)/n>0 target.`,
      });
      continue;
    }

    /* Evaluate condition on an empty town using Realm.goalNow's (this.has, this) signature */
    try {
      const doneOnEmpty = hasOk ? Boolean(g.ok(hasMap, R)) : Number(g.count(hasMap, R)) >= g.n;
      if (doneOnEmpty && !g.allowEmpty) {
        faults.push({
          family: 1,
          code: "objective_completes_without_condition",
          severity: "high",
          objectiveId: g.id,
          message: `Objective "${g.id}" completes vacuously on a fresh empty town.`,
        });
      }
      if (hasCount) {
        const val = g.count(hasMap, R);
        if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
          faults.push({
            family: 1,
            code: "objective_invalid_count",
            severity: "high",
            objectiveId: g.id,
            measured: val,
            message: `Objective "${g.id}" count(has, R) returned non-finite or negative value (${val}).`,
          });
        }
      }
    } catch (err) {
      faults.push({
        family: 1,
        code: "objective_condition_throws",
        severity: "critical",
        objectiveId: g.id,
        message: `Objective "${g.id}" predicate threw on evaluation: ${err.message}`,
      });
    }

    /* Core Law 2 check: objective gift granting resources directly without visible arrival */
    if (g.gift && typeof g.gift === "object" && Object.keys(g.gift).length > 0 && !g.visibleArrival) {
      faults.push({
        family: 1,
        code: "objective_gift_pop_in",
        severity: "medium",
        objectiveId: g.id,
        gift: g.gift,
        message: `Objective "${g.id}" grants direct resource gift (${Object.keys(g.gift).join(", ")}) without a visible arrival/origin event (Core Law 2).`,
      });
    }
  }

  return {
    family: 1,
    name: "objective_chain",
    totalObjectives: goals.length,
    faults,
  };
}
