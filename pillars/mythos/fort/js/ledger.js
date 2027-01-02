/* The parts of his two pages that say why (homework FD-23): under each store where it came from and where it went, how many beds there are for how many people, and the page of everything that is being built. The words come from
   account.js and foreman.js; this only lays them out, and keeps the building works true while the page is open. */
import { fullSay, holds } from "./account.js"; import { gardenTiles, HOME_GOODS, HOME_ICONS, HOME_LABELS } from "./homestores.js"; import { crew, crewCount, crewSay, carriers, stateOf, beds, bedsLine, bedsSay, many, say, Cap } from "./foreman.js";
import { SHEET } from "./goodsheet.js"; import { WOOD, CALL } from "./goods.js"; import { allocateStorage } from "./inventory.js"; import { TYPES } from "./pieces.js"; import { DAY } from "./hours.js"; import { seasonAt, untilWinter } from "./winter.js"; import { HOLD, inTime } from "./journeys.js";
const big = (n) => Math.abs(Math.round(n)).toLocaleString("en-US");
const cap1 = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
/* one store: what a minute brings, beside its name */ export const storeRate = (R, r) => { const v = (R.rate && R.rate[r]) || 0; return Math.abs(v) < .05 ? "Nothing coming in" : `About ${v > 0 ? "+" : "−"}${Math.abs(v) < 10 ? Math.abs(v).toFixed(1) : big(v)} a minute`; };
const DISH_NAME = { fruit: "apples", bread: "bread", greens: "greens", wheat: "wheat", rye: "rye", oats: "oats", barley: "barley", beans: "beans", peas: "peas", eggs: "eggs", fish: "fish", venison: "venison", ham: "ham", mutton: "mutton", honey: "honey", grain: "grain", meat: "meat" };
const SUB_LABELS = {
  logs: "Timber", beams: "Beams", planks: "Planks", firewood: "Firewood", charcoal: "Charcoal", barrels: "Barrels", furniture: "Furniture",
  stone: "Rough stone", ashlar: "Squared blocks", brick: "Bricks", lime: "Lime", clay: "Clay", rooftile: "Roof tiles", sand: "Sand", pots: "Pots", glass: "Glass",
  food: "Provisions", flour: "Flour", cheese: "Cheese", smoked: "Smoked meat", milk: "Milk", grapes: "Grapes", salt: "Salt", beer: "Beer", cider: "Cider", mead: "Mead", wine: "Wine",
  iron: "Iron bars", ore: "Iron ore", coal: "Coal", tools: "Tools", arms: "Weapons", mail: "Armor", shoes: "Horseshoes", arrows: "Arrows",
  gold: "Gold coin", silver: "Silver", jewels: "Jewels", silk: "Silk", spice: "Spice", tea: "Tea", porcelain: "Porcelain", indigo: "Indigo", ivory: "Ivory", amber: "Amber", furs: "Furs", books: "Books",
};
/* Crisp inline SVG icons for every sub-resource (especially food larder varieties not in goods.webp) and fallback when sprite sheet is absent. */
export const SUB_ICONS = Object.freeze({
  wheat:    { c: "#e6be5c", d: "M12 21V5M12 7c-2.5 0-4-1.5-4-3.5 2.2 0 4 1.3 4 3.5zm0 0c2.5 0 4-1.5 4-3.5-2.2 0-4 1.3-4 3.5zm0 4.5c-2.6 0-4.2-1.4-4.2-3.4 2.2 0 4.2 1.2 4.2 3.4zm0 0c2.6 0 4.2-1.4 4.2-3.4-2.2 0-4.2 1.2-4.2 3.4zm0 4.5c-2.4 0-4-1.4-4-3.2 2.1 0 4 1.2 4 3.2zm0 0c2.4 0 4-1.4 4-3.2-2.1 0-4 1.2-4 3.2z" },
  rye:      { c: "#d4a957", d: "M12 21V4M12 6l-3.5-2M12 6l3.5-2M12 10l-4-2M12 10l4-2M12 14l-4-2M12 14l4-2M12 18l-3-1.5M12 18l3-1.5" },
  oats:     { c: "#dfc47b", d: "M12 21V5M12 7c-3 .5-5 2-5 4M12 7c3 .5 5 2 5 4M12 12c-3 .6-5 2-5 4M12 12c3 .6 5 2 5 4M7 11v2M17 11v2M7 16v2M17 16v2" },
  barley:   { c: "#d8ae52", d: "M12 21V5M9 5l3 3 3-3M8.5 9.5L12 13l3.5-3.5M8.5 14L12 17.5 15.5 14" },
  grain:    { c: "#e2b959", d: "M12 21V6M12 8c-3 0-4.5-1.5-4.5-3.5C10 4.5 12 6 12 8zm0 0c3 0 4.5-1.5 4.5-3.5C14 4.5 12 6 12 8zm0 5c-3 0-4.5-1.5-4.5-3.5C10 9.5 12 11 12 13zm0 0c3 0 4.5-1.5 4.5-3.5C14 9.5 12 11 12 13z" },
  bread:    { c: "#d99b52", d: "M4 15c0-4 3.5-7 8-7s8 3 8 7v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2zM8 10.5l1.5 3M12 9.5l1.5 3.5M16 10.5l1 3" },
  fruit:    { c: "#d95b4b", d: "M12 7c2.5-1.5 6 0 6 4.5 0 4-2.5 8-5 8-.8 0-1-.4-1-.4s-.2.4-1 .4c-2.5 0-5-4-5-8 0-4.5 3.5-6 6-4.5zM12 7c0-2 1.2-3.5 3-4" },
  apples:   { c: "#d95b4b", d: "M12 7c2.5-1.5 6 0 6 4.5 0 4-2.5 8-5 8-.8 0-1-.4-1-.4s-.2.4-1 .4c-2.5 0-5-4-5-8 0-4.5 3.5-6 6-4.5zM12 7c0-2 1.2-3.5 3-4" },
  greens:   { c: "#74b362", d: "M12 21V9M12 18c-5 0-7-3.5-7-8.5 4.5 0 7 2.5 7 8.5zm0-2c5 0 7-3.5 7-8.5-4.5 0-7 2.5-7 8.5z" },
  beans:    { c: "#9c7c54", d: "M9 6c-3 1-4.5 5-3 9 1 3 4 4.5 6.5 3.5 1.5-.6 2-2 1.3-3.2-.8-1.3-.3-2.5.8-3.3 1.8-1.2 2.2-3.8.5-5.3C13.5 5.3 11 5.3 9 6z" },
  peas:     { c: "#82b866", d: "M5 17c3 2.5 11 0 14-9-4.5-2.5-11.5.5-14 9zM9.5 14.5h.1M12.5 12.5h.1M15 10h.1" },
  eggs:     { c: "#efe4cc", d: "M12 4c-3.3 0-6 5.2-6 9.5A6 6 0 0 0 18 13.5C18 9.2 15.3 4 12 4z" },
  fish:     { c: "#7faec7", d: "M3 12s4-5 10-5c3.5 0 6 2 8 5-2 3-4.5 5-8 5-6 0-10-5-10-5zm0 0l-1-3m1 3l-1 3M16 11h.1" },
  venison:  { c: "#b55d4c", d: "M6 15c0-4 3.5-7 8-7 2.8 0 5 1.7 5 4.2 0 3.3-3.5 6.8-8.5 6.8-2.5 0-4.5-1.5-4.5-4zM14 11.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" },
  ham:      { c: "#c96c5a", d: "M5 14c0-4 3.5-7 8-7 3 0 5.5 2 5.5 4.5 0 3.5-3.5 7-8.5 7C7 18.5 5 16.5 5 14zM14 11a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z" },
  mutton:   { c: "#c4755e", d: "M6 15c0-4 3-7 7.5-7 3 0 5.5 2 5.5 4.5 0 3.5-3.5 6.5-8.5 6.5-2.5 0-4.5-1.5-4.5-4z" },
  meat:     { c: "#c26352", d: "M6 15c0-4 3-7 7.5-7 3 0 5.5 2 5.5 4.5 0 3.5-3.5 6.5-8.5 6.5-2.5 0-4.5-1.5-4.5-4z" },
  honey:    { c: "#e6a83a", d: "M8 5h8l1 3.5c1.5 1.5 2 3.5 2 6 0 3-2.5 5.5-7 5.5s-7-2.5-7-5.5c0-2.5.5-4.5 2-6L8 5zm-1 5h10" },
  food:     { c: "#e2b959", d: "M12 21V6M12 8c-3 0-4.5-1.5-4.5-3.5C10 4.5 12 6 12 8zm0 0c3 0 4.5-1.5 4.5-3.5C14 4.5 12 6 12 8zm0 5c-3 0-4.5-1.5-4.5-3.5C10 9.5 12 11 12 13zm0 0c3 0 4.5-1.5 4.5-3.5C14 9.5 12 11 12 13z" },
  logs:     { c: "#a67546", d: "M4 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0zm2-2h12a2 2 0 0 1 0 4H6m3-4a2 2 0 1 1 0-4h9a2 2 0 0 1 0 4" },
  beams:    { c: "#bd8b52", d: "M4 8l12-3 4 2-12 3-4-2zm0 0v5l4 2v-5m4 2l12-3v5l-12 3" },
  planks:   { c: "#cca068", d: "M3 9h18v3H3V9zm0 5h18v3H3v-3z" },
  firewood: { c: "#e07b42", d: "M12 3c2 2.5 3.5 4.5 3.5 7a3.5 3.5 0 0 1-7 0c0-2.5 1.5-4.5 3.5-7zM5 17l14 3M19 17L5 20" },
  stone:    { c: "#aeb2b5", d: "M5 16l2-8 6-3 6 4-1 8-7 2-6-3z" },
  ashlar:   { c: "#c7c3b8", d: "M4 7h16v10H4V7zm0 5h16M12 7v5M8 12v5M16 12v5" },
  brick:    { c: "#c96a4b", d: "M3 7h18v10H3V7zm0 5h18M9 7v5M15 7v5M6 12v5M12 12v5M18 12v5" },
  lime:     { c: "#ded9cc", d: "M4 17c1-5 4-9 8-9s7 4 8 9H4z" },
  iron:     { c: "#9ba8b8", d: "M5 16l3-8h8l3 8H5zm3-4h8" },
  ore:      { c: "#88919c", d: "M5 16l2-7 5-4 6 3 1 7-6 3-8-2zm5-5l2 2M14 10l1 2" },
  coal:     { c: "#7a7570", d: "M6 16l1-7 5-3 6 3 1 7-6 3-7-3z" },
  tools:    { c: "#b5bcc4", d: "M14.5 5.5l4 4-9 9-4-4 9-9zM7 7l3 3" },
  gold:     { c: "#e9be54", d: "M12 5a7 7 0 1 0 0 14 7 7 0 1 0 0-14zm0 3v8M9.5 10.5h5" },
  silver:   { c: "#cfd6de", d: "M5 15l3-6h8l3 6H5z" },
  jewels:   { c: "#6dc4b0", d: "M6 9l6-5 6 5-6 11L6 9zm0 0h12" },
  charcoal: { c: "#8a827a", d: "M6 16l2-7 5-3 5 3 1 7-6 3-7-3z" },
  barrels:  { c: "#b8844c", d: "M7 5h10c1.5 4 1.5 10 0 14H7c-1.5-4-1.5-10 0-14zM6 9h12M6 15h12" },
  furniture:{ c: "#b8824d", d: "M5 10h14v4H5v-4zm2 4v6m10-6v6M7 10V5h10v5" },
  flour:    { c: "#efe6d2", d: "M7 9l2-4h6l2 4c1 3 1 7 0 10H7c-1-3-1-7 0-10zm2-1h6" },
  cheese:   { c: "#e6be52", d: "M4 16l16-6v7H4v-1zm5-1h.1M14 14h.1" },
  smoked:   { c: "#b05c45", d: "M6 14c0-4 3.5-7 8-7 3 0 5 2 5 4.5S15.5 18 11 18c-2.5 0-5-1.5-5-4z" },
  milk:     { c: "#f2efe6", d: "M9 4h6l1 4v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V8l1-4z" },
  grapes:   { c: "#8d63a8", d: "M12 5v3m-3 2a2 2 0 1 0 0 4 2 2 0 1 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4zm-3 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4z" },
  salt:     { c: "#e6e2d8", d: "M5 18l7-11 7 11H5z" },
  beer:     { c: "#d99d43", d: "M6 7h9v12H6V7zm9 2h3v6h-3" },
  cider:    { c: "#d68d3e", d: "M6 7h9v12H6V7zm9 2h3v6h-3" },
  mead:     { c: "#e3b349", d: "M6 7h9v12H6V7zm9 2h3v6h-3" },
  wine:     { c: "#a84654", d: "M8 4h8l-1 6a3 3 0 0 1-6 0L8 4zm4 9v7m-3 0h6" },
  clay:     { c: "#bf7754", d: "M4 17c1-4 4-8 8-8s7 4 8 8H4z" },
  rooftile: { c: "#c7684a", d: "M4 15l8-8 8 8M6 18l6-6 6 6" },
  sand:     { c: "#dec487", d: "M3 18c3-4 6-6 9-6s6 2 9 6H3z" },
  pots:     { c: "#c47c54", d: "M8 5h8l-1 3c2 2 2 7 0 10H9c-2-3-2-8 0-10L8 5z" },
  glass:    { c: "#9cc9d9", d: "M7 4h10l-1 15H8L7 4z" },
  arms:     { c: "#b8c2cc", d: "M5 19l11-11m-2-2l4-2-2 4m-9 7l3 3" },
  mail:     { c: "#a5b0bd", d: "M6 6l6-2 6 2v7c0 4-3 6-6 7-3-1-6-3-6-7V6z" },
  shoes:    { c: "#9ea7b2", d: "M7 6v7a5 5 0 0 0 10 0V6" },
  arrows:   { c: "#c9b082", d: "M5 19L19 5m-5 0h5v5" },
  silk:     { c: "#d992b5", d: "M5 7c4-2 10 2 14 0v10c-4 2-10-2-14 0V7z" },
  spice:    { c: "#d6773e", d: "M4 14h16l-2 5H6l-2-5zm4-4c1-2 7-2 8 0" },
  tea:      { c: "#7eb06a", d: "M12 19V9m0 7c-5 0-7-3-7-8 4 0 7 2 7 8zm0-2c5 0 7-3 7-8-4 0-7 2-7 8z" },
  porcelain:{ c: "#d9e3eb", d: "M8 5h8l-1 3c2 2 2 7 0 10H9c-2-3-2-8 0-10L8 5z" },
  indigo:   { c: "#5e74c4", d: "M12 4c3 5 6 8 6 11a6 6 0 1 1-12 0c0-3 3-6 6-11z" },
  ivory:    { c: "#efe8d5", d: "M6 17c5 0 10-4 12-11-1 7-4 13-12 13v-2z" },
  amber:    { c: "#e09a36", d: "M12 4l6 6-6 10-6-10 6-6z" },
  furs:     { c: "#b58b67", d: "M7 5l5 2 5-2 2 5-2 9H7l-2-9 2-5z" },
  books:    { c: "#c9975b", d: "M5 5h11a2 2 0 0 1 2 2v12H7a2 2 0 0 1-2-2V5zm2 10h11" },
});
export const LOC_ICONS = Object.freeze({
  store:    "M4 10l8-5 8 5v9H4v-9zm4 9v-5h8v5",
  homes:    "M3 11l9-7 9 7v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-8z",
  transit:  "M4 15h13l2-5H6l-2 5zm2 3a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  yard:     "M4 17h16M6 14h12M8 11h8M10 8h4",
  site:     "M5 19h14M7 19V9l5-4 5 4v10",
  firewood: "M12 3c2 2.5 3.5 4.5 3.5 7a3.5 3.5 0 0 1-7 0c0-2.5 1.5-4.5 3.5-7zM5 17l14 3M19 17L5 20",
  overflow: "M12 4v10m0 4h.01M4 19h16",
});

