/* Sections 13, 14 & 15 — Scale-Agnostic Contract, Town-Hall & Supply-Chain
   Progression Gates, First-Build Unlock Splash, Isolated Developer Sandbox,
   and Difficulty/Accessibility Controls.
   - Scale-agnostic: no hard-coded tile/NPC/door geometry assumptions so Astra's
     scale verdict & Duet's interior work drop in cleanly.
   - Town Hall is the central age gate; production unlocks require logical
     supply-chain & labor prerequisites (sawmill requires lumber_camp from the
     get-go; tailor requires wool/flax supply; dev rating is secondary).
   - First-of-a-building unlock splash never pauses the live simulation.
   - Developer sandbox is strictly isolated from normal save namespaces. */

import { PROVISIONAL_STATUS } from "./provisional-config.js";

/* Scale-agnostic contract: consumer systems read from this adapter rather than hard-coding dimensions */
export function createScaleContract({ tileMeters = 2.0, npcHeightMeters = 1.75, doorMinHeightMeters = 2.1 } = {}) {
  return Object.freeze({
    tileMeters,
    npcHeightMeters,
    doorMinHeightMeters,
    isScaleAgnostic: true,
    ownedBy: "Astra (scale verdict) + Duet (interiors)",
  });
}

/* Supply-chain & Town Hall central age-gate prerequisites (Joseph-locked structure) */
export const SUPPLY_CHAIN_GATES = Object.freeze([
  Object.freeze({ id: "lumber_camp", townHallMinLevel: 0, minPopulation: 4, requiredBuildings: ["camp_hearth"], requiredResources: [] }),
  Object.freeze({ id: "sawmill", townHallMinLevel: 0, minPopulation: 6, requiredBuildings: ["lumber_camp"], requiredResources: [] }),
  Object.freeze({ id: "granary", townHallMinLevel: 0, minPopulation: 6, requiredBuildings: ["lumber_camp"], requiredResources: [] }),
  Object.freeze({ id: "tailor", townHallMinLevel: 1, minPopulation: 16, requiredBuildings: ["sheep_pasture"], requiredResources: ["wool"] }),
  Object.freeze({ id: "barracks", townHallMinLevel: 1, minPopulation: 14, requiredBuildings: ["sawmill", "stone_quarry"], requiredResources: [] }),
  Object.freeze({ id: "university", townHallMinLevel: 2, minPopulation: 35, requiredBuildings: ["town_hall", "school"], requiredResources: [] }),
]);

export class SupplyChainProgressionGate {
  constructor(gates = SUPPLY_CHAIN_GATES) {
    this.gates = gates;
    this.completedFirstBuilds = new Set();
  }

  canBuild(buildingId, {
    townHallLevel = 0,
    population = 0,
    builtSet = new Set(),
    availableResources = new Set(),
    sandboxBypass = false,
  } = {}) {
    if (sandboxBypass) return { allowed: true, reason: "sandbox_bypass", missing: [] };
    const gate = this.gates.find((g) => g.id === buildingId);
    if (!gate) return { allowed: true, reason: "no_gate", missing: [] };

    const missing = [];
    if (townHallLevel < gate.townHallMinLevel) {
      missing.push(`Town Hall level ${gate.townHallMinLevel} (current ${townHallLevel})`);
    }
    if (population < gate.minPopulation) {
      missing.push(`Labor base ${gate.minPopulation} people (current ${population})`);
    }
    for (const reqB of gate.requiredBuildings) {
      if (!builtSet.has(reqB)) missing.push(`Prerequisite building: ${reqB}`);
    }
    for (const reqR of gate.requiredResources) {
      if (!availableResources.has(reqR)) missing.push(`Supply-chain input: ${reqR}`);
    }
    return { allowed: missing.length === 0, reason: missing.length === 0 ? "requirements_met" : "prerequisite_missing", missing };
  }

  /* First-of-a-building completion triggers an advanced unlock splash WITHOUT pausing the world */
  onBuildingCompleted(buildingId, {
    nextUpgradeCost = null,
    unlockedBuildings = [],
    assetRef = null,
  } = {}) {
    if (!buildingId || this.completedFirstBuilds.has(buildingId)) {
      return { triggeredSplash: false };
    }
    this.completedFirstBuilds.add(buildingId);
    return {
      triggeredSplash: true,
      splash: {
        buildingId,
        phase1Details: { buildingId, assetRef, nextUpgradeCost },
        phase2Unlocks: { newlyUnlocked: [...unlockedBuildings] },
        pausesSimulation: false, // World continues in slow/normal motion behind splash
        requiresPlayerAck: true,
      },
    };
  }
}

/* Isolated Developer Sandbox — never contaminates normal town saves */
export const NORMAL_SAVE_NAMESPACE = "mythos_fort_town_save";
export const SANDBOX_SAVE_NAMESPACE = "mythos_fort_dev_sandbox_v1";

export class DevSandboxSession {
  constructor() {
    this.active = false;
    this.namespace = SANDBOX_SAVE_NAMESPACE;
    this.unlimitedResources = true;
    this.unlimitedPopulation = true;
    this.bypassProgressionGates = true;
    this.isolatedState = {
      gold: 5000,
      wood: 5000,
      stone: 5000,
      food: 5000,
      iron: 2000,
      population: 50,
      savesCount: 0,
      lastSavedAt: null,
    };
    this.controls = {
      timeScale: 1.0,
      weatherOverride: null,
      forceRaidArchetype: null,
      kingAttentionStageOverride: null,
    };
  }

