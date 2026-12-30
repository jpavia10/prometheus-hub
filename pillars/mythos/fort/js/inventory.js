/* Shared Physical Inventory Contract & Authoritative Accounting Engine (NEON Priority Zero / NEON-FIX-02).
   Neon owns authoritative simulation accounting; Astra consumes allocateStorage(), COMMODITIES, CONTAINERS,
   and packIntoContainers() for physical building interiors, granaries, warehouses, and logistics visualization.
   Invariant: every resource unit exists in exactly one mutually exclusive bucket at any moment:
     stored (spendable in R.res) | reserved (paid for works/loads still in stores) | inTransit (haul/trades carriers)
     | staged (delivered at build sites, unconsumed) | production (workplace goods + trays + active runs) | heaps (ground salvage).
   Over-capacity legacy saves are tracked explicitly in overflow and drain naturally without silent deletion. */

import { ALL, WOOD, GOODS, WARES, WARE } from "./goods.js";
import { HOLDS, ROOM, RES, grown, bulk } from "./realm.js";
import { ASFOOD } from "./trades.js";
import { provisionPlan, divide, sumStock } from "./provisions.js";
import { coreOf } from "./plan.js";

export const CONTRACT_VERSION = "1.1.0";

/* Canonical storage classes governing where commodities physically belong. */
export const STORAGE_CLASSES = Object.freeze({
  yard_bulk: Object.freeze({
    id: "yard_bulk",
    label: "Outdoor Timber & Masonry Yard",
    buildings: Object.freeze(["warehouse", "camp"]),
    sheltered: false,
    description: "Logs, beams, planks, stone, brick, ashlar, ore, coal, and stacked firewood."
  }),
  warehouse_dry: Object.freeze({
    id: "warehouse_dry",
    label: "Sheltered Warehouse Dry Goods",
    buildings: Object.freeze(["warehouse", "keep", "camp"]),
    sheltered: true,
    description: "Iron bars, tools, arms, textiles, leather, pottery, glass, dyes, salt, and imported dry wares."
  }),
  granary_grain: Object.freeze({
    id: "granary_grain",
    label: "Granary Dry Grain & Flour",
    buildings: Object.freeze(["granary", "keep", "camp"]),
    sheltered: true,
    description: "Wheat, rye, oats, barley, and milled flour stored in raised bins and tied sacks."
  }),
  granary_produce: Object.freeze({
    id: "granary_produce",
    label: "Granary Produce, Bread & Dried Goods",
    buildings: Object.freeze(["granary", "keep", "camp"]),
    sheltered: true,
    description: "Fruit, greens, beans, peas, eggs, bread, dried fruit, dates, and legumes in crates and baskets."
  }),
  granary_preserved: Object.freeze({
    id: "granary_preserved",
    label: "Granary Preserved Provisions & Cellar Casks",
    buildings: Object.freeze(["granary", "warehouse", "keep", "camp"]),
    sheltered: true,
    description: "Smoked meat, fish, venison, ham, mutton, cheese, milk, honey, beer, cider, mead, wine, and oils."
  }),
  vault: Object.freeze({
    id: "vault",
    label: "Strongroom & Vault",
    buildings: Object.freeze(["bank", "keep", "townhall", "market", "camp"]),
    sheltered: true,
    description: "Gold coin, silver bullion, jewels, silk, saffron, incense, indigo, and high-value luxury goods."
  })
});

/* Calibrated physical containers for Astra's near-1:1 visual accounting.
   unitsPer matches Fort's FINE=4 count for wood/stone/iron and 1:1 count for food and wares. */
export const CONTAINERS = Object.freeze({
  log_rick:    Object.freeze({ id: "log_rick",    label: "log",         unitsPer: 1,   outdoor: true  }),
  beam_stack:  Object.freeze({ id: "beam_stack",  label: "beam",        unitsPer: 1,   outdoor: true  }),
  plank_stack: Object.freeze({ id: "plank_stack", label: "plank",       unitsPer: 1,   outdoor: true  }),
  stone_block: Object.freeze({ id: "stone_block", label: "block",       unitsPer: 1,   outdoor: true  }),
  brick_stack: Object.freeze({ id: "brick_stack", label: "brick",       unitsPer: 1,   outdoor: true  }),
  ore_bin:     Object.freeze({ id: "ore_bin",     label: "ore heap",    unitsPer: 1,   outdoor: true  }),
  bin:         Object.freeze({ id: "bin",         label: "grain bin",   unitsPer: 60,  outdoor: false }),
  sack:        Object.freeze({ id: "sack",        label: "sack",        unitsPer: 20,  outdoor: false }),
  crate:       Object.freeze({ id: "crate",       label: "crate",       unitsPer: 16,  outdoor: false }),
  barrel:      Object.freeze({ id: "barrel",      label: "barrel",      unitsPer: 24,  outdoor: false }),
  amphora:     Object.freeze({ id: "amphora",     label: "amphora",     unitsPer: 12,  outdoor: false }),
  bale:        Object.freeze({ id: "bale",        label: "bale",        unitsPer: 12,  outdoor: false }),
  rack:        Object.freeze({ id: "rack",        label: "rack",        unitsPer: 10,  outdoor: false }),
  chest:       Object.freeze({ id: "chest",       label: "chest",       unitsPer: 10,  outdoor: false }),
  coffer:      Object.freeze({ id: "coffer",      label: "coffer",      unitsPer: 100, outdoor: false })
});

