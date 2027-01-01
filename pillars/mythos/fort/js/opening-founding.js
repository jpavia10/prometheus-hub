/* Section 3 — Opening: Refugee Arrival & Camp Founding Engine.
   Implements:
   - Mixed-peoples refugee convoy arrival on physical wagons (never zooming into
     people already standing at a camp with supplies on the ground).
   - Starting population = exact capacity of 3 starting houses without expansions (9).
   - Named founding settlers with explicit origin ("refugee_convoy") and live assignment.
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

export const OPENING_SCHEMA_VERSION = 2;

/* PROVISIONAL — NOT JOSEPH-APPROVED: starting wagon load manifests & camp material cost.
   Trivially configurable; every unit is physically loaded on wagons and tracked via OriginLedger. */
/* Wagon templates and camp cost live in the single provisional registry
   (Core Law 8); these exports are read-through aliases for callers/tests. */
export const PROVISIONAL_WAGON_TEMPLATES = getProvisional("opening.wagon_templates");
export const PROVISIONAL_CAMP_BUILD_COST = getProvisional("opening.camp_build_cost");

/* Mixed peoples fleeing together — proportions are data-driven, never Joseph-locked percentages */
export const DEFAULT_REFUGEE_PEOPLES = Object.freeze(["human", "elf", "dwarf", "halfling"]);

/* Founding settler roster names (non-IP, grounded medieval/fantasy names, 1-to-1 with starting pop) */
export const FOUNDING_SETTLER_NAMES = Object.freeze([
  "Alden",
  "Bram",
  "Corin",
  "Dara",
  "Elowen",
  "Fenn",
  "Garrick",
  "Hilda",
  "Ivo",
  "Jora",
  "Kael",
  "Lina",
]);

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
  const plot = world?.plot;
  if (!Number.isFinite(cx) || !Number.isFinite(cy) ||
      (plot && (cx - 4 < plot.x0 || cy - 4 < plot.y0 || cx + 4 >= plot.x0 + 750 || cy + 4 >= plot.y0 + 750))) {
    reasons.push("Choose ground inside your land.");
  }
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
        if ((Math.abs(dx) <= 2 && Math.abs(dy) <= 2) || (dx === 3 && dy >= -1 && dy <= 0)) {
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
  const distance = c => Math.hypot(c.x - cx0, c.y - cy0);
  candidates.sort((a, b) => b.score - a.score || distance(a) - distance(b));
  const best = candidates.find((c) => c.valid) || candidates[0];
  return {
    suggested: best,
    alternatives: candidates.filter((c) => c.valid && c !== best).slice(0, 3),
    allEvaluated: candidates.length,
  };
}

export function unloadTrip(journey, wagon) {
  const t = Math.max(0, Math.min(3, journey.unloadTime / journey.unload * 3 - wagon * .085));
  const leg = t % 1;
  return { drops: Math.floor(t + .5), trip: Math.min(2, Math.floor(t)), going: leg < .5,
    fraction: leg <= .5 ? 2 * leg : 2 - 2 * leg };
}

function defaultSettlerName(i) {
  return FOUNDING_SETTLER_NAMES[i] || `Settler ${i + 1}`;
}

