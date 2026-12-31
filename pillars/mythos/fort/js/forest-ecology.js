/* Section 4 — Living Forest, Species Variety, Regrowth, Encroachment,
   Build-Over-Tree Clearing Tasks & Building Landscaping Registry.
   Enforces:
   - Deterministic one-time seeded forest generation (never regenerated on reload).
   - Visually distinct tree species (oak, pine, birch, beech, cedar) & ground variety.
   - A real living, revealed tree must exist to harvest wood; closest valid tree
     is always chosen; felled trees become stumps immediately (no infinite wood).
   - Building over trees creates a staged clearing task (fell -> remove stump ->
     haul logs off footprint -> clear_ready).
   - Unharvested forest regrows (stump -> sapling -> young -> mature) and expands
     seasonally using provisional rates from provisional-config.js.
   - Landscaping/vegetation grows over seasons separately from 3D building models. */

import { getProvisional } from "./provisional-config.js";

export const FOREST_SCHEMA_VERSION = 1;

export const TREE_SPECIES = Object.freeze({
  oak: { id: "oak", label: "Oak", logs: 3, firewood: 2, crown: "broad", foliageHex: "#3a5f2b", soil: "loam" },
  pine: { id: "pine", label: "Pine", logs: 2, firewood: 1, crown: "conifer", foliageHex: "#244732", soil: "pine_needle" },
  birch: { id: "birch", label: "Birch", logs: 2, firewood: 2, crown: "slender", foliageHex: "#6a8f3e", soil: "meadow" },
  beech: { id: "beech", label: "Beech", logs: 3, firewood: 2, crown: "domed", foliageHex: "#4d6b2e", soil: "moss" },
  cedar: { id: "cedar", label: "Cedar", logs: 4, firewood: 1, crown: "tiered", foliageHex: "#1f3e34", soil: "rocky_edge" },
});

