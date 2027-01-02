/* Section 3 — Opening: Refugee Arrival & Camp Founding Engine.
   Implements:
   - Mixed-peoples refugee convoy arrival on physical wagons (never zooming into
     people already standing at a camp with supplies on the ground).
   - Starting population = exact capacity of 3 starting houses without expansions (9).
   - Named founding settlers with explicit origin ("refugee_convoy") and live assignment.
   - Hybrid founding: a fresh town opens on an empty valley (site_selection) and the
     player chooses the clearing first, constrained to validated ones, with a
     suggested default, footprint + staging area + wagon bays preview, and rough
     advantages (Joseph, 31 Dec 2026 20:37: "it has you select where you want your camp
     to be, and then ... the animation of the people walking in").
   - On confirm (wagons_pathing): nine people walk in beside three wagons, out of the
     woods and all the way to that clearing, in one move (camp-walkin.js).
   - unloading_and_building: they carry every unit of their cargo to the stockpile and
     set the camp up by hand. Who does what and when is one plan (camp-raising.js);
     every take and every set-down of it is booked here in the OriginLedger.
   - Living camp idle behavior: idle refugees perform visible non-producing camp
     routines rather than standing as frozen statues.
   - Strict post-camp sequence: found_camp -> place_lumber_camp -> place_sawmill
     -> build_three_houses (no lumber camp before camp completion). */

import { getProvisional, PROVISIONAL_STATUS } from "./provisional-config.js";
import { OriginLedger } from "./origin-ledger.js";
import { PARK, ROW, DEPOT, raisingPlan } from "./camp-raising.js";
import { trek, wagonAt, findTrack } from "./camp-walkin.js";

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
        if (Math.abs(dx) <= 2 && dy >= -2 && dy <= 4) {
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
    ...campGround(cx, cy),
  };
}
/* where the stockpile lies and the wagons stop, round the middle of a camp (camp-raising.js has the plan of it) */
export const campGround = (cx, cy) => ({
  stagingArea: { id: "temp_staging", x0: cx + .5 + ROW.x0, y0: cy + .5 + ROW.y - .32, w: ROW.x1 - ROW.x0, h: .64 },
  wagonBays: PARK.map((p, i) => ({ id: `bay_${i}`, x: cx + .5 + p.x, y: cy + .5 + p.y, yaw: p.yaw })),
});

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

function defaultSettlerName(i) {
  return FOUNDING_SETTLER_NAMES[i] || `Settler ${i + 1}`;
}

