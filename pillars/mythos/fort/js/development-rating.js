/* Section 6 — Development Rating, Hidden Defense Rating, Unlock Registry,
   and Data-Driven King Attention Stage Machine.
   - Hidden Defense Rating (~0–1000) stays hidden & proposal-only; Lord Joseph
     baseline ~1; wealth increases raid attraction.
   - Visible Development Rating = wealth + population + buildings + upgrades
     using weights from provisional-config.js (PROVISIONAL — NOT JOSEPH-APPROVED).
   - Strictly non-monotonic: losing buildings, upgrades, wealth, or population
     drops the Development Rating and diegetic settlement tier immediately.
   - Unlock Registry gates buildings, traders, and events with zero early bypass
     and respects progression.locked_display_mode.
   - King Attention Escalation is a 100% data-driven stage machine gated by
     ratings.king_attention_min_dev (provisional). */

import { getProvisional, PROVISIONAL_STATUS } from "./provisional-config.js";
import { TYPES } from "./pieces.js";

/* Joseph ruling (2026-12-31): Town Rating counts ONLY real buildings — never
   wall tiles, road/street/plaza tiles, fences, flora, or decorative props. */
const NON_BUILDING_CATS = new Set(["Land", "Nature", "Life", "Decor"]);
const NON_BUILDING_TYPES = new Set(["stairs", "watchfire"]);

export function isRealBuilding(type) {
  const def = TYPES[type];
  if (!def) return false;
  if (def.link || def.flora || def.surface) return false;
  if (NON_BUILDING_CATS.has(def.cat)) return false;
  if (NON_BUILDING_TYPES.has(type)) return false;
  return true;
}

export function countRealBuildings(blocks = []) {
  const list = Array.isArray(blocks) ? blocks : [];
  let buildings = 0;
  let upgrades = 0;
  for (const b of list) {
    if (!b || !isRealBuilding(b.type)) continue;
    buildings += 1;
    upgrades += Math.max(0, (b.level || 1) - 1);
  }
  return { buildings, upgrades };
}

/* PROVISIONAL: Sebastian tiers approved by Joseph 2026-12-31, changeable after play.
   Hamlet 50 / Village 120 / Town 250 / Fortified Town 450 / City 800. */
export const SETTLEMENT_TIERS = Object.freeze([
  Object.freeze({ id: "refugee_camp", label: "Refugee Camp", minDev: 0, status: PROVISIONAL_STATUS }),
  Object.freeze({ id: "hamlet", label: "Hamlet", minDev: 50, status: PROVISIONAL_STATUS }),
  Object.freeze({ id: "village", label: "Village", minDev: 120, status: PROVISIONAL_STATUS }),
  Object.freeze({ id: "town", label: "Town", minDev: 250, status: PROVISIONAL_STATUS }),
  Object.freeze({ id: "fortified_town", label: "Fortified Town", minDev: 450, status: PROVISIONAL_STATUS }),
  Object.freeze({ id: "city", label: "City", minDev: 800, status: PROVISIONAL_STATUS }),
]);

/* PROVISIONAL: Joseph approved ONLY rumors 100 / inspectors 300 / armed force 800
   (Sebastian thresholds, 2026-12-31, changeable after play). Tax demands 200,
   tribute 450 and threats 650 are pre-existing Neon/Sebastian provisional stages,
   NOT Joseph-approved. Offsets from ratings.king_attention_min_dev = 100. */
export const DEFAULT_KING_ATTENTION_STAGES = Object.freeze([
  Object.freeze({
    id: "unnoticed",
    order: 0,
    label: "Unnoticed Frontier",
    minDevOffset: -Infinity,
    isNoticeActive: false,
    description: "Too small and distant to draw the capital's eye.",
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "rumors",
    order: 1,
    label: "Rumors Reach the Capital",
    minDevOffset: 0,
    isNoticeActive: true,
    description: "Merchants and informants whisper of a growing refugee town.",
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "tax_demands",
    order: 2,
    label: "Crown Tax Demands",
    minDevOffset: 100,
    isNoticeActive: true,
    description: "Collectors arrive claiming arrears from the ruler's treasury.",
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "inspectors",
    order: 3,
    label: "Royal Inspectors",
    minDevOffset: 200,
    isNoticeActive: true,
    description: "Court auditors survey granaries, workshops, and fortifications.",
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "tribute",
    order: 4,
    label: "Tribute & Levy Writs",
    minDevOffset: 350,
    isNoticeActive: true,
    description: "The regime demands heavy tribute and conscripts to sustain its campaigns.",
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "threats",
    order: 5,
    label: "Open Threats from the Throne",
    minDevOffset: 550,
    isNoticeActive: true,
    description: "Heralds denounce the settlement as rebellious and threaten seizure.",
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "force",
    order: 6,
    label: "Armed Expeditionary Force",
    minDevOffset: 700,
    isNoticeActive: true,
    description: "The regime dispatches regulars to break or annex the town.",
    status: PROVISIONAL_STATUS,
  }),
]);

