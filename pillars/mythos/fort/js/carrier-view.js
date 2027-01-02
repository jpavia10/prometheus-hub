/* Carrier View & Delivery Bottleneck Legibility (fort170 D1).
   Read-only inspection of live Haul fleet, active assignments, queue depth,
   average trip duration, and starved/halted buildings.
   ZERO carrier capacity or speed constants modified. */
import { CART, MAN, HAND_CAP, handCap, needsCart, haulSpeed } from "./haul.js";
import { TYPES } from "./pieces.js";
import { CALL, WOOD, sum } from "./goods.js";
import { outputYard } from "./production.js";
import { subResourceIcon } from "./ledger.js";

const hyp = Math.hypot;
const GOOD_LABEL = (g) => {
  if (g === "logs") return "Timber";
  if (g === "stone") return "Stone";
  return CALL[g] ? CALL[g][0].toUpperCase() + CALL[g].slice(1) : g[0].toUpperCase() + g.slice(1);
};

function summarizeGoods(bag) {
  const out = [];
  if (!bag || typeof bag !== "object") return out;
  for (const [key, raw] of Object.entries(bag)) {
    const amount = Math.round(Number(raw) || 0);
    if (amount > 0) out.push({ key, label: GOOD_LABEL(key), amount });
  }
  out.sort((a, b) => b.amount - a.amount);
  return out;
}

function fmtSec(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return "<5s";
  if (sec < 60) return `~${Math.max(5, Math.round(sec))}s`;
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return s >= 15 ? `~${m}m ${s}s` : `~${m}m`;
}

function pathRemain(h) {
  if (!h.path) return 0;
  if (Number.isFinite(h.path.L) && Number.isFinite(h.s)) return Math.max(0, h.path.L - h.s);
  return 0;
}

function carrierStateLabel(st) {
  if (st === "go") return "Heading to store";
  if (st === "load") return "Loading";
  if (st === "carry") return "Delivering";
  if (st === "drop") return "Unloading";
  if (st === "take") return "Picking up";
  if (st === "back") return "Returning to store";
  return "Active";
}

function blockLabel(R, id, fallbackType) {
  const b = (R.blocks && R.blocks().get(id)) || (R.w && R.w.town && R.w.town().find((x) => x.id === id));
  const t = (b && b.type) || fallbackType;
  return (t && TYPES[t] && TYPES[t].label) || t || "Site";
}