/* Namespace-safe inline SVG helper so icons actually render in real browsers (HTML createElement("svg") is invisible) while staying testable in Node. */
function svgEl(el, cls, d, { stroke = "currentColor", size = 15, attrs = {} } = {}) {
  if (typeof document !== "undefined" && typeof document.createElementNS === "function") {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", cls);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", stroke);
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    for (const [k, v] of Object.entries(attrs)) if (v != null) svg.setAttribute(k, String(v));
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
    return svg;
  }
  return el("svg", {
    class: cls, viewBox: "0 0 24 24", width: String(size), height: String(size),
    fill: "none", stroke, "stroke-width": "1.8", "stroke-linecap": "round",
    "stroke-linejoin": "round", "aria-hidden": "true", ...attrs,
  }, el("path", { d }));
}

export function subResourceIcon(el, faces, key, cls = "sp-ic") {
  if (faces && typeof faces.good === "function" && SHEET.includes(key)) {
    const c = faces.good(key, cls);
    if (c) {
      if (c.dataset) c.dataset.good = key;
      return c;
    }
  }
  const spec = SUB_ICONS[key] || SUB_ICONS.food;
  if (typeof document !== "undefined" && typeof document.createElementNS === "function") {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", cls + " sp-svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "26");
    svg.setAttribute("height", "26");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", spec.c);
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("data-good", key);
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", spec.d);
    svg.appendChild(path);
    return svg;
  }
  const svg = el("svg", { class: cls + " sp-svg", viewBox: "0 0 24 24", width: "26", height: "26", fill: "none", stroke: spec.c, "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", "data-good": key },
    el("path", { d: spec.d }));
  return svg;
}

