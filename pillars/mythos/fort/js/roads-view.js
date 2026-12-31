/* Road & path legibility (fort180).
   Read-only diagnosis of road coverage, slowest live carrier & corridor routes,
   and where paving a road upgrade would save the most carrier time — computed
   from live trip data and haulSpeed(). Zero movement constants changed. */
import { haulSpeed } from "./haul.js";
import { TYPES } from "./pieces.js";

const PAVED_TYPES = new Set(["road", "street", "plaza", "bridge"]);
const HEAVY_PRODUCERS = new Set(["lumber", "sawmill", "quarry", "mine", "smelter", "brickyard", "charcoal", "mason"]);
const PRODUCER_TYPES = new Set([
  "lumber", "sawmill", "quarry", "mine", "smelter", "brickyard", "charcoal",
  "farm", "mill", "bakery", "orchard", "fishery", "hunter", "dairy", "smokehouse",
  "brewery", "winery", "apothecary", "weaver", "tailor", "tannery", "smithy",
]);

const fmtInt = (n) => Math.round(n || 0).toLocaleString("en-US");
const fmtSec = (s) => {
  const n = Math.max(0, Math.round(s || 0));
  if (n < 60) return `${n}s`;
  const m = Math.floor(n / 60), r = n % 60;
  return r ? `${m}m ${r}s` : `${m}m`;
};

function labelOf(R, b) {
  if (!b) return "Destination";
  return (TYPES[b.type] && TYPES[b.type].label) || b.type || "Site";
}

function makePavedCheck(R, town) {
  const set = new Set();
  for (const b of town) {
    if (!b || !PAVED_TYPES.has(b.type) || R?.works?.[b.id]) continue;
    set.add(`${Math.floor(b.x)},${Math.floor(b.y)}`);
  }
  return (x, y) => {
    if (R?.w?.paved && R.w.paved(x, y)) return true;
    const k = `${Math.floor(x)},${Math.floor(y)}`;
    if (R?.road && R.road[k]) return true;
    return set.has(k);
  };
}

function speedAt(R, isCart, isRoad) {
  /* Evaluate exact haulSpeed() with a synthetic carrier probe on road vs off-road */
  const probeR = {
    mud: R?.mud || 0,
    kit: R?.kit || null,
    comforts: R?.comforts || null,
    w: { paved: () => !!isRoad },
  };
  return Math.max(0.2, haulSpeed(probeR, { x: 0, y: 0, cart: !!isCart, st: "carry" }));
}

function sampleStraight(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(2, Math.ceil(dist));
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([a[0] + dx * t, a[1] + dy * t]);
  }
  return pts;
}

function analyzePath(R, pts, isCart, isPaved) {
  if (!Array.isArray(pts) || pts.length < 2) return null;
  const vRoad = speedAt(R, isCart, true);
  const vDirt = speedAt(R, isCart, false);

  let totalDist = 0;
  let pavedDist = 0;
  let unpavedDist = 0;
  let curSec = 0;
  let unpavedSumX = 0;
  let unpavedSumY = 0;
  let unpavedW = 0;

  for (let i = 1; i < pts.length; i++) {
    const ax = pts[i - 1][0], ay = pts[i - 1][1];
    const bx = pts[i][0], by = pts[i][1];
    const seg = Math.hypot(bx - ax, by - ay);
    if (seg < 1e-4) continue;

    /* Subdivide long segments at 1-tile steps for accurate road-tile sampling */
    const n = Math.max(1, Math.ceil(seg));
    const stepLen = seg / n;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const mx = ax + (bx - ax) * t;
      const my = ay + (by - ay) * t;
      totalDist += stepLen;
      if (isPaved(mx, my)) {
        pavedDist += stepLen;
        curSec += stepLen / vRoad;
      } else {
        unpavedDist += stepLen;
        curSec += stepLen / vDirt;
        unpavedSumX += mx * stepLen;
        unpavedSumY += my * stepLen;
        unpavedW += stepLen;
      }
    }
  }

  if (totalDist < 0.5) return null;
  const pavedSec = totalDist / vRoad;
  const savedSec = Math.max(0, curSec - pavedSec);
  const pavedPct = Math.round((pavedDist / totalDist) * 100);
  const unpavedMid = unpavedW > 0 ? [unpavedSumX / unpavedW, unpavedSumY / unpavedW] : pts[Math.floor(pts.length / 2)];

  return {
    totalDist: Number(totalDist.toFixed(1)),
    pavedDist: Number(pavedDist.toFixed(1)),
    unpavedDist: Number(unpavedDist.toFixed(1)),
    pavedPct,
    curSec: Number(curSec.toFixed(1)),
    pavedSec: Number(pavedSec.toFixed(1)),
    savedSec: Number(savedSec.toFixed(1)),
    pctFaster: curSec > 0.1 ? Math.round((savedSec / curSec) * 100) : 0,
    unpavedMid,
  };
}

