/* Read-only Argus asset catalog over shipped manifests.
   Reconciles all 512 Fort illustrated detail plates without modifying economy, saves, or plates.
   Joseph override 2026-12-28: Titan coin photos are browsable here; Midas stays protected. */

export const PAGE_SIZE = 48;
export const EXPECTED_FORT_TOTAL = 512;
export const FORT_ART_BASE = "../../mythos/fort/";
export const GEMINI_ART_BASE = "../../mythos/fort/art/gemini/";
export const TITAN_BASE = "https://jpavia10.github.io/titan-reliquary/";
export const TITAN_INDEX_URL = TITAN_BASE + "data/index.json";

export const CATEGORIES = Object.freeze(["building", "goods", "unit", "world", "coin"]);
export const CATEGORY_LABELS = Object.freeze({
  building: "Building",
  goods: "Goods",
  unit: "Unit",
  world: "World",
  coin: "Coin",
});

export const PROJECT_SOURCES = Object.freeze([
  { id: "fort", label: "Fort (512 plates)" },
  { id: "gemini", label: "Gemini artwork" },
  { id: "titan", label: "Titan coin photos" },
]);

export const GEMINI_CHAPTERS = (
  "Kilns and masonry|Dairy and preservation|Glass and ink|Inside the fort|Towers|The garrison|" +
  "Road and river|Townsfolk|Civic life|Trades and markets|Fields and mills|Homes|Defences|" +
  "Sacred places|Rooms and workshops|Soldiers|People at work|Officers|Wildlife|Materials|" +
  "Orchards and crops|Trees|Street furniture|The valley|Life in town|In the streets|Settlements|" +
  "Ruins|Arrival|Cartography|Goods and signs|Winter|Craftspeople|Public works|Trade goods|" +
  "Movement|Building surfaces|Lifting gear|Rooflines|Fields|Undergrowth|Herds|On campaign|" +
  "Siege engines|Arms|Tools|Beds|Furnishings|Clothes|Portraits|Merchant camps|The fire bearer|" +
  "Banners and towns|Journeys|Weathering|Fire and dust|Before and after|The chronicle|" +
  "The valley in paint|Interface fittings|Feast days|Street and trade"
).split("|");

const ENTITY_NAMES = Object.freeze({
  lord_joseph: "Lord Joseph",
  villager_worker: "Worker",
  villager_farmer: "Farmer",
  villager_builder: "Builder",
  villager_child: "Child",
  unit_militia: "Militia",
  unit_swordsman: "Swordsman",
  unit_archer: "Archer",
  unit_knight: "Knight",
  unit_raider: "Raider",
  unit_spear: "Spearman",
  unit_axe: "Axeman",
  unit_pike: "Pikeman",
  unit_heavy: "Heavy Infantry",
  unit_guard: "Guard",
  unit_cross: "Crossbowman",
  unit_long: "Longbowman",
  unit_rider: "Rider",
  unit_harch: "Horse Archer",
  unit_mender: "Mender",
  unit_lamp: "Lamplighter",
  unit_hunter: "Hunter",
  unit_chief: "Raider Chief",
  hero_sebastian: "Hero Sebastian",
  hero_sylade: "Hero Sylade",
  hero_prometheus: "Hero Prometheus",
  hero_captain: "Captain",
  haul_cart: "Haul Cart",
  trade_caravan: "Trade Caravan",
  trade_ship: "Trade Ship",
  construction_site: "Construction Site",
  raider_camp: "Raider Camp",
  wood_grove: "Wood Grove",
  crop_wheat: "Wheat Crop",
  crop_barley: "Barley Crop",
  crop_hemp: "Hemp Crop",
  crop_flax: "Flax Crop",
  crop_beans: "Beans Crop",
  crop_rye: "Rye Crop",
  crop_oats: "Oats Crop",
  crop_greens: "Greens Crop",
  crop_rest: "Fallow Field",
});