const OUTDOOR_BULK = new Set(["logs", "beams", "planks", "stone", "brick", "ashlar", "ore", "coal", "firewood"]);
const GRAIN_KINDS = new Set(["wheat", "rye", "oats", "barley", "flour", "grain"]);
const PRODUCE_KINDS = new Set(["fruit", "greens", "beans", "peas", "eggs", "bread"]);
const PRESERVED_KINDS = new Set(["fish", "venison", "ham", "mutton", "smoked", "cheese", "milk", "honey", "beer", "cider", "mead", "wine", "grapes"]);
const VAULT_KINDS = new Set(["gold", "silver", "jewels", "silk", "saffron", "incense", "indigo"]);
const BALE_KINDS = new Set(["wool", "flax", "hemp", "cloth", "clothes", "linen", "hides", "leather", "tops", "leaf"]);
const RACK_KINDS = new Set(["iron", "tools", "arms", "mail", "shoes", "arrows", "bows", "strings", "rope"]);
const CHEST_KINDS = new Set(["medicine", "books", "candles", "bluedye", "reddye", "yellowdye", "salt", "lard", "boots", "saddles"]);

function defaultSpec(id) {
  const isWood = WOOD.includes(id);
  const resource = isWood ? "wood" : (GRAIN_KINDS.has(id) || PRODUCE_KINDS.has(id) || ["fish", "venison", "ham", "mutton", "honey"].includes(id)) ? "food" : id;
  let storageClass = "warehouse_dry";
  let container = "crate";
  let perishable = false;

  if (OUTDOOR_BULK.has(id)) {
    storageClass = "yard_bulk";
    container = id === "logs" ? "log_rick"
      : id === "beams" ? "beam_stack"
      : id === "planks" ? "plank_stack"
      : id === "stone" || id === "ashlar" ? "stone_block"
      : id === "brick" ? "brick_stack"
      : id === "ore" || id === "coal" ? "ore_bin"
      : "log_rick";
  } else if (VAULT_KINDS.has(id)) {
    storageClass = "vault";
    container = id === "gold" || id === "silver" || id === "jewels" ? "coffer" : "chest";
  } else if (GRAIN_KINDS.has(id)) {
    storageClass = "granary_grain";
    container = id === "flour" ? "sack" : "bin";
    perishable = false;
  } else if (PRODUCE_KINDS.has(id) || id === "food") {
    storageClass = "granary_produce";
    container = id === "food" ? "sack" : "crate";
    perishable = id !== "beans" && id !== "peas";
  } else if (PRESERVED_KINDS.has(id)) {
    storageClass = "granary_preserved";
    container = ["fish", "venison", "ham", "mutton", "smoked"].includes(id) ? "rack" : "barrel";
    perishable = id === "milk" || id === "grapes";
  } else if (BALE_KINDS.has(id)) {
    storageClass = "warehouse_dry";
    container = "bale";
  } else if (RACK_KINDS.has(id)) {
    storageClass = "warehouse_dry";
    container = "rack";
  } else if (CHEST_KINDS.has(id)) {
    storageClass = "warehouse_dry";
    container = "chest";
  } else if (id === "barrels") {
    storageClass = "warehouse_dry";
    container = "barrel";
  }

  const c = CONTAINERS[container] || CONTAINERS.crate;
  const outdoor = OUTDOOR_BULK.has(id);
  const parcelForm = outdoor ? c.id
    : GRAIN_KINDS.has(id) ? (id === "flour" ? "sack" : "grain")
    : ["fruit", "greens", "grapes", "eggs", "bread"].includes(id) ? "tray"
    : ["venison", "mutton", "ham", "fish", "smoked"].includes(id) ? "cool"
    : ["honey", "lard", "medicine", "oils"].includes(id) ? "jar"
    : id === "cheese" ? "wheel"
    : ["beer", "cider", "mead", "wine", "milk", "barrels", "water"].includes(id) ? "cask"
    : ["gold", "silver", "jewels"].includes(id) ? "lock"
    : id === "iron" ? "ingots"
    : BALE_KINDS.has(id) || id === "rope" ? "bale"
    : id === "food" || id === "salt" ? "sack"
    : "case";
  const bay = outdoor ? 3
    : (storageClass === "granary_grain" || storageClass === "granary_produce" || storageClass === "granary_preserved") ? 0
    : (storageClass === "vault" || RACK_KINDS.has(id) || id === "iron") ? 1
    : 2;
  const capacityCost = id === "firewood" ? 0.25 : 1;
  return Object.freeze({
    id,
    label: (WARE[id] && WARE[id].call) || id,
    resource,
    storageClass,
    container: c.id,
    parcelForm,
    bay,
    unitsPerContainer: c.unitsPer,
    capacityCost,
    outdoor,
    perishable,
    imported: false,
    active: true
  });
}

/* Schema-only extensibility descriptors for future imported commodities.
   Explicitly inactive (active: false): no trade routes, prices, or availability are invented here. */