export class OpeningFoundingController {
  constructor({
    world = null,
    ledger = null,
    bedsPerStartingHouse = 3 /* realm.js BEDS.house = 3 at level 1, no expansion */,
    peoples = DEFAULT_REFUGEE_PEOPLES,
    entryPoint = world?.entryPoint || [2488, 2500],
    skipInitLedger = false,
    established = false,
  } = {}) {
    this.schemaVersion = OPENING_SCHEMA_VERSION;
    this.world = world;
    this.ledger = ledger || new OriginLedger();
    this.bedsPerStartingHouse = Math.max(1, Number(bedsPerStartingHouse) || 3);
    this.startingHousesCount = 3;
    this.startingPopulation = this.bedsPerStartingHouse * this.startingHousesCount;
    this.entryPoint = [...entryPoint];
    this.established = Boolean(established);
    // Only a fresh playable settlement starts with the manifest economy.
    // Legacy mid-founding saves already own their purse. Never grant or erase it.
    this.journey = world?.refugeeStart && !established
      ? { ...getProvisional("opening.journey"), unloadTime: 0 } : null;

    /* Phase sequence: convoy_arriving -> site_selection -> wagons_pathing -> unloading_and_building -> camp_complete */
    this.phase = this.established ? "camp_complete" : "convoy_arriving";
    this.elapsedSec = 0;
    this.campBuildProgressSec = this.established ? getProvisional("opening.camp_build_seconds") : 0;
    this.campBuildRequiredSec = getProvisional("opening.camp_build_seconds");
    this.selectedSite = null;
    this.previewSite = null;
    this.campMaterialsConsumed = this.established;
    this.stagingTransferredToStores = this.established;

    /* Create named mixed-peoples starting refugees (1-to-1 with startingPopulation) */
    this.refugees = [];
    for (let i = 0; i < this.startingPopulation; i++) {
      const species = peoples[i % peoples.length];
      this.refugees.push({
        id: `refugee_${String(i + 1).padStart(2, "0")}`,
        name: defaultSettlerName(i),
        species,
        origin: "refugee_convoy",
        assignment: this.established ? "town_settler" : (i < 3 ? `wagon_driver:wagon_${i + 1}` : "convoy_passenger"),
        state: this.established ? "camp_idle" : "riding_convoy",
        routine: this.established ? LIVING_CAMP_ROUTINES[i % LIVING_CAMP_ROUTINES.length] : null,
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
      const manifest = this.established ? {} : { ...tpl.manifest };
      this.wagons.push({
        id: wagonId,
        kind: tpl.kind,
        label: tpl.label,
        capacity: tpl.capacity,
        manifest,
        pos: [this.entryPoint[0] - i * 2.2, this.entryPoint[1]],
        targetBay: null,
        state: this.established ? "parked_empty" : "approaching",
        unloadProgress: this.established ? 1 : 0,
      });
      if (!skipInitLedger && !this.established) {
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

  /* Mark an already-established town/save so the refugee HUD never appears */
  markEstablished() {
    this.journey = null;
    this.established = true;
    this.phase = "camp_complete";
    this.campMaterialsConsumed = true;
    this.stagingTransferredToStores = true;
    this.campBuildProgressSec = this.campBuildRequiredSec;
    for (const w of this.wagons) {
      w.manifest = {};
      w.state = "parked_empty";
      w.unloadProgress = 1;
    }
    for (let i = 0; i < this.refugees.length; i++) {
      this.refugees[i].state = "camp_idle";
      this.refugees[i].assignment = "town_settler";
      this.refugees[i].routine = LIVING_CAMP_ROUTINES[i % LIVING_CAMP_ROUTINES.length];
    }
  }

  campCenter() {
    if (this.selectedSite) {
      return [this.selectedSite.x + 0.5, this.selectedSite.y + 0.5];
    }
    return [2504.6, 2502.6];
  }

  depot() {
    const area = this.selectedSite?.stagingArea;
    return this.journey && area ? [area.x0 + 1, area.y0 + 1] : null;
  }

  // The route and the clearing must both be usable. No teleporting across rivers.
  checkSite(cx, cy) {
    const site = evaluateCampSite(this.world, Math.round(cx), Math.round(cy));
    if (!site.valid || !this.journey) return site;
    const trees = this.world?.trees?.(site.x+.5,site.y+.5,9) || [];
    if (trees.some(t => Math.abs(t.y-site.y-.5)<2.9 && t.x>site.x-2.45 && t.x<site.x+4)) {
      site.valid=false;
      site.reasons.push("Trees stand in the camp.");
      return site;
    }
    if(trees.length) site.advantages.push("Timber nearby");
    for (let i = 0; i < this.wagons.length; i++) {
      const [x, y] = this.wagons[i].pos;
      const bay = site.wagonBays[i % site.wagonBays.length];
      const dx = bay.x + .5 - x, dy = bay.y + .5 - y;
      const samples = Math.ceil(Math.hypot(dx, dy) * 2);
      for (let j = 1; j <= samples; j++) {
        const a = Math.floor(x + dx * j / samples), b = Math.floor(y + dy * j / samples);
        if (this.world?.wet?.(a,b) || this.world?.steep?.(a,b) || this.world?.name?.(a,b)) {
          site.valid = false;
          site.reasons.push("The wagons need a clear path.");
          return site;
        }
      }
    }
    return site;
  }

  /* Preview a candidate clearing on the map before confirming */
  previewCampSite(cx, cy) {
    const evalRes = this.checkSite(cx, cy);
    this.previewSite = evalRes;
    return evalRes;
  }

  /* Sync named founding settlers into Realm.assignments so every person has a single visible assignment */
  syncAssignments(assignmentsRegistry) {
    if (!assignmentsRegistry) return;
    for (const r of this.refugees) {
      if (r.assignment) {
        assignmentsRegistry.assign(r.assignment, r.id);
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
      this.refugees[i].assignment = `scouting_clearing:${this.refugees[i].routine}`;
      this.refugees[i].routineTimerSec = 5 + (i % 4) * 2;
    }
    if (!this.previewSite) {
      const center = [Math.round(this.entryPoint[0] + 12), Math.round(this.entryPoint[1])];
      const options = suggestDefaultCampSite(this.world, center);
      this.previewSite = [options.suggested, ...options.alternatives]
        .map(s => this.checkSite(s.x, s.y)).find(s => s.valid) || this.checkSite(...center);
    }
    return true;
  }

  /* Hybrid founding: validate and lock the player's chosen camp site */
  confirmCampSite(cx, cy) {
    if (this.phase === "convoy_arriving") this.arriveAtClearingEdge();
    if (this.phase !== "site_selection") {
      return { ok: false, reason: `Cannot select camp site during phase "${this.phase}".` };
    }
    const evaluation = this.checkSite(cx, cy);
    this.previewSite = evaluation;
    if (!evaluation.valid) {
      return { ok: false, reason: evaluation.reasons[0] || "Invalid camp site.", reasons: evaluation.reasons, evaluation };
    }
    this.selectedSite = evaluation;
    this.pathStart = this.elapsedSec;
    this.phase = "wagons_pathing";
    for (let i = 0; i < this.wagons.length; i++) {
      const bay = evaluation.wagonBays[i % evaluation.wagonBays.length];
      const w = this.wagons[i];
      w.targetBay = this.journey ? { ...bay, x: bay.x + .5, y: bay.y + .5 } : { ...bay };
      w.heading = Math.atan2(w.targetBay.x - w.pos[0], w.targetBay.y - w.pos[1]);
      this.wagons[i].state = "pathing_to_site";
    }
    for (let i = 0; i < this.refugees.length; i++) {
      this.refugees[i].state = "riding_convoy";
      this.refugees[i].assignment = i < this.wagons.length ? `wagon_driver:wagon_${i + 1}` : "escorting_wagons";
    }
    return { ok: true, site: evaluation };
  }

  /* Strict Section 3 build gating: no lumber camp/sawmill/houses before camp_complete */
  canPlaceBuilding(type, existingHas = {}) {
    if (this.established) return { allowed: true };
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

  /* Transfer any remaining unloaded supplies in temp_staging into Realm stores once camp is complete */
  transferStagingToStores(realm, storeGoodsFn) {
    if (this.stagingTransferredToStores || this.phase !== "camp_complete") return {};
    const moved = {};
    const stagingKey = { kind: "yard", id: "temp_staging" };
    const commodities = ["logs", "wood", "stone", "food", "iron", "gold", "planks", "beams", "firewood"];
    for (const c of commodities) {
      const qty = this.ledger.locationQty(stagingKey, c);
      if (qty > 0) {
        this.ledger.recordTransfer({
          commodity: c,
          qty,
          fromLocation: stagingKey,
          toLocation: { kind: "warehouse", id: "main" },
          carrierId: this.refugees[0]?.id || "refugee_01",
          tick: Math.round(this.elapsedSec),
        });
        moved[c] = (moved[c] || 0) + qty;
      }
    }
    if (realm && typeof storeGoodsFn === "function" && Object.keys(moved).length > 0) {
      storeGoodsFn(realm, moved, { mode: "keep" });
    }
    this.stagingTransferredToStores = true;
    return moved;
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
          if (!this.established) {
            r.assignment = this.phase === "site_selection"
              ? `scouting_clearing:${r.routine}`
              : `camp_routine:${r.routine}`;
          }
        }
      }
    }

    if (this.phase === "convoy_arriving") {
      if (this.journey) {
        const { approach, distance } = this.journey;
        const u = Math.min(1, this.elapsedSec / approach);
        for (const [i, w] of this.wagons.entries()) {
          w.pos[0] = this.entryPoint[0] - i * 2.2 + distance * u;
        }
        if (u >= 1) this.arriveAtClearingEdge();
        return;
      }
      const approachSpeed = 2.4;
      for (let i = 0; i < this.wagons.length; i++) {
        this.wagons[i].pos = [this.wagons[i].pos[0] + approachSpeed * dt, this.wagons[i].pos[1]];
      }
      if (this.elapsedSec >= 2) this.arriveAtClearingEdge();
      return;
    }

    if (this.phase === "wagons_pathing") {
      const speed = this.journey?.speed ?? 4; // tiles/sec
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
        for (let i = 0; i < this.refugees.length; i++) {
          this.refugees[i].state = "unloading_and_building";
          this.refugees[i].assignment = i < 4 ? "unloading_staging" : "camp_builder";
        }
      }
      return;
    }

    if (this.phase === "unloading_and_building") {
      /* Physically transfer every unit from wagons -> yard:temp_staging in OriginLedger */
      let anyRemainingOnWagons = false;
      if (this.journey) this.journey.unloadTime += dt;
      for (let wi = 0; wi < this.wagons.length; wi++) {
        const w = this.wagons[wi];
        // Three trips per wagon. The render and ledger share the same clock.
        // Each lot arrives at the yard when its bearer reaches it, even on reload.
        if (this.journey) {
          w.drops ??= 0;
          const due = unloadTrip(this.journey, wi).drops;
          if (due <= w.drops) {
            if (w.state !== "parked_empty") anyRemainingOnWagons = true;
            continue;
          }
          w.drops = due;
        }
        let wagonLeft = 0;
        let wagonTotal = 0;
        for (const [commodity, qty] of Object.entries(w.manifest)) {
          wagonTotal += qty;
          if (qty > 0) {
            const batch = this.journey ? Math.ceil(qty / (4 - w.drops))
              : Math.min(qty, Math.max(1, Math.ceil(qty * Math.min(1, dt / 5))));
            w.manifest[commodity] = qty - batch;
            const carrier = this.refugees[(wi + ((w.drops || 1) - 1) * this.wagons.length) % this.refugees.length]?.id || "refugee_01";
            this.ledger.recordTransfer({
              commodity,
              qty: batch,
              fromLocation: { kind: "cart", id: w.id },
              toLocation: { kind: "yard", id: "temp_staging" },
              carrierId: carrier,
              tick: Math.round(this.elapsedSec),
            });
            wagonLeft += w.manifest[commodity];
            if (w.manifest[commodity] > 0) anyRemainingOnWagons = true;
          }
        }
        w.unloadProgress = wagonTotal === 0 ? 1 : Math.min(1, 1 - wagonLeft / Math.max(1, w.capacity));
        if (wagonLeft === 0) w.state = "parked_empty";
      }

      if (this.journey && (anyRemainingOnWagons || this.journey.unloadTime < this.journey.unload)) return;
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
          this.refugees[i].assignment = `camp_routine:${this.refugees[i].routine}`;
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
    const stagingTotals = {};
    for (const c of ["logs", "stone", "food", "wood", "iron", "gold", "planks", "beams", "firewood"]) {
      const q = this.ledger.locationQty({ kind: "yard", id: "temp_staging" }, c);
      if (q > 0) stagingTotals[c] = q;
    }
    const progress = this.campBuildProgressSec / Math.max(1, this.campBuildRequiredSec);
    return {
      phase: this.phase,
      established: this.established,
      elapsedSec: +this.elapsedSec.toFixed(2),
      startingPopulation: this.startingPopulation,
      peoplesPresent: [...new Set(this.refugees.map((r) => r.species))],
      wagonCount: this.wagons.length,
      wagons: this.wagons.map((w) => ({
        id: w.id,
        label: w.label,
        state: w.state,
        status: w.state,
        pos: [...w.pos],
        remaining: Object.values(w.manifest).reduce((a, b) => a + b, 0),
      })),
      refugees: this.refugees.map((r) => ({
        id: r.id,
        name: r.name,
        species: r.species,
        origin: r.origin,
        state: r.state,
        assignment: r.assignment,
        routine: r.routine,
      })),
      remainingOnWagons,
      stagingTotals,
      campBuildProgress: progress,
      campBuildPct: Math.round(progress * 100),
      campBuildProgressSec: +this.campBuildProgressSec.toFixed(1),
      campBuildRequiredSec: this.campBuildRequiredSec,
      selectedSite: this.selectedSite,
      previewSite: this.previewSite,
      campCenter: this.campCenter(),
    };
  }

  toJSON() {
    return {
      schemaVersion: this.schemaVersion,
      journey: this.journey && { ...this.journey },
      established: this.established,
      bedsPerStartingHouse: this.bedsPerStartingHouse,
      startingPopulation: this.startingPopulation,
      entryPoint: [...this.entryPoint],
      phase: this.phase,
      elapsedSec: this.elapsedSec,
      campBuildProgressSec: this.campBuildProgressSec,
      campBuildRequiredSec: this.campBuildRequiredSec,
      pathStart: this.pathStart,
      selectedSite: this.selectedSite ? structuredClone(this.selectedSite) : null,
      previewSite: this.previewSite ? structuredClone(this.previewSite) : null,
      campMaterialsConsumed: this.campMaterialsConsumed,
      stagingTransferredToStores: this.stagingTransferredToStores,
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
      established: Boolean(raw.established),
    });
    ctrl.journey = raw.journey ? { ...raw.journey } : null;
    ctrl.phase = raw.phase || (ctrl.established ? "camp_complete" : "convoy_arriving");
    ctrl.elapsedSec = Number(raw.elapsedSec) || 0;
    ctrl.campBuildProgressSec = Number(raw.campBuildProgressSec) || 0;
    ctrl.campBuildRequiredSec = Number(raw.campBuildRequiredSec) || getProvisional("opening.camp_build_seconds");
    ctrl.pathStart = raw.pathStart;
    ctrl.selectedSite = raw.selectedSite ? structuredClone(raw.selectedSite) : null;
    ctrl.previewSite = raw.previewSite ? structuredClone(raw.previewSite) : null;
    ctrl.campMaterialsConsumed = Boolean(raw.campMaterialsConsumed);
    ctrl.stagingTransferredToStores = Boolean(raw.stagingTransferredToStores);
    ctrl.refugees = structuredClone(raw.refugees || []).map((r, i) => ({
      ...r,
      name: r.name || defaultSettlerName(i),
      origin: r.origin || "refugee_convoy",
      assignment: r.assignment || (r.routine ? `camp_routine:${r.routine}` : "camp_settler"),
    }));
    ctrl.wagons = structuredClone(raw.wagons || []);
    return ctrl;
  }
}