const FOOD_LARDER_SET = new Set(Object.keys(DISH_NAME));
const FOOD_WARES = ["flour", "cheese", "smoked", "milk", "grapes", "salt", "beer", "cider", "mead", "wine"];
const WOOD_SUBS = ["logs", "beams", "planks", "firewood"];
const WOOD_EXTRA = ["charcoal", "barrels", "furniture"];
const STONE_SUBS = ["stone", "ashlar", "brick", "lime"];
const STONE_EXTRA = ["clay", "rooftile", "sand", "pots", "glass"];
const IRON_SUBS = ["iron", "ore", "coal", "tools"];
const IRON_EXTRA = ["arms", "mail", "shoes", "arrows"];
const GOLD_SUBS = ["gold", "silver", "jewels"];
const GOLD_EXTRA = ["silk", "spice", "tea", "porcelain", "indigo", "ivory", "amber", "furs", "books"];

function matchesResource(r, g) {
  if (r === "wood") return WOOD.includes(g) || g === "firewood" || g === "wood";
  if (r === "food") return g === "food" || FOOD_LARDER_SET.has(g) || FOOD_WARES.includes(g);
  if (r === "stone") return g === "stone" || STONE_SUBS.includes(g);
  if (r === "iron") return g === "iron" || IRON_SUBS.includes(g);
  if (r === "gold") return g === "gold" || GOLD_SUBS.includes(g);
  return g === r;
}

function buildLocations(R, r) {
  const locs = [];
  /* 1. Physical storage buildings via Shared Inventory Contract */
  try {
    const alloc = allocateStorage(R, { pack: false });
    const allStores = [
      ...(alloc && Array.isArray(alloc.warehouses) ? alloc.warehouses : []),
      ...(alloc && Array.isArray(alloc.granaries) ? alloc.granaries : []),
      ...(alloc && Array.isArray(alloc.vaults) ? alloc.vaults : []),
      ...(alloc && alloc.camp ? [alloc.camp] : []),
    ];
    if (allStores.length) {
      const grouped = new Map();
      const labels = { warehouse: "Warehouse", granary: "Granary", keep: "Keep vault", treasury: "Treasury", camp: "Camp stores" };
      let fwStored = 0, fwCapTotal = 0;
      for (const b of allStores) {
        let amt = 0;
        const st = b.goods || b.stored || {};
        const capObj = (b.capacity && (b.capacity.res || b.capacity)) || {};
        if (r === "wood") {
          /* fort177 D1: Only logs, beams, and planks share cap.wood; firewood has its own separate ware cap (inventory.js). */
          amt = (st.logs || 0) + (st.beams || 0) + (st.planks || 0);
          fwStored += st.firewood || 0;
          fwCapTotal += capObj.firewood || 0;
        } else if (r === "food") {
          const ld = b.larder && Object.keys(b.larder).length ? b.larder : st;
          for (const k in ld) if (k === "food" || FOOD_LARDER_SET.has(k) || FOOD_WARES.includes(k)) amt += ld[k] || 0;
        } else {
          amt = st[r] || 0;
        }
        const capFor = capObj[r] || 0;
        if (amt < 0.5 && capFor <= 0) continue;
        const type = b.type || "store";
        const baseLbl = b.label || labels[type] || cap1(type);
        const cur = grouped.get(type) || { type, label: baseLbl, count: 0, amount: 0, cap: 0 };
        cur.count++;
        cur.amount += amt;
        cur.cap += capFor;
        grouped.set(type, cur);
      }
      for (const g of grouped.values()) {
        if (g.amount < 0.5 && g.cap <= 0) continue;
        const pluralName = g.type === "camp" ? "Camp stores"
          : g.count > 1 ? `${g.count} ${g.label.endsWith("y") ? g.label.slice(0, -1) + "ies" : g.label + "s"}`
          : g.label;
        const a = Math.floor(g.amount);
        const c = Math.floor(g.cap);
        locs.push({
          key: "store:" + g.type,
          kind: "store",
          label: pluralName,
          amount: a,
          cap: c,
          detail: c > 0 ? `${a.toLocaleString("en-US")} / ${c.toLocaleString("en-US")}` : a.toLocaleString("en-US"),
        });
      }
      if (r === "wood" && (fwStored >= 0.5 || fwCapTotal > 0)) {
        const fa = Math.floor(fwStored);
        const fc = Math.floor(fwCapTotal || (R.cap && R.cap.firewood) || 0);
        locs.push({
          key: "store:firewood",
          kind: "firewood",
          label: "Firewood stacks",
          amount: fa,
          cap: fc,
          separateCap: true,
          detail: fc > 0 ? `${fa.toLocaleString("en-US")} / ${fc.toLocaleString("en-US")} (separate cap)` : fa.toLocaleString("en-US"),
        });
      }
    }
    if (alloc && alloc.overflow) {
      let ov = 0;
      if (r === "wood") ov = (alloc.overflow.logs || 0) + (alloc.overflow.beams || 0) + (alloc.overflow.planks || 0);
      else ov = alloc.overflow[r] || 0;
      if (ov >= 1) {
        locs.push({
          key: "overflow",
          kind: "overflow",
          label: "Over capacity",
          amount: Math.floor(ov),
          cap: 0,
          detail: `${Math.floor(ov).toLocaleString("en-US")} awaiting storage`,
        });
      }
      if (r === "wood" && (alloc.overflow.firewood || 0) >= 1) {
        const fov = Math.floor(alloc.overflow.firewood);
        locs.push({
          key: "overflow:firewood",
          kind: "overflow",
          label: "Firewood over cap",
          amount: fov,
          cap: 0,
          detail: `${fov.toLocaleString("en-US")} awaiting storage`,
        });
      }
    }
  } catch (_) { /* minimal mock R in unit tests */ }

  /* 2. Homes (food pantry / firewood) */
  if (R.homes && (r === "food" || r === "wood")) {
    const t = R.homes.totals();
    if (t && t.count > 0) {
      const k = r === "food" ? "food" : "firewood";
      const a = Math.floor(t.have[k] || 0), c = Math.floor(t.cap[k] || 0);
      locs.push({
        key: "homes",
        kind: "homes",
        label: `${t.count} ${t.count === 1 ? "home" : "homes"}`,
        amount: a,
        cap: c,
        detail: `${a.toLocaleString("en-US")} / ${c.toLocaleString("en-US")} ${k}`,
      });
    }
  }

  /* 3. In transit on carts and carriers */
  if (R.haul && Array.isArray(R.haul.hands) && R.haul.hands.length) {
    let amt = 0, carts = 0, walkers = 0;
    for (const h of R.haul.hands) {
      if (!h || !h.load) continue;
      let loadAmt = 0;
      for (const g in h.load) if (matchesResource(r, g)) loadAmt += h.load[g] || 0;
      if (loadAmt >= 0.5) {
        amt += loadAmt;
        if (h.cart) carts++; else walkers++;
      }
    }
    if (amt >= 1) {
      const parts = [];
      if (carts) parts.push(`${carts} ${carts === 1 ? "cart" : "carts"}`);
      if (walkers) parts.push(`${walkers} ${walkers === 1 ? "carrier" : "carriers"}`);
      locs.push({
        key: "transit",
        kind: "transit",
        label: "In transit",
        amount: Math.floor(amt),
        cap: 0,
        detail: `${Math.floor(amt).toLocaleString("en-US")}${parts.length ? ` (${parts.join(", ")})` : ""}`,
      });
    }
  }

  /* 4. At workshops / trade yards awaiting haul */
  if (R.trades && typeof R.trades.yards === "function") {
    let amt = 0;
    for (const y of R.trades.yards()) {
      for (const bag of [y.tray, y.goods]) {
        if (!bag) continue;
        for (const g in bag) if (matchesResource(r, g)) amt += bag[g] || 0;
      }
    }
    if (amt >= 1) {
      locs.push({
        key: "yard",
        kind: "yard",
        label: "At workshops",
        amount: Math.floor(amt),
        cap: 0,
        detail: `${Math.floor(amt).toLocaleString("en-US")} awaiting haul`,
      });
    }
  }

  /* 5. Staged at active build sites */
  if (R.works) {
    let amt = 0;
    for (const id in R.works) {
      const w = R.works[id];
      if (!w || !w.at) continue;
      for (const g in w.at) if (matchesResource(r, g)) amt += w.at[g] || 0;
    }
    if (amt >= 1) {
      locs.push({
        key: "site",
        kind: "site",
        label: "At build sites",
        amount: Math.floor(amt),
        cap: 0,
        detail: `${Math.floor(amt).toLocaleString("en-US")} staged`,
      });
    }
  }

  return locs;
}