export const IMPORT_TEMPLATES = Object.freeze({
  dried_fruit:  Object.freeze({ id: "dried_fruit",  label: "dried fruit",  resource: "food",        storageClass: "granary_produce",   container: "crate",   parcelForm: "tray",  bay: 0, unitsPerContainer: 16,  capacityCost: 1, outdoor: false, perishable: false, imported: true, active: false }),
  dates:        Object.freeze({ id: "dates",        label: "dates",        resource: "food",        storageClass: "granary_produce",   container: "sack",    parcelForm: "sack",  bay: 0, unitsPerContainer: 20,  capacityCost: 1, outdoor: false, perishable: false, imported: true, active: false }),
  legumes:      Object.freeze({ id: "legumes",      label: "legumes",      resource: "food",        storageClass: "granary_produce",   container: "sack",    parcelForm: "grain", bay: 0, unitsPerContainer: 20,  capacityCost: 1, outdoor: false, perishable: false, imported: true, active: false }),
  oils:         Object.freeze({ id: "oils",         label: "oils",         resource: "oils",        storageClass: "granary_preserved", container: "amphora", parcelForm: "jar",   bay: 0, unitsPerContainer: 12,  capacityCost: 1, outdoor: false, perishable: false, imported: true, active: false }),
  spices:       Object.freeze({ id: "spices",       label: "spices",       resource: "spices",      storageClass: "vault",             container: "chest",   parcelForm: "case",  bay: 1, unitsPerContainer: 10,  capacityCost: 1, outdoor: false, perishable: false, imported: true, active: false }),
  textiles:     Object.freeze({ id: "textiles",     label: "textiles",     resource: "textiles",    storageClass: "warehouse_dry",     container: "bale",    parcelForm: "bale",  bay: 2, unitsPerContainer: 12,  capacityCost: 1, outdoor: false, perishable: false, imported: true, active: false }),
  luxury_goods: Object.freeze({ id: "luxury_goods", label: "luxury goods", resource: "luxury_goods", storageClass: "vault",            container: "coffer",  parcelForm: "lock",  bay: 1, unitsPerContainer: 100, capacityCost: 1, outdoor: false, perishable: false, imported: true, active: false })
});

const LARDER_VARIETIES = ["wheat", "rye", "oats", "barley", "bread", "fruit", "greens", "beans", "peas", "fish", "venison", "ham", "mutton", "honey", "eggs"];

const REGISTRY = new Map();
for (const id of [...GOODS, ...WARES, ...LARDER_VARIETIES]) {
  if (!REGISTRY.has(id)) REGISTRY.set(id, defaultSpec(id));
}
for (const [id, spec] of Object.entries(IMPORT_TEMPLATES)) {
  if (!REGISTRY.has(id)) REGISTRY.set(id, spec);
}

export const COMMODITIES = REGISTRY;

export function registerCommodity(id, spec) {
  if (!id || typeof id !== "string") throw new Error("Commodity id must be a non-empty string");
  const base = REGISTRY.get(id) || defaultSpec(id);
  const containerId = spec.container && CONTAINERS[spec.container] ? spec.container : base.container;
  const container = CONTAINERS[containerId];
  const merged = Object.freeze({
    ...base,
    ...spec,
    id,
    container: containerId,
    unitsPerContainer: spec.unitsPerContainer ?? container.unitsPer
  });
  REGISTRY.set(id, merged);
  return merged;
}

export function commoditySpec(id) {
  return REGISTRY.get(id) || defaultSpec(id);
}

/* Pack a scalar commodity quantity into whole + partial physical containers for visual rendering. */
export function packIntoContainers(id, quantity) {
  const qty = Math.max(0, Number(quantity) || 0);
  const spec = commoditySpec(id);
  const per = Math.max(1, spec.unitsPerContainer || 1);
  const full = Math.floor(qty / per);
  const remainder = Math.round((qty - full * per) * 100) / 100;
  const hasPartial = remainder >= 0.01;
  return {
    id,
    container: spec.container,
    storageClass: spec.storageClass,
    unitsPerContainer: per,
    quantity: qty,
    full,
    remainder: hasPartial ? remainder : 0,
    partialFill: hasPartial ? Math.min(1, remainder / per) : 0,
    totalContainers: full + (hasPartial ? 1 : 0)
  };
}

/* ---- Authoritative Building Completion & Capacity Rules ---- */

/* Returns the effective active building record for simulation & storage:
   - null if the building is under initial construction ("up"), being moved ("move"), torn down ("down"),
     or part of an unfinished tile job ("lay", "pull").
   - wk.was if the building is currently upgrading ("grow") — previous level remains active until upgrade completes.
   - b if completed and idle. */
export function effectiveBuilding(R, b) {
  if (!b) return null;
  const wk = R && R.works ? R.works[b.id] : null;
  if (!wk) return b;
  if (wk.k === "grow") return wk.was || null;
  /* A building marked to come down or move still stands and works until
     the crew actually gets to it (Astra census semantics, builders test).
     Every other unfinished job grants nothing. */
  if ((wk.k === "down" || wk.k === "move") && wk.t === 0 && (!wk.hands || wk.eta > 0)) return b;
  return null;
}

export function isBuildingActive(R, b) {
  return effectiveBuilding(R, b) !== null;
}