export function computeCarrierView(R) {
  const H = R && R.haul;
  if (!R || !H) {
    return {
      fleet: { cartsTotal: 0, cartsBusy: 0, cartsIdle: 0, portersTotal: 0, portersBusy: 0, portersIdle: 0, total: 0, busy: 0, cartCap: CART, porterCap: MAN },
      queue: { total: 0, sites: 0, pickups: 0, heaps: 0, cartOnly: 0 },
      avgTripSec: null,
      avgTripText: "Idle",
      assignments: [],
      starved: [],
      halted: [],
      status: "Carrier data unavailable.",
      statusTone: "ok",
      suggestion: "",
    };
  }

  const cartsTotal = typeof H.carts === "function" ? H.carts() : 1;
  const portersTotal = typeof H.porters === "function" ? H.porters() : 2;
  const hands = Array.isArray(H.hands) ? H.hands : [];

  let cartsBusy = 0, portersBusy = 0;
  const assignments = [];
  const tripSamples = [];

  for (const h of hands) {
    if (!h || h.st === "idle") continue;
    if (h.cart) cartsBusy++; else portersBusy++;
    const goods = summarizeGoods(h.load);
    const spd = Math.max(0.25, typeof haulSpeed === "function" ? haulSpeed(R, h) : (h.cart ? 1.05 : 1.15));
    const remDist = pathRemain(h);
    const legSec = remDist > 0 ? remDist / spd : (h.t > 0 ? h.t : 4);
    const totalPathSec = h.path && Number.isFinite(h.path.L) && h.path.L > 0 ? h.path.L / spd : legSec;
    if (totalPathSec > 0 && Number.isFinite(totalPathSec)) tripSamples.push(totalPathSec);

    let dest = "Town stores";
    let destPos = null;
    if (h.w) {
      const w = R.works && R.works[h.w];
      const b = w && typeof R.about === "function" ? R.about(h.w, w) : null;
      dest = blockLabel(R, h.w, b && b.type);
      if (b && Number.isFinite(b.x)) destPos = [b.x + 0.5, b.y + 0.5];
    } else if (h.store) {
      dest = blockLabel(R, h.store);
    } else if (h.of) {
      dest = `${blockLabel(R, h.of)} pickup`;
    } else if (h.heap) {
      dest = "Salvage heap";
    }
    const source = h.of
      ? blockLabel(R, h.of)
      : h.heap
        ? "Salvage heap"
        : h.store
          ? blockLabel(R, h.store)
          : (R.has && (R.has.warehouse || R.has.granary))
            ? "Town stores"
            : "Camp stockpile";
    const kind = h.cart ? "Cart" : "Porter";
    const carrierLabel = h.id != null ? `${kind} #${h.id}` : kind;
    const extraStops = h.drops && h.drops.length > 1 ? ` (+${h.drops.length - 1} more)` : "";
    assignments.push({
      id: h.id ?? null,
      kind,
      carrierLabel,
      cart: !!h.cart,
      state: carrierStateLabel(h.st),
      source,
      dest: dest + extraStops,
      pos: destPos,
      goods,
      etaSec: Math.round(legSec),
      etaText: fmtSec(legSec),
    });
  }

  // Queue depth & starved construction sites
  let sitesQueued = 0, cartOnlyQueued = 0;
  const starved = [];
  const works = R.works || {};
  for (const [id, w] of Object.entries(works)) {
    if (!w || w.held || !w.need) continue;
    const left = typeof H.left === "function" ? H.left(id, w) : {};
    const rem = sum(left);
    if (rem <= 0.01) continue;
    sitesQueued++;
    const reqCart = needsCart(left);
    if (reqCart) cartOnlyQueued++;

    const coming = typeof H.coming === "function" ? H.coming(id) : {};
    const enRoute = sum(coming);
    const b = typeof R.about === "function" ? R.about(id, w) : null;
    const label = blockLabel(R, id, b && b.type);
    // Estimate one-way trip time from depot for avg trip fallback
    if (b && Number.isFinite(b.x) && typeof H.depot === "function") {
      const firstG = Object.keys(left).find((g) => left[g] > 0.01);
      if (firstG) {
        const dep = H.depot(firstG, b.x, b.y);
        const dist = hyp(dep[0] - b.x, dep[1] - b.y);
        if (dist > 0.5) tripSamples.push(dist / (reqCart ? 1.05 : 1.15));
      }
    }
    if (enRoute <= 0.01 || reqCart) {
      const goods = summarizeGoods(left);
      const topNames = goods.slice(0, 2).map((g) => `${g.amount} ${g.label.toLowerCase()}`).join(", ");
      starved.push({
        id,
        kind: "site",
        label,
        pos: b && Number.isFinite(b.x) ? [b.x + 0.5, b.y + 0.5] : null,
        cartOnly: reqCart,
        goods,
        reason: reqCart
          ? `Build waiting on cart (${topNames} — too heavy to hand-carry).`
          : `Build waiting on carrier (${topNames} already paid in stock).`,
      });
    }
  }

  // Workshops starved for inputs despite town stock & producers halted at cap
  let pickupsQueued = 0;
  const halted = [];
  const seenYards = new Set();
  const town = (R.w && typeof R.w.town === "function") ? R.w.town() : [];
  for (const b of town) {
    if (!b || works[b.id]) continue;
    const y = outputYard(R, b);
    if (!y || seenYards.has(y)) continue;
    seenYards.add(y);
    const stored = sum(y.goods || {});
    if (stored > 0.01) {
      pickupsQueued++;
      if (needsCart(y.goods)) cartOnlyQueued++;
    }
    const label = (TYPES[b.type] && TYPES[b.type].label) || b.type;
    const pos = Number.isFinite(b.x) ? [b.x + 0.5, b.y + 0.5] : null;
    if (y.halted || y.full) {
      halted.push({
        id: b.id,
        label,
        pos,
        used: Math.round(stored),
        capacity: y.capacity || 0,
        goods: summarizeGoods(y.goods),
        reason: y.haltReason || "Full — production paused until carriers clear space.",
      });
    }
    // Check workshop waiting on inputs that exist in town stores
    if (y.waitingOn && R.res) {
      const g = y.waitingOn;
      const inStock = Math.floor(WOOD.includes(g) ? (R.res[g] || R.res.wood || 0) : (R.res[g] || 0));
      if (inStock > 0) {
        starved.push({
          id: b.id,
          kind: "workshop",
          label,
          pos,
          cartOnly: handCap(g) === 0,
          goods: [{ key: g, label: GOOD_LABEL(g), amount: inStock }],
          reason: `Waiting on ${GOOD_LABEL(g).toLowerCase()} delivery (${inStock} in town stores).`,
        });
      }
    }
  }

  // Salvage / cancel heaps queued
  const heapsQueued = Array.isArray(H.heaps) ? H.heaps.filter((p) => p && sum(p.goods) > 0.01).length : 0;
  const totalQueued = sitesQueued + pickupsQueued + heapsQueued;

  const avgTripSec = tripSamples.length
    ? Math.round(tripSamples.reduce((a, b) => a + b, 0) / tripSamples.length)
    : null;
  const avgTripText = avgTripSec ? fmtSec(avgTripSec) : "Idle";

  const cartsIdle = Math.max(0, cartsTotal - cartsBusy);
  const portersIdle = Math.max(0, portersTotal - portersBusy);
  const busyTotal = cartsBusy + portersBusy;
  const fleetTotal = cartsTotal + portersTotal;

  // Plain-words bottleneck diagnosis
  let status = `Carriers keeping up — ${busyTotal} of ${fleetTotal} active.`;
  let statusTone = "ok";
  let suggestion = "Every site and producer yard is being served.";

  if (starved.length > 0 && cartsBusy >= cartsTotal && cartOnlyQueued > 0) {
    statusTone = "bad";
    status = `Cart bottleneck — all ${cartsTotal} ${cartsTotal === 1 ? "cart" : "carts"} busy while ${starved.length} ${starved.length === 1 ? "build waits" : "builds wait"} on heavy goods.`;
    suggestion = `Beams, logs, and bulk stone require a cart (${CART} max; porters carry 0 beams/logs). Build or upgrade a Warehouse for another cart, or pave roads to cut trip time.`;
  } else if (halted.length > 0 && starved.length > 0) {
    statusTone = "bad";
    status = `${starved.length} starved & ${halted.length} halted — carriers cannot clear both ends fast enough.`;
    suggestion = "Add or upgrade a Warehouse for more carts, or build homes so idle villagers join the porter pool.";
  } else if (halted.length > 0) {
    statusTone = "warn";
    status = `${halted.length} ${halted.length === 1 ? "producer halted" : "producers halted"} at internal capacity waiting on pickup.`;
    suggestion = "Production halts at full yards until carriers clear space. Check town storage room or add a Warehouse for another cart.";
  } else if (starved.length > 0) {
    statusTone = "warn";
    status = `${starved.length} ${starved.length === 1 ? "building waiting" : "buildings waiting"} on delivery despite stock on hand.`;
    suggestion = cartsIdle === 0
      ? "Your carts are saturated. Build or upgrade a Warehouse to add carts."
      : "Carriers are cycling through the queue; prioritize key sites in Works if needed.";
  } else if (totalQueued > fleetTotal) {
    statusTone = "warn";
    status = `Heavy transport queue — ${totalQueued} jobs for ${fleetTotal} carriers.`;
    suggestion = "Build or upgrade a Warehouse to expand your cart fleet before builds stall.";
  }

  return {
    fleet: {
      cartsTotal, cartsBusy, cartsIdle,
      portersTotal, portersBusy, portersIdle,
      total: fleetTotal, busy: busyTotal,
      cartCap: CART, porterCap: MAN,
    },
    queue: {
      total: totalQueued,
      sites: sitesQueued,
      pickups: pickupsQueued,
      heaps: heapsQueued,
      cartOnly: cartOnlyQueued,
    },
    avgTripSec,
    avgTripText,
    assignments,
    starved,
    halted,
    status,
    statusTone,
    suggestion,
  };
}

