/* Unified Building, Person, Site & Catalog Detail Panel (fort144).
   Data pipeline + manifest-driven Gemini art slot + structured sections shared by
   placed buildings, construction sites, fields, people, and catalog/search previews. */
import { TYPES, isBuilding, isSurface, FOOT, sizable } from "./pieces.js";
import { MAKES, HOLDS, BEDS, ROOM, MORE, TRAINS, bulk, grown, lodges, planned, costOf, facts } from "./realm.js";
import { RECIPE, waysOf, SAYS } from "./trades.js";
import { stepsOf, rank, NAMED } from "./grades.js";
import { CALL, USE, goodsOf } from "./goods.js";
import { GROUPS, groupOf, forWhat, rateLine } from "./menu.js";
import { readPlan, cellsOf } from "./plan.js";
import { stateOf } from "./foreman.js";
import { CROPS, STAGE } from "./fields.js";
import { HOME_CAPS } from "./homestores.js";

let _manifest = null;
let _manifestPromise = null;

/** Lazily load the 138-type art & metadata manifest once; never throws. */
export function loadDetailManifest(fetchImpl = typeof fetch === "function" ? fetch : null) {
  if (_manifest) return Promise.resolve(_manifest);
  if (_manifestPromise) return _manifestPromise;
  if (!fetchImpl) return Promise.resolve(null);
  _manifestPromise = fetchImpl("./art/detail-art-manifest.json")
    .then((r) => (r && r.ok ? r.json() : null))
    .then((j) => { _manifest = j || null; return _manifest; })
    .catch(() => null).finally(() => { _manifestPromise = null; });
  return _manifestPromise;
}

export function getLoadedManifest() { return _manifest; }
export function setLoadedManifest(m) { _manifest = m || null; }

/** Resolve pre-generated Gemini art path (per-level first, then base) only when marked ready (prevents 404 spam). */
export function artUrlFor(type, manifest = _manifest, level = 1) {
  if (!type || !manifest || !manifest.items) return null;
  const item = manifest.items[type];
  if (!item) return null;
  if (item.levelArt && level != null) {
    const exact = item.levelArt[String(level)];
    if (exact && exact.artStatus === "ready" && exact.artPath) return exact.artPath;
  }
  if (item.levelArt) {
    const near=Object.entries(item.levelArt).filter(([,a])=>a.artStatus==="ready" && a.artPath)
      .sort(([a],[b])=>Math.abs(a-level)-Math.abs(b-level));
    if(near.length) return near[0][1].artPath;
  } else if (item.artStatus === "ready" && item.artPath) return item.artPath;
  return null;
}

/** Resolve pre-generated Gemini art path for clickable non-building world entities (prevents 404 spam). */
export function entityArtUrlFor(entityId, manifest = _manifest) {
  if (!entityId || !manifest || !Array.isArray(manifest.clickableEntities)) return null;
  const hit = manifest.clickableEntities.find((e) => e && e.id === entityId);
  if (hit && hit.artStatus === "ready" && hit.artPath) return hit.artPath;
  return null;
}

/** Resolve pre-generated Gemini art path for a resource or trade good (prevents 404 spam). */
export function goodArtUrlFor(goodKey, manifest = _manifest) {
  if (!goodKey || !manifest || !Array.isArray(manifest.goods)) return null;
  const hit = manifest.goods.find((g) => g && g.id === goodKey);
  if (hit && hit.artStatus === "ready" && hit.artPath) return hit.artPath;
  return null;
}

/** Map a townsfolk villager to their detail-panel entity art id. */
export function villagerEntityId(p, V) {
  if (!p) return "villager_worker";
  const look = V && typeof V.look === "function" ? V.look(p) : null;
  const age = V && typeof V.age === "function" ? V.age(p) : (p.age ?? 20);
  if ((look && look.who === "child") || age < 14) return "villager_child";
  const trade = String((V && typeof V.trade === "function" ? V.trade(p) : p.trade) || "").toLowerCase();
  if (/farm|field|plough|sow|reap|orchard|vineyard|pasture|shepherd/.test(trade)) return "villager_farmer";
  if (/build|mason|carpenter|foreman|wright|roof/.test(trade)) return "villager_builder";
  return "villager_worker";
}