/* Computes the binding storage capacity granted by one completed building (or effective upgrade-previous state). */
export function buildingCapacity(b) {
  if (!b) return { res: {}, wareCap: 0 };
  const l = b.level || 1;
  const mult = ROOM(l) * grown(bulk(b));
  const res = {};
  const holds = HOLDS[b.type];
  if (holds) {
    for (const r in holds) {
      res[r] = Math.round(holds[r] * mult);
    }
  }
  const wareCap = b.type === "warehouse" ? Math.round(240 * ROOM(l)) : 0;
  return { res, wareCap };
}

/* Returns all active storage buildings of the requested type(s). */
export function storageBuildings(R, types = null, town = R?.w?.town?.() || []) {
  const allowed = types ? new Set(Array.isArray(types) ? types : [types]) : null;
  const out = [];
  for (const b0 of town) {
    const b = effectiveBuilding(R, b0);
    if (!b) continue;
    if (allowed && !allowed.has(b.type)) continue;
    if (!allowed && !HOLDS[b.type]) continue;
    out.push({ live: b0, effective: b, cap: buildingCapacity(b) });
  }
  return out;
}

/* ---- Resource Key Normalization ---- */
export const resourceOf = (g) => (WOOD.includes(g) ? "wood" : ASFOOD[g] ? "food" : g);

/* ---- Binding Capacity & Non-Destructive Inflow Transaction ---- */

/* Adds goods into R.res obeying binding capacity without silent destruction:
   - mode "strict" (default): adds up to R.cap[r] (returns { accepted, overflow }). Never pushes above cap; if already
     over cap from a legacy save, accepted is 0 and existing over-cap stock is untouched.
   - mode "heap": adds up to R.cap[r], and drops any un-storable remainder into a physical salvage heap at (x, y) if haul exists.
   - mode "foodSwap": for food arriving with a variety `kind` at a full granary, accepts up to cap and swaps remainder into larder variety.
   - mode "keep": preserves player-owned goods (e.g. build cancellation or workplace demolition) even if currently over cap;
     recorded explicitly in overflow until drained. */
export function storeGoods(R, goods, opts = {}) {
  const accepted = {};
  const overflow = {};
  if (!R || !R.res || !goods) return { accepted, overflow };
  if (R.free) {
    for (const g in goods) if (goods[g] > 0) accepted[g] = goods[g];
    return { accepted, overflow };
  }
  const mode = opts.mode || "strict";
  const kind = opts.kind || null;
  for (const g in goods) {
    const qty = Number(goods[g]) || 0;
    if (!(qty > 0)) continue;
    const r = resourceOf(g);
    const cap = R.cap && Number.isFinite(R.cap[r]) ? R.cap[r] : Infinity;
    const cur = R.res[r] || 0;
    if (mode === "keep") {
      if (r === "food" && R.pantry) R.pantry();
      if (ASFOOD[g]) {
        R.res.food += qty;
        if (R.larder) R.larder[ASFOOD[g][0]] = (R.larder[ASFOOD[g][0]] || 0) + qty;
      } else {
        R.res[g] = (R.res[g] || 0) + qty;
      }
      if (g === "food" && kind && R.shelve) R.shelve(kind, qty);
      accepted[g] = qty;
      const over = Math.max(0, (R.res[r] || 0) - cap);
      if (over > 0.001) overflow[g] = Math.min(qty, over);
      continue;
    }
    const room = Math.max(0, cap - cur);
    const take = Math.min(qty, room);
    const rem = qty - take;
    if (take > 0) {
      if (r === "food" && R.pantry) R.pantry();
      if (ASFOOD[g]) {
        R.res.food += take;
        if (R.larder) R.larder[ASFOOD[g][0]] = (R.larder[ASFOOD[g][0]] || 0) + take;
      } else {
        R.res[g] = (R.res[g] || 0) + take;
      }
      if (g === "food" && kind && R.shelve) R.shelve(kind, take);
      accepted[g] = take;
    }
    if (rem > 0) {
      if (g === "food" && mode === "foodSwap" && kind && R.swap) {
        R.swap(kind, rem);
      } else if (mode === "heap" && R.haul && Number.isFinite(opts.x) && Number.isFinite(opts.y)) {
        R.haul.heap(opts.x, opts.y, { [g]: rem });
        overflow[g] = rem;
      } else {
        overflow[g] = rem;
      }
    }
  }
  return { accepted, overflow };
}

/* ---- Authoritative Single-Entry Conservation Ledger ---- */

const addTo = (bag, g, n) => {
  if (!(n > 0.0001)) return;
  const k = ASFOOD[g] ? "food" : g;
  bag[k] = (bag[k] || 0) + n;
};

// When a stop is canceled after pickup, its goods stay aboard until the
// last delivery. Only the remaining orders are already covered by saved
// work. Compute the difference per commodity without mutating the route.
export function returnCargo(h) {
  if (!h.load) return null;
  if (h.st==="back" || h.st==="put") return h.load;
  if ((h.st!=="carry" && h.st!=="drop") || !h.drops?.length) return null;
  let extra=null;
  for (const g in h.load) {
    let n=h.load[g];
    for (const d of h.drops) n-=d.load[g] || 0;
    if (n>.0001) (extra ??= {})[g]=n;
  }
  return extra;
}