/* Joseph ruling (Dec 30 & Dec 31, 2026):
   - Town Hall is the central gate; its level opens each stage.
   - Real buildings come first, and a required building counts ONLY once it stands.
   - Town Rating affects ONLY traders, gifts, influence, and the king's attention
     (NEVER building unlocks). */
export const DEFAULT_UNLOCK_CATALOG = Object.freeze([
  Object.freeze({ id: "camp_hearth", category: "building", label: "Camp Hearth & Staging", requiredTownHallLevel: 0, prerequisites: [] }),
  Object.freeze({ id: "lumber", category: "building", label: "Lumber Camp", requiredTownHallLevel: 0, prerequisites: ["camp_hearth"] }),
  Object.freeze({ id: "sawmill", category: "building", label: "Sawmill", requiredTownHallLevel: 0, prerequisites: ["lumber"] }),
  Object.freeze({ id: "house", category: "building", label: "Settler Houses", requiredTownHallLevel: 0, prerequisites: ["sawmill"] }),
  Object.freeze({ id: "townhall", category: "civic", label: "Town Hall (Central Gate)", requiredTownHallLevel: 0, prerequisites: ["lumber", "sawmill", "house"] }),
  Object.freeze({ id: "granary", category: "building", label: "Granary", requiredTownHallLevel: 1, prerequisites: ["townhall"] }),
  Object.freeze({ id: "quarry", category: "building", label: "Stone Quarry", requiredTownHallLevel: 1, prerequisites: ["townhall", "lumber"] }),
  Object.freeze({ id: "market", category: "building", label: "Market", requiredTownHallLevel: 1, prerequisites: ["townhall", "granary"] }),
  Object.freeze({ id: "barracks", category: "building", label: "Barracks", requiredTownHallLevel: 2, prerequisites: ["townhall", "quarry"] }),
  Object.freeze({ id: "keep", category: "building", label: "Stone Keep", requiredTownHallLevel: 2, prerequisites: ["townhall", "barracks"] }),
  Object.freeze({ id: "embassy", category: "diplomacy", label: "Envoy Hall & Embassy", requiredTownHallLevel: 3, prerequisites: ["townhall", "market", "keep"] }),
  Object.freeze({ id: "magetower", category: "wonder", label: "Mage Tower", requiredTownHallLevel: 3, prerequisites: ["townhall", "keep"] }),
]);

/* Hidden Defense Rating (~0–1000, proposal-only; never rendered as a raw number in player UI) */
export function computeHiddenDefenseRating({
  lordJosephBaseline = 1,
  garrisonStrength = 0,
  wallRating = 0,
  towerRating = 0,
  prosperityWealth = 0,
} = {}) {
  const raw =
    Math.max(0, Number(lordJosephBaseline) || 0) +
    Math.max(0, Number(garrisonStrength) || 0) +
    Math.max(0, Number(wallRating) || 0) +
    Math.max(0, Number(towerRating) || 0);
  const hiddenDefenseRating = Math.min(1000, Math.max(0, Math.round(raw * 100) / 100));
  const raidAttractionFactor = Math.max(
    0,
    Math.round(((Math.max(0, Number(prosperityWealth) || 0) / 500) + 0.1) * 100) / 100
  );
  return {
    hiddenDefenseRating,
    raidAttractionFactor,
    isHidden: true,
    status: PROVISIONAL_STATUS,
  };
}