export function computeRoadsView(R) {
  const town = R?.w?.town ? R.w.town() : [];
  const works = R?.works || {};
  const H = R?.haul || null;
  const isPaved = makePavedCheck(R, town);

  const mud = Number(R?.mud || 0);
  const cartRoadBoostPct = Math.round((speedAt(R, true, true) / speedAt(R, true, false) - 1) * 100);
  const porterRoadBoostPct = Math.round((speedAt(R, false, true) / speedAt(R, false, false) - 1) * 100);

  let roadTiles = 0;
  for (const b of town) {
    if (b && PAVED_TYPES.has(b.type) && !works[b.id]) roadTiles++;
  }
  const roadTilesInProgress = Object.values(works).reduce((acc, w) => {
    if (!w) return acc;
    if (Array.isArray(w.tiles)) {
      return acc + w.tiles.filter((t) => t?.up?.some((u) => PAVED_TYPES.has(u.type))).length;
    }
    return acc + (w.b && PAVED_TYPES.has(w.b.type) ? 1 : 0);
  }, 0);

  const routes = [];
  const seenCorridors = new Set();

  /* 1. Active in-flight carrier trips (R.haul.hands) */
  const hands = Array.isArray(H?.hands) ? H.hands : [];
  for (const h of hands) {
    if (!h || h.st === "idle" || !h.path?.P || h.path.P.length < 2) continue;
    const stats = analyzePath(R, h.path.P, !!h.cart, isPaved);
    if (!stats) continue;
    const destB = h.of && R?.about ? R.about(h.of, works[h.of]) : null;
    const destLabel = destB ? labelOf(R, destB) : h.st === "back" ? "Warehouse" : "Active job";
    const key = `live:${h.id || ""}:${destLabel}`;
    routes.push({
      id: key,
      source: "live",
      label: `${h.cart ? "Cart" : "Porter"} → ${destLabel}`,
      corridor: `${h.cart ? "Depot" : "Carrier"} ↔ ${destLabel}`,
      carrierKind: h.cart ? "Cart" : "Porter",
      isCart: !!h.cart,
      trafficWeight: h.cart ? 3 : 2,
      ...stats,
      coords: stats.unpavedMid,
    });
  }

  /* 2. Active construction sites (depot → site) */
  const depots = town.filter((b) => b && (b.type === "warehouse" || b.type === "granary" || b.type === "townhall") && !works[b.id]);
  const fallbackDepot = depots[0] ? [depots[0].x + 0.5, depots[0].y + 0.5, depots[0].id] : null;

  for (const [id, w] of Object.entries(works)) {
    if (!w || w.tiles) continue;
    const b = R?.about ? R.about(id, w) : w.b;
    if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.y)) continue;
    const target = [b.x + 0.5, b.y + 0.5];
    const dep = (H?.depot && H.depot("wood", target[0], target[1])) || fallbackDepot;
    if (!dep) continue;
    const fromB = town.find((q) => q.id === dep[2]);
    const fromLabel = fromB ? labelOf(R, fromB) : "Depot";
    const toLabel = labelOf(R, b);
    const key = `site:${dep[2] || "d"}->${id}`;
    if (seenCorridors.has(key)) continue;
    seenCorridors.add(key);

    const pathObj = H?.way ? H.way([dep[0], dep[1]], target) : null;
    const pts = pathObj?.P?.length >= 2 ? pathObj.P : sampleStraight([dep[0], dep[1]], target);
    const stats = analyzePath(R, pts, true, isPaved);
    if (!stats) continue;

    routes.push({
      id: key,
      source: "site",
      label: `${fromLabel} → ${toLabel} (site)`,
      corridor: `${fromLabel} ↔ ${toLabel}`,
      carrierKind: "Cart",
      isCart: true,
      trafficWeight: 2.5,
      ...stats,
      coords: stats.unpavedMid,
    });
  }

  /* 3. Active producer corridors (producer → nearest depot) */
  for (const b of town) {
    if (!b || works[b.id] || !PRODUCER_TYPES.has(b.type)) continue;
    if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) continue;
    const fromPt = [b.x + 0.5, b.y + 0.5];
    const dep = (H?.depot && H.depot(HEAVY_PRODUCERS.has(b.type) ? "wood" : "food", fromPt[0], fromPt[1])) || fallbackDepot;
    if (!dep || dep[2] === b.id) continue;
    const depB = town.find((q) => q.id === dep[2]);
    const depLabel = depB ? labelOf(R, depB) : "Depot";
    const prodLabel = labelOf(R, b);
    const key = `prod:${b.id}->${dep[2] || "d"}`;
    if (seenCorridors.has(key)) continue;
    seenCorridors.add(key);

    const isCart = HEAVY_PRODUCERS.has(b.type);
    const pathObj = H?.way ? H.way(fromPt, [dep[0], dep[1]]) : null;
    const pts = pathObj?.P?.length >= 2 ? pathObj.P : sampleStraight(fromPt, [dep[0], dep[1]]);
    const stats = analyzePath(R, pts, isCart, isPaved);
    if (!stats) continue;

    routes.push({
      id: key,
      source: "producer",
      label: `${prodLabel} → ${depLabel}`,
      corridor: `${prodLabel} ↔ ${depLabel}`,
      carrierKind: isCart ? "Cart" : "Porter",
      isCart,
      trafficWeight: isCart ? 2 : 1.4,
      ...stats,
      coords: stats.unpavedMid,
    });
  }

  /* Aggregate coverage */
  const totalDist = routes.reduce((a, r) => a + r.totalDist, 0);
  const totalPavedDist = routes.reduce((a, r) => a + r.pavedDist, 0);
  const corridorPavedPct = totalDist > 0 ? Math.round((totalPavedDist / totalDist) * 100) : (roadTiles > 0 ? 100 : 0);
  const avgTripSec = routes.length
    ? Math.round(routes.reduce((a, r) => a + r.curSec, 0) / routes.length)
    : 0;
  const totalSavedSec = Math.round(routes.reduce((a, r) => a + r.savedSec, 0));

  /* Slowest routes (longest current trip time) */
  const slowestRoutes = [...routes]
    .sort((a, b) => b.curSec - a.curSec || b.unpavedDist - a.unpavedDist)
    .slice(0, 8);

  /* Ranked road upgrade recommendations (deduplicated per corridor, highest time saved weighted by cart traffic) */
  const seenRecTarget = new Set();
  const recommendations = [...routes]
    .filter((r) => r.unpavedDist >= 2 && r.savedSec >= 1)
    .sort((a, b) => (b.savedSec * b.trafficWeight) - (a.savedSec * a.trafficWeight) || b.savedSec - a.savedSec)
    .filter((r) => {
      const norm = r.corridor.replace(/^Depot ↔ | ↔ Warehouse$| ↔ Granary$| ↔ Depot$/g, "").trim().toLowerCase();
      if (seenRecTarget.has(norm)) return false;
      seenRecTarget.add(norm);
      return true;
    })
    .slice(0, 6)
    .map((r) => {
      const tilesNeeded = Math.max(1, Math.ceil(r.unpavedDist));
      return {
        id: r.id,
        corridor: r.corridor,
        carrierKind: r.carrierKind,
        tilesNeeded,
        savedSec: Math.round(r.savedSec),
        pctFaster: r.pctFaster,
        curSec: Math.round(r.curSec),
        pavedSec: Math.round(r.pavedSec),
        coords: r.coords,
        reason: r.isCart
          ? `Pave ~${tilesNeeded} tiles so carts run +${cartRoadBoostPct}% faster — saves ${fmtSec(r.savedSec)} per trip.`
          : `Pave ~${tilesNeeded} tiles so porters run +${porterRoadBoostPct}% faster — saves ${fmtSec(r.savedSec)} per trip.`,
      };
    });

  /* Plain-words verdict */
  let statusTone = "ok";
  let status = routes.length
    ? `Road coverage at ${corridorPavedPct}% across ${routes.length} active ${routes.length === 1 ? "route" : "routes"}.`
    : `${fmtInt(roadTiles)} paved road ${roadTiles === 1 ? "tile" : "tiles"} — no active carrier routes yet.`;
  let suggestion = "Key depot-to-producer corridors are well paved.";

  if (routes.length && corridorPavedPct < 30) {
    statusTone = "bad";
    status = `Mostly unpaved (${corridorPavedPct}% paved) — carriers are losing time on dirt${mud > 0.2 ? " and mud" : ""}.`;
    suggestion = recommendations[0]
      ? `Top upgrade: pave ${recommendations[0].corridor} (~${recommendations[0].tilesNeeded} tiles) to save ${fmtSec(recommendations[0].savedSec)} per trip.`
      : `Carts move +${cartRoadBoostPct}% faster on paved road than on dirt.`;
  } else if (routes.length && corridorPavedPct < 65) {
    statusTone = "warn";
    status = `Partial road network (${corridorPavedPct}% paved) — ${recommendations.length} unpaved gaps slowing trips.`;
    suggestion = recommendations[0]
      ? `Best return: pave ${recommendations[0].corridor} to cut ${fmtSec(recommendations[0].savedSec)} (${recommendations[0].pctFaster}%) off each leg.`
      : "Connect your Warehouse to heavy producers (Lumber, Sawmill, Quarry) with paved roads.";
  } else if (mud > 0.25 && recommendations.length) {
    statusTone = "warn";
    status = `Wet ground is slowing off-road carts (${corridorPavedPct}% paved).`;
    suggestion = `Paving ${recommendations[0].corridor} avoids the mud penalty and saves ${fmtSec(recommendations[0].savedSec)} per trip.`;
  }

  return {
    summary: {
      roadTiles,
      roadTilesInProgress,
      corridorPavedPct,
      routesAnalyzed: routes.length,
      liveTrips: routes.filter((r) => r.source === "live").length,
      avgTripSec,
      totalSavedSec,
      mudPct: Math.round(mud * 100),
      cartRoadBoostPct,
      porterRoadBoostPct,
    },
    slowestRoutes,
    recommendations,
    status,
    statusTone,
    suggestion,
  };
}