/** Map a field crop key to its detail-panel entity art id (covers all 9 canonical CROPS). */
export function cropEntityId(crop) {
  return ["wheat", "rye", "barley", "oats", "beans", "greens", "hemp", "flax", "rest"].includes(crop) ? `crop_${crop}` : null;
}

/** Map a military/hero unit key (from realm.js U) to its detail-panel entity art id. */
export function unitEntityId(u) {
  const map = {
    lord: "lord_joseph",
    sebastian: "hero_sebastian",
    sylade: "hero_sylade",
    prometheus: "hero_prometheus",
    captain: "hero_captain",
    sword: "unit_swordsman",
    bow: "unit_archer",
    knight: "unit_knight",
    raider: "unit_raider",
    spear: "unit_spear",
    axe: "unit_axe",
    pike: "unit_pike",
    heavy: "unit_heavy",
    guard: "unit_guard",
    cross: "unit_cross",
    long: "unit_long",
    rider: "unit_rider",
    harch: "unit_harch",
    mender: "unit_mender",
    lamp: "unit_lamp",
    hunter: "unit_hunter",
    chief: "unit_chief",
  };
  return map[u] || null;
}

/** Build the art slot node: pre-generated Gemini art with automatic fallback to live 3D canvas/bust. */
export function detailArtNode(el, { type, entity, good, level = 1, label = "", manifest = _manifest, fallbackNode = null } = {}) {
  const attrs = { class: "dp-art-wrap", "data-art-type": type || "", "data-art-level": String(level || 1) };
  if (entity) attrs["data-art-entity"] = entity;
  if (good) attrs["data-art-good"] = good;
  const wrap = el("div", attrs);
  if (!manifest && typeof window!=="undefined") {
    if(fallbackNode) wrap.append(fallbackNode);
    loadDetailManifest().then(m=>{
      if(m && wrap.isConnected) wrap.replaceWith(detailArtNode(el,{type,entity,good,level,label,manifest:m,fallbackNode}));
    });
    return wrap;
  }
  const url = (good ? goodArtUrlFor(good, manifest) : null)
    || (entity ? entityArtUrlFor(entity, manifest) : null)
    || artUrlFor(type, manifest, level);
  if (url) {
    const img = el("img", {
      class: "dp-art",
      src: url,
      alt: label || (TYPES[type] ? TYPES[type].label : ""),
      loading: "lazy",
      decoding: "async",
    });
    // Keep the live portrait visible while the selected illustration decodes.
    if (fallbackNode && typeof window!=="undefined") {
      wrap.append(fallbackNode);
      img.onload=()=>fallbackNode.remove();
    }
    img.onerror = () => {
      wrap.classList.add("dp-art-fallback");
      wrap.removeAttribute?.("aria-label"); wrap.removeAttribute?.("tabindex"); wrap.removeAttribute?.("role");
      wrap.onkeydown=null;
      if (fallbackNode) wrap.replaceChildren(fallbackNode);
      else img.remove();
    };
    wrap.setAttribute?.("role","button");
    wrap.setAttribute?.("tabindex","0");
    wrap.setAttribute?.("aria-label","Enlarge "+img.alt);
    wrap.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();wrap.click();} };
    wrap.append(img);
  } else {
    wrap.classList.add("dp-art-fallback");
    if (fallbackNode) wrap.append(fallbackNode);
  }
  return wrap;
}

const goodLabel = (g) => {
  const raw = CALL[g] || SAYS[g] || g;
  return raw ? raw[0].toUpperCase() + raw.slice(1) : "";
};

const fmtNum = (n) => {
  if (!Number.isFinite(n)) return "0";
  return Math.abs(n) >= 10 || Number.isInteger(n)
    ? Math.round(n).toLocaleString("en-US")
    : (Math.round(n * 10) / 10).toLocaleString("en-US");
};

/** Compute floors for a building from peek info, custom plan, wall stack, or default 1. */
export function floorsFor({ b, type, stackHeight = 1, peekInfo = null } = {}) {
  if (peekInfo && peekInfo.floors > 0) return peekInfo.floors;
  if (type === "wall" && stackHeight > 0) return stackHeight;
  const p = b && planned(b);
  if (p) {
    try {
      const cells = cellsOf(p);
      const hi = Math.max(1, ...cells.map((c) => (c[2] <= 3 ? c[2] : 1)));
      if (hi > 0) return hi;
    } catch (_) { /* fall through */ }
  }
  return 1;
}