const DAY_MIN = DAY / 60; /* 25 real minutes per game day */

/* Fort168 D2 — Cap waste & both-ends capacity readout for top-bar resource dropdowns.
   Surfaces storage at capacity AND producers halted at internal capacity, with waste/halted
   rate per minute and a plain-words suggestion grounded in Joseph's both-ends framing. */
export function capWasteFor(R, r, n = Math.floor(R?.res?.[r] || 0), c = Math.floor(R?.cap?.[r] || 0), rateValue = (R?.rate && R.rate[r]) || 0) {
  const storageFull = c > 0 && n >= c * 0.995;
  const fullProducers = [];
  if (R && R.yards && typeof R.yards.values === "function") {
    for (const y of R.yards.values()) {
      if (!y) continue;
      const isFull = Boolean(y.full || y.halted || y.internalStore?.full || y.internalStore?.halted);
      if (!isFull) continue;
      const makeKeys = Object.keys(y.make || {});
      const goodKeys = Object.keys(y.goods || {});
      const relevant = makeKeys.some((g) => matchesResource(r, g)) || goodKeys.some((g) => matchesResource(r, g));
      if (!relevant) continue;
      let yRate = 0;
      for (const g of makeKeys) if (matchesResource(r, g)) yRate += Number(y.make[g]) || 0;
      const used = Math.floor(Object.values(y.goods || {}).reduce((a, v) => a + (Number(v) || 0), 0));
      const capacity = Number(y.capacity ?? y.internalStore?.capacity ?? 0);
      const bType = y.b?.type || "producer";
      fullProducers.push({
        id: y.b?.id || y.k || bType,
        type: bType,
        label: (TYPES[bType] && TYPES[bType].label) || cap1(bType),
        used,
        capacity,
        rate: Math.round(yRate * 10) / 10,
      });
    }
  }
  const producersFull = fullProducers.length > 0;
  if (!storageFull && !producersFull) {
    return { active: false, storageFull: false, producersFull: false, fullProducers: [], wasteRate: 0, wasteKind: "halted", headline: "", detail: "", suggestion: "" };
  }
  const producerBlockedRate = fullProducers.reduce((a, q) => a + (q.rate || 0), 0);
  const madeRate = Number(R?.made?.[r] || 0) - (r === "food" ? Number(R?.eaten || 0) : 0);
  const storageBlockedRate = storageFull ? Math.max(0, Number(rateValue) || 0, madeRate) : 0;
  const wasteRate = Math.round(Math.max(producerBlockedRate, storageBlockedRate) * 10) / 10;
  const wasteKind = r === "gold" ? "lost" : "halted";
  const rateText = wasteRate >= 0.5
    ? `~${wasteRate < 10 ? wasteRate.toFixed(1) : big(wasteRate)}/min ${wasteKind}`
    : (r === "gold" ? "income lost" : "output halted");
  const names = [...new Set(fullProducers.map((q) => q.label))].slice(0, 3).join(", ");
  let expandHint = "";
  try { expandHint = R && R.w && typeof R.w.town === "function" ? holds(R, r) : ""; } catch (_) { expandHint = ""; }
  const expand = expandHint || (r === "food" ? "Build or upgrade a granary." : r === "gold" ? "Build or upgrade a bank." : "Build or upgrade a warehouse.");
  let headline = "", detail = "", suggestion = "";
  if (storageFull && producersFull) {
    headline = `At capacity · ${rateText}`;
    detail = `Town ${r} (${n.toLocaleString("en-US")}/${c.toLocaleString("en-US")}) and ${fullProducers.length} ${fullProducers.length === 1 ? "producer" : "producers"} (${names}) are full.`;
    suggestion = `Production halts at capacity at both ends — ${expand} Carriers can then clear full producer yards.`;
  } else if (storageFull) {
    headline = r === "gold" ? `Treasury full · ${rateText}` : `Storage full · ${rateText}`;
    detail = r === "gold"
      ? `Town gold is at cap (${n.toLocaleString("en-US")}/${c.toLocaleString("en-US")}); surplus coin is lost.`
      : `Town ${r} is at cap (${n.toLocaleString("en-US")}/${c.toLocaleString("en-US")}); nominal ${wasteRate >= 0.5 ? `~${wasteRate < 10 ? wasteRate.toFixed(1) : big(wasteRate)}/min ` : ""}output halts once yards fill.`;
    suggestion = r === "gold"
      ? `Spend gold or expand vault space. ${expand}`
      : `Production halts at capacity at both ends. ${expand}`;
  } else {
    headline = `${fullProducers.length} ${fullProducers.length === 1 ? "producer" : "producers"} at cap · ${rateText}`;
    detail = `${names} reached internal capacity and paused until pickup.`;
    suggestion = `Production halts at capacity at both ends — even with store room open, carriers must clear full yards. Add or upgrade a warehouse for more carts.`;
  }
  return { active: true, storageFull, producersFull, fullProducers, wasteRate, wasteKind, rateText, headline, detail, suggestion };
}

/* Fort168 D3 — Winter food forecast: projected days of food at current consumption
   plus honest round-trip caravan ETA computed from live Ventures/Journeys timing. */
