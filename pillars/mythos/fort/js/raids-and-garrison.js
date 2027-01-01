/* Section 8 — Raids, Garrisoning, Story Raids, Celestial Judgment & Post-Raid Reports.
   - Non-army villagers are NEVER killed as combatants; during a raid they garrison
     inside buildings, defensive buildings first, balancing proximity vs defensive quality
     (exact match to Family 5 scoreGarrisonCandidate).
   - Off-duty soldiers arm/equip before entering combat.
   - Any fallen soldier/worker immediately vacates their AssignmentRegistry slot.
   - Story raids (bandits, revolting_work_camp, mad_wizard) vary intensity under ceiling;
     enemy spellcasters cast back once player has mage tower/spells (walls stop bandits,
     not fireballs).
   - Celestial Judgment: Seven Elements mechanism + proposal values (flagged PROVISIONAL).
   - Persistent post-raid reports + phone-safe player-acknowledged event toasts. */

import { getProvisional, PROVISIONAL_STATUS } from "./provisional-config.js";

/* PROVISIONAL — NOT JOSEPH-APPROVED: raider behavior against garrisoned buildings */
export const RAIDER_GARRISON_BEHAVIOR = Object.freeze({
  mode: "damage_and_loot_until_nonfunctional",
  burnsWhenEmpty: false,
  killsGarrisonedVillagers: false,
  status: PROVISIONAL_STATUS,
  awaitsDecision: "Joseph ruling on what raiders do to a garrisoned building (burn/loot/damage-until-nonfunctional)",
});

/* Story raid archetypes — walls stop bandits, not fireballs */
export const STORY_RAID_ARCHETYPES = Object.freeze({
  bandits: Object.freeze({
    id: "bandits",
    label: "Frontier Bandits",
    damageType: "physical",
    stoppedByWalls: true,
    castsSpells: false,
    requiresPlayerMagicToCounterCast: false,
    intensityWeight: 1.0,
    status: PROVISIONAL_STATUS,
  }),
  revolting_work_camp: Object.freeze({
    id: "revolting_work_camp",
    label: "Revolting Work Camp",
    damageType: "physical_and_sabotage",
    stoppedByWalls: true,
    castsSpells: false,
    requiresPlayerMagicToCounterCast: false,
    intensityWeight: 1.35,
    status: PROVISIONAL_STATUS,
  }),
  mad_wizard: Object.freeze({
    id: "mad_wizard",
    label: "Mad Wizard & Acolytes",
    damageType: "arcane",
    stoppedByWalls: false,
    castsSpells: true,
    requiresPlayerMagicToCounterCast: true,
    intensityWeight: 1.75,
    status: PROVISIONAL_STATUS,
  }),
});

/* Fortification defensive fire capabilities. Sebastian audit: ids corrected to the
   live pieces.js TYPES ids (townhall/archer/magetower; Neon's town_hall/archer_tower/
   mage_tower do not exist live). Weapons/qualities are PROPOSALS, not an existing
   catalog — nothing in the live fort reads this table yet. */
export const FORTIFICATION_DEFENSES = Object.freeze({
  townhall: Object.freeze({ id: "townhall", weapon: "light_arrows", antiMagic: false, defenseQuality: 6, status: PROVISIONAL_STATUS }),
  keep: Object.freeze({ id: "keep", weapon: "cannon_barrage", antiMagic: false, defenseQuality: 9, status: PROVISIONAL_STATUS }),
  archer: Object.freeze({ id: "archer", weapon: "heavy_arrows", antiMagic: false, defenseQuality: 7, status: PROVISIONAL_STATUS }),
  magetower: Object.freeze({ id: "magetower", weapon: "arcane_ward_and_bolts", antiMagic: true, defenseQuality: 8, status: PROVISIONAL_STATUS }),
});

/* PROVISIONAL — NOT JOSEPH-APPROVED: defense mitigation proposal constants */
export const DEFENSE_MITIGATION_PROVISIONAL = Object.freeze({
  wallMitigationPerLevel: 0.15,
  wallMitigationCap: 0.75,
  mageTowerArcaneMitigation: 0.5,
  status: PROVISIONAL_STATUS,
});