function titleize(raw) {
  return String(raw || "")
    .replace(/^(unit|villager|hero|crop)_/, "")
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export function classifyItemCategory(item) {
  if (!item || typeof item !== "object") return "world";
  if (item.category === "building") return "building";
  if (item.category === "other" && item.group !== "nature") return "building";
  return "world";
}

export function classifyEntityCategory(entity) {
  const id = String(entity?.id || "");
  if (/^(lord_|villager_|unit_|hero_)/.test(id)) return "unit";
  return "world";
}

export function formatFootprint(fp) {
  if (!fp || typeof fp !== "object") return "Not recorded";
  if (Number.isFinite(fp.w) && Number.isFinite(fp.d)) {
    return `${fp.w} × ${fp.d} tiles${fp.explicit ? " (explicit)" : " (default)"}`;
  }
  return fp.explicit ? "Explicit (variable / multi-tile)" : "Not recorded";
}

export function buildFortPlates(manifest, artBase = FORT_ART_BASE) {
  if (!manifest || typeof manifest !== "object") {
    throw new Error("Detail art manifest is missing or invalid.");
  }
  const plates = [];
  const counts = {
    total: 0,
    building: 0,
    goods: 0,
    unit: 0,
    world: 0,
    levelPlates: 0,
    goodsPlates: 0,
    entityPlates: 0,
    manifestTotal: Number(manifest.totalPlates) || 0,
    manifestReady: Number(manifest.totalReadyPlates) || 0,
    manifestMissing: Number(manifest.missingPlateCount) || 0,
  };

  const items = manifest.items && typeof manifest.items === "object" ? manifest.items : {};
  for (const [typeKey, item] of Object.entries(items)) {
    const type = item.type || typeKey;
    const label = item.label || titleize(type);
    const category = classifyItemCategory(item);
    const levels = Array.isArray(item.levels) ? item.levels : [];
    const levelArt = item.levelArt && typeof item.levelArt === "object" ? item.levelArt : {};
    for (const lv of levels) {
      const entry = levelArt[String(lv)];
      const artPath = entry?.artPath || `art/detail/${type}-lv${lv}.svg`;
      plates.push({
        id: `${type}-lv${lv}`,
        source: "fort",
        sourceLabel: "Fort",
        category,
        manifestCategory: item.category || "building",
        group: item.group || "",
        buildingType: type,
        buildingTypeLabel: label,
        level: Number(lv),
        maxLevel: Number.isFinite(item.maxLevel) ? item.maxLevel : null,
        name: `${label} · Level ${lv}`,
        shortName: label,
        purpose: item.purpose || "",
        artPath,
        artUrl: artBase + artPath,
        artStatus: entry?.artStatus || "ready",
        width: 640,
        height: 480,
        footprint: item.footprint || null,
        hasModel: Boolean(item.hasModel),
        hasInterior: Boolean(item.hasInterior),
        flags: item.flags || null,
        kind: "level-plate",
      });
      counts[category]++;
      counts.levelPlates++;
    }
  }

  const goods = Array.isArray(manifest.goods) ? manifest.goods : [];
  for (const g of goods) {
    const artPath = g.artPath || `art/detail/good-${g.id}.svg`;
    plates.push({
      id: `good-${g.id}`,
      source: "fort",
      sourceLabel: "Fort",
      category: "goods",
      manifestCategory: g.category || "ware",
      group: g.category || "goods",
      buildingType: "",
      buildingTypeLabel: "",
      level: null,
      maxLevel: null,
      name: g.label || titleize(g.id),
      shortName: g.label || titleize(g.id),
      purpose: `${titleize(g.category || "good")} tracked in The Fort stores and trade.`,
      artPath,
      artUrl: artBase + artPath,
      artStatus: g.artStatus || "ready",
      width: 640,
      height: 480,
      footprint: null,
      hasModel: false,
      hasInterior: false,
      flags: null,
      kind: "good",
    });
    counts.goods++;
    counts.goodsPlates++;
  }

  const entities = Array.isArray(manifest.clickableEntities) ? manifest.clickableEntities : [];
  for (const e of entities) {
    const category = classifyEntityCategory(e);
    const label = ENTITY_NAMES[e.id] || titleize(e.id);
    const artPath = e.artPath || `art/detail/entity-${e.id}.svg`;
    plates.push({
      id: `entity-${e.id}`,
      source: "fort",
      sourceLabel: "Fort",
      category,
      manifestCategory: "entity",
      group: category === "unit" ? "people & garrison" : "world & field",
      buildingType: "",
      buildingTypeLabel: "",
      level: null,
      maxLevel: null,
      name: label,
      shortName: label,
      purpose: category === "unit"
        ? "Inspectable character, villager, hero, or garrison unit in The Fort."
        : "Inspectable world feature, transport, camp, or field in The Fort.",
      artPath,
      artUrl: artBase + artPath,
      artStatus: e.artStatus || "ready",
      width: 640,
      height: 480,
      footprint: null,
      hasModel: false,
      hasInterior: false,
      flags: null,
      kind: "entity",
    });
    counts[category]++;
    counts.entityPlates++;
  }

  counts.total = plates.length;
  const sumCategories = counts.building + counts.goods + counts.unit + counts.world;
  const reconciled =
    counts.total === EXPECTED_FORT_TOTAL &&
    sumCategories === EXPECTED_FORT_TOTAL &&
    counts.total === counts.manifestTotal &&
    counts.manifestReady === EXPECTED_FORT_TOTAL &&
    counts.manifestMissing === 0;

  return { plates, counts, reconciled };
}

function classifyGeminiChapter(groupNum) {
  if ([1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14, 15, 34, 37, 39, 44].includes(groupNum)) return "building";
  if ([20, 31, 35, 45, 46, 47, 48, 49].includes(groupNum)) return "goods";
  if ([6, 8, 16, 17, 18, 33, 43, 50, 52].includes(groupNum)) return "unit";
  return "world";
}

export function buildGeminiArtwork(geminiIndex, artBase = GEMINI_ART_BASE) {
  if (!geminiIndex || typeof geminiIndex !== "object") return [];
  const sheets = [];
  const keys = Object.keys(geminiIndex).sort((a, b) => Number(a) - Number(b));
  for (const key of keys) {
    const groupNum = Number(key);
    const names = Array.isArray(geminiIndex[key]) ? geminiIndex[key] : [];
    if (!names.length) continue;
    const chapter = GEMINI_CHAPTERS[groupNum - 1] || `Chapter ${groupNum}`;
    const category = classifyGeminiChapter(groupNum);
    const pageCount = Math.ceil(names.length / 9);
    for (let page = 0; page < pageCount; page++) {
      const slice = names.slice(page * 9, (page + 1) * 9);
      const filename = `${groupNum}-${page}.webp`;
      sheets.push({
        id: `gemini-${groupNum}-${page}`,
        source: "gemini",
        sourceLabel: "Gemini artwork",
        category,
        manifestCategory: "gemini-atlas",
        group: `Chapter ${groupNum}`,
        buildingType: "",
        buildingTypeLabel: "",
        level: null,
        maxLevel: null,
        name: pageCount > 1 ? `${chapter} (Sheet ${page + 1}/${pageCount})` : chapter,
        shortName: chapter,
        purpose: `Packed workshop book sheet containing: ${slice.map((n) => n.replaceAll("_", " ")).join(", ")}.`,
        artPath: `art/gemini/${filename}`,
        artUrl: artBase + filename,
        artStatus: "ready",
        width: null,
        height: null,
        footprint: null,
        hasModel: false,
        hasInterior: false,
        flags: null,
        kind: "gemini-sheet",
        sheetEntries: slice,
      });
    }
  }
  return sheets;
}


export function buildTitanCoins(index, titanBase = TITAN_BASE) {
  if (!index || typeof index !== "object") return [];
  const coins = [];
  const seen = new Set();
  for (const key of ["flips", "bullion", "tokens", "sets", "stamps", "albums", "coins"]) {
    const rows = Array.isArray(index[key]) ? index[key] : [];
    for (const c of rows) {
      if (!c || typeof c !== "object" || typeof c.thumb !== "string" || !c.thumb) continue;
      const scan = String(c.scan || c.id || c.ser || coins.length + 1);
      const id = `titan-${scan}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const label = c.label || [c.country, c.year, c.denom].filter(Boolean).join(" · ") || scan;
      coins.push({
        id, source: "titan", sourceLabel: "Titan Reliquary", category: "coin",
        manifestCategory: c.kind || key, group: c.country || c.continent || key,
        buildingType: "", buildingTypeLabel: "", level: null, maxLevel: null,
        name: `${scan} · ${label}`, shortName: label,
        purpose: [c.ser, c.face, c.status].filter(Boolean).join(" · "),
        artPath: c.thumb, artUrl: titanBase + c.thumb.replace(/^\//, ""),
        artStatus: "ready", width: null, height: null, footprint: null,
        hasModel: false, hasInterior: false, flags: null, kind: "titan-coin",
      });
    }
  }
  return coins;
}

export function extractFilterOptions(plates, source = "fort") {
  const scoped = plates.filter((p) => !source || p.source === source);
  const typeMap = new Map();
  const levelSet = new Set();
  for (const p of scoped) {
    if (p.buildingType) typeMap.set(p.buildingType, p.buildingTypeLabel || p.buildingType);
    if (p.level !== null && p.level !== undefined) levelSet.add(p.level);
  }
  const buildingTypes = [...typeMap.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const levels = [...levelSet].sort((a, b) => a - b);
  return { buildingTypes, levels };
}

export function filterCatalog(
  plates,
  { source = "fort", category = "", buildingType = "", level = "", query = "", page = 0, pageSize = PAGE_SIZE } = {}
) {
  const terms = String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  const lvFilter = level === "" || level === null || level === undefined ? null : Number(level);

  const sourceScoped = plates.filter((p) => !source || p.source === source);
  const categoryCounts = { building: 0, goods: 0, unit: 0, world: 0, coin: 0, total: sourceScoped.length };
  for (const p of sourceScoped) {
    if (Object.hasOwn(categoryCounts, p.category)) categoryCounts[p.category]++;
  }

  const filtered = sourceScoped.filter((p) => {
    if (category && p.category !== category) return false;
    if (buildingType && p.buildingType !== buildingType) return false;
    if (lvFilter !== null && p.level !== lvFilter) return false;
    if (terms.length) {
      const hay = [
        p.name,
        p.shortName,
        p.id,
        p.buildingType,
        p.buildingTypeLabel,
        p.category,
        p.manifestCategory,
        p.group,
        p.purpose,
        p.artPath,
      ]
        .join(" ")
        .toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.max(0, Math.min(pages - 1, Number.isInteger(page) ? page : 0));
  return {
    total: filtered.length,
    sourceTotal: sourceScoped.length,
    pages,
    page: current,
    items: filtered.slice(current * pageSize, (current + 1) * pageSize),
    categoryCounts,
  };
}

export function plateRef(id) {
  return "argus/plate/" + encodeURIComponent(String(id));
}

export function plateIdFromHash(hash) {
  try {
    const m = /^#plate=([^&]+)$/.exec(hash || "");
    if (!m) return null;
    const id = decodeURIComponent(m[1]);
    return id && id.length <= 200 ? id : null;
  } catch {
    return null;
  }
}