/** Compute footprint { w, d, text } for a placed building or catalog type. */
export function footprintFor({ b, type } = {}) {
  if (b && Array.isArray(b.foot) && b.foot.length >= 4) {
    const w = b.foot[2], d = b.foot[3];
    return { w, d, text: `${w}×${d}` };
  }
  const f = FOOT[type];
  if (Array.isArray(f) && f.length >= 2) {
    return { w: f[0], d: f[1], text: `${f[0]}×${f[1]}` };
  }
  return { w: 1, d: 1, text: "1×1" };
}

/** Extract normalized production inputs/outputs/rate strictly from realm.js MAKES & trades.js RECIPE. */
export function productionFor({ R, b, type, level = 1 } = {}) {
  const m = MAKES[type];
  const rec = RECIPE[type];
  if (!m && !rec) return null;

  const paused = Boolean(R && b && R.stopped && R.stopped[b.id]);
  const inputs = [];
  const outputs = [];
  const scale = MORE(level) * grown(bulk(b));

  if (m) {
    for (const r of ["wood", "stone", "food", "iron", "gold", "clay", "sand"]) {
      if (m[r] > 0) {
        outputs.push({ key: r, label: goodLabel(r), perMin: Math.round(m[r] * scale * 10) / 10 });
      }
    }
  }

  if (rec) {
    let ways = [];
    try {
      const y = R && b && R.yards ? R.yards.get(b.id) : null;
      ways = R ? waysOf(R, type, y) : (Array.isArray(rec.ways) ? rec.ways : rec.need ? [rec] : []);
    } catch (_) {
      ways = Array.isArray(rec.ways) ? rec.ways : rec.need ? [rec] : [];
    }
    const primary = ways[0];
    if (primary && primary.need) {
      for (const [g, amt] of Object.entries(primary.need)) {
        if (amt > 0) inputs.push({ key: g, label: goodLabel(g), amount: amt });
      }
    }
    if (!outputs.length && rec.tells) {
      outputs.push({ key: type, label: rec.tells[0].replace(/ a minute| per minute/gi, ""), perMin: Math.round(rec.tells[1] * scale * 10) / 10 });
    }
  }

  const rateText = rateLine(type) || "";
  let statusText = paused ? "Paused" : "";
  if (!paused && rec && R && b && R.trades) {
    try { statusText = R.trades.say(b) || ""; } catch (_) { /* ignore */ }
  }

  return {
    inputs,
    outputs,
    rateText,
    statusText,
    paused,
    handsRequired: m && m.hands ? m.hands : 0,
  };
}

/** Extract storage caps, town totals, and building yard goods. */
export function storageFor({ R, b, type, level = 1 } = {}) {
  const holds = [];
  const h = HOLDS[type];
  if (h) {
    const mult = ROOM(level) * (b ? grown(bulk(b)) : 1);
    for (const [r, base] of Object.entries(h)) {
      const share = Math.round(base * mult);
      const have = R && R.res ? Math.floor(R.res[r] || 0) : null;
      const cap = R && R.cap ? Math.round(R.cap[r] || 0) : null;
      holds.push({ key: r, label: goodLabel(r), share, have, cap });
    }
  }

  const yard = [];
  if (R && b && R.yards && R.yards.has(b.id)) {
    const y = R.yards.get(b.id);
    if (y && y.goods) {
      for (const [g, amt] of Object.entries(y.goods)) {
        if (amt >= 1) yard.push({ key: g, label: goodLabel(g), amount: Math.floor(amt) });
      }
    }
  }

  return holds.length || yard.length ? { holds, yard } : null;
}