export function resolveSettlementTier(score, tiers = SETTLEMENT_TIERS) {
  let current = tiers[0];
  let next = null;
  for (let i = 0; i < tiers.length; i++) {
    if (score >= tiers[i].minDev) {
      current = tiers[i];
      next = tiers[i + 1] || null;
    } else {
      if (!next) next = tiers[i];
      break;
    }
  }
  return {
    tier: current,
    nextTier: next,
    pointsToNextTier: next ? Math.max(0, Math.round((next.minDev - score) * 100) / 100) : 0,
  };
}

/* Visible Development Rating — exact match with Family 8 formula */
export function computeDevelopmentRating({ wealth = 0, population = 0, buildings = 0, upgrades = 0 } = {}) {
  const wWealth = getProvisional("ratings.dev_weight_wealth");
  const wPop = getProvisional("ratings.dev_weight_population");
  const wBld = getProvisional("ratings.dev_weight_building");
  const wUpg = getProvisional("ratings.dev_weight_upgrade");

  const wealthScore = Math.max(0, Number(wealth) || 0) * wWealth;
  const populationScore = Math.max(0, Number(population) || 0) * wPop;
  const buildingScore = Math.max(0, Number(buildings) || 0) * wBld;
  const upgradeScore = Math.max(0, Number(upgrades) || 0) * wUpg;

  const total = Math.max(
    0,
    Math.round((wealthScore + populationScore + buildingScore + upgradeScore) * 100) / 100
  );
  const { tier, nextTier, pointsToNextTier } = resolveSettlementTier(total);

  return {
    score: total,
    breakdown: {
      wealth: Math.round(wealthScore * 100) / 100,
      population: Math.round(populationScore * 100) / 100,
      buildings: Math.round(buildingScore * 100) / 100,
      upgrades: Math.round(upgradeScore * 100) / 100,
    },
    inputs: {
      wealth: Math.max(0, Number(wealth) || 0),
      population: Math.max(0, Number(population) || 0),
      buildings: Math.max(0, Number(buildings) || 0),
      upgrades: Math.max(0, Number(upgrades) || 0),
    },
    tier: tier.id,
    tierLabel: tier.label,
    nextTier: nextTier ? nextTier.id : null,
    nextTierLabel: nextTier ? nextTier.label : null,
    pointsToNextTier,
    status: PROVISIONAL_STATUS,
  };
}

export class DevelopmentLedger {
  constructor({ maxHistory = 30 } = {}) {
    this.maxHistory = maxHistory;
    this.current = computeDevelopmentRating({ wealth: 0, population: 0, buildings: 0, upgrades: 0 });
    this.history = [];
  }

  /* Recompute non-monotonically from current settlement state; records deltas & tier changes */
  update(inputs, { day = 0, reason = "tick" } = {}) {
    const prev = this.current;
    const next = computeDevelopmentRating(inputs);
    const delta = Math.round((next.score - prev.score) * 100) / 100;
    const tierChanged = next.tier !== prev.tier;

    this.current = next;
    if (Math.abs(delta) > 1e-6 || tierChanged) {
      this.history.push({
        day,
        prevScore: prev.score,
        score: next.score,
        delta,
        reason,
        tierChanged,
        prevTier: prev.tier,
        newTier: next.tier,
      });
      if (this.history.length > this.maxHistory) {
        this.history.splice(0, this.history.length - this.maxHistory);
      }
    }
    return { current: this.current, delta, tierChanged };
  }

  /* Plain-language Town Hall / City Ledger summary */
  renderTownHallSummary({ kingStageLabel = "Unnoticed Frontier", arcPhase = "refugee_settlement" } = {}) {
    const c = this.current;
    const recent = this.history.slice(-5);
    return {
      title: `${c.tierLabel} — Development Rating ${c.score}`,
      score: c.score,
      tier: c.tier,
      tierLabel: c.tierLabel,
      nextTierLabel: c.nextTierLabel,
      pointsToNextTier: c.pointsToNextTier,
      breakdown: { ...c.breakdown },
      recentChanges: recent,
      kingStageLabel,
      arcPhase,
      provisionalNotice: PROVISIONAL_STATUS,
    };
  }

  toJSON() {
    return {
      maxHistory: this.maxHistory,
      current: this.current,
      history: this.history.slice(),
    };
  }