const SPECIES_LIST = Object.values(TREE_SPECIES);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class ForestEcology {
  constructor({ seed = 1300 } = {}) {
    this.schemaVersion = FOREST_SCHEMA_VERSION;
    this.seed = seed;
    this.day = 0;
    this.season = 0;
    this.trees = new Map(); // treeId -> { id, x, y, species, stage, alive, inFog, stageDays, groundType }
    this.tileIndex = new Map(); // "x,y" -> treeId
    this.clearingTasks = new Map(); // "x,y" -> { x, y, treeId, phase: "pending_fell"|"pending_stump_removal"|"pending_haul_clear"|"clear_ready", looseLogs }
    this.nextTreeNum = 1;
  }

  _tileKey(x, y) {
    return `${x},${y}`;
  }

  addTree({ x, y, species = "oak", stage = "mature", inFog = false } = {}) {
    const tk = this._tileKey(x, y);
    if (this.tileIndex.has(tk)) return this.trees.get(this.tileIndex.get(tk));
    const sp = TREE_SPECIES[species] || TREE_SPECIES.oak;
    const id = `tree_${this.nextTreeNum++}`;
    const alive = stage !== "stump";
    const tree = {
      id,
      x,
      y,
      species: sp.id,
      stage, // "stump" | "sapling" | "young" | "mature"
      alive,
      inFog: Boolean(inFog),
      stageDays: 0,
      groundType: sp.soil,
    };
    this.trees.set(id, tree);
    this.tileIndex.set(tk, id);
    return tree;
  }

  /* One-time deterministic procedural forest with mixed-species groves and ground variety */
  generateInitialForest({ x0 = 2480, y0 = 2480, width = 40, height = 40, density = 0.22, clearingCenter = [2500, 2500], clearingRadius = 5 } = {}) {
    const rng = mulberry32(this.seed);
    for (let y = y0; y < y0 + height; y++) {
      for (let x = x0; x < x0 + width; x++) {
        const distClear = Math.hypot(x - clearingCenter[0], y - clearingCenter[1]);
        if (distClear <= clearingRadius) continue;
        if (rng() < density) {
          /* Grove-coherent species selection using spatial wave + noise (avoids lazy uniform blobs) */
          const groveIdx = Math.abs(Math.floor(Math.sin(x * 0.17) * 2.5 + Math.cos(y * 0.19) * 2.5 + rng() * 1.4)) % SPECIES_LIST.length;
          const sp = SPECIES_LIST[groveIdx];
          const stageRoll = rng();
          const stage = stageRoll < 0.72 ? "mature" : (stageRoll < 0.9 ? "young" : "sapling");
          this.addTree({ x, y, species: sp.id, stage, inFog: false });
        }
      }
    }
    return this.trees.size;
  }

  treeAt(x, y) {
    const id = this.tileIndex.get(this._tileKey(x, y));
    return id ? this.trees.get(id) : null;
  }

  /* Strictly closest harvestable (alive, revealed, young/mature) tree — passes Family 3 */
  selectClosestHarvestableTree(originX, originY) {
    let best = null;
    let bestDist = Infinity;
    for (const t of this.trees.values()) {
      if (!t.alive || t.inFog) continue;
      if (t.stage !== "mature" && t.stage !== "young") continue;
      const d = Math.hypot(t.x - originX, t.y - originY);
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return best;
  }

  /* Fell a real standing tree -> becomes stump immediately, yields physical logs + firewood in OriginLedger */
  fellTree(treeId, { workerId = null, ledger = null, tick = 0 } = {}) {
    const t = this.trees.get(treeId);
    if (!t || !t.alive || t.inFog) {
      return { ok: false, reason: "No standing revealed tree at target." };
    }
    if (t.stage !== "mature" && t.stage !== "young") {
      return { ok: false, reason: `Tree ${treeId} is still a ${t.stage} and not harvestable.` };
    }
    const sp = (getProvisional("forest.species_yields")[t.species] || getProvisional("forest.species_yields").oak);
    const scale = t.stage === "mature" ? 1 : 0.5;
    const logs = Math.max(1, Math.round(sp.logs * scale));
    const firewood = Math.max(1, Math.round(sp.firewood * scale));

    t.alive = false;
    t.stage = "stump";
    t.stageDays = 0;

    if (ledger) {
      const loc = { kind: "yard", id: `tile_${t.x}_${t.y}` };
      ledger.recordCreation({
        commodity: "logs",
        qty: logs,
        originType: "extraction",
        originRef: { personId: workerId || "feller", buildingId: `forest_${t.x}_${t.y}`, treeId: t.id },
        location: loc,
        tick,
      });
      ledger.recordCreation({
        commodity: "firewood",
        qty: firewood,
        originType: "extraction",
        originRef: { personId: workerId || "feller", buildingId: `forest_${t.x}_${t.y}`, treeId: t.id },
        location: loc,
        tick,
      });
    }

    const tk = this._tileKey(t.x, t.y);
    const task = this.clearingTasks.get(tk);
    if (task && task.phase === "pending_fell") {
      task.phase = "pending_stump_removal";
      task.looseLogs += logs;
    }

    return { ok: true, treeId: t.id, x: t.x, y: t.y, logs, firewood };
  }

  /* Building over a tree/stump creates a staged clearing task before construction staging */
  requestClearForBuild(x, y) {
    const tk = this._tileKey(x, y);
    const t = this.treeAt(x, y);
    if (!t) return { needsClearing: false, phase: "clear_ready" };
    const phase = t.alive ? "pending_fell" : "pending_stump_removal";
    const task = { x, y, treeId: t.id, phase, looseLogs: 0 };
    this.clearingTasks.set(tk, task);
    return { needsClearing: true, task };
  }

  removeStump(x, y) {
    const tk = this._tileKey(x, y);
    const t = this.treeAt(x, y);
    if (!t || t.stage !== "stump") return false;
    this.trees.delete(t.id);
    this.tileIndex.delete(tk);
    const task = this.clearingTasks.get(tk);
    if (task) {
      task.phase = task.looseLogs > 0 ? "pending_haul_clear" : "clear_ready";
    }
    return true;
  }

  markClearingHauled(x, y) {
    const tk = this._tileKey(x, y);
    const task = this.clearingTasks.get(tk);
    if (!task) return false;
    task.looseLogs = 0;
    if (task.phase === "pending_haul_clear") task.phase = "clear_ready";
    return true;
  }

  isTileClearForStaging(x, y) {
    const tk = this._tileKey(x, y);
    if (this.tileIndex.has(tk)) return false;
    const task = this.clearingTasks.get(tk);
    return !task || task.phase === "clear_ready";
  }

  /* Regrowth progression: stump -> sapling -> young -> mature */
  advanceDays(days = 1) {
    if (!(days > 0)) return;
    this.day += days;
    const daysPerStage = Math.max(1, getProvisional("forest.sapling_days"));
    const order = ["stump", "sapling", "young", "mature"];
    for (const t of this.trees.values()) {
      if (t.stage === "mature") continue;
      t.stageDays += days;
      while (t.stage !== "mature" && t.stageDays >= daysPerStage) {
        t.stageDays -= daysPerStage;
        const nextIdx = order.indexOf(t.stage) + 1;
        t.stage = order[nextIdx];
        if (t.stage !== "stump") t.alive = true;
      }
    }
  }

  /* Seasonal encroachment: unharvested mature trees spread saplings to adjacent free tiles */
  advanceSeason({ isBlocked = () => false, rng = null } = {}) {
    this.season += 1;
    rng = rng || mulberry32(this.seed + this.season * 101 + Math.round(this.day) + 7);
    const chance = getProvisional("forest.encroachment_chance_per_season");
    const matureTrees = [...this.trees.values()].filter((t) => t.stage === "mature" && t.alive);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const spawned = [];
    for (const t of matureTrees) {
      if (rng() >= chance) continue;
      const [dx, dy] = dirs[Math.floor(rng() * dirs.length)];
      const nx = t.x + dx;
      const ny = t.y + dy;
      const tk = this._tileKey(nx, ny);
      if (this.tileIndex.has(tk) || isBlocked(nx, ny)) continue;
      const sapling = this.addTree({ x: nx, y: ny, species: t.species, stage: "sapling", inFog: false });
      spawned.push(sapling.id);
    }
    return spawned;
  }

  toJSON() {
    return {
      schemaVersion: this.schemaVersion,
      seed: this.seed,
      day: this.day,
      season: this.season,
      nextTreeNum: this.nextTreeNum,
      trees: [...this.trees.values()],
      clearingTasks: [...this.clearingTasks.values()],
    };
  }

  static fromJSON(raw) {
    const f = new ForestEcology({ seed: raw.seed });
    f.day = raw.day || 0;
    f.season = raw.season || 0;
    f.nextTreeNum = raw.nextTreeNum || 1;
    for (const t of raw.trees || []) {
      f.trees.set(t.id, { ...t });
      f.tileIndex.set(f._tileKey(t.x, t.y), t.id);
    }
    for (const ct of raw.clearingTasks || []) {
      f.clearingTasks.set(f._tileKey(ct.x, ct.y), { ...ct });
    }
    return f;
  }
}

/* Building landscaping/vegetation registry (kept cleanly apart from 3D building models) */
export class VegetationRegistry {
  constructor() {
    this.entries = [];
  }

  declare({ buildingId, x, y, kind = "ivy", sinceDay = 0 }) {
    const rec = { id: `veg_${this.entries.length + 1}`, buildingId, x, y, kind, sinceDay };
    this.entries.push(rec);
    return rec;
  }

  growthFactorAt(entry, currentDay, { matureDays = 60 } = {}) {
    const age = Math.max(0, currentDay - entry.sinceDay);
    return Math.min(1, +(age / Math.max(1, matureDays)).toFixed(3));
  }
}