/* Exact match to Family 5 scoreGarrisonCandidate */
export function scoreGarrisonShelter(shelter, { defenseWeight = getProvisional("raids.garrison_defense_weight") } = {}) {
  const dist = Math.max(0.5, Number(shelter.distance) || 0.5);
  const defQuality = Math.max(0, Number(shelter.defenseQuality) || 0);
  return (defQuality * defenseWeight) / dist;
}

export function selectBestGarrisonShelter(candidates, { defenseWeight = getProvisional("raids.garrison_defense_weight") } = {}) {
  const available = (candidates || []).filter((c) => (c.capacity ?? 0) > (c.occupied ?? 0));
  if (available.length === 0) return null;
  const scored = available.map((c) => ({
    ...c,
    score: scoreGarrisonShelter(c, { defenseWeight }),
  }));
  scored.sort((a, b) => b.score - a.score || (a.distance ?? Infinity) - (b.distance ?? Infinity));
  return scored[0];
}

/* Assign all non-army villagers to highest-scoring available shelters */
export function garrisonVillagers(villagers, shelters) {
  const shelterState = (shelters || []).map((s) => ({
    ...s,
    occupied: s.occupied || 0,
    capacity: s.capacity ?? 0, /* caller must supply real capacity; no invented default */
    occupants: Array.isArray(s.occupants) ? [...s.occupants] : [],
  }));
  const assignments = [];
  const inspectorCases = [];

  for (const v of villagers || []) {
    if (v.isArmy) continue;
    const candidates = shelterState.map((s) => {
      const dx = (s.x ?? 0) - (v.x ?? 0);
      const dy = (s.y ?? 0) - (v.y ?? 0);
      const dist = s.distance != null ? s.distance : Math.max(0.5, Math.hypot(dx, dy));
      return { ...s, distance: dist };
    });
    const best = selectBestGarrisonShelter(candidates);
    if (best) {
      const target = shelterState.find((s) => s.id === best.id);
      target.occupied += 1;
      target.occupants.push(v.id);
      assignments.push({ villagerId: v.id, shelterId: best.id, score: best.score });
      inspectorCases.push({
        villagerId: v.id,
        chosenId: best.id,
        candidates: candidates.filter((c) => (c.capacity ?? 0) > (c.occupied ?? 0)).map((c) => ({
          id: c.id,
          distance: c.distance,
          defenseQuality: c.defenseQuality,
        })),
      });
    } else {
      assignments.push({ villagerId: v.id, shelterId: null, score: 0 });
    }
  }

  return { assignments, shelters: shelterState, inspectorCases };
}

/* Off-duty soldiers must arm/equip before entering combat */
export function deployOffDutySoldiers(soldiers, { armoryAvailable = true } = {}) {
  const deployed = [];
  let awaitingArms = 0;

  for (const s of soldiers || []) {
    const needsArming = !s.armed;
    const armed = needsArming ? Boolean(armoryAvailable || s.personalGearReady) : true;
    if (!armed) {
      awaitingArms += 1; /* stays out of combat: cannot die fighting unarmed */
      deployed.push({ ...s, state: "seeking_arms", armed: false, inCombat: false });
    } else {
      deployed.push({ ...s, state: "combat_ready", armed: true, inCombat: true });
    }
  }

  return {
    deployed,
    offDutySoldiersDeployed: deployed.some((d) => d.inCombat),
    /* Arm-first law = nobody enters combat unarmed; soldiers still seeking arms
       are not a violation (Family 5 faults deployed && !armedFirst). */
    offDutyArmedFirst: deployed.every((d) => !d.inCombat || d.armed),
    awaitingArms,
  };
}

