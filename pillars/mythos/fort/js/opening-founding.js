/* Section 3 — Opening: Refugee Arrival & Camp Founding Engine.
   Implements:
   - Mixed-peoples refugee convoy arrival on physical wagons (never zooming into
     people already standing at a camp with supplies on the ground).
   - Starting population = exact capacity of 3 starting houses without expansions.
   - Hybrid founding: player chooses camp site constrained to validated clearings,
     with suggested default site, footprint + temporary staging area + wagon bays
     preview, and rough site advantages.
   - On confirm: wagons path to bays, physically unload every unit of their cargo
     into temporary staging (tracked in OriginLedger, zero pop-in), and build the
     camp over real time (opening.camp_build_seconds).
   - Living camp idle behavior: idle refugees perform visible non-producing camp
     routines rather than standing as frozen statues.
   - Strict post-camp sequence: found_camp -> place_lumber_camp -> place_sawmill
     -> build_three_houses (no lumber camp before camp completion). */

import { getProvisional, PROVISIONAL_STATUS } from "./provisional-config.js";
import { OriginLedger } from "./origin-ledger.js";

export const OPENING_SCHEMA_VERSION = 1;

/* PROVISIONAL — NOT JOSEPH-APPROVED: starting wagon load manifests & camp material cost.
   Trivially configurable; every unit is physically loaded on wagons and tracked via OriginLedger. */
/* Wagon templates and camp cost live in the single provisional registry
   (Core Law 8); these exports are read-through aliases for callers/tests. */
export const PROVISIONAL_WAGON_TEMPLATES = getProvisional("opening.wagon_templates");
export const PROVISIONAL_CAMP_BUILD_COST = getProvisional("opening.camp_build_cost");

/* Mixed peoples fleeing together — proportions are data-driven, never Joseph-locked percentages */
export const DEFAULT_REFUGEE_PEOPLES = Object.freeze(["human", "elf", "dwarf", "halfling"]);

export const LIVING_CAMP_ROUTINES = Object.freeze([
  "tend_campfire",
  "check_wagon_hitch",
  "stack_staging_crates",
  "fetch_water_bucket",
  "scout_clearing_edge",
  "mend_canvas_tarp",
]);

/* Strict Section 3 objective chain (zero pop-in gift rewards; passes Family 1 cleanly) */
export const OPENING_OBJECTIVE_CHAIN = Object.freeze([
  {
    id: "found_camp",
    say: "Choose a validated clearing, unload the refugee wagons, and finish building the camp.",
    ok: (_has, R) => Boolean(R?.opening?.phase === "camp_complete"),
    visibleArrival: true,
  },
  {
    id: "place_lumber_camp",
    say: "Decide where to place the Lumber Camp and build it.",
    ok: (has, R) => Boolean(R?.opening?.phase === "camp_complete") && (has?.lumber || 0) >= 1,
    visibleArrival: true,
  },
  {
    id: "place_sawmill",
    say: "Decide where to place the Sawmill and build it.",
    ok: (has, R) =>
      Boolean(R?.opening?.phase === "camp_complete") &&
      (has?.lumber || 0) >= 1 &&
      (has?.sawmill || 0) >= 1,
    visibleArrival: true,
  },
  {
    id: "build_three_houses",
    say: "Build the three starting houses for the refugees.",
    count: (has, R) => (R?.opening?.phase === "camp_complete" ? Math.min(3, has?.house || 0) : 0),
    n: 3,
    visibleArrival: true,
  },
]);