/* Computes total pending goods headed for storage (workplace outputs + returning carriers + ground heaps)
   so producers stop before overflowing storage. */
export function pendingInflow(R, g) {
  let n = 0;
  const isWood = g === "wood";
  const match = (k) => (isWood ? WOOD.includes(k) || k === "wood" : k === g);
  if (R.yards) {
    for (const y of R.yards.values()) {
      for (const k in y.goods) if (match(k)) n += y.goods[k] || 0;
      if (y.run && y.run.out) {
        for (const k in y.run.out) if (match(k)) n += y.run.out[k] || 0;
      }
    }
  }
  if (R.haul) {
    for (const h of R.haul.hands || []) {
      const cargo=returnCargo(h);
      for (const k in cargo) if (match(k)) n += cargo[k];
    }
    for (const p of R.haul.heaps || []) {
      for (const k in p.goods) if (match(k)) n += p.goods[k] || 0;
    }
  }
  return n;
}

/* Full single-entry audit of every resource unit in the town.
   Every unit appears in exactly ONE of: stored, reserved, inTransit, staged, production, heaps. */
export function inventoryAudit(R) {
  const stored = {};
  const reserved = {};
  const inTransit = {};
  const staged = {};
  const production = {};
  const heaps = {};
  const overflow = {};
  const total = {};

  if (!R || !R.res) {
    return { contractVersion: CONTRACT_VERSION, stored, reserved, inTransit, staged, production, heaps, overflow, total, larder: {} };
  }

  // 1. Stored (spendable in R.res)
  for (const g of ALL) {
    if (R.res[g] > 0.0001) stored[g] = R.res[g];
  }

  // 2. Reserved (paid for works/loads, still physically in stores awaiting pickup)
  //    & 3. Staged (delivered to build sites, not yet consumed into structure)
  if (R.haul && !R.free) {
    const allJobs = [...Object.entries(R.works || {}), ...Object.entries(R.haul.loads || {})];
    for (const [id, w] of allJobs) {
      if (w.need && !w.src) {
        const left = R.haul.left(id, w);
        for (const g in left) addTo(reserved, g, left[g]);
        // Carriers heading to store ("go") or loading at store ("load") have already claimed part of w.need
        // that is still physically in the store until they depart ("carry").
        for (const h of R.haul.hands || []) {
          if (h.st !== "go" && h.st !== "load") continue;
          if (h.drops && h.drops.length) {
            for (const d of h.drops) if (d.id === id) for (const g in d.load) addTo(reserved, g, d.load[g]);
          } else if (h.w === id && h.load) {
            for (const g in h.load) addTo(reserved, g, h.load[g]);
          }
        }
      }
      if (w.need && !w.load) {
        const lies = R.haul.lies(w);
        for (const g in lies) addTo(staged, g, lies[g]);
      }
    }

    // 4. In transit (haul carriers physically carrying goods: "carry", "drop", "back", "put")
    for (const h of R.haul.hands || []) {
      if (!h.load) continue;
      if (h.st === "carry" || h.st === "drop" || h.st === "back" || h.st === "put") {
        for (const g in h.load) addTo(inTransit, g, h.load[g]);
      }
    }

    // 5. Ground salvage heaps
    for (const p of R.haul.heaps || []) {
      for (const g in p.goods) addTo(heaps, g, p.goods[g]);
    }
  }

  // 4b. In transit (workshop ingredient carriers actively holding h.n > 0)
  if (R.trades && !R.free) {
    for (const h of R.trades.hands || []) {
      if (h.n > 0.0001) addTo(inTransit, h.g, h.n);
    }
  }

  // 6. Production (workplace output piles + input trays + active recipe inputs)
  if (R.yards) {
    for (const y of R.yards.values()) {
      for (const g in y.goods) addTo(production, g, y.goods[g]);
      if (y.tray) for (const g in y.tray) addTo(production, g, y.tray[g]);
      if (y.run && y.run.need) for (const g in y.run.need) addTo(production, g, y.run.need[g]);
    }
  }

  // Totals & explicit overflow tracking
  const keys = new Set([
    ...Object.keys(stored),
    ...Object.keys(reserved),
    ...Object.keys(inTransit),
    ...Object.keys(staged),
    ...Object.keys(production),
    ...Object.keys(heaps)
  ]);
  for (const g of keys) {
    total[g] = (stored[g] || 0) + (reserved[g] || 0) + (inTransit[g] || 0) + (staged[g] || 0) + (production[g] || 0) + (heaps[g] || 0);
  }
  if (R.cap) {
    for (const r of RES) {
      const over = (R.res[r] || 0) - (R.cap[r] ?? Infinity);
      if (over > 0.01) overflow[r] = Math.round(over * 100) / 100;
    }
    for (const g of WARES) {
      const over = (R.res[g] || 0) - (R.cap[g] ?? Infinity);
      if (over > 0.01) overflow[g] = Math.round(over * 100) / 100;
    }
  }

  const larder = {};
  if (R.larder) {
    for (const k in R.larder) if (R.larder[k] > 0.01) larder[k] = R.larder[k];
  }

  return {
    contractVersion: CONTRACT_VERSION,
    buckets: { stored, reserved, inTransit, staged, production, heaps },
    stored,
    reserved,
    inTransit,
    staged,
    production,
    heaps,
    overflow,
    total,
    larder
  };
}