/* Evaluate defense effectiveness against a raid archetype (walls stop bandits, not fireballs) */
export function evaluateDefenseComposition(archetypeId, { wallLevel = 0, hasMageTower = false, hasPlayerSpells = false } = {}) {
  const arch = STORY_RAID_ARCHETYPES[archetypeId] || STORY_RAID_ARCHETYPES.bandits;
  const enemyCastsBack = arch.castsSpells && (hasMageTower || hasPlayerSpells);
  const wallMitigation = arch.stoppedByWalls ? Math.min(DEFENSE_MITIGATION_PROVISIONAL.wallMitigationCap, wallLevel * DEFENSE_MITIGATION_PROVISIONAL.wallMitigationPerLevel) : 0;
  const magicMitigation = arch.damageType === "arcane" ? (hasMageTower ? DEFENSE_MITIGATION_PROVISIONAL.mageTowerArcaneMitigation : 0) : 0;

  return {
    archetypeId: arch.id,
    wallMitigation,
    magicMitigation,
    enemyCastsBack,
    status: PROVISIONAL_STATUS,
    note: arch.stoppedByWalls
      ? "Walls and gates blunt physical raiders."
      : "Arcane attacks bypass stone walls; mage tower wards are required.",
  };
}

/* Celestial Judgment: Seven Elements (PROVISIONAL — NOT JOSEPH-APPROVED) */
export const SEVEN_ELEMENTS = Object.freeze([
  "fire", "water", "earth", "air", "light", "lightning", "aether",
]);

export class CelestialJudgmentController {
  constructor({ initiator = "lord_joseph_sanctum", beamDamage = 450 } = {}) {
    /* Initiator is an UNRESOLVED Joseph call: this default is a proposal only,
       never a silent lock. Cooldown lives in the provisional registry. */
    this.initiator = initiator;
    this.initiatorStatus = PROVISIONAL_STATUS;
    this.awaitsDecision = "Joseph ruling on Celestial Judgment initiator, beam effect, and cooldown";
    this.beamDamage = beamDamage;
    this.cooldownRemainingSec = 0;
    this.castsTotal = 0;
    this.status = PROVISIONAL_STATUS;
  }

  get cooldownDurationSec() {
    return getProvisional("raids.celestial_judgment_cooldown_sec");
  }

  canCast() {
    return this.cooldownRemainingSec <= 0;
  }

  tick(dtSec) {
    if (dtSec > 0 && this.cooldownRemainingSec > 0) {
      this.cooldownRemainingSec = Math.max(0, this.cooldownRemainingSec - dtSec);
    }
  }

  cast({ targetArea = { x: 0, y: 0 }, day = 0 } = {}) {
    if (!this.canCast()) {
      return {
        cast: false,
        reason: "on_cooldown",
        cooldownRemainingSec: this.cooldownRemainingSec,
      };
    }
    this.cooldownRemainingSec = this.cooldownDurationSec;
    this.castsTotal += 1;
    return {
      cast: true,
      ability: "celestial_judgment_seven_elements",
      initiator: this.initiator,
      elements: [...SEVEN_ELEMENTS],
      beamDamage: this.beamDamage,
      initiatorStatus: this.initiatorStatus,
      awaitsDecision: this.awaitsDecision,
      /* Magic law: no gold cost, no reagents — cooldown is the only gate. */
      costGold: 0,
      reagents: [],
      targetArea,
      day,
      cooldownSec: this.cooldownDurationSec,
      status: PROVISIONAL_STATUS,
    };
  }

  toJSON() {
    return {
      initiator: this.initiator,
      beamDamage: this.beamDamage,
      cooldownRemainingSec: this.cooldownRemainingSec,
      castsTotal: this.castsTotal,
    };
  }

  static fromJSON(data) {
    const c = new CelestialJudgmentController({
      initiator: data?.initiator || "lord_joseph_sanctum",
      beamDamage: data?.beamDamage ?? 450,
    });
    c.cooldownRemainingSec = Number(data?.cooldownRemainingSec) || 0;
    c.castsTotal = Number(data?.castsTotal) || 0;
    return c;
  }
}

