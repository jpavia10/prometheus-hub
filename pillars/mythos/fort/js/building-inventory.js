import { outputYard, FULL, PILE } from "./production.js";
/* Fort163 Deliverable 1 — Building Inventory Inspect Panel.
   Makes every producing and storage building legible at a glance:
   stored goods (with fort162 sub-resource icons), capacity & fill bar,
   inbound/outbound carriers with live ETAs, and a plain-words status line.
   Coordinates with Neon's shared inventory contract (inventory.js) and
   reads Astra's upcoming per-building internal storage fields when present,
   labeling contract-derived fallbacks honestly when Astra's fields are absent. */

import { TYPES } from "./pieces.js";
import { HOLDS, MAKES, ROOM, grown, bulk, producesGoods } from "./realm.js";
import { RECIPE, SAYS, WALK } from "./trades.js";
import { CALL, WOOD } from "./goods.js";
import { allocateStorage, buildingCapacity, effectiveBuilding } from "./inventory.js";
import { haulSpeed } from "./haul.js";
import { subResourceIcon } from "./ledger.js";

const hyp = Math.hypot;

/* Contract preview internal storage capacities for producing buildings when Astra's
   per-building internal capacity fields (b.internalCap / y.cap / y.capacity) are not yet live.
   Read-only display metadata — does NOT alter simulation or economy constants. */
export const PRODUCER_CONTRACT_CAP = Object.freeze({
  lumber: 120,
  sawmill: 160,
  quarry: 160,
  mine: 140,
  forge: 120,
  smithy: 80,
  charcoal: 100,
  windmill: 120,
  watermill: 120,
  bakery: 100,
  brewery: 100,
  winery: 100,
  dairy: 80,
  smokehouse: 80,
  saltworks: 80,
  kiln: 120,
  limekiln: 100,
  glassworks: 80,
  weaver: 80,
  tailor: 60,
  tannery: 80,
  chandler: 60,
  ropewalk: 80,
  bowyer: 60,
  cooper: 60,
  joiner: 60,
  goldsmith: 40,
  scriptorium: 40,
  curing: 60,
  sty: 80,
  coop: 60,
  orchard: 80,
  pasture: 80,
  beehive: 60,
  dock: 80,
  hunter: 60,
  greenhouse: 80,
});

const STORAGE_TYPES = new Set(["warehouse", "granary", "bank", "keep", "townhall", "market"]);

export function hasBuildingInventory(type) {
  if (!type) return false;
  return Boolean(producesGoods(type) || HOLDS[type] || STORAGE_TYPES.has(type));
}

const titleCase = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const goodLabel = (g) => {
  const map = {
    logs: "Timber", beams: "Beams", planks: "Planks", firewood: "Firewood",
    wood: "Wood", stone: "Rough stone", ashlar: "Squared blocks", brick: "Bricks",
    lime: "Lime", food: "Food", flour: "Flour", bread: "Bread", wheat: "Wheat",
    rye: "Rye", oats: "Oats", barley: "Barley", fruit: "Apples", apples: "Apples",
    greens: "Greens", fish: "Fish", venison: "Venison", ham: "Ham", mutton: "Mutton",
    eggs: "Eggs", honey: "Honey", cheese: "Cheese", milk: "Milk", smoked: "Smoked meat",
    beer: "Beer", cider: "Cider", mead: "Mead", wine: "Wine", iron: "Iron bars",
    ore: "Iron ore", coal: "Coal", charcoal: "Charcoal", tools: "Tools", gold: "Gold coin",
    silver: "Silver", jewels: "Jewels", silk: "Silk", spice: "Spice",
  };
  return map[g] || titleCase(CALL[g] || SAYS[g] || g);
};