/* ---- Deterministic Per-Building Physical Storage Allocation Adapter (for Astra & stockyard.js) ---- */

function partitionInt(totalInt, weights) {
  const sumW = weights.reduce((a, w) => a + w, 0);
  if (totalInt <= 0 || sumW <= 0) return weights.map(() => 0);
  const out = [];
  let prev = 0;
  let assigned = 0;
  for (let i = 0; i < weights.length; i++) {
    const end = prev + weights[i];
    const share = i === weights.length - 1
      ? totalInt - assigned
      : Math.floor(totalInt * end / sumW) - Math.floor(totalInt * prev / sumW);
    out.push(share);
    assigned += share;
    prev = end;
  }
  return out;
}

/* Allocates physically stored goods (kept = stored + reserved) across completed storage buildings,
   camp base storage, and explicit overflow — guaranteeing exact integer conservation:
     sum(buildings[i].goods[g]) + camp.goods[g] + overflow[g] === Math.floor(kept[g])
   for every commodity g. Granaries also receive exact per-variety larder breakdowns and container counts. */
export function allocateStorage(R, {town=R?.w?.town?.() || [], held, pack=true}={}) {
  const kept=held || R?.haul?.kept?.() || {...R?.res};
  const food=provisionPlan(R,kept,town);
  const makeSlot=({live:b,effective,cap})=>{
    const f=b.foot,k=f?.[5] && coreOf(f[5]);
    return {id:b.id,type:b.type,level:effective.level||1,
      x:f?b.x-f[0]+(k?k.i+k.w/2:f[2]/2):b.x,
      z:f?b.y-f[1]+(k?k.j+k.d/2:f[3]/2):b.y,
      up:k?.up||0,yaw:(f?.[4]||0)*Math.PI/2,capacity:cap,goods:{},larder:{},containers:{}};
  };
  const buildings=storageBuildings(R,null,town);
  const slots=buildings.map(makeSlot), index=new Map(slots.map(b=>[b.id,b]));
  const warehouses=buildings.filter(e=>e.live.type==="warehouse").map(e=>index.get(e.live.id));
  const granaries=food.granaries.map(q=>index.get(q.b.id));
  const vaults=slots.filter(s=>s.capacity.res.gold>0);
  const keeps=vaults.filter(s=>s.type==="keep");
  const [x,z]=R?.w?.camp||[0,0];
  const camp={id:"camp",type:"camp",level:1,x,z,goods:{},larder:{},containers:{}};
  const overflow={};
  const whole=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
  const place=(to,key,n)=>{if(n>0)to[key]=(to[key]||0)+n;};
  // Capacity is shared among the timber types. Rounding each species
  // independently can allocate several last beams to the same final slot.
  const allocate=(key,kinds,targets,weight)=>{
    const lots=Object.fromEntries(kinds.map(g=>[g,whole(kept[g])]));
    const n=sumStock(lots);
    if(!n)return;
    const limit=Number.isFinite(R?.cap?.[key])?whole(R.cap[key]):n;
    let left=Math.min(n,limit);
    const sinks=[];
    for(const group of targets){
      if(!left||!group.length)continue;
      const caps=group.map(weight);
      const room=Math.min(left,caps.reduce((a,b)=>a+b,0));
      const shares=partitionInt(room,caps);
      group.forEach((s,i)=>{if(shares[i])sinks.push({count:shares[i],target:s.goods});});
      left-=room;
    }
    sinks.push({count:left,target:camp.goods},{count:n-Math.min(n,limit),target:overflow});
    divide(lots,sinks);
    for(const q of sinks)for(const [g,v] of Object.entries(q.stock))place(q.target,g,v);
  };
  allocate("wood",WOOD,[warehouses,keeps],s=>s.capacity.res.wood||0);
  for(const g of ["stone","iron"])allocate(g,[g],[warehouses,keeps],s=>s.capacity.res[g]||0);
  allocate("gold",["gold"],[vaults],s=>s.capacity.res.gold||0);
  for(const g of WARES){
    if(!(kept[g]>=1))continue;
    const secure=commoditySpec(g).storageClass==="vault"&&vaults.length;
    allocate(g,[g],secure?[vaults]:[warehouses],s=>secure?s.capacity.res.gold:s.capacity.wareCap*(g==="firewood"?4:1));
  }
  // A second, independent division of the varieties used to round some
  // sites past their food quota. Read the same bounded lots as the renderer.
  const provision=(s,q)=>{
    place(s.goods,"food",q.count);
    s.larder={...q.stock};
  };
  food.granaries.forEach((q,i)=>provision(granaries[i],q));
  provision(camp,food.base);
  if(food.keep.count){
    const counts=partitionInt(food.keep.count,keeps.map(k=>k.capacity.res.food));
    const stores=counts.map(count=>({count}));
    divide(food.keep.stock,stores);
    stores.forEach((q,i)=>provision(keeps[i],q));
  }
  place(overflow,"food",food.excess.count);
  // Camp provisions may be sheltered in completed warehouses, but do
  // not increase the food cap. Their location is distinct from ownership.
  const shelter=partitionInt(food.base.count,warehouses.map(s=>s.capacity.res.wood)).map(count=>({count}));
  divide(food.base.stock,shelter);
  warehouses.forEach((s,i)=>{s.shelter=shelter[i].stock;});
  if(pack)for(const slot of [...warehouses,...granaries,...vaults,camp]){
    for(const [g,qty] of Object.entries(slot.goods)){
      if(g!=="food")slot.containers[g]=packIntoContainers(g,qty);
    }
    for(const [kind,qty] of Object.entries(slot.larder)){
      slot.containers[kind]=packIntoContainers(kind,qty);
    }
  }
  return {contractVersion:CONTRACT_VERSION,warehouses,granaries,vaults,camp,overflow,kept,
    food,overflowLarder:food.excess.stock};
}