/* Complete Post-Raid Report & Persistent Event History (survives save/reload) */
export class RaidEventHistory {
  constructor() {
    this.reports = [];
    this.pendingToasts = [];
  }

  recordRaidOutcome({
    day = 0,
    archetypeId = "bandits",
    outcome = "repelled",
    armyCasualties = [],
    villagerCombatDeaths = 0,
    lootLosses = {},
    armyState = { surviving: 0, wounded: 0 },
    assignmentRegistry = null,
    offDutySoldiersDeployed = false,
    offDutyArmedFirst = true,
  } = {}) {
    if ((Number(villagerCombatDeaths) || 0) !== 0) {
      throw new RangeError("Core Law: non-army villager combat deaths must be exactly 0 (villagers garrison, never fight)");
    }
    /* Enforce Core Law: dead assigned workers/soldiers immediately vacate assignments */
    const deadAssignedWorkers = [];
    if (assignmentRegistry) {
      for (const c of armyCasualties) {
        if (c.id) {
          assignmentRegistry.onWorkerDeath(c.id);
          if (assignmentRegistry.byPerson.has(c.id)) {
            deadAssignedWorkers.push(c.id);
          }
        }
      }
    }

    const recoveryGuidance = [];
    if (armyCasualties.length > 0) {
      recoveryGuidance.push(`Replace ${armyCasualties.length} fallen soldier(s) at the barracks.`);
    }
    const lostItems = Object.entries(lootLosses).filter(([, qty]) => qty > 0);
    if (lostItems.length > 0) {
      recoveryGuidance.push(`Restock looted goods: ${lostItems.map(([k, v]) => `${v} ${k}`).join(", ")}.`);
    }
    if (archetypeId === "mad_wizard") {
      recoveryGuidance.push("Staff a Mage Tower to counter arcane bombardment; walls alone do not stop fireballs.");
    }
    if (recoveryGuidance.length === 0) {
      recoveryGuidance.push("Garrison held cleanly. Resume normal production.");
    }

    const report = {
      id: `raid_${day}_${this.reports.length + 1}`,
      day,
      archetypeId,
      archetypeLabel: STORY_RAID_ARCHETYPES[archetypeId]?.label || archetypeId,
      outcome,
      casualtyNames: armyCasualties.map((c) => c.name || c.id),
      armyCasualtyCount: armyCasualties.length,
      villagerCombatDeaths: Math.max(0, Number(villagerCombatDeaths) || 0),
      lootLosses: { ...lootLosses },
      armyState: { ...armyState },
      recoveryGuidance,
      offDutySoldiersDeployed,
      offDutyArmedFirst,
      deadAssignedWorkers,
      acknowledged: false,
    };
    this.reports.push(report);

    /* Phone-safe toast: top_above_panels, never auto-settling without player ack */
    this.pendingToasts.push({
      reportId: report.id,
      title: `Raid ${outcome === "repelled" ? "Repelled" : "Aftermath"}: ${report.archetypeLabel}`,
      safeAreaPosition: "top_above_panels",
      requiresPlayerAck: true,
      autoSettle: false,
      acknowledged: false,
    });

    return report;
  }

  acknowledgeToast(reportId) {
    const toast = this.pendingToasts.find((t) => t.reportId === reportId);
    const report = this.reports.find((r) => r.id === reportId);
    if (toast) toast.acknowledged = true;
    if (report) report.acknowledged = true;
    return Boolean(toast);
  }

  getUnacknowledgedToasts() {
    return this.pendingToasts.filter((t) => !t.acknowledged);
  }

  toJSON() {
    return {
      reports: this.reports.map((r) => ({ ...r })),
      pendingToasts: this.pendingToasts.map((t) => ({ ...t })),
    };
  }

  static fromJSON(data) {
    const h = new RaidEventHistory();
    if (Array.isArray(data?.reports)) h.reports = data.reports.map((r) => ({ ...r }));
    if (Array.isArray(data?.pendingToasts)) h.pendingToasts = data.pendingToasts.map((t) => ({ ...t }));
    return h;
  }
}