export function winterFoodForecast(R, { V = null, now = Date.now() } = {}) {
  if (!R || R.free || !R.any || !(R.folk > 0)) {
    return { active: false, warn: false, critical: false, showInDropdown: false, isWinter: false, winterSoon: false, projectedDays: Infinity, daysAtGross: Infinity, totalFood: 0, grossBurnPerMin: 0, netBurnPerMin: 0, caravan: null, headline: "", detail: "", caravanLine: "" };
  }
  const ventures = V || R.ventures || null;
  const townFood = Math.max(0, Number(R.res?.food) || 0);
  const homeFood = R.homes && typeof R.homes.totals === "function" ? Math.max(0, Number(R.homes.totals()?.have?.food) || 0) : 0;
  const totalFood = Math.floor(townFood + homeFood);
  const cellarMins = R.cellars && typeof R.cellars.lasts === "function" ? Math.max(0, Number(R.cellars.lasts()) || 0) : 0;
  const grossBurnPerMin = Math.max(0, Number(R.eaten) || 0);
  const netRatePerMin = R.rate && Number.isFinite(R.rate.food) ? R.rate.food : -grossBurnPerMin;
  const netBurnPerMin = netRatePerMin < -0.05 ? -netRatePerMin : 0;
  const isWinter = (Number(R.chill) || 0) >= 0.9 || Boolean(R.hearths?.turns && seasonAt(now, R.hearths?.springAt) === "winter");
  const untilWinterMin = R.hearths?.turns ? untilWinter(now, R.hearths?.springAt) : (isWinter ? 0 : Infinity);
  const winterSoon = !isWinter && Number.isFinite(untilWinterMin) && untilWinterMin > 0 && untilWinterMin <= 24 * 60;

  const daysAtNet = netBurnPerMin > 0.05 ? (totalFood / netBurnPerMin + cellarMins) / DAY_MIN : Infinity;
  const daysAtGross = grossBurnPerMin > 0.05 ? (totalFood / grossBurnPerMin + cellarMins) / DAY_MIN : Infinity;
  const projectedDays = R.hungry ? 0 : (netBurnPerMin > 0.05 ? daysAtNet : (isWinter || winterSoon ? daysAtGross : Infinity));
  const projectedMin = Number.isFinite(projectedDays) ? projectedDays * DAY_MIN : Infinity;

  let caravan = null;
  if (ventures && ventures.J && Array.isArray(ventures.J.towns)) {
    let bestFree = null, bestAny = null;
    for (const t of ventures.J.towns) {
      if (!t || typeof ventures.asks !== "function" || !(ventures.asks(t.owner, "food") > 0)) continue;
      const o = typeof ventures.offer === "function" ? ventures.offer(t.owner, "buy", { food: HOLD }, [], now) : null;
      if (!o || !Number.isFinite(o.ms) || o.ms <= 0) continue;
      const busy = Boolean(ventures.runs && ventures.runs[t.owner]);
      const roundTripMin = Math.max(1, Math.round(o.ms / 6e4));
      const cand = {
        town: t.name,
        owner: t.owner,
        busy,
        roundTripMs: o.ms,
        roundTripMin,
        roundTripDays: Math.round((roundTripMin / DAY_MIN) * 10) / 10,
        etaText: inTime(o.ms),
        arrivesBeforeEmpty: !Number.isFinite(projectedMin) || projectedMin > roundTripMin,
      };
      if (!bestAny || cand.roundTripMs < bestAny.roundTripMs) bestAny = cand;
      if (!busy && (!bestFree || cand.roundTripMs < bestFree.roundTripMs)) bestFree = cand;
    }
    caravan = bestFree || bestAny;
  }

  const critical = Boolean(R.hungry || (Number.isFinite(projectedDays) && projectedDays <= 1.5) || (netBurnPerMin > 0.05 && caravan && !caravan.arrivesBeforeEmpty));
  const warn = Boolean(critical || (netBurnPerMin > 0.05 && projectedDays <= 4) || ((isWinter || winterSoon) && Number.isFinite(daysAtGross) && daysAtGross <= 4));
  const showInDropdown = Boolean(warn || ((isWinter || winterSoon) && Number.isFinite(daysAtGross) && daysAtGross <= 8));
  const daysStr = R.hungry ? "0 days" : Number.isFinite(projectedDays) ? `${projectedDays < 10 ? projectedDays.toFixed(1) : Math.round(projectedDays)} ${Math.abs(projectedDays - 1) < 0.05 ? "day" : "days"}` : "surplus";
  const burnPerDay = Math.round((netBurnPerMin > 0.05 ? netBurnPerMin : grossBurnPerMin) * DAY_MIN);

  const headline = R.hungry
    ? "Food empty — townsfolk are hungry"
    : isWinter
      ? `Winter food · ~${daysStr} left`
      : winterSoon
        ? `Winter approaching · ~${daysStr} reserve`
        : `Food runway · ~${daysStr} left`;
  const detail = R.hungry
    ? `Townsfolk eat ~${Math.round(grossBurnPerMin * DAY_MIN).toLocaleString("en-US")}/day; work runs at half speed.`
    : `${totalFood.toLocaleString("en-US")} food on hand${homeFood ? ` (${homeFood.toLocaleString("en-US")} in homes)` : ""} · ~${burnPerDay.toLocaleString("en-US")}/day ${netBurnPerMin > 0.05 ? "net drain" : "eaten"}.`;
  const caravanLine = caravan
    ? `${caravan.busy ? "Caravan already out with" : "Fastest food caravan:"} ${caravan.town} (~${caravan.roundTripMin} min / ${caravan.roundTripDays}d round trip)${caravan.arrivesBeforeEmpty ? " — arrives in time if sent now." : " — slower than your runway!"}`
    : "No neighbor town sells food yet — sow fields, add pastures, or build a granary.";

  return {
    active: showInDropdown,
    warn,
    critical,
    showInDropdown,
    isWinter,
    winterSoon,
    projectedDays: Number.isFinite(projectedDays) ? Math.round(projectedDays * 10) / 10 : Infinity,
    daysAtGross: Number.isFinite(daysAtGross) ? Math.round(daysAtGross * 10) / 10 : Infinity,
    daysStr,
    totalFood,
    grossBurnPerMin: Math.round(grossBurnPerMin * 10) / 10,
    netBurnPerMin: Math.round(netBurnPerMin * 10) / 10,
    caravan,
    headline,
    detail,
    caravanLine,
  };
}

/* full single-resource breakdown for hover tooltip and phone tap popover: cap, kinds, rate/min, last-5m, structured sub-items with icons, and physical locations */
// The same guidance is available beside a rejected payment and inside stores.
// Never infer a stoppage from a small balance alone.
export function supplyAdvice(R, r) {
  if (!R || R.free) return "";
  const h=R.has || {}, stock=R.res || {};
  const planned = type => R.w?.town?.().some(b=>b.type===type && R.works?.[b.id]?.k==="up");
  const start = (type,name,hint) => planned(type) ? `Check the ${name} under construction.` : hint;
  switch (r) {
    case "iron":
      if (!h.mine) return start("mine","mine","Build a mine for iron ore and a forge to smelt iron bars (or trade for iron at a market).");
      if (!h.forge) return start("forge","forge","Check the mine crew. A forge smelts ore into bars.");
      return "Check the mine crew and forge deliveries of ore and fuel.";
    case "tools":
      if (!h.smithy) return start("smithy","blacksmith","A blacksmith makes tools from iron.");
      if (stock.iron < 12) return supplyAdvice(R,"iron");
      return "Check the blacksmith’s workers and iron deliveries.";
    case "clothes":
      if (!h.tailor && stock.cloth >= 6) return start("tailor","tailor","A tailor sews your cloth into clothes.");
      if (!h.weaver) return start("weaver","weaver","A weaver makes cloth from wool or hemp. A tailor sews it.");
      if (!h.tailor) return start("tailor","tailor","A tailor sews the weaver’s cloth into clothes.");
      return stock.cloth >= 6 ? "Check cloth deliveries to the tailor." : "Bring wool or hemp to the weaver for cloth.";
    case "stone": return h.quarry ? "Check the quarry crew and stone deliveries." : start("quarry","quarry","Stone comes from a quarry — tiles cost only wood — or slowly from loose stone your spare people gather.");
    case "wood": return h.lumber ? "Check the lumber crew and timber deliveries." : start("lumber","lumber camp","Build a lumber camp for timber.");
    case "food": return h.farm ? "Check the harvest and food deliveries." : start("farm","field","Sow fields for food.");
    case "gold": return h.market ? "Check the market for goods to sell." : start("market","market","Build a market to sell goods.");
    default: return "";
  }
}

