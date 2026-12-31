/* Section 16 — Wonders / Mega-Projects, Deterministic Construction Risk,
   Seasonal Festivals, Weather & Imperfect 1300s Forecasts, Day/Night Rhythm,
   Infrastructure Maintenance, Wildlife Ecology, Agriculture Depth & Sanitation.
   - Wonders are multi-season staged builds with physical material staging and
     visible crane/scaffolding crews — never pop-in.
   - Construction delays come strictly from visible causes (weather, missing
     materials, raids, worker absence) — never random ruin of a supplied build.
   - Day/night enforces real human rhythm: nobody works 24 hours; night work by
     torchlight is slower/riskier; children are home at dark.
   - Wildlife & agriculture are depletable/recoverable living systems, never
     infinite resource nodes. */

import { PROVISIONAL_STATUS } from "./provisional-config.js";

/* PROVISIONAL — NOT JOSEPH-APPROVED: Wonder / mega-project templates */
export const WONDER_TEMPLATES = Object.freeze({
  cathedral: Object.freeze({
    id: "cathedral",
    label: "Grand Cathedral",
    stages: ["foundations", "nave_walls", "vaulting_and_cranes", "bell_tower_and_spire"],
    totalMaterials: Object.freeze({ stone: 600, wood: 300, iron: 80, gold: 400 }),
    partialUseFromStage: 2, // Roofed nave shelters people before spire finishes
    prestigeBonus: 180,
    influenceBonus: 45,
    status: PROVISIONAL_STATUS,
  }),
  colosseum: Object.freeze({
    id: "colosseum",
    label: "Grand Arena",
    stages: ["foundations", "outer_arcades", "seating_tiers", "velarium_and_gates"],
    totalMaterials: Object.freeze({ stone: 550, wood: 240, iron: 60, gold: 350 }),
    partialUseFromStage: 2,
    prestigeBonus: 160,
    influenceBonus: 40,
    status: PROVISIONAL_STATUS,
  }),
  grand_university: Object.freeze({
    id: "grand_university",
    label: "Grand University",
    stages: ["foundations", "cloisters", "scriptorium_hall", "observatory_dome"],
    totalMaterials: Object.freeze({ stone: 420, wood: 260, iron: 70, gold: 450 }),
    partialUseFromStage: 2,
    prestigeBonus: 150,
    influenceBonus: 50,
    status: PROVISIONAL_STATUS,
  }),
});

export class WonderProjectManager {
  constructor() {
    this.projects = new Map();
  }

  startProject(templateId, { day = 0 } = {}) {
    const tpl = WONDER_TEMPLATES[templateId];
    if (!tpl) return { ok: false, reason: "unknown_wonder" };
    const id = `${templateId}_${day}`;
    const proj = {
      id,
      templateId,
      label: tpl.label,
      stageIndex: 0,
      stageName: tpl.stages[0],
      stageProgress: 0,
      stagedMaterials: { stone: 0, wood: 0, iron: 0, gold: 0 },
      craneCrewAssigned: 0,
      delayReason: null,
      completed: false,
      partialUseActive: false,
    };
    this.projects.set(id, proj);
    return { ok: true, project: proj };
  }

  /* Stage physical materials at the site before lifting */
  stageMaterials(projectId, delivery) {
    const proj = this.projects.get(projectId);
    if (!proj || proj.completed) return { ok: false };
    for (const [k, v] of Object.entries(delivery || {})) {
      if (v > 0) proj.stagedMaterials[k] = (proj.stagedMaterials[k] || 0) + v;
    }
    return { ok: true, stagedMaterials: { ...proj.stagedMaterials } };
  }

  /* Deterministic construction step: delays ONLY from visible causes (never random ruin) */
  advanceBuild(projectId, {
    craneCrew = 0,
    weather = "clear",
    raidActive = false,
    workUnits = 25,
  } = {}) {
    const proj = this.projects.get(projectId);
    if (!proj || proj.completed) return { ok: false, reason: "not_active" };
    const tpl = WONDER_TEMPLATES[proj.templateId];
    proj.craneCrewAssigned = craneCrew;

    if (raidActive) {
      proj.delayReason = "raid_in_progress";
      return { ok: true, advanced: 0, delayReason: proj.delayReason, project: proj };
    }
    if (craneCrew <= 0) {
      proj.delayReason = "no_workers_assigned";
      return { ok: true, advanced: 0, delayReason: proj.delayReason, project: proj };
    }
    if (weather === "storm" || weather === "blizzard") {
      proj.delayReason = `severe_weather:${weather}`;
      return { ok: true, advanced: 0, delayReason: proj.delayReason, project: proj };
    }

    /* Require proportional physical materials staged for the current stage */
    const stageFraction = (proj.stageIndex + 1) / tpl.stages.length;
    for (const [res, totalReq] of Object.entries(tpl.totalMaterials)) {
      const neededSoFar = Math.ceil(totalReq * stageFraction);
      if ((proj.stagedMaterials[res] || 0) < neededSoFar) {
        proj.delayReason = `awaiting_staged_${res}`;
        return { ok: true, advanced: 0, delayReason: proj.delayReason, project: proj };
      }
    }

    proj.delayReason = null;
    const weatherFactor = weather === "rain" || weather === "mud" ? 0.7 : 1.0;
    const gain = Math.round(workUnits * weatherFactor * 100) / 100;
    proj.stageProgress += gain;

    if (proj.stageProgress >= 100) {
      proj.stageProgress = 0;
      proj.stageIndex += 1;
      if (proj.stageIndex >= tpl.stages.length) {
        proj.completed = true;
        proj.stageName = "completed";
        proj.partialUseActive = true;
      } else {
        proj.stageName = tpl.stages[proj.stageIndex];
        proj.partialUseActive = proj.stageIndex >= tpl.partialUseFromStage;
      }
    }

    return { ok: true, advanced: gain, delayReason: null, project: proj };
  }
}