export function renderRoadsSheet(el, data, { onGoTo, onOpenCarriers, onRefresh } = {}) {
  const s = data.summary;
  const nodes = [];

  /* Banner */
  nodes.push(el("div", { class: `rv-banner rv-${data.statusTone}`, role: "status", "data-roads-status": data.statusTone },
    el("b", {}, data.status),
    data.suggestion ? el("p", {}, data.suggestion) : null));

  /* 4-KPI Strip */
  nodes.push(el("div", { class: "rv-kpis" },
    el("div", { class: `rv-kpi${s.corridorPavedPct < 35 ? " is-bad" : s.corridorPavedPct < 65 ? " is-warn" : ""}` },
      el("span", {}, "Coverage"),
      el("b", {}, `${s.corridorPavedPct}%`),
      el("small", {}, "of routes")),
    el("div", { class: "rv-kpi" },
      el("span", {}, "Road tiles"),
      el("b", {}, fmtInt(s.roadTiles)),
      el("small", {}, s.roadTilesInProgress ? `+${s.roadTilesInProgress} laying` : "paved")),
    el("div", { class: "rv-kpi" },
      el("span", {}, "Avg leg"),
      el("b", {}, s.avgTripSec ? fmtSec(s.avgTripSec) : "Idle"),
      el("small", {}, `${s.routesAnalyzed} routes`)),
    el("div", { class: `rv-kpi${s.mudPct > 25 ? " is-warn" : ""}` },
      el("span", {}, "Road boost"),
      el("b", {}, `+${s.cartRoadBoostPct}%`),
      el("small", {}, s.mudPct > 20 ? `mud ${s.mudPct}%` : `foot +${s.porterRoadBoostPct}%`))));

  /* Best road upgrades */
  nodes.push(el("h3", { class: "rv-h" }, `Best road upgrades (${data.recommendations.length})`));
  if (data.recommendations.length) {
    const recList = el("div", { class: "rv-list" });
    for (const r of data.recommendations) {
      recList.append(el("div", { class: "rv-rec", "data-road-rec": r.id },
        el("div", { class: "rv-main" },
          el("div", { class: "rv-head" },
            el("b", {}, r.corridor),
            el("span", { class: "rv-pill save" }, `-${fmtSec(r.savedSec)}/trip`)),
          el("small", {}, r.reason)),
        onGoTo && r.coords
          ? el("button", { type: "button", class: "rv-go", onclick: () => onGoTo(r.coords[0], r.coords[1]) }, "See")
          : null));
    }
    nodes.push(recList);
  } else {
    nodes.push(el("p", { class: "rv-note" }, "No high-impact unpaved gaps found on active carrier corridors."));
  }

  /* Slowest routes */
  nodes.push(el("h3", { class: "rv-h" }, `Slowest routes (${data.slowestRoutes.length})`));
  if (data.slowestRoutes.length) {
    const rList = el("div", { class: "rv-list" });
    for (const r of data.slowestRoutes) {
      const tone = r.pavedPct < 35 ? "bad" : r.pavedPct < 70 ? "warn" : "ok";
      rList.append(el("div", { class: `rv-route tone-${tone}`, "data-road-route": r.id },
        el("div", { class: "rv-main" },
          el("div", { class: "rv-head" },
            el("b", {}, r.label),
            el("span", { class: `rv-pill tone-${tone}` }, `${fmtSec(r.curSec)} · ${r.pavedPct}% paved`)),
          el("small", {}, `${r.carrierKind} · ${r.totalDist} tiles (${r.unpavedDist} unpaved)`),
          el("div", { class: "rv-bar" }, el("i", { style: `width:${r.pavedPct}%` }))),
        onGoTo && r.coords
          ? el("button", { type: "button", class: "rv-go", onclick: () => onGoTo(r.coords[0], r.coords[1]) }, "See")
          : null));
    }
    nodes.push(rList);
  } else {
    nodes.push(el("p", { class: "rv-note" }, "No active carrier or producer routes to measure yet."));
  }

  /* Actions */
  const acts = el("div", { class: "acts rv-acts" });
  if (onOpenCarriers) acts.append(el("button", { type: "button", class: "act", onclick: onOpenCarriers }, "Carriers & queue"));
  if (onRefresh) acts.append(el("button", { type: "button", class: "act go", onclick: onRefresh }, "Refresh"));
  if (acts.childNodes.length) nodes.push(acts);

  return nodes;
}