export function storeBreakdown(R, r, opts = {}) {
  const res = R.res || {}, cap = R.cap || {}, n = Math.floor(res[r] || 0), c = Math.floor(cap[r] || 0);
  const title = cap1(r);
  const rateValue = (R.rate && R.rate[r]) || 0;
  const pct = c > 0 ? Math.min(100, Math.round((n / c) * 100)) : 0;
  const status = c > 0 && n >= c ? "full" : c > 0 && n >= c * 0.8 ? "near" : rateValue < 0 && n < 60 ? "low" : "ok";
  const state = status === "full" ? " (full)" : status === "near" ? " (near cap)" : "";
  const summary = `${n.toLocaleString("en-US")} of ${c.toLocaleString("en-US")} ${r}${state}`;
  const items = [];
  /* counts: does this line add into the headline total above? Firewood and the
     other wares shown under a store are kept apart with their own caps and do
     NOT add into it (Joseph, 1 Jan 2027: 249 timber + 12 beams + 11 planks
     is the 273 wood; the 43 firewood beside them made it read as 315). */
  const pushItem = (key, amount, itemCap = 0, label = SUB_LABELS[key] || cap1(DISH_NAME[key] || CALL[key] || key), counts = true) => {
    items.push({
      key,
      label,
      amount: Math.floor(amount || 0),
      cap: Math.floor(itemCap || 0),
      counts,
      iconType: SHEET.includes(key) ? "sheet" : "svg",
    });
  };
  let kinds = "";
  if (r === "wood") {
    const fw = Math.floor(res.firewood || 0), fwCap = Math.floor(cap.firewood || 0);
    pushItem("logs", res.logs || 0);
    pushItem("beams", res.beams || 0);
    pushItem("planks", res.planks || 0);
    pushItem("firewood", fw, fwCap, "Firewood (separate)", false);
    for (const k of WOOD_EXTRA) if ((res[k] || 0) >= 1) pushItem(k, res[k], cap[k] || 0, undefined, false);
    kinds = `${Math.floor(res.logs || 0).toLocaleString("en-US")} timber + ${Math.floor(res.beams || 0).toLocaleString("en-US")} beams + ${Math.floor(res.planks || 0).toLocaleString("en-US")} planks = the ${n.toLocaleString("en-US")} wood above. Firewood ${fw.toLocaleString("en-US")}${fwCap ? `/${fwCap.toLocaleString("en-US")}` : ""} is kept apart and not counted in wood.`;
  } else if (r === "stone") {
    pushItem("stone", res.stone || 0);
    pushItem("ashlar", res.ashlar || 0, cap.ashlar || 0, undefined, false);
    pushItem("brick", res.brick || 0, cap.brick || 0, undefined, false);
    pushItem("lime", res.lime || 0, cap.lime || 0, undefined, false);
    for (const k of STONE_EXTRA) if ((res[k] || 0) >= 1) pushItem(k, res[k], cap[k] || 0, undefined, false);
    const extras = items.filter((it) => it.key !== "stone" && it.amount >= 1).map((it) => `${it.amount.toLocaleString("en-US")} ${it.label.toLowerCase()}`);
    const loose = R.looseStone && R.looseStone.people > 0 ? `${R.looseStone.people} ${R.looseStone.people === 1 ? "person" : "people"} gathering loose stone only (+${R.looseStone.perMin.toFixed(1)}/min; total stone rate incl. quarries below)` : "";
    kinds = [extras.length ? `${Math.floor(res.stone || 0).toLocaleString("en-US")} rough stone, ${extras.join(", ")}` : "", loose].filter(Boolean).join(". ");
  } else if (r === "food") {
    if (R.pantry) R.pantry();
    const larderEntries = Object.entries(R.larder || {}).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
    for (const [k, v] of larderEntries) pushItem(k, v, 0, cap1(DISH_NAME[k] || k));
    for (const k of FOOD_WARES) if ((res[k] || 0) >= 1 && !larderEntries.some(([lk]) => lk === k)) pushItem(k, res[k], cap[k] || 0);
    if (!items.length) pushItem("food", n);
    const L = larderEntries.map(([k, v]) => `${Math.floor(v).toLocaleString("en-US")} ${DISH_NAME[k] || k}`);
    kinds = L.length ? L.join(", ") : "No food in the larder";
  } else if (r === "iron") {
    pushItem("iron", res.iron || 0);
    pushItem("ore", res.ore || 0, cap.ore || 0, undefined, false);
    pushItem("coal", res.coal || 0, cap.coal || 0, undefined, false);
    pushItem("tools", res.tools || 0, cap.tools || 0, undefined, false);
    for (const k of IRON_EXTRA) if ((res[k] || 0) >= 1) pushItem(k, res[k], cap[k] || 0, undefined, false);
    const extras = items.filter((it) => it.key !== "iron" && it.amount >= 1).map((it) => `${it.amount.toLocaleString("en-US")} ${it.label.toLowerCase()}`);
    kinds = extras.length ? `${Math.floor(res.iron || 0).toLocaleString("en-US")} iron bars, ${extras.join(", ")}` : "";
  } else if (r === "gold") {
    pushItem("gold", res.gold || 0);
    pushItem("silver", res.silver || 0, cap.silver || 0, undefined, false);
    pushItem("jewels", res.jewels || 0, cap.jewels || 0, undefined, false);
    for (const k of GOLD_EXTRA) if ((res[k] || 0) >= 1) pushItem(k, res[k], cap[k] || 0, undefined, false);
    const extras = items.filter((it) => it.key !== "gold" && it.amount >= 1).map((it) => `${it.amount.toLocaleString("en-US")} ${it.label.toLowerCase()}`);
    kinds = extras.length ? `${Math.floor(res.gold || 0).toLocaleString("en-US")} gold coin, ${extras.join(", ")}` : "";
  }
  const separate = items.filter((it) => !it.counts && it.amount >= 1);
  const mathNote = r === "wood" ? kinds
    : separate.length ? `The ${n.toLocaleString("en-US")} ${r} above is ${items.filter((it) => it.counts).map((it) => it.label.toLowerCase()).join(" + ") || r} only. ${separate.map((it) => it.label.replace(" (separate)", "")).join(", ")} ${separate.length === 1 ? "is" : "are"} kept apart with ${separate.length === 1 ? "its" : "their"} own store and not counted in ${r}.`
    : "";
  const rate = storeRate(R, r);
  const rateClass = rateValue > 0.05 ? "up" : rateValue < -0.05 ? "down" : "flat";
  const L = R.books ? R.books.told(r) : [], m = R.books ? R.books.minutes() : 0;
  const recentItems = L.map(([label, delta]) => ({ label, delta }));
  const recent = L.length ? `Last ${m > 1 ? `${m}m` : "1m"}: ${L.map(([t, v]) => `${v > 0 ? "+" : "−"}${big(v)} ${t}`).join(", ")}` : "Last 5m: no change yet";
  const locations = buildLocations(R, r);
  let inHomes = "";
  if (R.homes && (r === "food" || r === "wood")) {
    const t = R.homes.totals();
    if (t.count > 0) {
      const k = r === "food" ? "food" : "firewood", lbl = r === "food" ? "food" : "firewood";
      inHomes = `In ${t.count} ${t.count === 1 ? "home" : "homes"}: ${Math.floor(t.have[k] || 0).toLocaleString("en-US")}/${Math.floor(t.cap[k] || 0).toLocaleString("en-US")} ${lbl}`;
    }
  }
  const capWaste = capWasteFor(R, r, n, c, rateValue);
  /* fort177 D1: Never show a positive "+X a minute" badge directly above a "Storage full · halted" banner. */
  let displayRate = rate;
  let displayRateClass = rateClass;
  if (capWaste.active && capWaste.storageFull && rateValue > 0.05) {
    displayRate = r === "gold" ? "At cap · surplus lost" : "Halted (cap full)";
    displayRateClass = "warn";
  } else if (capWaste.active && capWaste.producersFull && !capWaste.storageFull) {
    const haltedN = capWaste.fullProducers.length;
    if (rateValue > 0.05) {
      const num = rateValue < 10 ? rateValue.toFixed(1) : big(rateValue);
      displayRate = `~+${num}/min · ${haltedN} halted`;
      displayRateClass = "warn";
    } else if (Math.abs(rateValue) < 0.05) {
      displayRate = `Halted (${haltedN} full)`;
      displayRateClass = "warn";
    }
  }
  const winterFood = r === "food" ? winterFoodForecast(R, opts) : null;
  let advice = !capWaste.active && n === 0 && rateValue <= 0 ? supplyAdvice(R, r) : "";
  if (!capWaste.active && !R.free) {
    if (r === "food" && rateValue < -0.05) {
      const eaten = Number(R.eaten) || 0;
      const madeF = Number(R.made && R.made.food) || 0;
      advice = `Food is falling (−${Math.abs(rateValue).toFixed(1)}/min net): ${R.folk || 0} townsfolk eat ~${eaten.toFixed(1)}/min vs ~${madeF.toFixed(1)}/min produced. ${supplyAdvice(R, "food")}`;
    } else if (r === "gold" && (rateValue < -0.05 || ((R.deepEconomy && R.deepEconomy.totals && R.deepEconomy.totals.wagesArrears) || 0) > 0)) {
      const arrears = (R.deepEconomy && R.deepEconomy.totals && R.deepEconomy.totals.wagesArrears) || 0;
      const parts = [];
      if (rateValue < -0.05) parts.push(`Gold is draining (−${Math.abs(rateValue).toFixed(1)}/min net from upkeep/wages vs market income).`);
      if (arrears > 0) parts.push(`Payday arrears: ${arrears}g owed.`);
      const sa = supplyAdvice(R, "gold");
      if (sa) parts.push(sa);
      advice = parts.join(" ");
    } else if (r === "iron" && !(R.has && R.has.mine) && rateValue <= 0.05) {
      advice = supplyAdvice(R, "iron");
    }
  }
  const lines = [
    summary,
    ...(advice ? [advice] : []),
    ...(capWaste.active ? [`${capWaste.headline} — ${capWaste.suggestion}`] : []),
    ...(winterFood && winterFood.showInDropdown ? [`${winterFood.headline}. ${winterFood.caravanLine}`] : []),
    ...(kinds ? [kinds] : []),
    ...(inHomes ? [inHomes] : []),
    displayRate,
    recent,
  ];
  const sig = JSON.stringify({
    r, n, c, status, rate: displayRate, recent, advice,
    cw: capWaste.active ? [capWaste.headline, capWaste.detail] : null,
    wf: winterFood && winterFood.showInDropdown ? [winterFood.headline, winterFood.caravanLine] : null,
    items: items.map((i) => [i.key, i.amount, i.cap, i.counts ? 1 : 0]), mathNote,
    locs: locations.map((l) => [l.key, l.amount, l.cap, l.detail]),
  });
  return { resource: r, title, amount: n, cap: c, pct, status, summary, advice, kinds, mathNote, rate, displayRate, rateValue, rateClass, displayRateClass, recent, recentMinutes: m, recentItems, items, locations, capWaste, winterFood, lines, text: lines.join("\n"), sig };
}