/** Build the complete normalized detail payload for any building, site, field, or catalog item. */
export function detailData({
  R = null,
  b = null,
  type = b ? b.type : "",
  level = b ? (b.level || 1) : 1,
  stackHeight = 1,
  jobId = null,
  field = null,
  peekInfo = null,
  manifest = _manifest,
} = {}) {
  const T = TYPES[type];
  if (!T) return null;
  const grpId = groupOf(type);
  const grp = GROUPS.find((g) => g.id === grpId);
  const steps = stepsOf(type);
  const [stepRank, maxLevel] = rank(type, level);
  const planStr = b ? planned(b) : "";
  const isCatalog = !b && !jobId && !field;

  const V = R && R.people ? R.people : null;
  const staffList = V && b ? V.staff(b.id) : [];
  const homeList = V && b ? V.home(b.id) : [];
  const reqHands = Math.round((MAKES[type]?.hands || 0) * grown(bulk(b)) * 2) / 2;
  const bedCap = BEDS[type] ? lodges(type, level, b ? bulk(b) : 1) : 0;

  const production = productionFor({ R, b, type, level });
  const storage = storageFor({ R, b, type, level });

  let homeGoods = [];
  if (R && R.homes && b && HOME_CAPS[type]) {
    try { homeGoods = R.homes.cardRows(b) || []; } catch (_) { homeGoods = []; }
  }

  let garden = null;
  if (field && CROPS[field.crop]) {
    const F = R && R.fields;
    const stageIdx = F ? F.stage(field) : 0;
    const nextYield = F ? F.next(field) : null;
    garden = {
      crop: field.crop,
      cropName: CROPS[field.crop].name,
      tiles: field.tiles ? field.tiles.length : 1,
      phase: field.ph,
      stageLabel: STAGE(field.crop, stageIdx),
      soilPct: Math.round((field.soil ?? 1) * 100),
      nextYield,
    };
  }

  let construction = null;
  const wid = jobId || (b && b.id);
  const w = wid && R && R.works ? R.works[wid] : null;
  if (w) {
    const st = stateOf(R, wid, w);
    const need = w.need || {};
    const got = w.got || {};
    const coming = R.haul && w.need ? R.haul.coming(wid) : {};
    const materials = USE.filter((g) => need[g]).map((g) => ({
      key: g,
      label: goodLabel(g),
      delivered: Math.round(got[g] || 0),
      needed: Math.round(need[g]),
      coming: Math.round(coming[g] || 0),
    }));
    construction = {
      id: wid,
      kind: w.k,
      stage: st.line,
      more: st.more || "",
      pct: st.pct,
      priority: !!w.pri,
      held: !!w.held,
      materials,
    };
  }

  const baseCost = costOf(type, level);
  const costGoods = baseCost ? goodsOf(baseCost, type, level) : null;

  return {
    type,
    label: T.label,
    group: grpId,
    groupName: grp ? grp.name : "",
    purpose: forWhat(type),
    isCatalog,
    isBuilding: isBuilding(type),
    isSurface: isSurface(type),
    sizable: sizable(type),
    level,
    stepRank,
    maxLevel,
    levelName: NAMED[type] ? (NAMED[type][steps[stepRank - 1]] || NAMED[type][level] || "") : "",
    footprint: footprintFor({ b, type }),
    floors: floorsFor({ b, type, stackHeight, peekInfo }),
    paused: Boolean(production && production.paused),
    canPause: Boolean(MAKES[type] || RECIPE[type]),
    workers: (reqHands > 0 || staffList.length > 0)
      ? { assigned: staffList.length, required: reqHands }
      : null,
    residents: (bedCap > 0 || homeList.length > 0)
      ? { assigned: homeList.length, capacity: bedCap }
      : null,
    production,
    storage,
    homeGoods,
    garden,
    construction,
    facts: facts(type, level, planStr),
    cost: costGoods,
    art: {
      url: artUrlFor(type, manifest, level),
      status: manifest && manifest.items && manifest.items[type] ? manifest.items[type].artStatus : "missing",
    },
  };
}

