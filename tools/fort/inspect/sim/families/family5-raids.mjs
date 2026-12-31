/* Inspector Family 5: Raid, defense, and garrison rules (Section 2.5, Core Law 4).
   Checks:
   - Defense rating stays proposal-only / dev-gated unless Joseph approves.
   - Non-army villagers are never killed as combatants during raids (they garrison).
   - Off-duty soldiers arm/equip before entering combat.
   - Garrison choice balances proximity vs defensive quality (keep/town hall/tower
     over flimsy structures at comparable distance).
   - Dead assigned worker immediately vacates their building assignment. */
import { isDevMode, PROPOSED_WEIGHTS } from "../../../../../pillars/mythos/fort/js/defense-rating.js";
import { AssignmentRegistry } from "../../../../../pillars/mythos/fort/js/assignment-contract.js";
import { getProvisional } from "../../../../../pillars/mythos/fort/js/provisional-config.js";

export function scoreGarrisonCandidate(shelter, { defenseWeight = getProvisional("raids.garrison_defense_weight") } = {}) {
  const dist = Math.max(0.5, Number(shelter.distance) || 0.5);
  const defQuality = Math.max(0, Number(shelter.defenseQuality) || 0);
  return (defQuality * defenseWeight) / dist;
}

export function inspectRaidsAndGarrison({ raidReport = null, garrisonCases = null, assignmentCheck = null } = {}) {
  const faults = [];

  /* 1. Verify defense-rating proposal stays gated in default (non-dev) runtime */
  if (isDevMode()) {
    faults.push({
      family: 5,
      code: "defense_rating_dev_mode_active_by_default",
      severity: "medium",
      message: "defense-rating.js isDevMode() returned true in headless default runtime; must remain dev-gated until Joseph approves.",
    });
  }
  if (!PROPOSED_WEIGHTS || typeof PROPOSED_WEIGHTS !== "object") {
    faults.push({
      family: 5,
      code: "defense_rating_missing_proposed_weights",
      severity: "low",
      message: "defense-rating.js no longer exposes PROPOSED_WEIGHTS for transparent auditing.",
    });
  }

  /* 2. Raid non-combatant & off-duty arm-first checks */
  if (raidReport) {
    if ((raidReport.villagerCombatDeaths || 0) > 0) {
      faults.push({
        family: 5,
        code: "villager_killed_as_combatant",
        severity: "critical",
        measured: raidReport.villagerCombatDeaths,
        required: 0,
        message: `${raidReport.villagerCombatDeaths} non-army villager(s) killed as combatants; villagers must garrison rather than fight as soldiers.`,
      });
    }
    if (raidReport.offDutySoldiersDeployed && raidReport.offDutyArmedFirst === false) {
      faults.push({
        family: 5,
        code: "off_duty_soldier_unarmed_combat",
        severity: "high",
        message: "Off-duty soldiers engaged raiders without arming/equipping first.",
      });
    }
    if (raidReport.deadAssignedWorkers && raidReport.deadAssignedWorkers.length > 0) {
      faults.push({
        family: 5,
        code: "dead_worker_still_assigned",
        severity: "critical",
        measured: raidReport.deadAssignedWorkers.length,
        required: 0,
        message: `Dead worker(s) remained assigned to buildings: ${raidReport.deadAssignedWorkers.join(", ")}.`,
      });
    }
  }

  /* 3. Garrison building selection check (proximity vs defensive quality) */
  const cases = garrisonCases || [
    {
      villagerId: "v_ref",
      chosenId: "keep_1",
      candidates: [
        { id: "shed_1", distance: 6, defenseQuality: 1 },
        { id: "keep_1", distance: 9, defenseQuality: 8 },
      ],
    },
  ];
  for (const gc of cases) {
    if (!Array.isArray(gc.candidates) || gc.candidates.length === 0) continue;
    const scored = gc.candidates.map((c) => ({ ...c, score: scoreGarrisonCandidate(c) }));
    scored.sort((a, b) => b.score - a.score);
    const best = scored[0];
    const chosen = scored.find((c) => c.id === gc.chosenId);
    if (!chosen || chosen.score + 1e-6 < best.score) {
      faults.push({
        family: 5,
        code: "garrison_ignored_defensive_building",
        severity: "medium",
        villagerId: gc.villagerId,
        chosenId: gc.chosenId,
        bestId: best.id,
        message: `Villager ${gc.villagerId} garrisoned in ${gc.chosenId} (score ${chosen ? chosen.score.toFixed(2) : "none"}) instead of better shelter ${best.id} (score ${best.score.toFixed(2)}).`,
      });
    }
  }

  /* 4. Assignment contract death-vacancy verification */
  const reg = assignmentCheck?.registry || (() => {
    const r = new AssignmentRegistry();
    r.assign("sawmill_1", "p_1");
    r.onWorkerDeath("p_1");
    return r;
  })();
  const deadIds = assignmentCheck?.deadIds || ["p_1"];
  for (const pid of deadIds) {
    if (reg.byPerson.has(pid)) {
      faults.push({
        family: 5,
        code: "dead_worker_still_assigned",
        severity: "critical",
        personId: pid,
        message: `Dead worker ${pid} is still present in AssignmentRegistry.`,
      });
    }
  }

  return {
    family: 5,
    name: "raids_defense_garrison",
    faults,
  };
}
