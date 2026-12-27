/* What the town is made of, as things that can be picked up (Joseph, 23 Dec 2026: "raw timber plus processed planks. Some are beams some are planks").
   Wood is three goods: logs as they are felled, and beams and planks sawn from them. The top bar still says wood: that is the three together. */
import { BILLS } from "./bills.js"; import { RARE } from "./traders.js";
export const WOOD = ["logs", "beams", "planks"], GOODS = [...WOOD, "stone", "food", "iron", "gold"], CALL = { logs: "timber", beams: "beams", planks: "planks", stone: "stone", food: "food", iron: "iron", gold: "gold", wood: "wood", water: "water", blankets: "blankets" };
/* what else the town makes (Joseph, 23 Dec 2026: "I would like to have a hemp aspect ... make like tunics ... and you can just smoke it"; "expand more other resources"). These are counted one by one; the top bar keeps to its five.
   from: where it comes from. to: who uses it and what for. Nothing is here that nobody uses */
export const WARE = {
  firewood: { call: "firewood", from: "Branches of every tree your woodcutters fell, and whole trees split where you ask for it.", to: "Burnt on every hearth when it is cold. Kilns, vats and charcoal burners use it too." },
  hemp: { call: "hemp", from: "Cut on a hemp field.", to: "The weaver makes cloth of the stalks." },
  tops: { call: "hemp tops", from: "Cut on a hemp field when it is ripe.", to: "Dried in a curing barn." },
  cloth: { call: "cloth", from: "Woven from hemp.", to: "The tailor makes clothes of it." },
  clothes: { call: "clothes", from: "Sewn from cloth.", to: "Your people wear them. In winter they are cold without." },
  leaf: { call: "smokeleaf", from: "Hemp tops, dried in a curing barn.", to: "Smoked of an evening. You say how freely." },
  flour: { call: "flour", from: "Ground at a mill.", to: "The baker's. A sack of flour feeds more people than a sack of grain." },
  grapes: { call: "grapes", from: "Picked in a vineyard.", to: "Pressed for wine at the press house." },
  beer: { call: "beer", from: "Brewed from barley.", to: "Drunk at the tavern of an evening." },
  cider: { call: "cider", from: "Brewed from apples.", to: "Drunk at the tavern of an evening." },
  mead: { call: "mead", from: "Brewed from honey.", to: "Drunk at the tavern of an evening." },
  wine: { call: "wine", from: "Pressed from grapes.", to: "Drunk at the tavern, and poured for guests." },
  ore: { call: "ore", from: "Dug at a mine, once there is a forge to take it.", to: "Smelted into iron at the forge." },
  coal: { call: "coal", from: "Dug on the second level of a mine.", to: "The forge gets the most iron of all with it." },
  silver: { call: "silver", from: "Dug on the third level of a mine.", to: "The bank strikes it into coins." },
  salt: { call: "salt", from: "Boiled from brine at a saltworks, or dug at the bottom of a mine.", to: "Meat and fish keep, so less food goes to waste. The smokehouse and the dairy want a little too." },
  jewels: { call: "jewels", from: "Made by a goldsmith, from silver and coins.", to: "Rings for everybody who marries. Traders of every people pay well for the rest." },
  milk: { call: "milk", from: "From your pastures, once there is a dairy to take it, and from the dairy's own goats.", to: "A cup for every child in the morning. It doesn't keep, so the dairy makes cheese of the rest." },
  cheese: { call: "cheese", from: "Pressed from milk at a dairy.", to: "On every table. It keeps, and is eaten when the granary is empty." },
  smoked: { call: "smoked fish and meat", from: "Fish and meat, salted and hung in the smoke at a smokehouse.", to: "A quarter of what your people eat in the cold. When the granary is empty they live on it." },
  charcoal: { call: "charcoal", from: "Smoldered from timber by a charcoal burner.", to: "The forge gets more iron from the same ore with it." },
  tools: { call: "tools", from: "Made by the blacksmith.", to: "Everyone with a trade works faster with a good one." },
  arms: { call: "weapons", from: "Made by the blacksmith, from level 2.", to: "Each soldier takes one. It hits harder the better the smith." },
  shoes: { call: "horseshoes", from: "Made by the blacksmith, from level 2.", to: "Riders and carts go faster." },
  wool: { call: "wool", from: "Shorn from the sheep on your pastures.", to: "The weaver makes cloth of it, as of hemp." },
  hides: { call: "hides", from: "From the pigsty, the pastures and the hunter.", to: "The tanner makes leather of them." },
  leather: { call: "leather", from: "Hides, soaked in oak bark at a tannery.", to: "Cut into boots and saddles." },
  boots: { call: "boots", from: "Made at a tannery.", to: "Your people walk and carry faster in them." },
  saddles: { call: "saddles", from: "Made at a tannery, from level 3.", to: "Each rider takes one, and strikes harder." },
  lard: { call: "lard", from: "From the pigsty.", to: "The candlemaker dips wicks in it." },
  candles: { call: "candles", from: "Dipped from lard or beeswax.", to: "One on every table of an evening." },
  feathers: { call: "feathers", from: "From the henhouse.", to: "The blacksmith fletches arrows with them." },
  arrows: { call: "arrows", from: "Made by the blacksmith, from level 2, with feathers and planks.", to: "Every archer carries a sheaf. They fly truer than what he cuts himself." },
  clay: { call: "clay", from: "Dug at your quarries, once there is a kiln to take it.", to: "Fired into pots, bricks and roof tiles." },
  sand: { call: "sand", from: "Dug at your quarries, once there is a glassworks to take it.", to: "Melted into glass." },
  glass: { call: "glass", from: "Blown at a glassworks from sand and fire.", to: "Goes into the windows of your people's homes. It lets the light in and keeps the wind out, so they burn less firewood." },
  barrels: { call: "barrels", from: "Bent from planks at the cooper's.", to: "Beer, cider, mead and wine keep in them. Without, a quarter goes sour." },
  furniture: { call: "furniture", from: "Made of planks at the joiner's.", to: "Chairs, tables and beds for your people's homes." },
  pots: { call: "pots", from: "Thrown and fired at a brick kiln.", to: "In every kitchen. Food keeps in them, until they break." },
  brick: { call: "bricks", from: "Fired at a brick kiln.", to: "Builders lay them in place of some of the stone, from level 3." },
  rooftile: { call: "roof tiles", from: "Fired at a brick kiln, from level 3.", to: "Builders hang them in place of some of the planks, from level 3." },
  lime: { call: "lime", from: "Burnt from stone at a lime kiln.", to: "Mortar. Builders who have some work a quarter faster." },
  ashlar: { call: "squared blocks", from: "Cut from rough stone in a masons' yard.", to: "Three do the work of four rough stones, in anything of level 3 and more." },
  bluedye: { call: "blue dye", from: "From woad, or a little of the traders' indigo, at the dyers'.", to: "New clothes are dyed with it." },
  reddye: { call: "red dye", from: "From madder, at the dyers'.", to: "New clothes are dyed with it." },
  yellowdye: { call: "yellow dye", from: "From weld, at the dyers'.", to: "New clothes are dyed with it." },
  medicine: { call: "medicine", from: "Made of herbs and honey, or wine, by the apothecary.", to: "The hurt and the sick are up sooner." },
  flax: { call: "flax", from: "Pulled up on a flax field.", to: "The weaver spins it into linen thread." },
  linen: { call: "linen thread", from: "Flax, soaked and spun by the weaver.", to: "The bowyer twists it into bowstrings." },
  strings: { call: "bowstrings", from: "Linen thread, twisted and waxed at the bowyer's.", to: "One goes on every bow, and an archer carries a spare." },
  bows: { call: "bows", from: "Shaved from yew and ash at the bowyer's.", to: "Each archer takes one. It shoots harder the better the bowyer." },
  rope: { call: "rope", from: "Laid from hemp at the ropewalk.", to: "Mines, quarries, lumber camps, docks and builders haul with it, and get more done. Ballistas and catapults are wound with it." },
  mail: { call: "armor", from: "Made by the blacksmith, from level 4.", to: "Each soldier takes one, and can stand more." },
};
/* and what only the traders bring */ Object.assign(WARE, RARE);
export const WARES = Object.keys(WARE), ALL = [...GOODS, ...WARES]; for (const g of WARES) CALL[g] = WARE[g].call;
/* the order things are used in on a site, and so the order they are brought */
export const USE = ["stone", "logs", "beams", "planks", "iron", "gold", "food", ...WARES];
/* one drawn log, beam, stack of planks or block is this much, wherever it is seen: on a shoulder, a cart, in a yard or at a site */
export const PIECE = 10;
/* the stores: the three woods are kept apart, and .wood is their sum. More wood comes in as logs; less goes out of all three alike */
export function purse(o = {}) {
  const p = { logs: 0, beams: 0, planks: 0, stone: 0, food: 0, iron: 0, gold: 0 }; Object.defineProperty(p, "wood", { enumerable: false, get() { return p.logs + p.beams + p.planks; }, set(v) { v = Math.max(0, +v || 0); const s = p.logs + p.beams + p.planks; if (v >= s) p.logs += v - s; else for (const w of WOOD) p[w] *= v / s; } });
  for (const g of WARES) p[g] = 0; for (const k in o) if (ALL.includes(k)) p[k] = +o[k] || 0; if (o.wood > 0) Object.assign(p, { logs: o.wood * .4, beams: o.wood * .35, planks: o.wood * .25 }); return p;
}
/* how a price in wood falls into logs, beams and planks for this building, in whole pieces */
const PLAIN = { gate: [10, 60, 30], tower: [20, 60, 20], palisade: [100, 0, 0], bridge: [40, 20, 40], fence: [70, 0, 30], stairs: [0, 60, 40], farm: [60, 0, 40], orchard: [100, 0, 0], pasture: [70, 0, 30], vineyard: [100, 0, 0], quarry: [50, 30, 20], hedge: [100, 0, 0], aqueduct: [40, 60, 0], orrery: [0, 60, 40] };
export const mixOf = (type, l = 1) => (BILLS[type] && BILLS[type].mix[Math.max(0, Math.min(4, l - 1))].some(Boolean) ? BILLS[type].mix[Math.max(0, Math.min(4, l - 1))] : PLAIN[type]) || [20, 50, 30];
/* a price { wood, stone, ... } as goods */
export function goodsOf(cost, type, l = 1) { const o = {}; for (const r in cost) { const n = Math.round(cost[r]); if (!n) continue; if (r !== "wood") { o[r] = (o[r] || 0) + n; continue; } const m = mixOf(type, l), a = Math.round(n * m[0] / 100), b = Math.min(n - a, Math.round(n * m[1] / 100)); if (a) o.logs = a; if (b) o.beams = b; if (n - a - b) o.planks = n - a - b; } return o; }
export const sum = (o) => { let n = 0; for (const k in o) n += o[k]; return n; };
/* back again to what the top bar counts */
export const asCost = (g) => { const o = {}; for (const k in g) { const r = WOOD.includes(k) ? "wood" : k; o[r] = (o[r] || 0) + g[k]; } return o; };
/* how pieces lie: in a yard (u along the wall, o out from it, h up) and on a cart (x across, z along, h up). k: the how-manieth of its kind */
const row = (k, n, w) => [k % n, Math.floor(k / n), w];
export function lie(g, k) {
  if (g === "stone") { const c = k % 12, h = Math.floor(k / 12); return [-.45 + (c % 4) * .071 + (h & 1) * .01, .02 + Math.floor(c / 4) * .083, h * .047, 0]; }
  if (g === "logs") { let n = 6, h = 0, c = k; while (c >= n && n > 2) { c -= n; n--; h++; } if (c >= n) { h += Math.floor(c / n); c %= n; } return [-.135 + h * .0215 + c * .043, .15, h * .037, 1]; }
  if (g === "beams") { const [c, h] = row(k, 5); return [.14 + c * .031, .15, h * .029, 1]; }
  if (g === "planks") { const [c, h] = row(k, 2); return [.335 + c * .078, .15, h * .019, 1]; }
  if (g === "iron") { const [c, h] = row(k, 6); return [-.44 + c * .04, .33, h * .021, 1]; }
  if (g === "gold") { const [c, h] = row(k, 4); return [-.16 + c * .058, .42, h * .045, 0]; }
  const [c, h] = row(k, 5), w = WARES.indexOf(g); return w < 0 ? [.10 + c * .075, .42, h * .05, 0] : [-.45 + (w % 2) * .46 + c * .082, .56 + ((w % 6) >> 1) * .13, h * .042, 1];
}
/* a cart's load, layer on layer: a list of [good, x, z, h] with distinct layouts for stone, logs (pyramid), beams (squared grid), and planks (wide flat stacks) */
export function aboard(load) {
  const o = []; let h = .106;
  for (const g of USE) {
    if (g === "gold" && load.gold > 160) { /* a lot of gold goes in coffers, a hundred in each */ const m = Math.ceil(load.gold / 100 - .05); for (let k = 0; k < m; k++) o.push(["coffer", ((k % 6) % 2 - .5) * .082, -.135 + Math.floor((k % 6) / 2) * .135, h + Math.floor(k / 6) * .062]); h += Math.ceil(m / 6) * .062; continue; }
    const n = Math.ceil((load[g] || 0) / PIECE - .05); if (!n) continue;
    if (g === "logs") {
      /* round felled timber stacks in a 4-3-2-1 pyramid cradle, slightly overhanging the tail */
      const rows = [4, 3, 2, 1]; let k = 0, layers = 0;
      while (k < n) {
        for (let r = 0; r < rows.length && k < n; r++) {
          const w = rows[r];
          for (let c = 0; c < w && k < n; c++, k++) o.push([g, (c - (w - 1) / 2) * .044, -.02, h + layers * .036]);
          layers++;
        }
      }
      h += layers * .036; continue;
    }
    if (g === "beams") {
      /* squared hewn beams stack in a crisp 5-wide rectangular grid */
      const per = 5, t = .033;
      for (let k = 0; k < n; k++) { const c = k % per, l = Math.floor(k / per); o.push([g, (c - (per - 1) / 2) * .035, 0, h + l * t]); }
      h += Math.ceil(n / per) * t; continue;
    }
    if (g === "planks") {
      /* wide sawn planks lie in two flat staggered columns inside the rails */
      const per = 2, t = .019;
      for (let k = 0; k < n; k++) { const c = k % per, l = Math.floor(k / per); o.push([g, (c - .5) * .084, l & 1 ? .012 : -.012, h + l * t]); }
      h += Math.ceil(n / per) * t; continue;
    }
    if (g === "stone") {
      /* masonry blocks sit symmetrically centered in 2x5 rows with subtle running-bond stagger on upper courses */
      const per = 10, t = .047;
      for (let k = 0; k < n; k++) { const c = k % per, l = Math.floor(k / per); o.push([g, (c % 2 - .5) * .096, -.17 + Math.floor(c / 2) * .085 + (l & 1 ? .012 : 0), h + l * t]); }
      h += Math.ceil(n / per) * t; continue;
    }
    const per = 12, t = { iron: .021, gold: .045, food: .05 }[g] || .042;
    for (let k = 0; k < n; k++) { const c = k % per, l = Math.floor(k / per); o.push([g, -.062 + (c % 3) * .062, -.17 + Math.floor(c / 3) * .085, h + l * t]); }
    h += Math.ceil(n / per) * t;
  }
  return o;
}
/* per-material cart loading/unloading motion: f=0 seated on bed, f=1 departing/arriving */
export function cartPiecePose(g, px, pz, ph, yaw, f, side = 1) {
  const t = Math.max(0, Math.min(1, f));
  if (t <= 0) return [px, pz, ph, yaw];
  if (g === "logs") return [px + side * t * .14, pz, ph - t * .035, yaw + side * t * .18];
  if (g === "beams") return [px, pz - t * .22, ph + Math.sin(t * Math.PI) * .025, yaw];
  if (g === "planks") return [px + side * t * .09, pz + t * .03, ph + Math.sin(t * Math.PI) * .075, yaw + side * t * .24];
  if (g === "stone") return [px + side * t * .04, pz - t * .11, ph + Math.sin(t * Math.PI) * .05, yaw];
  return [px, pz, ph + Math.sin(t * Math.PI) * .04, yaw];
}
/* what a man has on his shoulder or in his arms */
export const ARMS = { logs: "carrylog", firewood: "carryfirewood", beams: "carrybeam", planks: "carryplank", stone: "carrystone", iron: "carryiron", food: "carrysack", gold: "carrysack", hemp: "carryhemp", tops: "baskethemp", cloth: "carrycloth", clothes: "carrycloth", leaf: "baskethemp", flour: "carrysack", grapes: "basketgrape", beer: "carrykeg", cider: "carrykeg", mead: "carrykeg", wine: "carrykeg", grain: "carrysack", barley: "carrysack", fruit: "carrybasket", honey: "carrykeg", ore: "carryiron", charcoal: "carrycoal", coal: "carrycoal", silk: "carrycloth", spice: "carrysack", tea: "carrysack", porcelain: "carrybasket", indigo: "carrycloth", kola: "carrysack", ivory: "carrybasket", books: "carrybooks", furs: "carrycloth", amber: "carrybasket", silver: "carryiron", salt: "carrysalt", jewels: "carryjewels", milk: "carrymilk", cheese: "carrycheese", smoked: "carrysmoked", tools: "carryiron", arms: "carryarms", brick: "carrybrick", rooftile: "carrytile", pots: "carrypots", lime: "carrylime", ashlar: "carryashlar", bluedye: "carrybluedye", reddye: "carryreddye", yellowdye: "carryyellowdye", medicine: "carrymedicine", mail: "carryiron", shoes: "carryiron", wool: "carrysack", hides: "carrycloth", leather: "carrycloth", boots: "carrybasket", saddles: "carrybasket", lard: "carrykeg", candles: "carrybasket", feathers: "carrysack", arrows: "carryarms", clay: "carrybasket", sand: "carrysand", barrels: "carrybarrels", furniture: "carryfurniture", glass: "carryglass", flax: "carrywheat", linen: "carrybasket", strings: "carrybasket", bows: "carryarms", rope: "carrybasket" };
/* a store shows what it holds: stacks of ten pieces, a hundred to a stack, and the odd ones singly. Along a front of w tiles, d deep: [[good, stack or single, u, o, h]] */
export function stocked(have, w = 2.7, d = .46) {
  const o = [], wide = { logs: .19, beams: .17, planks: .17, stone: .20, iron: .15 }, high = { logs: .15, beams: .058, planks: .095, stone: .10, iron: .045 }, L = []; for (const g of WARES) { wide[g] = .17; high[g] = .20; } for (const g of ["logs", "beams", "planks", "stone", "iron", ...WARES]) { const n = Math.floor((have[g] || 0) / (PIECE * 10) + .02), odd = Math.floor(((have[g] || 0) - n * PIECE * 10) / PIECE); if (n || odd) L.push({ g, n, odd }); }
  /* as high as they must be to fit side by side, and no higher */ const rows = (g) => (g === "stone" || g === "iron" ? Math.max(1, Math.floor(d / .19)) : 1); let up = 2; const need = () => L.reduce((a, q) => a + (Math.ceil(q.n / (up * rows(q.g))) + (q.odd ? .7 : 0)) * wide[q.g] + .05, 0); while (up < 14 && need() > w) up++; let u = -w / 2; for (const { g, n, odd } of L) { const r = rows(g), W = wide[g]; for (let k = 0; k < n; k++) { const c = Math.floor(k / (up * r)), q = k % (up * r); o.push([g, 1, u + (c + .5) * W, r > 1 ? (Math.floor(q / up) - (r - 1) / 2) * .19 : 0, (q % up) * high[g]]); } u += Math.ceil(n / (up * r)) * W; if (odd) { for (let k = 0; k < odd; k++) o.push([g, 0, u + .035 + (k % 2) * .06, g === "stone" || g === "iron" ? -.12 + (Math.floor(k / 2) % 3) * .09 : 0, Math.floor(k / (g === "stone" || g === "iron" ? 6 : 2)) * .037]); u += .7 * W; } u += .05; if (u > w / 2) break; } return o;
}

// The most prominent cargo determines the frame. Empty returns use the low bed.
export function cartFrame(load) {
  if(!load)return "cart";
  if(WOOD.some(k=>load[k]>0))return "bolster";
  if(["stone","ore","ashlar","brick","iron"].some(k=>load[k]>0))return "tipper";
  return Object.values(load).some(n=>n>0)?"pannier":"cart";
}
