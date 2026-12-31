/* Inspector Family 8: Development Rating, unlock gating, king attention gate,
   and provisional-config audit (Section 2.8, Core Law 8).
   Checks:
   - Every entry in provisional-config.js is marked PROVISIONAL — NOT JOSEPH-APPROVED
     and names the Joseph decision it awaits.
   - Visible Development Rating matches recomputed formula from wealth + population
     + buildings + upgrades.
   - Development Rating is non-monotonic: losing buildings or population drops it.
   - Unlocks are gated behind their required Development Rating / prerequisites.
   - King/oppressor attention does not trigger below ratings.king_attention_min_dev. */
import {
  auditProvisionalRegistry,
  getProvisional,
} from "../../../../../pillars/mythos/fort/js/provisional-config.js";

export function computeProvisionalDevRating({ wealth = 0, population = 0, buildings = 0, upgrades = 0 } = {}) {
  const score =
    wealth * getProvisional("ratings.dev_weight_wealth") +
    population * getProvisional("ratings.dev_weight_population") +
    buildings * getProvisional("ratings.dev_weight_building") +
    upgrades * getProvisional("ratings.dev_weight_upgrade");
  return Math.max(0, Math.round(score * 100) / 100);
}

export function inspectRatingsAndUnlocks({ ratingCheck = null, unlockCases = null, kingAttentionCase = null } = {}) {
  const faults = [];

  /* 1. Provisional config registry audit */
  const provisionalAudit = auditProvisionalRegistry();
  if (provisionalAudit.unflaggedCount > 0) {
    faults.push({
      family: 8,
      code: "unflagged_provisional_constant",
      severity: "critical",
      measured: provisionalAudit.unflaggedCount,
      required: 0,
      message: `Unflagged provisional constants found: ${provisionalAudit.unflagged.join(", ")}.`,
    });
  }

  /* 2. Development Rating formula & non-monotonicity check */
  const rc = ratingCheck || (() => {
    const healthy = { wealth: 200, population: 12, buildings: 6, upgrades: 2 };
    const afterLoss = { wealth: 200, population: 9, buildings: 4, upgrades: 1 };
    return {
      healthy,
      displayedHealthy: computeProvisionalDevRating(healthy),
      afterLoss,
      displayedAfterLoss: computeProvisionalDevRating(afterLoss),
    };
  })();

  const expectedHealthy = computeProvisionalDevRating(rc.healthy);
  if (Math.abs((rc.displayedHealthy ?? expectedHealthy) - expectedHealthy) > 1e-2) {
    faults.push({
      family: 8,
      code: "dev_rating_formula_mismatch",
      severity: "high",
      measured: rc.displayedHealthy,
      required: expectedHealthy,
      message: `Displayed Development Rating (${rc.displayedHealthy}) does not match recomputed breakdown (${expectedHealthy}).`,
    });
  }
  if (rc.afterLoss) {
    const expectedLoss = computeProvisionalDevRating(rc.afterLoss);
    if (expectedLoss < expectedHealthy && (rc.displayedAfterLoss ?? expectedLoss) >= (rc.displayedHealthy ?? expectedHealthy)) {
      faults.push({
        family: 8,
        code: "dev_rating_monotonic_violation",
        severity: "high",
        measured: rc.displayedAfterLoss,
        required: expectedLoss,
        message: `Development Rating failed to drop after losing buildings/population (remained ${rc.displayedAfterLoss} vs expected ${expectedLoss}).`,
      });
    }
  }

  /* 3. Unlock gate enforcement (Town Hall level + standing prerequisite buildings) */
  const unlocks = unlockCases || [
    { id: "granary", townHallLevel: 1, requiredTownHallLevel: 1, missingPrerequisites: [], unlocked: true },
    { id: "keep", townHallLevel: 1, requiredTownHallLevel: 2, missingPrerequisites: ["barracks"], unlocked: false },
  ];
  for (const u of unlocks) {
    if (!u.unlocked) continue;
    if (typeof u.requiredTownHallLevel === "number" && (u.townHallLevel ?? 0) < u.requiredTownHallLevel) {
      faults.push({
        family: 8,
        code: "unlock_gate_bypassed",
        severity: "high",
        unlockId: u.id,
        measured: u.townHallLevel ?? 0,
        required: u.requiredTownHallLevel,
        message: `Unlock "${u.id}" opened at Town Hall Lv ${u.townHallLevel ?? 0}, below required Town Hall Lv ${u.requiredTownHallLevel}.`,
      });
    } else if (Array.isArray(u.missingPrerequisites) && u.missingPrerequisites.length > 0) {
      faults.push({
        family: 8,
        code: "unlock_prereq_not_standing",
        severity: "high",
        unlockId: u.id,
        measured: u.missingPrerequisites.join(","),
        required: "all_prerequisites_standing",
        message: `Unlock "${u.id}" opened while required buildings are not standing: ${u.missingPrerequisites.join(", ")}.`,
      });
    } else if (typeof u.requiredDev === "number" && (u.devRating ?? 0) < u.requiredDev) {
      faults.push({
        family: 8,
        code: "unlock_gate_bypassed",
        severity: "high",
        unlockId: u.id,
        measured: u.devRating,
        required: u.requiredDev,
        message: `Unlock "${u.id}" opened at Dev Rating ${u.devRating}, below required gate ${u.requiredDev}.`,
      });
    }
  }

  /* 4. King attention minimum gate */
  const minKingDev = getProvisional("ratings.king_attention_min_dev");
  const kc = kingAttentionCase || { devRating: 120, kingAttentionTriggered: false };
  if (kc.kingAttentionTriggered && kc.devRating < minKingDev) {
    faults.push({
      family: 8,
      code: "king_attention_premature",
      severity: "high",
      measured: kc.devRating,
      required: minKingDev,
      message: `King attention triggered at Dev Rating ${kc.devRating}, below provisional minimum gate ${minKingDev}.`,
    });
  }

  return {
    family: 8,
    name: "ratings_unlocks_provisional",
    provisionalCount: provisionalAudit.count,
    provisionalEntries: provisionalAudit.entries,
    faults,
  };
}