/* Crafted phone-first store breakdown DOM builder used by #store-pop in army.js */
export function renderStorePop(el, faces, info, { onOpenCarriers = null, carrierSummary = null, onOpenTreasury = null } = {}) {
  const barFill = el("u");
  barFill.style.width = `${info.pct}%`;
  const capBlock = el("div", { class: `sp-cap st-${info.status}` },
    el("div", { class: "sp-cap-row" },
      el("span", { class: "sp-amt" }, el("b", {}, info.amount.toLocaleString("en-US")), el("small", {}, ` / ${info.cap.toLocaleString("en-US")}`)),
      el("span", { class: `sp-rate ${info.displayRateClass || info.rateClass}` }, info.displayRate || info.rate)
    ),
    el("div", { class: "sp-bar", role: "progressbar", "aria-valuenow": String(info.amount), "aria-valuemax": String(info.cap), "aria-label": info.summary }, barFill)
  );

  const itemsGrid = el("div", { class: "sp-grid", role: "list", "aria-label": `${info.title} breakdown` },
    ...info.items.map((it) =>
      el("div", { class: `sp-item${it.amount === 0 ? " zero" : ""}${it.counts === false ? " separate" : ""}`, role: "listitem", "data-good": it.key },
        subResourceIcon(el, faces, it.key, "sp-ic"),
        el("div", { class: "sp-it-txt" },
          el("span", { class: "sp-it-lbl" }, it.label),
          el("b", { class: "sp-it-val" }, it.amount.toLocaleString("en-US"), it.cap ? el("small", {}, `/${it.cap.toLocaleString("en-US")}`) : null)
        )
      )
    )
  );

  const recentBlock = el("div", { class: "sp-recent" },
    el("span", { class: "sp-sec-h" }, info.recentItems.length ? `Last ${info.recentMinutes > 1 ? `${info.recentMinutes}m` : "1m"}` : "Recent activity"),
    info.recentItems.length
      ? el("div", { class: "sp-chips" }, ...info.recentItems.map((q) =>
          el("span", { class: `sp-chip ${q.delta > 0 ? "up" : "down"}` }, `${q.delta > 0 ? "+" : "−"}${big(q.delta)} ${q.label}`)))
      : el("span", { class: "sp-muted" }, "No change in the last 5m")
  );

  const locIcon = (kind) => svgEl(el, "sp-loc-ic", LOC_ICONS[kind] || LOC_ICONS.store, { size: 15 });

  const locBlock = info.locations.length ? el("div", { class: "sp-locs" },
    el("span", { class: "sp-sec-h" }, "Where it is"),
    el("div", { class: "sp-loc-list", role: "list" },
      ...info.locations.map((loc) =>
        el("div", { class: `sp-loc k-${loc.kind}`, role: "listitem", "data-loc": loc.key },
          locIcon(loc.kind),
          el("span", { class: "sp-loc-lbl" }, loc.label),
          el("b", { class: "sp-loc-val" }, loc.detail)
        )
      )
    )
  ) : null;

  const wasteBlock = info.capWaste && info.capWaste.active ? el("div", { class: `sp-alert sp-waste${info.capWaste.storageFull && info.capWaste.producersFull ? " sp-alert-bad" : ""}`, role: "status", "data-alert": "cap-waste" },
    el("div", { class: "sp-alert-head" },
      el("b", {}, info.capWaste.headline),
      el("span", { class: "sp-alert-tag" }, info.capWaste.wasteKind === "lost" ? "Lost" : "Halted")
    ),
    el("p", { class: "sp-alert-body" }, info.capWaste.detail),
    el("p", { class: "sp-alert-tip" }, info.capWaste.suggestion)
  ) : null;

  const winterBlock = info.winterFood && info.winterFood.showInDropdown ? el("div", { class: `sp-alert sp-winter${info.winterFood.critical ? " sp-alert-bad" : ""}`, role: "status", "data-alert": "winter-food" },
    el("div", { class: "sp-alert-head" },
      el("b", {}, info.winterFood.headline),
      el("span", { class: "sp-alert-tag" }, info.winterFood.critical ? "Act now" : "Forecast")
    ),
    el("p", { class: "sp-alert-body" }, info.winterFood.detail),
    el("p", { class: "sp-alert-tip" }, info.winterFood.caravanLine)
  ) : null;

  const treasuryBtn = onOpenTreasury && info.resource === "gold" ? el("button", {
    type: "button",
    class: "sp-carriers-btn sp-treasury-btn",
    "data-open-treasury": "1",
    onclick: onOpenTreasury,
  },
    el("span", {}, "Treasury & forecast"),
    el("em", {}, "Income, upkeep & days ›")
  ) : null;
  const carrierBtn = onOpenCarriers ? el("button", {
    type: "button",
    class: `sp-carriers-btn${carrierSummary && carrierSummary.tone !== "ok" ? ` sp-c-${carrierSummary.tone}` : ""}`,
    "data-open-carriers": "1",
    onclick: onOpenCarriers,
  },
    el("span", {}, "Carriers & delivery queue"),
    el("em", {}, carrierSummary ? `${carrierSummary.label} ›` : "Inspect ›")
  ) : null;
  const tip = info.advice ? el("p", { class: "sp-alert-tip" }, info.advice) : null;
  const mathBlock = info.mathNote ? el("p", { class: "sp-math" }, info.mathNote) : null;
  return [capBlock, wasteBlock, winterBlock, tip, itemsGrid, mathBlock, locBlock, recentBlock, treasuryBtn, carrierBtn].filter(Boolean);
}