/* Deterministic per-warehouse/granary/vault manifest for Astra's physical interiors,
   shelving, crates, barrels, sacks, and material stacks (Contract v1.1.0).
   Exposes stored, reserved, incoming, outgoing, overflow, and bay-grouped containers
   without mutating Realm state. */
export function warehouseManifest(R, alloc = allocateStorage(R, {pack:false})) {
  const audit = inventoryAudit(R);
  const allSlots = [...alloc.warehouses, ...alloc.granaries, ...alloc.vaults, alloc.camp];
  const byId = new Map();

  const nearestSlot = (x, y, g) => {
    const spec = commoditySpec(g);
    const pool = spec.storageClass.startsWith("granary_") && alloc.granaries.length
      ? alloc.granaries
      : spec.storageClass === "vault" && alloc.vaults.length
        ? alloc.vaults
        : alloc.warehouses.length ? alloc.warehouses : [alloc.camp];
    let best = pool[0], bd = Infinity;
    for (const sl of pool) {
      const d = Math.hypot((sl.x || 0) - (x || 0), (sl.z || 0) - (y || 0));
      if (d < bd) { bd = d; best = sl; }
    }
    return best || alloc.camp;
  };

  for (const sl of allSlots) {
    byId.set(sl.id, {
      id: sl.id,
      type: sl.type,
      level: sl.level,
      x: sl.x,
      z: sl.z,
      up: sl.up || 0,
      yaw: sl.yaw || 0,
      capacity: sl.capacity || { res: {}, wareCap: 0 },
      stored: { ...sl.goods },
      larder: { ...sl.larder },
      reserved: {},
      incoming: [],
      outgoing: [],
      overflow: {},
      bays: { 0: [], 1: [], 2: [], 3: [] }
    });
  }

  // Attribute reserved goods (paid construction orders & workshop batches still awaiting pickup)
  const reservedBucket = audit.reserved;
  for (const [g, qty] of Object.entries(reservedBucket)) {
    const qInt = Math.floor(qty || 0);
    if (qInt <= 0) continue;
    const holders = allSlots.filter((sl) => (sl.goods[g] || 0) > 0);
    if (holders.length) {
      const shares = partitionInt(qInt, holders.map((sl) => sl.goods[g] || 1));
      for (let i = 0; i < holders.length; i++) {
        if (shares[i] > 0) {
          const rec = byId.get(holders[i].id);
          rec.reserved[g] = (rec.reserved[g] || 0) + shares[i];
        }
      }
    } else {
      const rec = byId.get("camp");
      rec.reserved[g] = (rec.reserved[g] || 0) + qInt;
    }
  }

  // Active carriers retain the exact dispatch depot in from[2], or store
  // for return trips. A cart at the loading board is still reserved.
  // Never infer a different depot from the carrier's current position.
  const hands = R.haul?.hands;
  for (const h of hands || []) {
    if (!h.load) continue;
    const returning = h.st==="back" || h.st==="put";
    if (!returning && h.st!=="carry" && h.st!=="drop") continue;
    const cargo = (id, load, incoming, endpoint) => {
      const rec = byId.get(id === "" ? "camp" : id);
      if (!rec) return; // a non-store endpoint, e.g. moving a building
      for (const [commodity, quantity] of Object.entries(load)) {
        if (!(quantity > 0)) continue;
        const item = {commodity,quantity,carrier:h.cart ? "cart" : "porter",carrierId:h.id};
        if (incoming) rec.incoming.push({...item,from:endpoint});
        else rec.outgoing.push({...item,to:endpoint});
      }
    };
    if (returning) {
      cargo(h.store,h.load,true,h.harvestFrom || h.heap || "yard");
    } else if (h.drops?.length) {
      for (const d of h.drops) cargo(h.from?.[2],d.load,false,d.id);
      const refund=returnCargo(h);
      if (refund) {
        // Predict home() from the final stop. Once homebound, h.store wins.
        const [x,y]=h.drops.at(-1).yard || [h.x,h.y];
        const dest=R.haul.depot?.(Object.keys(refund)[0],x,y);
        cargo(dest?.[2] ?? h.from?.[2],refund,true,"return");
      }
    } else cargo(h.from?.[2],h.load,false,h.w);
  }
  // Older callers may supply jobs instead of the live hands array.
  const jobs = !hands && Array.isArray(R.haul?.jobs) ? R.haul.jobs : [];
  for (const j of jobs) {
    if (!j || !j.g || !(j.n > 0)) continue;
    const g = j.g;
    const qty = Math.round(j.n * 100) / 100;
    const toStore = j.to && (j.to.type === "warehouse" || j.to.type === "granary" || j.to.type === "bank" || j.to.type === "keep" || j.k === "in" || j.k === "store");
    const fromStore = j.from && (j.from.type === "warehouse" || j.from.type === "granary" || j.from.type === "bank" || j.from.type === "keep" || j.k === "out" || j.k === "site" || j.k === "build");
    if (toStore) {
      const target = (j.to && j.to.id && byId.get(j.to.id)) || byId.get(nearestSlot(j.tx ?? j.x, j.ty ?? j.y, g).id);
      if (target) target.incoming.push({ commodity: g, quantity: qty, carrier: j.cart ? "cart" : "porter", from: j.from?.id || j.src || "yard" });
    }
    if (fromStore) {
      const src = (j.from && j.from.id && byId.get(j.from.id)) || byId.get(nearestSlot(j.fx ?? j.x, j.fy ?? j.y, g).id);
      if (src) src.outgoing.push({ commodity: g, quantity: qty, carrier: j.cart ? "cart" : "porter", to: j.to?.id || j.site || "site" });
    }
  }

  // Attribute physical overflow deterministically to camp (or first matching store if camp absent)
  for (const [g, qty] of Object.entries(alloc.overflow || {})) {
    const qInt = Math.floor(qty || 0);
    if (qInt <= 0) continue;
    const rec = byId.get("camp");
    if (rec) rec.overflow[g] = (rec.overflow[g] || 0) + qInt;
  }

  // Build deterministic bay-grouped container layout for Astra's renderer
  for (const rec of byId.values()) {
    const entries = [];
    const hasLarder = Object.keys(rec.larder).length > 0;
    for (const [g, qty] of Object.entries(rec.stored)) {
      if (qty <= 0) continue;
      if (g === "food" && hasLarder) continue;
      entries.push([g, qty]);
    }
    if (hasLarder) {
      for (const [variety, qty] of Object.entries(rec.larder)) {
        if (qty > 0) entries.push([variety, qty]);
      }
    }
    entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    for (const [g, qty] of entries) {
      const spec = commoditySpec(g);
      const packed = packIntoContainers(g, qty);
      const bay = spec.bay ?? (spec.outdoor ? 3 : 2);
      rec.bays[bay].push({
        commodity: g,
        label: spec.label,
        quantity: qty,
        storageClass: spec.storageClass,
        container: packed.container,
        parcelForm: spec.parcelForm || packed.container,
        bay,
        unitsPerContainer: packed.unitsPer,
        fullContainers: packed.full,
        partialUnits: packed.remainder,
        totalContainers: packed.totalContainers,
        capacityCost: spec.capacityCost ?? 1,
        capacityUsed: Math.round(qty * (spec.capacityCost ?? 1) * 100) / 100
      });
    }
  }

  return {
    contractVersion: CONTRACT_VERSION,
    buildings: [...byId.values()],
    byId,
    overflow: alloc.overflow,
    kept: alloc.kept,
    audit
  };
}