  static fromJSON(data) {
    const ledger = new DevelopmentLedger({ maxHistory: data?.maxHistory || 30 });
    if (data?.current) ledger.current = data.current;
    if (Array.isArray(data?.history)) ledger.history = data.history.slice();
    return ledger;
  }
}

export class UnlockRegistry {
  constructor(catalog = DEFAULT_UNLOCK_CATALOG) {
    this.catalog = catalog.map((item) => ({
      ...item,
      requiredTownHallLevel: Math.max(0, Number(item.requiredTownHallLevel) || 0),
      prerequisites: Array.isArray(item.prerequisites) ? [...item.prerequisites] : [],
    }));
    this.unlockedIds = new Set();
    this._everUnlockedIds = new Set();
  }

  /* Strictly gates unlocks by Town Hall level AND standing prerequisite buildings.
     - Required buildings count ONLY once they actually stand (NEVER merely unlocked).
     - Development Rating does NOT unlock buildings (it only affects traders, gifts,
       influence, and King Attention). */
  evaluate({ townHallLevel = 0, standingBuildings = [] } = {}) {
    const thLevel = Math.max(0, Number(townHallLevel) || 0);
    const standing = standingBuildings instanceof Set
      ? standingBuildings
      : new Set(standingBuildings || []);
    const newlyUnlocked = [];
    const unlocked = [];
    const locked = [];
    const currentUnlocked = new Set();

    for (const item of this.catalog) {
      const missingPrerequisites = item.prerequisites.filter((p) => !standing.has(p));
      const prereqsMet = missingPrerequisites.length === 0;
      const missingTownHallLevel = Math.max(0, item.requiredTownHallLevel - thLevel);
      const meetsTownHall = missingTownHallLevel === 0;

      if (meetsTownHall && prereqsMet) {
        currentUnlocked.add(item.id);
        if (!this._everUnlockedIds.has(item.id)) {
          this._everUnlockedIds.add(item.id);
          newlyUnlocked.push(item.id);
        }
        unlocked.push({
          ...item,
          unlocked: true,
          standing: standing.has(item.id),
          missingTownHallLevel: 0,
          missingPrerequisites: [],
        });
      } else {
        locked.push({
          ...item,
          unlocked: false,
          standing: standing.has(item.id),
          missingTownHallLevel,
          missingPrerequisites,
        });
      }
    }
    this.unlockedIds = currentUnlocked;
    return { unlocked, locked, newlyUnlocked };
  }

  isUnlocked(id) {
    return this.unlockedIds.has(id);
  }

  /* Joseph ruling (2026-12-31): locked buildings stay hidden with ONE hint of
     what's next, and the hint MUST always be something the player can work
     toward now — so all of its required buildings must already be standing. */
  getVisibleCatalog({ townHallLevel = 0, standingBuildings = [] } = {}) {
    const mode = getProvisional("progression.locked_display_mode");
    const { unlocked, locked } = this.evaluate({ townHallLevel, standingBuildings });

    if (mode === "hidden") {
      return { mode, items: unlocked.map((i) => ({ ...i, displayState: "unlocked" })) };
    }
    if (mode === "hidden_with_next_hint") {
      const actionable = locked
        .filter((item) => item.missingPrerequisites.length === 0)
        .sort((a, b) => a.requiredTownHallLevel - b.requiredTownHallLevel);
      const nextHint = actionable
        .slice(0, 1)
        .map((item) => ({ ...item, displayState: "next_hint" }));
      return {
        mode,
        items: [...unlocked.map((i) => ({ ...i, displayState: "unlocked" })), ...nextHint],
      };
    }
    /* silhouette mode */
    return {
      mode,
      items: [
        ...unlocked.map((i) => ({ ...i, displayState: "unlocked" })),
        ...locked.map((i) => ({ ...i, displayState: "silhouette" })),
      ],
    };
  }

  /* Exports unlock assertions formatted for Family 8 sim inspector */
  toInspectorCases({ townHallLevel = 0, standingBuildings = [] } = {}) {
    const thLevel = Math.max(0, Number(townHallLevel) || 0);
    const standing = standingBuildings instanceof Set
      ? standingBuildings
      : new Set(standingBuildings || []);
    return this.catalog.map((item) => ({
      id: item.id,
      townHallLevel: thLevel,
      requiredTownHallLevel: item.requiredTownHallLevel,
      missingPrerequisites: item.prerequisites.filter((p) => !standing.has(p)),
      unlocked: this.unlockedIds.has(item.id),
    }));
  }