export function renderCarrierViewSheet(el, faces, data, { onGoTo, onOpenRoads, onRefresh, onClose } = {}) {
  const f = data.fleet;
  const q = data.queue;
  const nodes = [];

  // 1. Plain-words bottleneck diagnosis banner
  nodes.push(el("div", { class: `cv-banner cv-${data.statusTone}`, role: "status", "data-carrier-status": data.statusTone },
    el("div", { class: "cv-b-head" },
      el("span", { class: "cv-dot", "aria-hidden": "true" }),
      el("b", {}, data.status)
    ),
    data.suggestion ? el("p", { class: "cv-b-tip" }, data.suggestion) : null
  ));

  // 2. 4-KPI summary strip (Fleet, Queue, Avg trip)
  nodes.push(el("div", { class: "cv-kpis" },
    el("div", { class: `cv-kpi${f.cartsBusy >= f.cartsTotal && q.cartOnly > 0 ? " cv-kpi-warn" : ""}` },
      el("small", {}, "Carts"),
      el("b", {}, `${f.cartsBusy}/${f.cartsTotal}`),
      el("em", {}, `${f.cartCap} cap`)
    ),
    el("div", { class: "cv-kpi" },
      el("small", {}, "Porters"),
      el("b", {}, `${f.portersBusy}/${f.portersTotal}`),
      el("em", {}, "On foot")
    ),
    el("div", { class: `cv-kpi${q.total > f.total ? " cv-kpi-warn" : ""}` },
      el("small", {}, "Queue"),
      el("b", {}, String(q.total)),
      el("em", {}, q.cartOnly ? `${q.cartOnly} cart-only` : "jobs")
    ),
    el("div", { class: "cv-kpi" },
      el("small", {}, "Avg trip"),
      el("b", {}, data.avgTripText),
      el("em", {}, "per leg")
    )
  ));

  // 3. Starved & Halted buildings
  nodes.push(el("h3", {}, `Waiting on transport (${data.starved.length + data.halted.length})`));
  if (!data.starved.length && !data.halted.length) {
    nodes.push(el("p", { class: "cv-empty" }, "No buildings are starved for delivery or halted at capacity."));
  } else {
    for (const s of data.starved) {
      nodes.push(el("div", { class: "row cv-row cv-starved", "data-bottleneck": "starved" },
        el("div", { class: "cv-rmain" },
          el("div", { class: "cv-rhead" },
            el("b", {}, s.label),
            el("span", { class: "cv-pill cv-pill-bad" }, s.cartOnly ? "Cart needed" : "Starved")
          ),
          el("small", {}, s.reason)
        ),
        onGoTo && s.pos ? el("button", { type: "button", class: "cv-go", onclick: () => { if (onClose) onClose(); onGoTo(s.pos[0], s.pos[1]); } }, "See") : null
      ));
    }
    for (const h of data.halted) {
      nodes.push(el("div", { class: "row cv-row cv-halted", "data-bottleneck": "halted" },
        el("div", { class: "cv-rmain" },
          el("div", { class: "cv-rhead" },
            el("b", {}, `${h.label} (${h.used}/${h.capacity})`),
            el("span", { class: "cv-pill cv-pill-warn" }, "Halted")
          ),
          el("small", {}, h.reason)
        ),
        onGoTo && h.pos ? el("button", { type: "button", class: "cv-go", onclick: () => { if (onClose) onClose(); onGoTo(h.pos[0], h.pos[1]); } }, "See") : null
      ));
    }
  }

  // 4. Current carrier assignments
  nodes.push(el("h3", {}, `Active assignments (${data.assignments.length})`));
  if (!data.assignments.length) {
    nodes.push(el("p", { class: "cv-empty" }, "All carts and porters are currently idle."));
  } else {
    for (const a of data.assignments.slice(0, 14)) {
      const chips = a.goods.map((g) => el("span", { class: "bi-c-chip" },
        subResourceIcon(el, faces, g.key, "bi-c-ic"),
        `${g.amount} ${g.label.toLowerCase()}`
      ));
      nodes.push(el("div", { class: "bi-carrier cv-assign" },
        el("div", { class: "bi-c-who" },
          el("b", {}, `${a.carrierLabel || a.kind} · ${a.state}${a.source ? ` (${a.source} → ${a.dest})` : ` → ${a.dest}`}`),
          chips.length ? el("div", { class: "bi-c-goods" }, ...chips) : null
        ),
        el("span", { class: "bi-eta" }, a.etaText)
      ));
    }
  }

  // 5. Actions
  nodes.push(el("div", { class: "acts" },
    onOpenRoads ? el("button", { type: "button", class: "act", onclick: onOpenRoads }, "Roads & paths") : null,
    onRefresh ? el("button", { type: "button", class: "act", onclick: onRefresh }, "Refresh") : null,
    onClose ? el("button", { type: "button", class: "act go", onclick: onClose }, "Close") : null
  ));

  return nodes;
}