export const wagonDismantleYield=(w)=>{const base=getProvisional("opening.wagon_dismantle_yield"),scale=Math.max(.2,Math.min(1,(w?.capacity||432)/432));return Object.fromEntries(Object.entries(base).map(([k,v])=>[k,Math.max(1,Math.round(v*scale))]));};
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
      ? { ...getProvisional("opening.journey"), order: 3, unloadTime: 0 } : null;

    /* Phase sequence: site_selection -> wagons_pathing -> unloading_and_building -> camp_complete.
       (convoy_arriving was the first until 31 Dec 2026: they came before he had chosen. A save from then goes on as site_selection.) */
    this.phase = this.established ? "camp_complete" : "site_selection";
    this.elapsedSec = 0;
    this.campBuildProgressSec = this.established ? getProvisional("opening.camp_build_seconds") : 0;
    this.campBuildRequiredSec = this.journey ? this.plan.T - this.plan.first : getProvisional("opening.camp_build_seconds");
    this.selectedSite = null;
    this.previewSite = null;
    this.campMaterialsConsumed = this.established;
    this.stagingTransferredToStores = this.established;
    this.spareWagonsChoice = this.established ? "kept" : null;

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
    const shared = this.journey ? this.journey.loads : null;
    for (let i = 0; i < wagonCount; i++) {
      const templates = getProvisional("opening.wagon_templates");
      const tpl = templates[i % templates.length];
      const wagonId = `wagon_${i + 1}`;
      const manifest = this.established ? {} : { ...(shared?.[i] || tpl.manifest) };
      const WAGON_ROLES = [
        { role: "caravan_cart", use: "Saved for town caravan and heavy hauling", dismantlable: false },
        { role: "camp_store_wagon", use: "Parked dry-goods shelter wagon (dismantlable)", dismantlable: true },
        { role: "salvage_wagon", use: "Parked haulage tumbril (dismantlable)", dismantlable: true },
      ];
      const meta = WAGON_ROLES[i] || WAGON_ROLES[2];
      this.wagons.push({
        id: wagonId,
        kind: tpl.kind,
        label: tpl.label,
        role: meta.role,
        use: meta.use,
        dismantlable: meta.dismantlable,
        salvagedYield: null,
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

  /* The minute after the wagons have stopped, worked out from what they brought, and the walk before it. Neither is saved: both follow from what is */
  /* How fast it goes. They walk in as people and horses walk (Joseph, 31 Dec: "they literally raced in"); once they are there and there is something to do everywhere, a third faster, so that it doesn't drag */
  get pace() { return this.phase === "unloading_and_building" ? 1.35 : 1; }
  get plan() {
    const J = this.journey; if (!J) return null;
    J.loads ||= getProvisional("opening.wagon_templates").slice(0, 3).map((q) => ({ ...q.manifest }));
    return (this._plan ||= raisingPlan(J.loads));
  }
  get walk() {
    const J = this.journey, s = this.selectedSite; if (!J || !s) return null;
    const at = [s.x + .5, s.y + .5]; s.track ||= findTrack(this.world, at) || findTrack(null, at); /* (a town from before tonight has none yet) */
    return (this._walk ||= trek(s.track, at, { speed: J.speed }));
  }

  campCenter() {
    if (this.selectedSite) {
      return [this.selectedSite.x + 0.5, this.selectedSite.y + 0.5];
    }
    return [2504.6, 2502.6];
  }

  depot() {
    const area = this.selectedSite?.stagingArea;
    if (!this.journey || !area) return null; const [x, y] = this.campCenter(); return [x + DEPOT[0], y + DEPOT[1]];
  }

  // The route and the clearing must both be usable. No teleporting across rivers.
  checkSite(cx, cy) {
    const site = evaluateCampSite(this.world, Math.round(cx), Math.round(cy));
    if (!site.valid || !this.journey) return site;
    const trees = this.world?.trees?.(site.x+.5,site.y+.5,9) || [];
    /* fort239: brush does not stop a camp — only a real tree standing in
       the footprint does. A lone shrub in the clearing made it unusable. */
    if (trees.some(t => t.k !== "shrub" && (t.g ?? 1) * (t.s || 0) > 1.2 && t.y-site.y>-2.6 && t.y-site.y<4.5 && Math.abs(t.x-site.x-.5)<2.6)) {
      site.valid=false;
      site.reasons.push("Trees stand in the camp.");
      return site;
    }
    const fellable = trees.filter(t => t.k !== "shrub" && (t.g ?? 1) * (t.s || 0) > 1.7); if (fellable.length >= 6) site.advantages.push("Timber nearby"); /* fort238: one shrub 9 tiles off is not timber nearby */
    /* The way in, as they will walk it: dry, not steep, nothing built on it, and between the trees (camp-walkin.js) */
    site.track = findTrack(this.world, [site.x+.5, site.y+.5]);
    if (!site.track) { site.valid = false; site.reasons.push("The wagons need a clear path."); }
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

  /* A town from before 31 Dec 2026 whose people had come and were waiting: he chooses first now, and they set off when he has */
  arriveAtClearingEdge() {
    if (this.phase !== "convoy_arriving") return false;
    this.phase = "site_selection";
    return this.survey();
  }
  /* The valley is looked over for him: a good clearing not far from where the lane comes out of the woods */
  survey() {
    if (this.phase !== "site_selection" || this.previewSite) return false;
    const center = [Math.round(this.entryPoint[0] + 12), Math.round(this.entryPoint[1])], options = suggestDefaultCampSite(this.world, center);
    this.previewSite = [options.suggested, ...options.alternatives].map(s => this.checkSite(s.x, s.y)).find(s => s.valid) || null;
    /* fort239: never open on a red footprint with nowhere to go. If the
       shortlist all fail the tree/track check, scan outward ring by ring
       until a clearing that can actually be founded is marked. */
    if (!this.previewSite) {
      const offsets = [];
      for (let dy = -18; dy <= 18; dy += 2) for (let dx = -18; dx <= 18; dx += 2) offsets.push([dx, dy]);
      offsets.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
      for (const [dx, dy] of offsets) {
        const site = this.checkSite(center[0] + dx, center[1] + dy);
        if (site.valid) { this.previewSite = site; break; }
      }
      this.previewSite ||= this.checkSite(...center);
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
    this._walk = null;
    if (this.journey) this.journey.unloadTime = 0;
    this.phase = "wagons_pathing";
    for (let i = 0; i < this.wagons.length; i++) {
      const bay = evaluation.wagonBays[i % evaluation.wagonBays.length];
      const w = this.wagons[i];
      w.targetBay = { ...bay };
      w.heading = bay.yaw;
      this.wagons[i].state = "pathing_to_site";
      if (this.journey) { const q = wagonAt(this.walk, i, 0); w.pos = [q.x, q.y]; }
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
        reason: "Finish building the Lumber Camp before placing the Sawmill.",
      };
    }
    if (type === "house" && ((existingHas.lumber || 0) < 1 || (existingHas.sawmill || 0) < 1)) {
      return {
        allowed: false,
        reason: "Finish building the Lumber Camp and Sawmill before building the three starting houses.",
      };
    }
    return { allowed: true };
  }

  /* Transfer any remaining unloaded supplies in temp_staging into Realm stores once camp is complete */
  transferStagingToStores(realm, storeGoodsFn) {
    if (this.stagingTransferredToStores || this.phase !== "camp_complete") return {};
    const moved = {};
    const stagingKey = { kind: "yard", id: "temp_staging" };
    const commodities = ["logs", "wood", "stone", "food", "eggs", "beans", "fruit", "honey", "meat", "cheese", "smoked", "clothes", "cloth", "tools", "iron", "gold", "planks", "beams", "firewood", "leaf"];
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

    if (this.phase === "convoy_arriving") this.arriveAtClearingEdge();
    if (this.phase === "site_selection") { if (this.world) this.survey(); return; }
    if (this.journey) { this.live(); return; }

    /* A founding without the play (simulations and the old tests): the same order, without anybody to watch it */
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
      for (let wi = 0; wi < this.wagons.length; wi++) {
        const w = this.wagons[wi];
        let wagonLeft = 0;
        let wagonTotal = 0;
        for (const [commodity, qty] of Object.entries(w.manifest)) {
          wagonTotal += qty;
          if (qty > 0) {
            const batch = Math.min(qty, Math.max(1, Math.ceil(qty * Math.min(1, dt / 5))));
            w.manifest[commodity] = qty - batch;
            const carrier = this.refugees[wi % this.refugees.length]?.id || "refugee_01";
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

      if (!anyRemainingOnWagons && this.campMaterialsConsumed && this.campBuildProgressSec >= this.campBuildRequiredSec) this.settle();
    }
  }
  /* everything stands, and they sit down */
  /* every remaining unit on the wagons goes into the stockpile in the ledger, so nothing is stranded invisible */
  emptyWagonsToYard() {
    const yard = { kind: "yard", id: "temp_staging" };
    this.wagons.forEach((w, i) => {
      for (const [g, qty] of Object.entries(w.manifest || {})) {
        if (!(qty > 0)) continue;
        const n = Math.min(qty, this.ledger.locationQty({ kind: "cart", id: w.id }, g));
        if (n > 0) this.ledger.recordTransfer({ commodity: g, qty: n, fromLocation: { kind: "cart", id: w.id }, toLocation: yard, carrierId: this.refugees[i]?.id, tick: Math.round(this.elapsedSec) });
        w.manifest[g] = qty - n;
      }
      if (!Object.values(w.manifest || {}).some((q) => q > 0)) { w.state = "parked_empty"; w.unloadProgress = 1; const bay = this.selectedSite?.wagonBays?.[i]; if (bay) w.pos = [bay.x, bay.y]; }
    });
  }
  /* Secondary wagons (wagon_2, wagon_3) can be visibly dismantled into camp material with explicit OriginLedger provenance; wagon_1 always persists as the caravan cart. */
  keepSpareWagons() {
    this.spareWagonsChoice = "kept";
    return { ok: true, choice: this.spareWagonsChoice };
  }
  hasSpareWagonsOffer() {
    if (this.established || this.phase !== "camp_complete" || this.spareWagonsChoice) return false;
    return this.wagons.some((w) => w.dismantlable && w.state !== "dismantled" && !Object.values(w.manifest || {}).some((q) => q > 0));
  }
  dismantleWagon(wagonId) {
    if (this.phase !== "camp_complete") return { ok: false, reason: "Finish founding the camp before dismantling a wagon." };
    const w = this.wagons.find((q) => q.id === wagonId);
    if (!w) return { ok: false, reason: `Unknown wagon "${wagonId}".` };
    if (!w.dismantlable) return { ok: false, reason: `${w.label} is reserved as the town caravan cart and cannot be dismantled.` };
    if (w.state === "dismantled") return { ok: false, reason: `${w.label} is already dismantled.` };
    if (Object.values(w.manifest || {}).some((q) => q > 0)) return { ok: false, reason: `Unload ${w.label} before dismantling it.` };
    const yields=wagonDismantleYield(w);
    for (const [commodity, qty] of Object.entries(yields)) {
      if (qty > 0) {
        this.ledger.recordCreation({
          commodity,
          qty,
          originType: "wagon_dismantle",
          originRef: { wagonId: w.id },
          location: { kind: "yard", id: "temp_staging" },
          tick: Math.round(this.elapsedSec),
        });
      }
    }
    w.state = "dismantled";
    w.role = "dismantled_for_camp";
    w.use = "Dismantled into camp timber and iron";
    w.salvagedYield = yields;
    if (!this.wagons.some((q) => q.dismantlable && q.state !== "dismantled")) this.spareWagonsChoice = "dismantled";
    return { ok: true, wagonId: w.id, yields, spareWagonsChoice: this.spareWagonsChoice };
  }
  settle() {
    if (this.wagons.some((w) => Object.values(w.manifest || {}).some((q) => q > 0))) return;
    this.phase = "camp_complete";
    this.campBuildProgressSec = this.campBuildRequiredSec;
    for (let i = 0; i < this.refugees.length; i++) {
      this.refugees[i].state = "camp_idle";
      this.refugees[i].routine = LIVING_CAMP_ROUTINES[i % LIVING_CAMP_ROUTINES.length];
      this.refugees[i].assignment = `camp_routine:${this.refugees[i].routine}`;
      this.refugees[i].routineTimerSec = 6;
    }
  }

  /* The walk in and the minute after it. Both are read off one clock, elapsedSec: a long step and many short ones come to the same, and so does a town that was closed in the middle */
  live() {
    const t = this.elapsedSec - this.pathStart, K = this.walk;
    if (this.phase === "wagons_pathing") {
      for (const [i, w] of this.wagons.entries()) { const q = wagonAt(K, i, t); w.pos = [q.x, q.y]; w.state = t < K.T[i] ? "pathing_to_site" : "unloading"; }
      if (t < K.total) return;
      this.phase = "unloading_and_building";
      for (const [i, r] of this.refugees.entries()) { r.state = "unloading_and_building"; r.assignment = i < 4 ? "unloading_staging" : "camp_builder"; }
    }
    if (this.phase !== "unloading_and_building") return;
    const P = this.plan; this.journey.unloadTime = t - K.total; this.book(P, this.journey.unloadTime);
    this.campBuildProgressSec = Math.max(0, Math.min(this.campBuildRequiredSec, this.journey.unloadTime - P.first));
    if (this.journey.unloadTime >= P.T) this.settle();
  }
  /* For whoever has seen it: on to where they have drawn up, or to where the fire is lit. The same steps are taken, only at once */
  hurry() { if (!this.journey || !this.walk || this.pathStart === undefined) return false; const t = this.elapsedSec - this.pathStart, K = this.walk, to = this.phase === "wagons_pathing" ? K.total : this.phase === "unloading_and_building" ? K.total + this.plan.T - 3.5 : 0; if (to <= t) return false; this.step(to - t); return true; }
  /* Every piece that has been taken or set down by now goes into the ledger, once: off the wagon into his hands, out of them onto the stack, and into what is built of it */
  book(P, until) {
    const J = this.journey, yard = { kind: "yard", id: "temp_staging" }; J.booked ??= 0;
    for (; J.booked < P.events.length && P.events[J.booked].t <= until + 1e-9; J.booked++) {
      const e = P.events[J.booked], id = this.refugees[e.by % this.refugees.length]?.id || "refugee_01", hands = { kind: "carrier", id }, q = { commodity: e.g, qty: Math.abs(e.n), tick: Math.round(this.pathStart + this.walk.total + e.t) };
      if (e.what === "use") { this.ledger.recordConsumption({ ...q, fromLocation: hands, sink: "construction", sinkRef: { buildingId: "camp_main" } }); continue; }
      const w = this.wagons[e.at], from = e.what === "take" ? { kind: "cart", id: w.id } : e.what === "draw" ? yard : hands;
      this.ledger.recordTransfer({ ...q, fromLocation: from, toLocation: e.what === "put" ? yard : hands, carrierId: id });
      if (e.what === "take") { w.manifest[e.g] -= q.qty; const l = P.loads[e.at], sum = (o) => Object.values(o).reduce((a, b) => a + b, 0); w.unloadProgress = 1 - sum(w.manifest) / Math.max(1, sum(l)); if (w.unloadProgress >= 1) w.state = "parked_empty"; }
    }
    this.campMaterialsConsumed = !P.events.slice(J.booked).some((e) => e.what === "use");
  }

  summary() {
    const remainingOnWagons = {};
    for (const w of this.wagons) {
      for (const [c, q] of Object.entries(w.manifest)) {
        if (q > 0) remainingOnWagons[c] = (remainingOnWagons[c] || 0) + q;
      }
    }
    const stagingTotals = {};
    for (const c of ["logs", "stone", "food", "eggs", "beans", "fruit", "honey", "meat", "cheese", "smoked", "clothes", "cloth", "tools", "wood", "iron", "gold", "planks", "beams", "firewood", "leaf"]) {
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
        role: w.role || "parked_wagon",
        use: w.use || "Parked at camp",
        dismantlable: Boolean(w.dismantlable),
        salvagedYield: w.salvagedYield ? { ...w.salvagedYield } : null,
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
      spareWagonsChoice: this.spareWagonsChoice,
      campCenter: this.campCenter(),
    };
  }

  toJSON() {
    return {
      schemaVersion: this.schemaVersion,
      journey: this.journey && structuredClone(this.journey),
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
      spareWagonsChoice: this.spareWagonsChoice,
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
    ctrl.journey = raw.journey ? { ...getProvisional("opening.journey"), ...structuredClone(raw.journey) } : null;
    ctrl._plan = null;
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
    ctrl.wagons = structuredClone(raw.wagons || []).map((w, i) => ({
      role: i === 0 ? "caravan_cart" : i === 1 ? "camp_store_wagon" : "salvage_wagon",
      use: i === 0 ? "Saved for town caravan and heavy hauling" : i === 1 ? "Parked dry-goods shelter wagon (dismantlable)" : "Parked haulage tumbril (dismantlable)",
      dismantlable: i > 0,
      salvagedYield: null,
      ...w,
    }));
    const anyLeft = ctrl.wagons.some((w) => w.dismantlable && w.state !== "dismantled");
    ctrl.spareWagonsChoice = raw.spareWagonsChoice === "kept" || raw.spareWagonsChoice === "dismantled"
      ? raw.spareWagonsChoice
      : (ctrl.established ? "kept" : (!anyLeft && ctrl.wagons.some((w) => w.dismantlable) ? "dismantled" : null));
    if (ctrl.phase === "convoy_arriving") ctrl.phase = "site_selection";
    if (ctrl.journey && ctrl.journey.order === 2) ctrl.regroup(); else if (ctrl.journey && ctrl.journey.order !== 3) ctrl.reorder();
    return ctrl;
  }

  /* A founding of 31 Dec 2026 to 1 Jan 2027: the ground of the camp is laid out anew since then, and the order in which it is unloaded. A camp that stands is moved to its new places; people who are still on their way just come on; and where they were in the
     middle of unloading, it is done: everything they brought lies on the stockpile, and what the camp costs is taken once */
  regroup() {
    const J = this.journey, s = this.selectedSite, yard = { kind: "yard", id: "temp_staging" }; J.order = 3; if (s) Object.assign(s, campGround(s.x, s.y)); this.wagons.forEach((w, i) => { const q = s?.wagonBays[i]; if (q && this.phase === "camp_complete") w.pos = [q.x, q.y]; if (q && w.targetBay) w.targetBay = { ...q }; });
    this.campBuildRequiredSec = this.plan.T - this.plan.first; if (this.phase !== "unloading_and_building") return; this.square();
    this.campMaterialsConsumed = true; J.unloadTime = this.plan.T; J.booked = this.plan.events.length; this.settle();
  }

  /* The unloading is over: whatever the book still has on a wagon or in somebody's hands lies on the stockpile, and what the camp is built of has been taken from there, once. Where it all went its way this changes nothing. The town does it again when the camp is
     handed over (realm.js, camped): it keeps a book of its own, and that is the one that counts */
  square() {
    const yard = { kind: "yard", id: "temp_staging" }, tick = Math.round(this.elapsedSec), L = this.ledger;
    for (const key of Object.keys(L.locations || {})) { const [kind, id] = key.split(":"); if (!(kind === "carrier" ? this.refugees : kind === "cart" ? this.wagons : []).some((q) => q.id === id)) continue; for (const commodity of Object.keys(L.locations[key])) { const qty = L.locationQty({ kind, id }, commodity); if (qty > 0) L.recordTransfer({ commodity, qty, fromLocation: { kind, id }, toLocation: yard, carrierId: kind === "carrier" ? id : this.refugees[0]?.id, tick }); } }
    this.emptyWagonsToYard(); for (const [g, need] of Object.entries(getProvisional("opening.camp_build_cost"))) { const qty = Math.min(need - (L.consumed?.[g] || 0), L.locationQty(yard, g)); if (qty > 0) L.recordConsumption({ commodity: g, qty, fromLocation: yard, sink: "construction", sinkRef: { buildingId: "camp_main" }, tick }); }
    for (const w of this.wagons) for (const g of Object.keys(w.manifest || {})) w.manifest[g] = 0;
  }

  /* A founding that was begun before 31 Dec 2026. Nothing of it is lost: what has been chosen stays chosen, and whoever was under way or unloading sets off once more with everything on the wagons */
  reorder() {
    const J = this.journey, yard = { kind: "yard", id: "temp_staging" }, s = this.selectedSite, templates = getProvisional("opening.wagon_templates"); J.order = 3; J.unloadTime = 0; J.booked = 0; delete J.approach; delete J.distance; delete J.unload;
    Object.assign(J, { speed: getProvisional("opening.journey").speed }); if (s) Object.assign(s, campGround(s.x, s.y)); this.previewSite = null;
    if (this.phase === "camp_complete") { this.emptyWagonsToYard(); this.wagons.forEach((w, i) => { const q = s?.wagonBays[i]; if (q) w.pos = [q.x, q.y]; }); return; }
    if (this.phase === "unloading_and_building" && this.campMaterialsConsumed) { /* camp cost already consumed from the stockpile: what is still on the wagons joins it there, never stranded, and the cost is not taken twice */ this.emptyWagonsToYard(); J.unloadTime = this.plan.T; J.booked = this.plan.events.length; this.settle(); return; }
    for (const [i, w] of this.wagons.entries()) { delete w.drops; w.unloadProgress = 0; for (const [commodity, all] of Object.entries(templates[i]?.manifest || {})) { const back = Math.min(all - (w.manifest[commodity] || 0), this.ledger.locationQty(yard, commodity)); if (back > 0) { this.ledger.recordTransfer({ commodity, qty: back, fromLocation: yard, toLocation: { kind: "cart", id: w.id }, carrierId: this.refugees[i]?.id, tick: Math.round(this.elapsedSec) }); w.manifest[commodity] = (w.manifest[commodity] || 0) + back; } } }
    J.loads = this.wagons.map((w) => ({ ...w.manifest })); this._plan = null; this.campBuildRequiredSec = this.plan.T - this.plan.first; this.campBuildProgressSec = 0; if (this.phase !== "site_selection") { this.phase = "wagons_pathing"; this.pathStart = this.elapsedSec; }
  }
}