/* Evaluate whether (cx, cy) is a valid clearing for hybrid founding */
export function evaluateCampSite(world, cx, cy, { minRadius = getProvisional("opening.clearing_min_radius") } = {}) {
  const reasons = [];
  const r = Math.max(2, Math.round(minRadius));
  const wet = typeof world?.wet === "function" ? world.wet : () => false;
  const steep = typeof world?.steep === "function" ? world.steep : () => false;
  const nameAt = typeof world?.name === "function" ? world.name : () => 0;

  let flatClearTiles = 0;
  let blockedTiles = 0;
  let totalChecked = 0;
  let nearbyTimber = 0;
  let nearbyStone = 0;
  let nearbyWater = 0;

  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const tx = cx + dx;
      const ty = cy + dy;
      totalChecked++;
      const isWet = Boolean(wet(tx, ty));
      const isSteep = Boolean(steep(tx, ty));
      const occ = nameAt(tx, ty);
      if (isWet || isSteep || occ) {
        blockedTiles++;
        if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2) {
          if (isWet) reasons.push(`Water tile inside core camp footprint at (${tx}, ${ty}).`);
          else if (isSteep) reasons.push(`Steep terrain inside core camp footprint at (${tx}, ${ty}).`);
          else reasons.push(`Occupied tile (${occ}) inside core camp footprint at (${tx}, ${ty}).`);
        }
      } else {
        flatClearTiles++;
      }
    }
  }

  /* Scan outer ring (r+1 .. r+4) for rough site advantages */
  const outer = r + 4;
  for (let dy = -outer; dy <= outer; dy++) {
    for (let dx = -outer; dx <= outer; dx++) {
      if (Math.abs(dx) <= r && Math.abs(dy) <= r) continue;
      const tx = cx + dx;
      const ty = cy + dy;
      if (wet(tx, ty)) nearbyWater++;
      const tileKind = nameAt(tx, ty);
      if (tileKind === "tree" || tileKind === "forest") nearbyTimber++;
      if (tileKind === "stone" || tileKind === "rock" || tileKind === "quarry") nearbyStone++;
    }
  }

  /* Need enough clear flat room for camp (3x3) + staging (2x2) + 3 wagon bays + 3 starting houses */
  const minClearRequired = Math.max(25, Math.floor(totalChecked * 0.65));
  if (flatClearTiles < minClearRequired) {
    reasons.push(`Insufficient flat expansion room (${flatClearTiles} clear tiles; need at least ${minClearRequired}).`);
  }

  const uniqueReasons = [...new Set(reasons)].slice(0, 5);
  const valid = uniqueReasons.length === 0;
  const advantages = [];
  if (flatClearTiles >= minClearRequired + 10) advantages.push("Wide flat expansion room");
  if (nearbyTimber >= 4) advantages.push("Close timber edge");
  if (nearbyStone >= 2) advantages.push("Accessible stone outcrop");
  if (nearbyWater >= 2) advantages.push("Water source nearby");
  if (advantages.length === 0 && valid) advantages.push("Clear open meadow");

  const score = valid
    ? flatClearTiles * 2 + Math.min(20, nearbyTimber * 2) + Math.min(15, nearbyStone * 3) + Math.min(10, nearbyWater)
    : -100 - blockedTiles;

  return {
    x: cx,
    y: cy,
    valid,
    reasons: uniqueReasons,
    score,
    flatClearTiles,
    minClearRequired,
    advantages,
    footprint: { x0: cx - 1, y0: cy - 1, w: 3, h: 3 },
    stagingArea: { id: "temp_staging", x0: cx + 2, y0: cy - 1, w: 2, h: 2 },
    wagonBays: [
      { id: "bay_0", x: cx + 2, y: cy + 2 },
      { id: "bay_1", x: cx, y: cy + 2 },
      { id: "bay_2", x: cx - 2, y: cy + 2 },
    ],
  };
}