/* and under it, across the page: whether it is full and what then, and the two or three reasons it has risen or fallen lately */
export function storeWhy(el, R, r) {
  const over = R.res[r] - R.cap[r], L = R.books ? R.books.told(r) : [], m = R.books ? R.books.minutes() : 0, full = over > 1 ? `${big(over)} more than your stores hold, so no more is kept. ${holds(R, r)}` : fullSay(R, r); if (!full && !L.length) return [];
  return [el("div", { class: "why" }, full ? el("p", { class: "full" }, full) : null, L.length ? el("i", {}, m > 1 ? `In the last ${say(m)} minutes` : "In the last minute") : null, ...L.map(([t, n]) => el("span", { class: n > 0 ? "up" : "down" }, el("b", {}, `${n > 0 ? "+" : "−"}${big(n)}`), " " + t)))];
}
/* the people and their beds, with a bar that is red beyond the last bed */
export function bedsRow(el, R) { const b = beds(R), full = b.n > b.all, i = el("i", { role: "img", "aria-label": bedsLine(R) }); i.style.setProperty("--w", Math.round(100 * Math.min(1, b.n / Math.max(1, full ? b.n : b.all))) + "%"); i.style.setProperty("--f", Math.round(100 * Math.min(1, b.all / Math.max(1, full ? b.n : b.all))) + "%"); return el("div", { class: "beds" + (b.out ? " out" : "") }, el("b", {}, bedsLine(R)), i, el("p", {}, bedsSay(R))); }
export const crewLine = (R) => (R.free ? crewSay(R) : `${crewSay(R)}${R.has && R.has.workshop ? "" : " A workshop brings two more."}`);

/* ---------- everything that is being built ---------- */
const head = (R) => { const c = carriers(R); return R.free ? crewSay(R) : `${crewCount(R)} ${crew(R).jobs ? crewSay(R) : ""}`.trim() + (c.n ? ` ${Cap(many(c.n, "carrier"))} and ${c.carts === 1 ? "one cart" : `${say(c.carts)} carts`} fetch what is needed.` : ""); };
/* o: { el, R, order: () => [[id, w]], go: (b) => he wants to see it, first: (id, w) => do this one first, name: (id, w) => what it is called in a list } */
export const goalText = (R) => { const g = !R.free && R.goal && R.goal(); const label = g && (g.say || g.t); if (!label) return ""; const prog = g.n ? ` · ${g.now || 0} of ${g.n}` : ""; return `Current goal: ${label}${prog}${g.why ? ` — ${g.why}` : ""}`; };
export function worksPage({ el, R, order, go, first, hold, name }) {
  const L = order(), g = goalText(R), goalNode = g ? [el("p", { class: "goalsay" }, g)] : [];
  if (!L.length) return [...goalNode, el("p", {}, "Nothing is being built."), el("p", {}, crewLine(R))];
  return [...goalNode, el("p", { class: "crewsay" }, head(R)), el("p", { class: "fine" }, "A workshop brings builders, and a warehouse brings carts."), ...L.map(([id, w], i) => { /* the Beacon takes what is over, so there is nothing to put first */
    const s = stateOf(R, id, w), bar = el("i"), label = name(id, w);
    bar.style.setProperty("--w", s.pct + "%");
    const rankCls = "q-rank" + (w.held ? " held" : w.pri ? " pri" : "");
    const acts = [
      el("button", { type: "button", class: "first", disabled: i === 0 && !w.held, "aria-label": `Do ${label} first`, onclick: () => first(id, w) }, i === 0 && !w.held ? "First" : "Do first"),
      ...(hold ? [el("button", { type: "button", class: "hold", "aria-pressed": String(!!w.held), "aria-label": `${w.held ? "Resume" : "Pause"} ${label}`, onclick: () => hold(id, w) }, w.held ? "Resume" : "Pause")] : []),
    ];
    return el("div", { class: "row work" + (w.held ? " is-held" : w.pri ? " is-pri" : ""), "data-id": id, "data-rank": String(i + 1) },
      el("button", { type: "button", class: "go", onclick: () => go(R.about(id, w)) },
        el("b", {}, el("span", { class: rankCls }, `#${i + 1}`), label, el("em", {}, s.badge)),
        bar, el("small", {}, s.line), el("small", { class: "but" }, s.more)),
      ...(w.won ? [] : [el("div", { class: "q-acts" }, ...acts)]));
  })];
}
/* while the page is open. Returns false when it has to be laid out afresh, because something was finished or begun */
export function worksLive(root, R, order) {
  const rows = [...root.querySelectorAll(".row.work[data-id]")], L = order(); if (rows.length !== L.length || rows.some((q, i) => q.dataset.id !== L[i][0])) return false; const put = (e, t) => { if (e && e.textContent !== t) e.textContent = t; }; put(root.querySelector(".goalsay"), goalText(R)); put(root.querySelector(".crewsay"), head(R));
  rows.forEach((q, i) => {
    const [id, w] = L[i], s = stateOf(R, id, w), t = q.querySelectorAll("small");
    put(q.querySelector(".q-rank"), `#${i + 1}`);
    put(q.querySelector("em"), s.badge);
    put(t[0], s.line); put(t[1], s.more);
    const bar = q.querySelector("i"); if (bar) bar.style.setProperty("--w", s.pct + "%");
    const hb = q.querySelector(".hold"); if (hb) { put(hb, w.held ? "Resume" : "Pause"); hb.setAttribute("aria-pressed", String(!!w.held)); }
  });
  return true;
}

/* fort119: Home storage summary for ledger sheet and per-home card */
export function homesRow(el, R) {
  if (!R || !R.homes) return [];
  const t = R.homes.totals();
  if (!t.count) return [];
  const fmt = (g) => `${Math.floor(t.have[g] || 0).toLocaleString("en-US")}/${Math.floor(t.cap[g] || 0).toLocaleString("en-US")}`;
  const ic = (g) => HOME_ICONS[g] ? svgEl(el, "hs-ic", HOME_ICONS[g], { size: 14 }) : null;
  return [
    el("h3", {}, "Home storage"),
    el("p", { class: "homesay" }, `Across ${t.count} ${t.count === 1 ? "home" : "homes"}: Food ${fmt("food")}, Firewood ${fmt("firewood")}, Spare clothes ${fmt("clothes")}, Water ${fmt("water")}, Tools ${fmt("tools")}, Blankets ${fmt("blankets")}.`),
    ...["clothes","tools"].filter(g => t.cap[g] > 0 && t.have[g] < 1 && !(R.res?.[g] >= 1) && !R.free)
      .map(g => el("p", {class:"homesay"}, `No spare ${g}. ${supplyAdvice(R,g)}`)),
    el("div", { class: "homes-grid", role: "list", "aria-label": "Home storage totals" },
      ...HOME_GOODS.map((g) => el("span", { class: "homes-pill", role: "listitem", "data-good": g, "aria-label": `${HOME_LABELS[g]} ${fmt(g)}` },
        ic(g), el("span", {}, HOME_LABELS[g]), el("b", {}, fmt(g))))),
  ];
}
export function homeCardBlock(el, homes, b) {
  if (!homes || !b) return [];
  const rows = homes.cardRows(b);
  if (!rows.length) return [];
  const ic = (g) => HOME_ICONS[g] ? svgEl(el, "hs-ic", HOME_ICONS[g], { size: 14 }) : null;
  const beds=gardenTiles(b);
  return [
    ...(beds?[el("p",{class:"garden-yield"},beds+" garden "+(beds===1?"tile":"tiles")+" · "+beds+" food per day when the pantry has room")]:[]),
    el("div", { class: "facts homestores", "data-home-stores": b.id },
      ...rows.map((r) => el("div", { "data-good": r.g },
        el("span", {}, ic(r.g), r.label),
        el("b", {}, `${r.have}/${r.cap}${r.incoming ? ` (+${r.incoming} coming)` : ""}`))))
  ];
}