/** Render compact metadata pills + structured detail sections into a DocumentFragment/array of nodes. */
export function renderDetailSections(el, data, { skipStorage = false, skipProduction = false, skipPurpose = false } = {}) {
  if (!data) return [];
  const out = [];

  // 1. Metadata pill strip (Footprint, Floors, Workers, Residents, Status)
  const pills = [];
  if (!data.isCatalog && data.groupName) pills.push(el("span", { class: "dp-pill" }, data.groupName));
  if (data.isBuilding || data.footprint.w > 1 || data.footprint.d > 1) {
    pills.push(el("span", { class: "dp-pill" }, `${data.footprint.text} tiles`));
  }
  if (data.floors > 1) {
    pills.push(el("span", { class: "dp-pill" }, `${data.floors} floors`));
  }
  if (data.workers) {
    const wText = data.type === "quarry" && data.workers.required === .5
      ? "1 worker per 2 tiles" : data.isCatalog
      ? `${data.workers.required} ${data.workers.required === 1 ? "worker" : "workers"}`
      : `Workers ${data.workers.assigned}/${data.workers.required}`;
    pills.push(el("span", { class: "dp-pill" }, wText));
  }
  if (data.residents) {
    const rText = data.isCatalog
      ? `${data.residents.capacity} beds`
      : `Residents ${data.residents.assigned}/${data.residents.capacity}`;
    pills.push(el("span", { class: "dp-pill" }, rText));
  }
  if (data.paused) {
    pills.push(el("span", { class: "dp-pill dp-pill-warn" }, "Paused"));
  }
  if (pills.length) out.push(el("div", { class: "dp-meta", role: "group", "aria-label": "Details" }, ...pills));

  // 2. Purpose line for catalog preview
  if (!skipPurpose && data.isCatalog && data.purpose) {
    out.push(el("p", { class: "dp-purpose" }, data.purpose));
  }

  // 3. Production inputs -> outputs
  if (!skipProduction && data.production && (data.production.inputs.length || data.production.outputs.length || data.production.paused)) {
    const p = data.production;
    const rows = [];
    if (p.inputs.length) {
      rows.push(el("div", { class: "dp-row" },
        el("span", {}, "Inputs"),
        el("b", {}, p.inputs.map((i) => `${fmtNum(i.amount)} ${i.label.toLowerCase()}`).join(" + "))));
    }
    if (p.outputs.length) {
      rows.push(el("div", { class: "dp-row" },
        el("span", {}, "Outputs"),
        el("b", {}, p.outputs.map((o) => `${fmtNum(o.perMin)}/m ${o.label.toLowerCase()}`).join(" · "))));
    }
    if (p.paused) {
      rows.push(el("div", { class: "dp-row dp-row-warn" },
        el("span", {}, "Status"),
        el("b", {}, "Production paused")));
    }
    if (rows.length) {
      out.push(el("div", { class: "dp-sec", "data-sec": "production" },
        el("h4", {}, "Production at base rate"),
        ...rows));
    }
  }

  // 4. Storage contents / caps & yard staging
  if (!skipStorage && data.storage) {
    const rows = [];
    for (const h of data.storage.holds) {
      const val = !data.isCatalog && h.have !== null && h.cap !== null
        ? `${fmtNum(h.have)} / ${fmtNum(h.cap)} (+${fmtNum(h.share)})`
        : `+${fmtNum(h.share)} cap`;
      rows.push(el("div", { class: "dp-row" }, el("span", {}, h.label), el("b", {}, val)));
    }
    for (const y of data.storage.yard) {
      rows.push(el("div", { class: "dp-row" }, el("span", {}, `${y.label} at door`), el("b", {}, fmtNum(y.amount))));
    }
    if (rows.length) {
      out.push(el("div", { class: "dp-sec", "data-sec": "storage" },
        el("h4", {}, data.isCatalog ? "Storage added" : "Storage · town total and building share"),
        ...rows));
    }
  }

  return out;
}

/** Deterministic runtime audit of all 138 TYPES for metadata and art mapping. */
export function auditAllTypes(manifest = _manifest) {
  const keys = Object.keys(TYPES);
  const missingMetadata = [];
  const missingArt = [];
  const readyArt = [];
  const missingFootprint = [];

  for (const type of keys) {
    const T = TYPES[type];
    const purpose = forWhat(type);
    const grp = groupOf(type);
    if (!T || !T.label || !purpose || !grp) missingMetadata.push(type);
    if (artUrlFor(type, manifest)) readyArt.push(type);
    else missingArt.push(type);
    if (isBuilding(type) && !FOOT[type]) missingFootprint.push(type);
  }

  return {
    totalTypes: keys.length,
    missingMetadata,
    readyArt,
    missingArt,
    missingFootprint,
  };
}