  enter() {
    this.active = true;
    return { active: true, namespace: this.namespace };
  }

  exit() {
    this.active = false;
    return { active: false };
  }

  /* Hard isolation invariant: sandbox state can NEVER write to normal town save slots */
  canWriteToSlot(slotNamespace) {
    return slotNamespace === SANDBOX_SAVE_NAMESPACE && slotNamespace !== NORMAL_SAVE_NAMESPACE;
  }

  /* Mutate ONLY sandbox-isolated resources; never touches live Realm.res */
  mutateIsolatedResource(key, delta) {
    const allowed = new Set(["gold", "wood", "stone", "food", "iron", "population"]);
    if (!allowed.has(key) || !Number.isFinite(Number(delta))) {
      return { ok: false, reason: "invalid_sandbox_resource" };
    }
    this.isolatedState[key] = Math.max(0, (this.isolatedState[key] || 0) + Number(delta));
    return { ok: true, key, value: this.isolatedState[key] };
  }

  /* Persist sandbox state strictly to SANDBOX_SAVE_NAMESPACE; reject any other slot */
  saveToStorage(storage, targetNamespace = SANDBOX_SAVE_NAMESPACE) {
    if (!this.canWriteToSlot(targetNamespace)) {
      return { ok: false, reason: "sandbox_isolation_violation", attemptedNamespace: targetNamespace };
    }
    if (!storage || typeof storage.setItem !== "function") {
      return { ok: false, reason: "storage_unavailable" };
    }
    this.isolatedState.savesCount = (this.isolatedState.savesCount || 0) + 1;
    this.isolatedState.lastSavedAt = new Date().toISOString();
    const serialized = JSON.stringify(this.toJSON());
    storage.setItem(SANDBOX_SAVE_NAMESPACE, serialized);
    return { ok: true, namespace: SANDBOX_SAVE_NAMESPACE, bytes: serialized.length };
  }

  /* Load sandbox state strictly from SANDBOX_SAVE_NAMESPACE */
  loadFromStorage(storage) {
    if (!storage || typeof storage.getItem !== "function") return { ok: false, reason: "storage_unavailable" };
    try {
      const raw = storage.getItem(SANDBOX_SAVE_NAMESPACE);
      if (!raw) return { ok: false, reason: "empty" };
      const parsed = JSON.parse(raw);
      if (parsed && parsed.namespace === SANDBOX_SAVE_NAMESPACE && parsed.isolatedState) {
        this.isolatedState = { ...this.isolatedState, ...parsed.isolatedState };
        if (parsed.controls) this.controls = { ...this.controls, ...parsed.controls };
        return { ok: true, namespace: SANDBOX_SAVE_NAMESPACE, state: { ...this.isolatedState } };
      }
      return { ok: false, reason: "invalid_sandbox_payload" };
    } catch (_) {
      return { ok: false, reason: "parse_error" };
    }
  }

  toJSON() {
    return {
      namespace: this.namespace,
      active: this.active,
      unlimitedResources: this.unlimitedResources,
      unlimitedPopulation: this.unlimitedPopulation,
      bypassProgressionGates: this.bypassProgressionGates,
      isolatedState: { ...this.isolatedState },
      controls: { ...this.controls },
    };
  }
}

/* Difficulty Presets & Accessibility Controls (Section 17 bottom) */
export const DIFFICULTY_PRESETS = Object.freeze({
  story: Object.freeze({
    id: "story",
    label: "Story",
    raids: true,
    disease: false,
    famine: false,
    crime: false,
    magic: true,
    kingAttention: true,
    earlyGraceMultiplier: 1.5,
    status: PROVISIONAL_STATUS,
  }),
  standard: Object.freeze({
    id: "standard",
    label: "Standard (Default)",
    raids: true,
    disease: true,
    famine: true,
    crime: true,
    magic: true,
    kingAttention: true,
    earlyGraceMultiplier: 1.0,
    status: PROVISIONAL_STATUS,
  }),
  harsh: Object.freeze({
    id: "harsh",
    label: "Harsh 1300",
    raids: true,
    disease: true,
    famine: true,
    crime: true,
    magic: true,
    kingAttention: true,
    earlyGraceMultiplier: 0.65,
    status: PROVISIONAL_STATUS,
  }),
});

export function createTownSettings({ preset = "standard", toggles = {}, accessibility = {} } = {}) {
  const base = DIFFICULTY_PRESETS[preset] || DIFFICULTY_PRESETS.standard;
  return {
    preset: base.id,
    toggles: {
      raids: toggles.raids ?? base.raids,
      disease: toggles.disease ?? base.disease,
      famine: toggles.famine ?? base.famine,
      crime: toggles.crime ?? base.crime,
      magic: toggles.magic ?? base.magic,
      kingAttention: toggles.kingAttention ?? base.kingAttention,
    },
    accessibility: {
      textScale: Math.max(0.85, Math.min(1.5, Number(accessibility.textScale) || 1.0)),
      iconAndColorAlways: true, // Never color alone
      reducedFlashing: Boolean(accessibility.reducedFlashing),
      minTapTargetPx: Math.max(44, Number(accessibility.minTapTargetPx) || 44),
      oneHandedPhoneMode: Boolean(accessibility.oneHandedPhoneMode),
      visualSoundCues: accessibility.visualSoundCues ?? true,
    },
  };
}