  toJSON() {
    return {
      unlockedIds: [...this.unlockedIds],
      everUnlockedIds: [...this._everUnlockedIds],
    };
  }

  static fromJSON(data, catalog = DEFAULT_UNLOCK_CATALOG) {
    const reg = new UnlockRegistry(catalog);
    if (Array.isArray(data?.unlockedIds)) {
      for (const id of data.unlockedIds) reg.unlockedIds.add(id);
    }
    if (Array.isArray(data?.everUnlockedIds)) {
      for (const id of data.everUnlockedIds) reg._everUnlockedIds.add(id);
    } else {
      for (const id of reg.unlockedIds) reg._everUnlockedIds.add(id);
    }
    return reg;
  }
}

export class KingAttentionMachine {
  constructor({ stages = DEFAULT_KING_ATTENTION_STAGES, oppressorPowerBenchmark = 1200 } = {}) {
    this.stages = stages
      .map((s) => ({ ...s }))
      .sort((a, b) => a.order - b.order);
    this.oppressorPowerBenchmark = oppressorPowerBenchmark;
    this.currentStageId = this.stages[0]?.id || "unnoticed";
    this.highestStageOrder = 0;
    this.triggered = false;
    this.transitions = [];
  }

  getStageThresholds() {
    const minKingDev = getProvisional("ratings.king_attention_min_dev");
    return this.stages.map((s) => ({
      ...s,
      effectiveMinDev: s.isNoticeActive ? minKingDev + (s.minDevOffset || 0) : 0,
    }));
  }

  /* Long arc: refugee_settlement -> noticed_town -> regional_influence -> surpasses_oppressor */
  computeArcPhase(devScore, influenceCount = 0) {
    if (devScore >= this.oppressorPowerBenchmark) return "surpasses_oppressor";
    if (influenceCount >= 1 || devScore >= 420) return "regional_influence";
    if (this.triggered) return "noticed_town";
    return "refugee_settlement";
  }

  evaluate(devScore, { day = 0, influenceCount = 0 } = {}) {
    const minKingDev = getProvisional("ratings.king_attention_min_dev");
    const resolved = this.getStageThresholds();

    let matched = resolved[0];
    if (devScore >= minKingDev) {
      for (const st of resolved) {
        if (st.isNoticeActive && devScore >= st.effectiveMinDev) {
          matched = st;
        }
      }
    }

    const prevStageId = this.currentStageId;
    this.currentStageId = matched.id;
    this.triggered = Boolean(matched.isNoticeActive);
    if (matched.order > this.highestStageOrder) {
      this.highestStageOrder = matched.order;
    }

    const changed = prevStageId !== matched.id;
    if (changed) {
      this.transitions.push({
        day,
        from: prevStageId,
        to: matched.id,
        devScore,
      });
    }

    return {
      stageId: matched.id,
      stageLabel: matched.label,
      stageOrder: matched.order,
      triggered: this.triggered,
      changed,
      minKingDev,
      arcPhase: this.computeArcPhase(devScore, influenceCount),
      status: PROVISIONAL_STATUS,
    };
  }

  toInspectorCase(devScore) {
    return {
      devRating: devScore,
      kingAttentionTriggered: this.triggered,
    };
  }

  toJSON() {
    return {
      oppressorPowerBenchmark: this.oppressorPowerBenchmark,
      currentStageId: this.currentStageId,
      highestStageOrder: this.highestStageOrder,
      triggered: this.triggered,
      transitions: this.transitions.slice(),
    };
  }

  static fromJSON(data, stages = DEFAULT_KING_ATTENTION_STAGES) {
    const m = new KingAttentionMachine({
      stages,
      oppressorPowerBenchmark: data?.oppressorPowerBenchmark || 1200,
    });
    if (data?.currentStageId) m.currentStageId = data.currentStageId;
    if (typeof data?.highestStageOrder === "number") m.highestStageOrder = data.highestStageOrder;
    if (typeof data?.triggered === "boolean") m.triggered = data.triggered;
    if (Array.isArray(data?.transitions)) m.transitions = data.transitions.slice();
    return m;
  }
}