export function formatEta(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 5) return "Arriving";
  if (seconds < 60) return `~${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return s >= 10 ? `~${m}m ${s}s` : `~${m}m`;
}

function carrierEtaSeconds(R, h, tx, ty) {
  const speed = Math.max(0.25, typeof haulSpeed === "function" ? haulSpeed(R, h) : (h.cart ? 1.05 : 1.15));
  let dist = 0;
  if (h.path && Number.isFinite(h.path.L) && Number.isFinite(h.s)) {
    dist = Math.max(0, h.path.L - h.s);
  } else if (Number.isFinite(h.x) && Number.isFinite(h.y) && Number.isFinite(tx) && Number.isFinite(ty)) {
    dist = hyp(tx - h.x, ty - h.y);
  }
  return dist / speed;
}

function summarizeLoad(load) {
  if (!load || typeof load !== "object") return [];
  return Object.entries(load)
    .filter(([, n]) => Number(n) >= 0.5)
    .sort((a, b) => b[1] - a[1])
    .map(([key, n]) => ({ key, label: goodLabel(key), amount: Math.round(n) }));
}

function nearBuilding(b, x, y, radius = 3.2) {
  if (!b || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  const f = b.foot;
  const cx = f ? b.x - f[0] + f[2] / 2 : b.x + 0.5;
  const cy = f ? b.y - f[1] + f[3] / 2 : b.y + 0.5;
  const pad = f ? Math.max(f[2], f[3]) * 0.6 : 0;
  return hyp(x - cx, y - cy) <= radius + pad;
}

/**
 * Pure read-only inventory snapshot for any producing or storage building.
 * Reads the same physical yard as the collecting porter.
 */
export function buildingInventoryData(R, b) {
  if (!R || !b || !hasBuildingInventory(b.type)) return null;
  const type = b.type;
  const T = TYPES[type] || { label: titleCase(type) };
  const isStorage = Boolean(HOLDS[type]);
  const isProducer = producesGoods(type);
  const eff = effectiveBuilding(R, b);
  const underConstruction = !eff;

  const yard = outputYard(R,b);
  const astraStore = b.internalStore || yard?.internalStore || null;

  // 1. Collect stored goods & capacity
  const goodsMap = new Map();
  let capacity = 0;
  let contractStub = false;
  let sourceKind = "live";

  if (astraStore && typeof astraStore === "object") {
    // Astra's live per-building internal storage fields take precedence once landed.
    const srcGoods = astraStore.goods || astraStore.stored || {};
    for (const [k, v] of Object.entries(srcGoods)) {
      if (Number(v) >= 0.5) goodsMap.set(k, (goodsMap.get(k) || 0) + Number(v));
    }
    capacity = Number(astraStore.capacity ?? astraStore.cap ?? 0);
    sourceKind = "astra-live";
  } else if (isStorage) {
    const alloc = allocateStorage(R, { pack: false });
    const buckets = [
      ...(alloc.warehouses || []),
      ...(alloc.granaries || []),
      ...(alloc.vaults || []),
    ];
    const match = buckets.find((entry) => entry.id === b.id);
    if (match) {
      if (match.goods) {
        for (const [k, v] of Object.entries(match.goods)) {
          if (Number(v) >= 0.5) goodsMap.set(k, (goodsMap.get(k) || 0) + Number(v));
        }
      }
      if (match.larder) {
        for (const [k, v] of Object.entries(match.larder)) {
          if (Number(v) >= 0.5) goodsMap.set(k, (goodsMap.get(k) || 0) + Number(v));
        }
      }
      if (match.capacity && match.capacity.res) {
        capacity = Object.values(match.capacity.res).reduce((a, n) => a + (Number(n) || 0), 0);
      } else if (Number.isFinite(match.capacity)) {
        capacity = match.capacity;
      }
    }
    if (capacity <= 0) {
      const capObj = buildingCapacity(b);
      capacity = Object.values(capObj || {}).reduce((a, n) => a + (Number(n) || 0), 0);
    }
    sourceKind = "contract-storage";
  }

  // Always include live workshop yard output awaiting collection (R.yards)
  if (!astraStore && yard && yard.goods) {
    for (const [k, v] of Object.entries(yard.goods)) {
      if (Number(v) >= 0.5) goodsMap.set(k, (goodsMap.get(k) || 0) + Number(v));
    }
  }

  // Include live input tray if present on workshop yard
  if (!astraStore && yard && yard.tray) {
    for (const [k, v] of Object.entries(yard.tray)) {
      if (Number(v) >= 0.5) goodsMap.set(k, (goodsMap.get(k) || 0) + Number(v));
    }
  }

  // Capacity for non-storage producers: prefer Astra's explicit field; under-construction
  // producers use live fort165 rack limits (FULL/PILE) without showing a stub badge;
  // only legacy built mocks lacking live fields fall back to the labeled contract stub.
  if (!astraStore && !isStorage) {
    const liveCap = Number(yard?.capacity ?? yard?.cap ?? b.internalCap ?? 0);
    if (liveCap > 0) {
      capacity = liveCap;
      sourceKind = "astra-live";
    } else if (underConstruction && isProducer) {
      capacity = RECIPE[type] ? FULL : PILE;
      contractStub = false;
      sourceKind = "astra-pending";
    } else {
      const base = PRODUCER_CONTRACT_CAP[type] || 100;
      const scale = ROOM(b.level || 1) * grown(bulk(b));
      capacity = Math.round(base * scale);
      contractStub = true;
      sourceKind = "contract-stub";
    }
  }

  const items = [...goodsMap.entries()]
    .map(([key, amount]) => ({
      key,
      label: goodLabel(key),
      amount: Math.floor(amount),
    }))
    .filter((i) => i.amount > 0)
    .sort((a, b2) => b2.amount - a.amount);

  const used = astraStore ? Math.floor(Object.values(astraStore.goods || astraStore.stored || {}).reduce((a,n)=>a+(Number(n)||0),0)+1e-8)
    : items.reduce((a, i) => a + i.amount, 0);
  const pct = capacity > 0 ? Math.min(100, Math.floor((used / capacity) * 100)) : 0;
  const isFull = Boolean(
    astraStore?.full || yard?.full || (capacity > 0 && used >= capacity)
  );

  // 2. Inbound & Outbound Carriers with ETAs
  const inbound = [];
  const outbound = [];
  const hands = (R.haul && Array.isArray(R.haul.hands)) ? R.haul.hands : [];
  const door = typeof R.door === "function" ? R.door(b) : [b.x + 0.5, b.y + 0.5];

  for (const h of hands) {
    if (!h || h.st === "idle") continue;
    const load = summarizeLoad(h.load);
    if (!load.length) continue;
    const who = h.cart ? `Cart ${h.id ?? ""}`.trim() : `Porter ${h.id ?? ""}`.trim();
    const etaSec = carrierEtaSeconds(R, h, door[0], door[1]);
    const etaText = formatEta(etaSec);

    // Check outbound: collecting from this building or carrying away from its door/yard
    const pickup = ["take","lift","back","put"].includes(h.st) && (h.yard || h.of);
    const isOut = pickup ? pickup===yard?.k : Boolean(
      h.harvestFrom === b.id ||
      h.fromId === b.id ||
      (Array.isArray(h.from) && nearBuilding(b, h.from[0], h.from[1])) ||
      ((h.st === "take" || h.st === "lift" || h.st === "load") && nearBuilding(b, h.x, h.y))
    );
    // Check inbound: delivering to this building or returning goods to this store
    const dropMatch = Array.isArray(h.drops) && h.drops.some((d) => d && d.id === b.id);
    const isIn = Boolean(
      (!pickup && h.store === b.id) ||
      h.w === b.id ||
      dropMatch ||
      ((h.st === "back" || h.st === "put") && h.store === b.id)
    );

    if (isOut && !isIn) {
      outbound.push({
        id: h.id,
        who,
        cart: !!h.cart,
        state: h.st,
        goods: load,
        etaSec,
        etaText,
      });
    } else if (isIn) {
      inbound.push({
        id: h.id,
        who,
        cart: !!h.cart,
        state: h.st,
        goods: load,
        etaSec,
        etaText,
      });
    }
  }

  // Ingredients are real loads only once picked up. Their tray does not
  // occupy the finished-goods rack and must not count twice.
  if (yard?.tray) for(const h of R.trades?.hands || []) {
    if(h.y!==yard.k || !h.n || !["bring","tip"].includes(h.st))continue;
    const etaSec=h.st==="tip" ? h.t : Math.max(0,h.path.L-h.s)/(WALK*.92*(R.comforts?.stride()||1))+.8;
    inbound.push({id:h.id,who:"Workshop porter",cart:false,state:h.st,goods:summarizeLoad({[h.g]:h.n}),etaSec,etaText:formatEta(etaSec)});
  }

  // Merge Astra's explicit carrier lists if present on astraStore
  if (Array.isArray(astraStore?.inbound)) {
    for (const c of astraStore.inbound) {
      inbound.push({
        id: c.id ?? "a",
        who: c.who || (c.cart ? "Cart" : "Porter"),
        cart: !!c.cart,
        state: c.state || "carry",
        goods: summarizeLoad(c.load || c.goods),
        etaSec: Number(c.etaSec ?? NaN),
        etaText: c.etaText || formatEta(c.etaSec),
      });
    }
  }
  if (Array.isArray(astraStore?.outbound)) {
    for (const c of astraStore.outbound) {
      outbound.push({
        id: c.id ?? "a",
        who: c.who || (c.cart ? "Cart" : "Porter"),
        cart: !!c.cart,
        state: c.state || "back",
        goods: summarizeLoad(c.load || c.goods),
        etaSec: Number(c.etaSec ?? NaN),
        etaText: c.etaText || formatEta(c.etaSec),
      });
    }
  }

  inbound.sort((a, b2) => (a.etaSec || 9999) - (b2.etaSec || 9999));
  outbound.sort((a, b2) => (a.etaSec || 9999) - (b2.etaSec || 9999));

  // 3. Plain-words status line
  let status = "";
  let statusTone = "ok"; // "ok" | "warn" | "bad"
  const stopped = Boolean(R.stopped && R.stopped[b.id]);
  const staff = R.people && typeof R.people.staff === "function" ? R.people.staff(b.id) : [];
  const reqHands = MAKES[type]?.hands || 0;
  const tradeSay = (!stopped && RECIPE[type] && R.trades && typeof R.trades.say === "function")
    ? (R.trades.say(b) || "")
    : "";

  if (underConstruction) {
    status = "Under construction — internal storage opens when built.";
    statusTone = "warn";
  } else if (stopped) {
    status = "Paused — production halted by your order.";
    statusTone = "warn";
  } else if (astraStore?.haltReason) {
    status = astraStore.haltReason;
    statusTone = "bad";
  } else if (isFull && isProducer) {
    status = "Full — production paused until carriers clear space.";
    statusTone = "bad";
  } else if (isFull && isStorage) {
    status = "Full — carriers must offload elsewhere or expand storage.";
    statusTone = "warn";
  } else if (R.fires?.shut?.(b.id)) {
    status="Closed by fire.";
    statusTone="bad";
  } else if (yard?.waitingOn) {
    status = `Waiting on ${goodLabel(yard.waitingOn).toLowerCase()}.`;
    statusTone = "warn";
  } else if (yard?.make?.food && yard.tray) {
    status="Grinding grain for the pantry.";
    statusTone="ok";
  } else if (/wait(s|ing)?\s+(for|on)\s+/i.test(tradeSay)) {
    status = tradeSay.replace(/\.$/, "") + ".";
    statusTone = "warn";
  } else if (reqHands > 0 && staff.length === 0 && R.people && !R.slots?.some(s=>s.b.id===b.id)) {
    status = "Idle — no workers assigned.";
    statusTone = "warn";
  } else if (tradeSay) {
    status = tradeSay;
    statusTone = /enough|full|rest/i.test(tradeSay) ? "warn" : "ok";
  } else if (isStorage) {
    status = used > 0
      ? `Storing ${used.toLocaleString("en-US")} of ${capacity.toLocaleString("en-US")} capacity.`
      : "Empty — ready to receive goods.";
    statusTone = pct >= 85 ? "warn" : "ok";
  } else {
    status = outbound.length
      ? `Producing — ${outbound.length} ${outbound.length === 1 ? "carrier" : "carriers"} clearing output.`
      : used > 0
        ? "Producing — output staged for pickup."
        : "Producing — bay clear.";
    statusTone = "ok";
  }

  return {
    id: b.id,
    type,
    label: T.label,
    level: b.level || 1,
    isStorage,
    isProducer,
    used,
    capacity,
    pct,
    isFull,
    waiting: Boolean(yard?.waitingOn || /wait(s|ing)?\s+(for|on)\s+/i.test(tradeSay)),
    halted: Boolean(astraStore?.halted || stopped || yard?.halted || (isFull && isProducer) || R.fires?.shut?.(b.id)),
    inputs: yard?.tray ? summarizeLoad(yard.tray) : [],
    items,
    inbound,
    outbound,
    status,
    statusTone,
    contractStub,
    sourceKind,
  };
}

/**
 * Render the phone-first building inventory section into #card.
 * Reuses fort162 subResourceIcon() from ledger.js for consistent sub-resource icons.
 */
export function renderBuildingInventory(el, faces, data, { onOpenCarriers = null } = {}) {
  if (!data) return null;
  const toneCls = data.statusTone === "bad" ? " bi-bad" : data.statusTone === "warn" ? " bi-warn" : " bi-ok";
  const fillCls = data.isFull ? " bi-fill-bad" : data.pct >= 85 ? " bi-fill-warn" : "";

  const header = el("div", { class: "bi-head" },
    el("div", { class: "bi-title-wrap" },
      el("h4", {}, data.isStorage ? "Internal storage" : "Building inventory"),
      data.contractStub
        ? el("span", { class: "bi-stub-badge", title: "Preview cap from Neon inventory contract until Astra's internal-storage sim lands" }, "Contract cap")
        : null
    ),
    el("span", { class: "bi-cap" },
      el("b", {}, data.used.toLocaleString("en-US")),
      ` / ${data.capacity.toLocaleString("en-US")}`
    )
  );

  const bar = el("div", { class: "bi-bar", role: "progressbar", "aria-valuenow": String(data.pct), "aria-valuemin": "0", "aria-valuemax": "100" },
    el("i", { class: `bi-fill${fillCls}`, style: `width:${data.pct}%` })
  );

  const statusLine = el("div", { class: `bi-status${toneCls}` },
    el("span", { class: "bi-dot", "aria-hidden": "true" }),
    el("span", {}, data.status)
  );

  const goodsGrid = data.items.length
    ? el("div", { class: "bi-grid" }, ...data.items.map((item) =>
        el("div", { class: "bi-item", "data-good": item.key },
          subResourceIcon(el, faces, item.key, "bi-ic"),
          el("span", { class: "bi-meta" },
            el("small", {}, item.label),
            el("b", {}, item.amount.toLocaleString("en-US"))
          )
        )
      ))
    : el("p", { class: "bi-empty" }, data.isStorage ? "No goods stored in this bay yet." : "No finished goods waiting at this building.");

  const renderCarrierList = (title, list, dir) => {
    if (!list.length) return null;
    return el("div", { class: "bi-carriers", "data-dir": dir },
      el("small", { class: "bi-subhead" }, title),
      ...list.map((c) => el("div", { class: "bi-carrier" },
        el("span", { class: "bi-c-who" },
          el("b", {}, c.who),
          el("span", { class: "bi-c-goods" },
            ...c.goods.slice(0, 3).map((g) => el("span", { class: "bi-c-chip" },
              subResourceIcon(el, faces, g.key, "bi-c-ic"),
              `${g.amount} ${g.label.toLowerCase()}`
            ))
          )
        ),
        el("span", { class: "bi-eta" }, c.etaText)
      ))
    );
  };

  const booked = c=>c.state==="take" || c.state==="lift";
  const bookings = renderCarrierList("Coming to collect", data.outbound.filter(booked), "pickup");
  const outList = renderCarrierList("Carrying out", data.outbound.filter(c=>!booked(c)), "out");
  const inList = renderCarrierList("Carrying in", data.inbound, "in");
  const carrierWrap = (bookings || outList || inList)
    ? el("div", { class: "bi-logistics" }, outList, bookings, inList)
    : el("p", { class: "bi-empty bi-no-carriers" }, "No carriers currently assigned to this building.");

  return el("section", { class: "dp-sec bi-panel", "data-sec": "building-inventory", "data-source": data.sourceKind },
    header,
    bar,
    statusLine,
    goodsGrid,
    data.inputs?.length ? el("p",{class:"bi-empty"},"Inputs on hand · "+data.inputs.map(i=>i.amount+" "+i.label.toLowerCase()).join(", ")) : null,
    carrierWrap,
    (onOpenCarriers && (data.type === "warehouse" || data.isStorage || data.halted))
      ? el("button", { type: "button", class: "bi-carriers-btn", "data-open-carriers": "1", onclick: onOpenCarriers },
          el("span", {}, "Carriers & delivery queue"),
          el("em", {}, "Inspect ›"))
      : null
  );
}