export function warehouseView(R, buildingId) {
  const m = warehouseManifest(R);
  return m.byId.get(buildingId) || null;
}

/* Snapshot & conservation verifier for construction, upgrades, demolition, and save/reload. */
export function snapshotEconomy(R) {
  const a = inventoryAudit(R);
  return { total: { ...a.total }, buckets: a.buckets, larder: { ...(R && R.larder || {}) }, wood: { logs: (R && R.res && R.res.logs) || 0, beams: (R && R.res && R.res.beams) || 0, planks: (R && R.res && R.res.planks) || 0 } };
}

export function verifyConservation(before, after, expectedDelta = {}, eps = 1e-4) {
  const aggWood = expectedDelta && ("wood" in expectedDelta) && !WOOD.some((w) => w in expectedDelta);
  const keys = new Set([...Object.keys(before.total || {}), ...Object.keys(after.total || {}), ...Object.keys(expectedDelta || {})]);
  const diffs = {};
  let ok = true;
  if (aggWood) {
    const bw = WOOD.reduce((s, w) => s + (before.total[w] || 0), 0);
    const aw = WOOD.reduce((s, w) => s + (after.total[w] || 0), 0);
    const exp = expectedDelta.wood || 0;
    const err = (aw - bw) - exp;
    if (Math.abs(err) > eps) {
      ok = false;
      diffs.wood = { before: bw, after: aw, expectedDelta: exp, drift: Math.round(err * 10000) / 10000 };
    }
  }
  for (const k of keys) {
    if (aggWood && (k === "wood" || WOOD.includes(k))) continue;
    const b = before.total[k] || 0;
    const a = after.total[k] || 0;
    const exp = expectedDelta[k] || 0;
    const err = (a - b) - exp;
    if (Math.abs(err) > eps) {
      ok = false;
      diffs[k] = { before: b, after: a, expectedDelta: exp, drift: Math.round(err * 10000) / 10000 };
    }
  }
  return { ok, diffs };
}