export function suggestDefaultCampSite(world, center = [2500, 2500], { searchRadius = 12, step = 4 } = {}) {
  const [cx0, cy0] = center;
  const candidates = [];
  for (let dy = -searchRadius; dy <= searchRadius; dy += step) {
    for (let dx = -searchRadius; dx <= searchRadius; dx += step) {
      candidates.push(evaluateCampSite(world, cx0 + dx, cy0 + dy));
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates.find((c) => c.valid) || candidates[0];
  return {
    suggested: best,
    alternatives: candidates.filter((c) => c.valid && c !== best).slice(0, 3),
    allEvaluated: candidates.length,
  };
}

export class OpeningFoundingController {
  constructor({
    world = null,
    ledger = null,
    bedsPerStartingHouse = 3 /* realm.js BEDS.house = 3 at level 1, no expansion */,
    peoples = DEFAULT_REFUGEE_PEOPLES,
    entryPoint = [2480, 2500],
    skipInitLedger = false,
  } = {}) {
    this.schemaVersion = OPENING_SCHEMA_VERSION;
    this.world = world;
    this.ledger = ledger || new OriginLedger();
    this.bedsPerStartingHouse = Math.max(1, Number(bedsPerStartingHouse) || 3);
    this.startingHousesCount = 3;
    this.startingPopulation = this.bedsPerStartingHouse * this.startingHousesCount;
    this.entryPoint = [...entryPoint];

    /* Phase sequence: convoy_arriving -> site_selection -> wagons_pathing -> unloading_and_building -> camp_complete */
    this.phase = "convoy_arriving";
    this.elapsedSec = 0;
    this.campBuildProgressSec = 0;
    this.campBuildRequiredSec = getProvisional("opening.camp_build_seconds");
    this.selectedSite = null;
    this.campMaterialsConsumed = false;

    /* Create mixed-peoples starting refugees */
    this.refugees = [];
    for (let i = 0; i < this.startingPopulation; i++) {
      const species = peoples[i % peoples.length];
      this.refugees.push({
        id: `refugee_${String(i + 1).padStart(2, "0")}`,
        species,
        state: "riding_convoy",
        routine: null,
        routineTimerSec: 0,
      });
    }

    /* Create physical starting wagons and record their cargo in OriginLedger */
    const wagonCount = Math.max(1, getProvisional("opening.starting_wagons"));
    this.wagons = [];
    for (let i = 0; i < wagonCount; i++) {
      const templates = getProvisional("opening.wagon_templates");
      const tpl = templates[i % templates.length];
      const wagonId = `wagon_${i + 1}`;
      const manifest = { ...tpl.manifest };
      this.wagons.push({
        id: wagonId,
        kind: tpl.kind,
        label: tpl.label,
        capacity: tpl.capacity,
        manifest,
        pos: [this.entryPoint[0] - i * 2, this.entryPoint[1]],
        targetBay: null,
        state: "approaching",
        unloadProgress: 0,
      });
      if (!skipInitLedger) {
        for (const [commodity, qty] of Object.entries(manifest)) {
          if (qty > 0) {
            this.ledger.recordCreation({
            commodity,
            qty,
            originType: "starting_wagon",
            originRef: { eventId: "refugee_arrival", wagonId },
            location: { kind: "cart", id: wagonId },
              tick: 0,
            });
          }
        }
      }
    }
  }

  /* Advance convoy arrival to site selection */
  arriveAtClearingEdge() {
    if (this.phase !== "convoy_arriving") return false;
    this.phase = "site_selection";
    for (const w of this.wagons) w.state = "awaiting_site";
    for (let i = 0; i < this.refugees.length; i++) {
      this.refugees[i].state = "camp_idle";
      this.refugees[i].routine = LIVING_CAMP_ROUTINES[i % LIVING_CAMP_ROUTINES.length];
      this.refugees[i].routineTimerSec = 5 + (i % 4) * 2;
    }
    return true;
  }

  /* Hybrid founding: validate and lock the player's chosen camp site */
  confirmCampSite(cx, cy) {
    if (this.phase === "convoy_arriving") this.arriveAtClearingEdge();
    if (this.phase !== "site_selection") {
      return { ok: false, reason: `Cannot select camp site during phase "${this.phase}".` };
    }
    const evaluation = evaluateCampSite(this.world, cx, cy);
    if (!evaluation.valid) {
      return { ok: false, reason: evaluation.reasons[0] || "Invalid camp site.", evaluation };
    }
    this.selectedSite = evaluation;
    this.phase = "wagons_pathing";
    for (let i = 0; i < this.wagons.length; i++) {
      const bay = evaluation.wagonBays[i % evaluation.wagonBays.length];
      this.wagons[i].targetBay = { ...bay };
      this.wagons[i].state = "pathing_to_site";
    }
    return { ok: true, site: evaluation };
  }

  /* Strict Section 3 build gating: no lumber camp/sawmill/houses before camp_complete */
  canPlaceBuilding(type, existingHas = {}) {
    if (this.phase !== "camp_complete") {
      return {
        allowed: false,
        reason: `Finish founding the camp before placing "${type}".`,
      };
    }
    if (type === "sawmill" && (existingHas.lumber || 0) < 1) {
      return {
        allowed: false,
        reason: "Decide and place the Lumber Camp before placing the Sawmill.",
      };
    }
    if (type === "house" && ((existingHas.lumber || 0) < 1 || (existingHas.sawmill || 0) < 1)) {
      return {
        allowed: false,
        reason: "Place the Lumber Camp and Sawmill before building the three starting houses.",
      };
    }
    return { allowed: true };
  }

  /* Step simulation forward by dt seconds */
  step(dt = 1) {
    if (!(dt > 0)) return;
    this.elapsedSec += dt;

    /* Living camp idle routine rotation (zero resource pop-in) */
    for (let i = 0; i < this.refugees.length; i++) {
      const r = this.refugees[i];
      if (r.state === "camp_idle") {
        r.routineTimerSec -= dt;
        if (r.routineTimerSec <= 0) {
          const nextIdx = (LIVING_CAMP_ROUTINES.indexOf(r.routine) + 1) % LIVING_CAMP_ROUTINES.length;
          r.routine = LIVING_CAMP_ROUTINES[nextIdx];
          r.routineTimerSec = 6 + (i % 5);
        }
      }
    }

    if (this.phase === "convoy_arriving") {
      if (this.elapsedSec >= 2) this.arriveAtClearingEdge();
      return;
    }

    if (this.phase === "wagons_pathing") {
      const speed = 4; // tiles/sec
      let allParked = true;
      for (const w of this.wagons) {
        if (!w.targetBay) continue;
        const dx = w.targetBay.x - w.pos[0];
        const dy = w.targetBay.y - w.pos[1];
        const dist = Math.hypot(dx, dy);
        if (dist <= speed * dt) {
          w.pos = [w.targetBay.x, w.targetBay.y];
          w.state = "unloading";
        } else {
          w.pos = [w.pos[0] + (dx / dist) * speed * dt, w.pos[1] + (dy / dist) * speed * dt];
          allParked = false;
        }
      }
      if (allParked) {
        this.phase = "unloading_and_building";
        for (const r of this.refugees) r.state = "unloading_and_building";
      }
      return;
    }

    if (this.phase === "unloading_and_building") {
      /* Physically transfer every unit from wagons -> yard:temp_staging in OriginLedger */
      let anyRemainingOnWagons = false;
      for (const w of this.wagons) {
        for (const [commodity, qty] of Object.entries(w.manifest)) {
          if (qty > 0) {
            const batch = Math.min(qty, Math.max(1, Math.ceil(qty * Math.min(1, dt / 5))));
            w.manifest[commodity] = qty - batch;
            this.ledger.recordTransfer({
              commodity,
              qty: batch,
              fromLocation: { kind: "cart", id: w.id },
              toLocation: { kind: "yard", id: "temp_staging" },
              carrierId: this.refugees[0]?.id || "refugee_01",
              tick: Math.round(this.elapsedSec),
            });
            if (w.manifest[commodity] > 0) anyRemainingOnWagons = true;
          }
        }
        if (!anyRemainingOnWagons) w.state = "parked_empty";
      }

      /* Once staging has camp materials, consume them into construction sink once */
      if (!this.campMaterialsConsumed) {
        const hasAll = Object.entries(getProvisional("opening.camp_build_cost")).every(
          ([c, need]) => this.ledger.locationQty({ kind: "yard", id: "temp_staging" }, c) >= need
        );
        if (hasAll) {
          for (const [c, need] of Object.entries(getProvisional("opening.camp_build_cost"))) {
            this.ledger.recordConsumption({
              commodity: c,
              qty: need,
              fromLocation: { kind: "yard", id: "temp_staging" },
              sink: "construction",
              sinkRef: { buildingId: "camp_main" },
              tick: Math.round(this.elapsedSec),
            });
          }
          this.campMaterialsConsumed = true;
        }
      }

      /* Real-time camp construction (not instant) */
      if (this.campMaterialsConsumed) {
        this.campBuildProgressSec = Math.min(this.campBuildRequiredSec, this.campBuildProgressSec + dt);
      }

      if (!anyRemainingOnWagons && this.campMaterialsConsumed && this.campBuildProgressSec >= this.campBuildRequiredSec) {
        this.phase = "camp_complete";
        for (let i = 0; i < this.refugees.length; i++) {
          this.refugees[i].state = "camp_idle";
          this.refugees[i].routine = LIVING_CAMP_ROUTINES[i % LIVING_CAMP_ROUTINES.length];
          this.refugees[i].routineTimerSec = 6;
        }
      }
    }
  }

  summary() {
    const remainingOnWagons = {};
    for (const w of this.wagons) {
      for (const [c, q] of Object.entries(w.manifest)) {
        if (q > 0) remainingOnWagons[c] = (remainingOnWagons[c] || 0) + q;
      }
    }
    return {
      phase: this.phase,
      elapsedSec: +this.elapsedSec.toFixed(2),
      startingPopulation: this.startingPopulation,
      peoplesPresent: [...new Set(this.refugees.map((r) => r.species))],
      wagonCount: this.wagons.length,
      remainingOnWagons,
      campBuildPct: Math.round((this.campBuildProgressSec / Math.max(1, this.campBuildRequiredSec)) * 100),
      selectedSite: this.selectedSite,
    };
  }

  toJSON() {
    return {
      schemaVersion: this.schemaVersion,
      bedsPerStartingHouse: this.bedsPerStartingHouse,
      startingPopulation: this.startingPopulation,
      entryPoint: [...this.entryPoint],
      phase: this.phase,
      elapsedSec: this.elapsedSec,
      campBuildProgressSec: this.campBuildProgressSec,
      campBuildRequiredSec: this.campBuildRequiredSec,
      selectedSite: this.selectedSite ? structuredClone(this.selectedSite) : null,
      campMaterialsConsumed: this.campMaterialsConsumed,
      refugees: structuredClone(this.refugees),
      wagons: structuredClone(this.wagons),
      ledger: this.ledger.toJSON(),
    };
  }

  static fromJSON(raw, { world = null } = {}) {
    const ctrl = new OpeningFoundingController({
      world,
      ledger: OriginLedger.fromJSON(raw.ledger),
      bedsPerStartingHouse: raw.bedsPerStartingHouse,
      entryPoint: raw.entryPoint,
      skipInitLedger: true,
    });
    ctrl.phase = raw.phase;
    ctrl.elapsedSec = raw.elapsedSec;
    ctrl.campBuildProgressSec = raw.campBuildProgressSec;
    ctrl.campBuildRequiredSec = raw.campBuildRequiredSec;
    ctrl.selectedSite = raw.selectedSite ? structuredClone(raw.selectedSite) : null;
    ctrl.campMaterialsConsumed = Boolean(raw.campMaterialsConsumed);
    ctrl.refugees = structuredClone(raw.refugees || []);
    ctrl.wagons = structuredClone(raw.wagons || []);
    return ctrl;
  }
}