/* Weather, Imperfect 1300s Forecast & Day/Night Rhythm */
export const WEATHER_EFFECTS = Object.freeze({
  clear: Object.freeze({ workSpeed: 1.0, travelSpeed: 1.0, cropGrowth: 1.0 }),
  rain: Object.freeze({ workSpeed: 0.8, travelSpeed: 0.8, cropGrowth: 1.15 }),
  mud: Object.freeze({ workSpeed: 0.85, travelSpeed: 0.65, cropGrowth: 1.0 }),
  drought: Object.freeze({ workSpeed: 0.9, travelSpeed: 1.0, cropGrowth: 0.45 }),
  snow: Object.freeze({ workSpeed: 0.7, travelSpeed: 0.6, cropGrowth: 0.1 }),
  storm: Object.freeze({ workSpeed: 0.3, travelSpeed: 0.4, cropGrowth: 0.6 }),
});

export function evaluateDayNightSchedule(hour24, { hasStreetLanterns = false } = {}) {
  const h = ((Number(hour24) || 0) % 24 + 24) % 24;
  if (h >= 6 && h < 18) {
    return { phase: "day", workSpeedMultiplier: 1.0, nightAccidentRisk: 0, childrenIndoors: false, lanternsLit: false };
  }
  if (h >= 18 && h < 21) {
    return { phase: "dusk", workSpeedMultiplier: 0.85, nightAccidentRisk: 0.02, childrenIndoors: true, lanternsLit: true };
  }
  return {
    phase: "night",
    workSpeedMultiplier: hasStreetLanterns ? 0.55 : 0.35, // Torchlight work possible but slower/riskier
    nightAccidentRisk: hasStreetLanterns ? 0.06 : 0.15,
    childrenIndoors: true,
    lanternsLit: true,
  };
}

export function generateImperfect1300Forecast(actualNextWeather) {
  return {
    forecast: actualNextWeather,
    confidenceLabel: "uncertain_almanac_sign",
    exactFutureGuaranteed: false, // 1300s knowledge carries honest uncertainty
  };
}

/* Seasonal Festival — real physical costs, visible visitors, morale/faith impact */
export function runSeasonalFestival({
  season = "autumn",
  store,
  foodCost = 30,
  goldCost = 20,
  visitorsArriving = 12,
} = {}) {
  if ((store.food || 0) < foodCost || (store.gold || 0) < goldCost) {
    return { ok: false, reason: "insufficient_festival_supplies" };
  }
  store.food -= foodCost;
  store.gold -= goldCost;
  return {
    ok: true,
    season,
    foodConsumed: foodCost,
    goldSpent: goldCost,
    visitorsArriving,
    moraleBonus: 12,
    faithBonus: 6,
    visibleGathering: true,
    status: PROVISIONAL_STATUS,
  };
}

/* Depletable Wildlife, Agriculture Soil/Seed Depth & Density-Scaled Sanitation */
export class LivingWorldEcology {
  constructor() {
    this.wildlife = { deer: 40, fish: 60, wolves: 6 };
    this.fields = new Map(); // fieldId -> { soilQuality: 0..100, fallow: false, lastCrop }
    this.seedStock = 50;
    this.infrastructure = { roads: 100, drainage: 100, wells: 100, sewers: 100 };
  }

  huntOrFish(species, amount) {
    const avail = this.wildlife[species] || 0;
    const taken = Math.min(avail, Math.max(0, amount));
    this.wildlife[species] = avail - taken;
    return { species, taken, remaining: this.wildlife[species], depleted: this.wildlife[species] === 0 };
  }

  seasonalRegrowth() {
    for (const sp of ["deer", "fish"]) {
      if (this.wildlife[sp] >= 2) {
        this.wildlife[sp] = Math.min(120, Math.round(this.wildlife[sp] * 1.25));
      }
    }
  }

  harvestField(fieldId, { crop = "wheat", manured = false } = {}) {
    if (!this.fields.has(fieldId)) {
      this.fields.set(fieldId, { soilQuality: 85, fallow: false, lastCrop: null });
    }
    const f = this.fields.get(fieldId);
    if (this.seedStock < 5) return { ok: false, reason: "no_seed_stock", yieldQty: 0 };
    this.seedStock -= 5;

    const repeatedCrop = f.lastCrop === crop;
    const yieldQty = Math.max(4, Math.round((f.soilQuality / 100) * (repeatedCrop ? 18 : 28)));
    f.soilQuality = Math.max(10, f.soilQuality - (repeatedCrop ? 22 : 10) + (manured ? 12 : 0));
    f.lastCrop = crop;
    this.seedStock += 6; // Seed saved from harvest
    return { ok: true, yieldQty, soilQuality: f.soilQuality, repeatedCropPenalty: repeatedCrop };
  }

  restFieldFallow(fieldId) {
    const f = this.fields.get(fieldId);
    if (!f) return false;
    f.fallow = true;
    f.soilQuality = Math.min(100, f.soilQuality + 25);
    f.lastCrop = null;
    return true;
  }

  computeSanitationRisk({ population = 10 } = {}) {
    const infraAvg = (this.infrastructure.drainage + this.infrastructure.wells + this.infrastructure.sewers) / 3;
    const densityPressure = Math.max(0, (population - 25) / 100);
    const risk = Math.max(0, Math.min(1, Math.round(((100 - infraAvg) / 100 + densityPressure) * 100) / 100));
    return { risk, infraAvg: Math.round(infraAvg), densityPressure: Math.round(densityPressure * 100) / 100 };
  }
}
