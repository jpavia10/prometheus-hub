import { FULL, roomForOutput } from "./production.js";
export { FULL };
import { timberOrigin,localRig } from "./milldrive.js";
import { MILL_PARTS,driveMill,millDeck } from "./milliron.js";
import { crossSaw,sawChip } from "./bench.js";
import { storeGoods, pendingInflow } from "./inventory.js";
/* Making one thing out of another (Joseph, 23 Dec 2026: "raw timber plus processed planks", and on 23 Dec at night a whole web of goods). A workshop has a tray for what it needs. Its people fetch that from
   the stores on their shoulders, work it, and lay what they made by the door, from where it is carried in like anything else. Nothing turns into something else out of sight. Every trade is one line in RECIPE.
   The first part is only rules; sawing() below shows the saw pit at work. */
import { WARM } from "./companions.js"; import { MAT as M } from "./build.js"; import { hash2 } from "./land.js"; import { ALL, sum, CALL, ARMS } from "./goods.js"; import { sortAt } from "./timber.js"; import { PITS, DECK } from "./works.js";
const PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, fr = (v) => v - Math.floor(v), MORE = [0, 1, 1.6, 2.3, 3.1, 4];
/* need: what one piece of work takes. make(R): what it becomes, or null when there is enough of it. secs: how long, with all hands at level 1. spare: what is always left in the stores for the builders and the
   table. ways: more than one way to do it, the first that can be done is done. tells: what the card says it makes in a minute. at, waits, full: how the card says it works, waits, and rests */
export const RECIPE = {
  sawmill: { need: { logs: 40 }, secs: 24, spare: { logs: 60 }, make: (R) => boards(R, 40), tells: ["Beams and planks a minute", 40], at: "Sawing", waits: "timber", full: "There are beams and planks enough, so the saw rests." },
  curing: { need: { tops: 10 }, secs: 40, load: 5, make: (R) => some(R, "leaf", 8, 200), tells: ["Smokeleaf a minute", 8], at: "Drying", waits: "hemp tops", full: "There is leaf enough for now." },
  weaver: { ways: (R) => [...(have(R, "flax") >= 1 || R.has && R.has.bowyer ? [{ need: { flax: 14 }, make: (Q) => some(Q, "linen", 8, 40) }] : []), ...[{ need: { hemp: 24 }, make: (Q) => some(Q, "cloth", 8, 200) }, { need: { wool: 14 }, make: (Q) => some(Q, "cloth", 8, 200) }].sort((a, b) => (R.res.wool || 0) / 14 > (R.res.hemp || 0) / 24 ? (a.need.wool ? -1 : 1) : (a.need.wool ? 1 : -1))], secs: 26, load: 12, tells: ["Cloth a minute", 8], at: "Weaving", waits: "hemp or wool", full: "There is cloth enough for now." },
  tailor: { need: { cloth: 6 }, secs: 20, load: 4, make: (R) => some(R, "clothes", 3, 60 + (R.folk || 0) * .5), tells: ["Clothes a minute", 3], at: "Sewing", waits: "cloth", full: "Everybody has something new to wear, so they rest their needles." },
  /* bread: a sack of flour feeds more people than the grain it came from */
  windmill: { need: { grain: 20 }, secs: 30, spare: { grain: 30 }, make: (R) => (R.has.bakery ? some(R, "flour", 20, plenty(R) ? 60 : 200) : null), tells: ["Flour a minute", 20], at: "Grinding", waits: "wheat, rye or oats", full: (R) => R.has.bakery ? plenty(R) ? "The granary is full, and the last of the grain is for the hens, the goats and the hounds." : "There is flour enough for now." : "Every household grinds a little here. A bakery would use far more." },
  bakery: { ways: [{ need: { flour: 10 }, make: (R) => bread(R, 17) }, { need: { grain: 10 }, make: (R) => (R.has.windmill || R.has.watermill ? null : bread(R, 12)) }], secs: 20, spare: { grain: 30 }, tells: ["Bread a minute, with flour", 17], at: "Baking", waits: "flour", full: "The granary can hold no more bread." },
  /* what is drunk: he pours what there is least of, so there is a choice */
  brewery: { ways: (R) => [["barley", 14, "beer", 12], ["fruit", 14, "cider", 11], ["honey", 9, "mead", 11]].sort((a, b) => R.res[a[2]] - R.res[b[2]]).map(([g, n, d, k]) => ({ need: { [g]: n }, make: (Q) => some(Q, d, k, 150) })), secs: 30, load: 6, spare: { barley: 10, fruit: 10, honey: 6 }, tells: ["Beer, cider or mead a minute", 12], at: "Brewing", waits: "barley, apples or honey", full: "The cellars are full." },
  winery: { need: { grapes: 14 }, secs: 34, load: 6, make: (R) => some(R, "wine", 9, 200), tells: ["Wine a minute", 9], at: "Pressing", waits: "grapes", full: "There is wine enough in the casks." },
  /* beasts. Pigs fatten on acorns when there is a wood near enough to drive them to, and on barley and windfalls when there isn't */
  sty: { ways: (R, y) => { const pork = (Q) => wanted(Q, { food: 14, lard: 4, hides: 2 }); return y && R.acorns && R.acorns(y) ? [{ need: {}, make: pork }] : [["fruit", 4], ["barley", 5], ["grain", 5]].map(([g, n]) => ({ need: { [g]: n }, make: pork })); }, secs: 44, load: 4, spare: { grain: 30, fruit: 6, barley: 10 }, tells: ["Ham a minute, besides lard and hides", 14], at: "Fattening", waits: "apples, barley or grain, or a wood near by for acorns", full: "The granary can hold no more ham." },
  coop: { need: { grain: 2 }, secs: 26, load: 2, spare: { grain: 20 }, make: (R) => wanted(R, { food: 6, feathers: 2 }), tells: ["Eggs a minute, besides feathers", 6], at: "Laying", waits: "a little grain", full: "There are more eggs than anyone can eat." },
  tannery: { ways: (R, y) => { const l = y ? y.b.level || 1 : 5, o = [], C = R.comforts, K = R.kit; if (C && R.res.boots + coming(R, "boots") < Math.max(4, C.heads() - C.booted + 6)) o.push({ need: { leather: 6 }, make: () => ({ boots: 4 }) }); if (l > 2 && K && R.res.saddles + coming(R, "saddles") < K.unsaddled() + 2) o.unshift({ need: { leather: 10 }, make: () => ({ saddles: 1 }) }); o.push({ need: { hides: 6, logs: 4 }, make: (Q) => some(Q, "leather", 8, 90) }); return o; }, secs: 32, load: 4, spare: { logs: 80 }, tells: ["Leather a minute", 8], at: "At work on", waits: "hides, and timber for its bark", full: "Everybody is shod, and there is leather to spare." },
  chandler: { ways: [{ need: { lard: 6 }, make: (R) => some(R, "candles", 10, 160) }, { need: { honey: 6 }, make: (R) => some(R, "candles", 9, 160) }], secs: 28, load: 4, spare: { honey: 10 }, tells: ["Candles a minute", 10], at: "Dipping", waits: "lard or beeswax", full: "There are candles enough for every table." },
  /* rope from hemp, and what an archer needs: a bow, and a string for it of linen thread. Whichever is shorter is made first */
  ropewalk: { need: { hemp: 12 }, secs: 30, load: 6, spare: { hemp: 12 }, make: (R) => some(R, "rope", 5, 120), tells: ["Rope a minute", 5], at: "Laying rope:", waits: "hemp", full: "There is rope enough for every winch and mast." },
  bowyer: { ways: (R) => { const w = R.kit && R.kit.strung ? R.kit.strung() : [4, 8], o = [], short = (g, n) => n - (R.res[g] || 0) - coming(R, g), b = short("bows", w[0]), s = short("strings", w[1]); if (b > 0) o.push([b / w[0], { need: { logs: 10 }, make: () => ({ bows: 2 }) }]); if (s > 0) o.push([s / w[1], { need: { linen: 4 }, make: () => ({ strings: 6 }) }]); return o.sort((p, q) => q[0] - p[0]).map((q) => q[1]); }, secs: 26, load: 4, spare: { logs: 60 }, tells: ["Bows a minute, or three times as many strings", 2], at: "At the bench:", waits: "timber and linen thread", full: "Every archer has a good bow and a spare string." },
  /* iron */
  charcoal: { need: { logs: 20 }, secs: 36, spare: { logs: 120 }, make: (R) => some(R, "charcoal", 12, 160), tells: ["Charcoal a minute", 12], at: "Smoldering down to", waits: "timber", full: "There is charcoal enough, so the clamps are left to cool." },
  forge: { ways: [{ need: { ore: 20, coal: 5 }, make: (R) => iron(R, 23) }, { need: { ore: 20, charcoal: 5 }, make: (R) => iron(R, 20) }, { need: { ore: 20, logs: 10 }, make: (R) => iron(R, 16) }], secs: 36, spare: { logs: 100 }, tells: ["Iron a minute, with ore and coal", 23], at: "Smelting", waits: "ore from a mine, and something to burn", full: "The stores can hold no more iron." },
  bank: { need: { silver: 6 }, secs: 30, load: 3, make: (R) => (R.res.gold + coming(R, "gold") >= R.cap.gold ? null : { gold: R.traders && R.traders.crafts.south ? 60 : 40 }), tells: ["Coins a minute, struck from silver", 40], at: "Striking", waits: "silver from deep in a mine", full: "The strongroom is full." },
  /* out of the earth: pots, bricks and tiles from clay; lime from burnt stone; blocks from rough stone. Whatever is shortest is fired first */
  kiln: { ways: (R, y) => { const l = y ? y.b.level || 1 : 5, C = R.comforts, o = [], add = (g, top, need, n) => { const short = top - (R.res[g] || 0) - coming(R, g); if (short > 0) o.push([short / top, { need, make: () => ({ [g]: n }) }]); }; add("pots", C && C.shards ? C.shards() + 10 : 20, { clay: 8, logs: 4 }, 6); add("brick", 120 + more(R, "brick"), { clay: 10, logs: 6 }, 10); if (l > 2) add("rooftile", 100 + more(R, "rooftile"), { clay: 10, logs: 6 }, 10); return o.sort((a, b) => b[0] - a[0]).map((q) => q[1]); }, secs: 34, load: 6, spare: { logs: 80 }, tells: ["Bricks a minute, or tiles, or half as many pots", 10], at: "Firing", waits: "clay from a quarry, and timber to burn", full: "There are pots, bricks and tiles enough for now." },
  /* what keeps (cellars.js): fish and meat in the smoke, best with salt; milk, first for the children, then for cheese; and salt out of brine, for nothing but the fire under it */
  smokehouse: { ways: (R) => { const C = R.cellars, make = (n) => (Q) => (C && !C.spare() ? null : some(Q, "smoked", n, C ? C.wants("smoked") : 60)); return [{ need: { meat: 14, salt: 2, logs: 4 }, make: make(12) }, { need: { meat: 14, logs: 4 }, make: make(9) }]; }, secs: 36, load: 6, spare: { logs: 80 }, tells: ["Smoked fish and meat a minute, with salt", 12], at: "Smoking:", waits: "fish or meat, and firewood", full: (R) => R.cellars && !R.cellars.spare() ? "What is in the granary is wanted on the tables now." : "The rails are full, enough for a long winter." },
  dairy: { ways: (R) => { const C = R.cellars, top = (g, n) => (C ? C.wants(g) : n), milk = { need: { grain: 1 }, make: (Q) => some(Q, "milk", 8, top("milk", 30)) }, wheels = [{ need: { milk: 10, salt: 1 }, make: (Q) => some(Q, "cheese", 6, top("cheese", 60)) }, { need: { milk: 10 }, make: (Q) => some(Q, "cheese", 5, top("cheese", 60)) }]; return (R.res.milk || 0) >= 22 ? [...wheels, milk] : [milk, ...wheels]; }, secs: 30, load: 1, spare: { grain: 30, milk: 8 }, tells: ["Cheese a minute, or milk from its goats", 6], at: "At work:", waits: "milk from the pastures, and a little grain for the goats", full: "The shelves are full of cheese, and every child has milk." },
  /* fine things (finery.js): silver and coins into cups and rings, faster with the goldsmith from Mali who stayed; skins and quills into books, a third more with paper from the East */
  goldsmith: { ways: (R) => { const n = R.traders && R.traders.crafts.south ? 3 : 2, top = R.finery ? R.finery.wants("jewels") : 16; return [{ need: { silver: 4, gold: 10 }, make: (Q) => some(Q, "jewels", n, top) }, { need: { gold: 24 }, make: (Q) => some(Q, "jewels", n - 1, top) }]; }, secs: 54, load: 2, spare: { gold: 240 }, tells: ["Jewels a minute", 2], at: "Making jewels:", waits: "silver, or coins to spare", full: "There are jewels enough for now. The traders will take some." },
  scriptorium: { ways: (R) => { const n = R.traders && R.traders.crafts.east ? 3 : 2, top = R.finery ? R.finery.wants("books") : 20; return [{ need: { hides: 2, feathers: 1, gold: 4 }, make: (Q) => some(Q, "books", n, top) }, { need: { hides: 2, gold: 2 }, make: (Q) => some(Q, "books", n - 1, top) }]; }, secs: 64, load: 2, spare: { hides: 8, gold: 120 }, tells: ["Books a minute, with goose quills", 2], at: "Writing:", waits: "hides to write on", full: "The shelves are full. They read over what they have written." },
  saltworks: { ways: [{ need: { coal: 3 }, make: (R) => some(R, "salt", 9, 120) }, { need: { logs: 8 }, make: (R) => some(R, "salt", 8, 120) }], secs: 34, load: 3, spare: { logs: 80 }, tells: ["Salt a minute", 8], at: "Boiling brine down to", waits: "something to burn under the pan", full: "There is salt enough for now, so the pan is left to cool." },
  /* planks into barrels and into furniture */
  cooper: { need: { planks: 6 }, secs: 28, load: 4, spare: { planks: 40 }, make: (R) => some(R, "barrels", 4, R.comforts && R.comforts.loose ? R.comforts.loose() + 8 : 40), tells: ["Barrels a minute", 4], at: "Bending staves", waits: "planks", full: "There are barrels enough for now." },
  joiner: { need: { planks: 6 }, secs: 30, load: 4, spare: { planks: 40 }, make: (R) => some(R, "furniture", 3, R.comforts && R.comforts.bare ? R.comforts.bare() + 8 : 40), tells: ["Furniture a minute", 3], at: "Fitting joints", waits: "planks", full: "Every home has what it needs, and the loft is full." },
  /* glass from sand; the ash that makes it run is what is left of the wood */
  glassworks: { ways: [{ need: { sand: 10, coal: 4 }, make: (R) => some(R, "glass", 6, R.comforts && R.comforts.unglazed ? R.comforts.unglazed() + 12 : 40) }, { need: { sand: 10, logs: 10 }, make: (R) => some(R, "glass", 5, R.comforts && R.comforts.unglazed ? R.comforts.unglazed() + 12 : 40) }], secs: 36, load: 4, spare: { logs: 80 }, tells: ["Glass a minute", 5], at: "Blowing", waits: "sand from a quarry, and something to burn", full: "Every window has its glass, and there is some to spare." },
  limekiln: { ways: [{ need: { stone: 8, coal: 3 }, make: (R) => some(R, "lime", 8, 100) }, { need: { stone: 8, logs: 8 }, make: (R) => some(R, "lime", 7, 100) }], secs: 34, load: 6, spare: { logs: 80, stone: 60 }, tells: ["Lime a minute", 8], at: "Burning", waits: "stone, and something to burn", full: "There is lime enough for now." },
  /* hot water makes nothing one can carry, so nothing lies at the door: baths.js reckons who has washed. The hounds' grain likewise (hunt.js): more hounds eat more, and the pace of a higher level sees to that */
  bathhouse: { need: { logs: 4 }, secs: 80, load: 6, spare: { logs: 80 }, make: (R) => (R.folk ? {} : null), tells: ["People who can bathe", 160 / 3], at: "The water is hot", waits: "firewood", full: "Nobody is here to bathe." },
  kennels: { need: { grain: 1 }, secs: 96, load: 3, spare: { grain: 30 }, make: () => ({}), tells: ["Grain they eat in an hour", 60], at: "The hounds are fed", waits: "a little grain for the hounds", full: "" },
  masonry: { need: { stone: 12 }, secs: 28, load: 6, spare: { stone: 80 }, make: (R) => some(R, "ashlar", 9, 150), tells: ["Squared blocks a minute", 9], at: "Squaring", waits: "stone", full: "The blocks are stacked high enough for now." },
  /* color for new clothes, the one there is least of. A little of the traders' indigo makes the best blue */
  dyehouse: { ways: (R) => [["bluedye", "indigo"], ["reddye"], ["yellowdye"]].sort((a, b) => (R.res[a[0]] || 0) + coming(R, a[0]) - (R.res[b[0]] || 0) - coming(R, b[0])).flatMap(([g, x]) => [...(x && (R.res[x] || 0) >= 6 ? [{ need: { [x]: 1, logs: 3 }, make: (Q) => some(Q, g, 6, 40) }] : []), { need: { logs: 3 }, make: (Q) => some(Q, g, 3, 40) }]), secs: 30, load: 3, spare: { logs: 80 }, tells: ["Dye a minute", 3], at: "Boiling", waits: "timber to boil the vats", full: "There is dye enough of every color." },
  /* herbs from his own beds, in honey or in wine */
  apothecary: { ways: [{ need: { honey: 3 }, make: (R) => some(R, "medicine", 4, 40) }, { need: { wine: 3 }, make: (R) => some(R, "medicine", 4, 40) }], secs: 32, load: 3, spare: { honey: 6, wine: 6 }, tells: ["Medicine a minute", 4], at: "Grinding and steeping", waits: "honey or wine", full: "The shelves are full of medicine." },
  smithy: { ways: (R, y) => { const L = R.kit ? R.kit.wants(y ? y.b.level || 1 : 5) : []; /* chisels for the Beacon, when nobody else wants anything */ if (more(R, "tools") && !L.includes("tools") && R.res.tools + coming(R, "tools") < 40) L.push("tools"); return L.flatMap((g) => (g === "tools" && R.timber && R.timber.handles(3) ? [ONASH, WORKS_IRON.tools] : [WORKS_IRON[g]])); }, secs: 24, load: 6, spare: { iron: 80 }, tells: ["Pieces a minute", 2.5], at: "At the anvil:", waits: "iron", full: "Everyone has what they need, so the fires are banked." },
}; RECIPE.watermill = RECIPE.windmill;
const WORKS_IRON = { tools: { need: { iron: 12 }, make: () => ({ tools: 3 }) }, arms: { need: { iron: 20 }, make: () => ({ arms: 2 }) }, shoes: { need: { iron: 10 }, make: () => ({ shoes: 4 }) }, mail: { need: { iron: 26 }, make: () => ({ mail: 2 }) }, arrows: { need: { iron: 4, planks: 6, feathers: 3 }, make: () => ({ arrows: 30 }) } }; export { WORKS_IRON }; /* with handles of ash, when there is some (timber.js) */ export const ONASH = { need: { iron: 12, logs: 3 }, make: () => ({ tools: 3 }) };
/* these only burn the wood, so split branches do as well as good timber; but the hearths come first */ export const FUEL = new Set(["charcoal", "kiln", "limekiln", "glassworks", "dyehouse", "forge", "bathhouse", "smokehouse", "saltworks"]), KEPT = 160; for (const t of FUEL) RECIPE[t].spare = { ...(RECIPE[t].spare || {}), firewood: KEPT };
export const waysOf = (R, t, y) => { const r = RECIPE[t], L = typeof r.ways === "function" ? r.ways(R, y) : r.ways || [r]; return FUEL.has(t) ? L.flatMap((w) => { if (!w.need.logs || !R || !R.hearths) return [w]; const { logs, ...rest } = w.need; return [{ ...w, need: { ...rest, firewood: logs } }, w]; }) : L; };
/* what is kept with the food, and which kinds of it will do */
export const ASFOOD = { grain: ["wheat", "rye", "oats"], barley: ["barley"], fruit: ["fruit"], honey: ["honey"], meat: ["fish", "venison", "ham", "mutton"], eggs: ["eggs"], beans: ["beans"] }, SAYS = { grain: "grain", barley: "barley", fruit: "apples", honey: "honey", meat: "fish and meat", eggs: "eggs", beans: "cooked beans" }; const named = (g) => CALL[g] || SAYS[g] || g;
export const have = (R, g) => { if (!ASFOOD[g]) return R.res[g] || 0; if (R.pantry) R.pantry(); const L = R.larder || {}; return Math.min(R.res.food, ASFOOD[g].reduce((a, k) => a + (L[k] || 0), 0)); };
// A recipe groups varieties, but the larder must get back the same food if
// a porter turns back, the building comes down, or a save folds in a batch.
// Kinds only describe the existing quantity. They are never added to it.
function describe(to, kind, n) {
  if (to && n > 0) to[kind] = (to[kind] || 0) + n;
}
function varieties(g, n, from, to, move = false) {
  const kinds = ASFOOD[g];
  if (!to || !kinds || !(n > 0)) return;
  for (const kind of kinds) {
    const q = Math.min(n, from?.[kind] || 0);
    if (q > 0) {
      describe(to, kind, q);
      if (move) from[kind] -= q;
      n -= q;
    }
  }
  // Untagged supplies (e.g. free building mode) follow give's old default.
  describe(to, kinds[0], n);
}
export const take = (R, g, n, kinds) => { if (!ASFOOD[g]) { n = Math.min(n, Math.max(0, R.res[g] || 0)); R.res[g] -= n; return n; } n = Math.min(n, have(R, g)); let left = n; for (const k of ASFOOD[g].slice().sort((a, b) => (R.larder[b] || 0) - (R.larder[a] || 0))) { const q = Math.min(left, R.larder[k] || 0); if (q > 0) { describe(kinds, k, q); R.larder[k] -= q; left -= q; if (R.larder[k] < .05) delete R.larder[k]; } } R.res.food -= n; return n; };
export const give = (R, g, n, kinds) => { if (!(n > 0)) return; if (!ASFOOD[g]) { R.res[g] = (R.res[g] || 0) + n; return; } if (R.pantry) R.pantry(); R.res.food += n; varieties(g, n, kinds, R.larder); };
/* n of one thing, unless there is enough of it already */
/* a granary that is nearly full while only a little of it is still grain: that is left for whoever feeds beasts with it */
const plenty = (R) => !!R.cap && R.res.food > R.cap.food * .85 && have(R, "grain") < 240;
/* and more of it while the masons at the Beacon want some (wonder.js) */ const more = (R, g) => (R.wonder ? R.wonder.asks(g) : 0), some = (R, g, n, top) => (R.res[g] + coming(R, g) >= Math.min(top + more(R, g), R.cap[g] || top) ? null : { [g]: n }), iron = (R, n) => (R.res.iron + coming(R, "iron") >= R.cap.iron ? null : { iron: n }), bread = (R, n) => (R.res.food + coming(R, "food") >= R.cap.food ? null : { food: n });
/* beams or planks, whichever is short, so that of all his wood about a third is beams and a quarter planks */
export const SHARE = { beams: .36, planks: .26 };
export function boards(R, n) { const p = R.res, all = p.wood + coming(R, "beams") + coming(R, "planks") + coming(R, "logs"), want = {}, o = {}; let miss = 0; for (const g in SHARE) { want[g] = Math.max(0, all * SHARE[g] - p[g] - coming(R, g)); miss += want[g]; } if (miss < n * .5) return null; const b = Math.round(n * want.beams / miss / 10) * 10; if (b) o.beams = b; if (n - b) o.planks = n - b; return o; }
/* a beast gives several things at once: what there is enough of is left out, and it rests only when nothing of it is wanted. So a full granary no longer stops the lard and the feathers */
const PLENTY = { lard: () => 200, hides: (R) => R.cap.hides ?? 400, feathers: (R) => R.cap.feathers ?? 400 }, wanted = (R, out) => { const o = {}; for (const g in out) if (R.res[g] + coming(R, g) < (g === "food" ? R.cap.food : PLENTY[g](R))) o[g] = out[g]; return Object.keys(o).length ? o : null; };
const coming = (R, g) => pendingInflow(R, g);
export const CARRY = 40, WALK = 1.15;
export class Trades {
  constructor(R) { this.R = R; R.trades = this; this.hands = []; this.n = 0; this.restoreBatches(); }
  /* how much of it lies finished, or is being finished */ lying(g) { return coming(this.R, g); }
  yards() { const R = this.R, o = []; if (R.yards) for (const y of R.yards.values()) if (y.tray && RECIPE[y.b.type]) o.push(y); return o; }
  pace(y) { const R = this.R, l = y.b.level || 1, s = R.slots && R.slots.find((q) => q.b.id === y.b.id); return s ? MORE[l] * (y.big || 1) * clamp(R.work ?? 1, 0, 1) * (R.joy || 1) * (R.hungry ? .5 : 1) * (R.trio && R.trio.warm(y.b.id) ? WARM : 1) : 0; }
  held(y, g) { let n = y.tray[g] || 0; for (const h of this.hands) if (h.y === y.k && h.g === g) n += h.st === "fetch" || h.st === "take" ? h.want : h.n; return n; }
  step(dt) {
    const R = this.R; this.look = (this.look || 0) - dt; const Y = this.yards(); if (this.look <= 0) { this.look = .5; for (const y of Y) this.send(y); }
    for (const y of Y) {
      const r=RECIPE[y.b.type], v=this.pace(y), room=roomForOutput(y);
      y.nextLoad=0;
      if (!y.run) {
        y.why="";
        if (!(v>0)) y.why="still";
        else if (!room) y.why="full";
        else {
          // A batch is indivisible. Check all co-products before paying
          // and still allow an alternative recipe that fits.
          let canFit=false, smallest=Infinity;
          for (const w of waysOf(R,y.b.type,y)) {
            const out=w.make(R,y);
            if (!out) continue;
            const size=sum(out);
            if(size>room+1e-8){smallest=Math.min(smallest,size);continue}
            canFit=true;
            if(Object.keys(w.need).some(g=>(y.tray[g]||0)<w.need[g]-.01))continue;
            for(const g in w.need)y.tray[g]-=w.need[g];
            if(R.timber)R.timber.began(y.b.type,w.need,out);
            y.run={t:0,T:r.secs,out,need:w.need};
            for(const g in w.need)if(ASFOOD[g])varieties(g,w.need[g],y.inputKinds,y.run.inputKinds ??= {},true);
            break;
          }
          if(!y.run){
            if(!canFit && smallest<Infinity)y.nextLoad=smallest;
            y.why=y.nextLoad ? "full" : canFit ? "wait" : "enough";
          }
        }
      }
      if(!y.run)continue;
      if(sum(y.run.out)>room+1e-8){y.nextLoad=sum(y.run.out);y.why="full";continue}
      y.why="";
      y.run.t+=dt*v;
      if(y.run.t<y.run.T)continue;
      for(const g in y.run.out){y.goods[g]=(y.goods[g]||0)+y.run.out[g];if(R.originLedger&&y.run.out[g]>0)R.originLedger.recordCreation({commodity:g,qty:y.run.out[g],originType:"production",originRef:{buildingId:y.b?.id||y.b?.type||"workshop"},location:{kind:"yard",id:y.b?.id||"workshop"},tick:Math.floor(R.t||0)});}
      this.made=(this.made||0)+1;
      if(y.b.type==="smithy" && R.kit)R.kit.made(y.run.out);
      y.run=null;
    }
    for (const h of this.hands) this.carry(h, dt); this.hands = this.hands.filter((h) => h.st !== "done");
  }
  /* somebody goes for more before the tray is empty */
  send(y) {
    const R = this.R, r = RECIPE[y.b.type]; if (!R.haul || !this.pace(y) || !roomForOutput(y) || y.why === "enough") return; const on = this.hands.filter((h) => h.y === y.k).length; if (on >= Math.min(4, 1 + Math.ceil(MORE[y.b.level || 1] * .7))) return; const free = (g) => (R.free ? 1e9 : have(R, g) - ((r.spare || {})[g] || 0));
    for (const w of waysOf(R, y.b.type, y)) { const batch=w.make(R,y); if (!batch || sum(batch)>roomForOutput(y)+1e-8 || Object.keys(w.need).some((g) => free(g) + this.held(y, g) < w.need[g])) continue; let sent = 0, short = false; for (const g in w.need) { const miss = w.need[g] * 3 * Math.max(1, Math.round(MORE[y.b.level || 1] * .6)) - this.held(y, g), least = Math.min(r.load || 10, w.need[g]); if (miss < least) continue; /* what there is, if there isn't as much as they would like */ const want = Math.min(CARRY, miss, Math.floor(free(g))); if (want < least) { if (this.held(y, g) < w.need[g]) short = true; continue; } const d = R.haul.depot(g, y.x, y.y); if (d[2] === y.b.id) continue; const h = { id: "t" + ++this.n, y: y.k, b: y.b.id, g, want, n: 0, x: y.x, y0: 0, px: y.x, py: y.y, a: 0, st: "fetch", t: 0, s: 0, walked: 0 }; h.path = R.haul.way([y.x, y.y], [d[0], d[1]]); this.hands.push(h); sent++; if (on + sent >= Math.min(4, 1 + Math.ceil(MORE[y.b.level || 1] * .7))) return; } /* nothing to be had for this one: they see to the next */ if (sent || !short) return; }
  }
  carry(h, dt) {
    const R = this.R, y = R.yards && R.yards.get(h.y); if (!y) { if (h.n && !R.free) give(R, h.g, h.n, h.inputKinds); h.st = "done"; return; }
    if (h.st === "take") { h.t -= dt; if (h.t > 0) return; const n = R.free ? h.want : have(R, h.g) < 1 ? 0 : take(R, h.g, h.want, ASFOOD[h.g] ? (h.inputKinds = {}) : undefined); if (n < 1) { h.st = "done"; return; } h.n = n; h.path = R.haul.way([h.px, h.py], [y.x, y.y]); h.s = 0; h.st = "bring"; return; }
    if (h.st === "tip") { h.t -= dt; if (h.t > 0) return; y.tray[h.g] = (y.tray[h.g] || 0) + h.n; if (ASFOOD[h.g]) varieties(h.g, h.n, h.inputKinds, y.inputKinds ??= {}); h.st = "done"; return; }
    const P = h.path, v = WALK * (h.n ? .92 : 1.12) * (R.comforts ? R.comforts.stride() : 1) * dt; h.s += v; h.walked += v; let i = 1; while (i < P.D.length - 1 && P.D[i] < h.s) i++; const a = P.P[i - 1] || P.P[0], b = P.P[i] || a, L = P.D[i] - P.D[i - 1] || 1, k = clamp((h.s - P.D[i - 1]) / L, 0, 1); h.px = a[0] + (b[0] - a[0]) * k; h.py = a[1] + (b[1] - a[1]) * k; if (hyp(b[0] - a[0], b[1] - a[1]) > .01) h.a = Math.atan2(b[0] - a[0], b[1] - a[1]); if (h.s >= P.L) { h.t = h.st === "fetch" ? 1.1 : .8; h.st = h.st === "fetch" ? "take" : "tip"; }
  }
  /* he was away for so many minutes: the work went on out of the stores */
  /* rest: what is left of a round when the time is up, so that short times one after another come to as much as one long one */
  away(mins, rest = {}) { const R = this.R; for (const h of this.hands) if (h.n && !R.free) give(R, h.g, h.n, h.inputKinds); this.hands = []; if (R.free) return; for (const y of this.yards()) { if(!roomForOutput(y))continue; const r = RECIPE[y.b.type]; const all = mins * 60 * this.pace(y) / r.secs + (rest[y.b.id] || 0); let n = Math.floor(all); rest[y.b.id] = all - n; if (y.run) for (const g in y.run.need) give(R, g, y.run.need[g], y.run.inputKinds); y.run = null; for (; n > 0; n--) { let did = false; for (const w of waysOf(R, y.b.type, y)) { const out = w.make(R, y); if (!out || sum(out)>roomForOutput(y)+1e-8 || Object.keys(w.need).some((g) => have(R, g) - ((r.spare || {})[g] || 0) < w.need[g])) continue; for (const g in w.need) take(R, g, w.need[g]); if (R.timber) R.timber.began(y.b.type, w.need, out); storeGoods(R, out, { mode: "strict" }); if (R.originLedger) for (const g in out) if (out[g] > 0) R.originLedger.recordCreation({ commodity: g, qty: out[g], originType: "production", originRef: { buildingId: y.b?.id || y.b?.type || "workshop" }, location: { kind: "warehouse", id: "main" }, tick: Math.floor(R.t || 0) }); if (y.b.type === "smithy" && R.kit) R.kit.made(out); did = true; break; } if (!did) break; } } }
  /* what lies in the trays and is being worked belongs to him too: for the saved copy */
  // Restore exactly the paid materials folded into the legacy totals.
  // Restore the running batch only if it can be paid in full. Never replay
  // timber.began or make a fresh recipe choice during a reload.
  batches() {
    return this.yards().filter(y=>y.run || sum(y.tray)>0).map(y=>[
      y.k,y.b.type,{...y.tray},{...y.inputKinds},
      y.run ? {...y.run,need:{...y.run.need},out:{...y.run.out},inputKinds:{...y.run.inputKinds}} : null
    ]);
  }
  restoreBatches() {
    const R=this.R;
    if(!R.savedBatches || !R.yards)return;
    const seen=new Set();
    const valid=(bag,input)=>bag && typeof bag==="object" &&
      Object.entries(bag).every(([g,n])=>(ALL.includes(g) || input && Object.hasOwn(ASFOOD,g)) && Number.isFinite(n) && n>=0);
    function reclaim(bag,kinds){
      const paid={},tags={};
      for(const [g,n] of Object.entries(bag)){
        if(!n)continue;
        if(!ASFOOD[g]){
          if(R.res[g]<n)return null;
          paid[g]=n;
        }else{
          let left=n;
          for(const k of ASFOOD[g]){
            const amount=Math.min(left,Number.isFinite(kinds?.[k]) ? kinds[k] : 0,R.larder?.[k]||0);
            if(amount>0){tags[k]=amount;left-=amount}
          }
          if(left>1e-6)return null;
        }
      }
      const food=sum(tags);
      if(R.res.food<food)return null;
      for(const g in paid)R.res[g]-=paid[g];
      for(const k in tags)R.larder[k]-=tags[k];
      R.res.food-=food;
      return tags;
    }
    for(const row of R.savedBatches){
      if(!Array.isArray(row))continue;
      const [key,type,tray,kinds,run]=row,y=R.yards.get(key);
      if(!y?.tray || y.b.type!==type || seen.has(key))continue;
      seen.add(key);
      if(run && valid(run.need,true) && valid(run.out,false) && sum(run.need)>0 &&
         sum(run.out)<=FULL && run.T===RECIPE[type].secs && run.t>=0 && run.t<run.T && Number.isFinite(run.t)){
        const tags=reclaim(run.need,run.inputKinds);
        if(tags)y.run={t:run.t,T:run.T,need:{...run.need},out:{...run.out},inputKinds:tags};
      }
      if(!valid(tray,true))continue;
      const tags=reclaim(tray,kinds);
      if(tags){y.tray={...tray};y.inputKinds=tags}
    }
    R.savedBatches=null;
  }
  owed(larder) {
    const o = {}, add = (g, n, kinds) => {
      if (!(n > 0)) return;
      const k = ASFOOD[g] ? "food" : g;
      o[k] = (o[k] || 0) + n;
      varieties(g, n, kinds, larder);
    };
    for (const y of this.yards()) {
      for (const g in y.tray) add(g, y.tray[g], y.inputKinds);
      if (y.run) for (const g in y.run.need) add(g, y.run.need[g], y.run.inputKinds);
    }
    for (const h of this.hands) add(h.g, h.n, h.inputKinds);
    return o;
  }
  say(b) {
    const y = this.yards().find(q => q.b.id === b.id);
    if (!y) return "";
    const r = RECIPE[b.type];
    const and = L => L.length > 1 ? `${L.slice(0,-1).join(", ")} and ${L[L.length-1]}` : L[0] || "";
    const good = g => g === "food" ? ({sty:"ham",coop:"eggs"}[b.type] || "bread") : named(g);
    const list = o => and(Object.entries(o).filter(([,n])=>n>=1).map(([g,n])=>`${Math.floor(n)} ${good(g)}`));
    const output = list(y.goods), tray = list(y.tray), lines = [];
    if (y.run) {
      const doing = b.type === "sty" ? "pigs" : b.type === "coop" ? "eggs" : r.at === "Drying" ? "hemp tops" : and(Object.keys(y.run.out).map(good));
      lines.push(`${r.at}${doing ? " "+doing : ""}.`);
    } else if (y.why === "enough") lines.push(typeof r.full === "function" ? r.full(this.R) : r.full);
    else if (y.why === "wait") lines.push(`Waiting for ${r.waits}.`);
    else if (y.why === "still") lines.push("Waiting for workers.");
    else if (y.why === "full") lines.push("The workshop has no more room.");
    if (tray) lines.push(`Ready to use · ${tray}.`);
    // A finished batch can sit by the door between ticks, before the next order starts.
    if (output) lines.push(`Waiting for pickup · ${output}.`);
    return lines.join(" ");
  }
}

/* ---------- seen ---------- */
export const SAW = {
  crossSaw, sawChip, ...MILL_PARTS,
  /* a squared log on the trestles, .92 long about its middle, lines snapped along it with a chalked string */
  sawlog(B) { B.log([-.46, 0, 0], [.46, 0, 0], .056, { c: "#8a6545" }); B.fine(() => { for (const z of [-.022, .022]) B.box(0, .054, z, .90, .003, .004, { m: M.PLANK, c: "#e9dcc0", ao: 1, skip: "b" }); }); },
  /* the pit saw: a tall blade, a handle across at the top and another below */
  pitsaw(B) {
    const steel={m:M.METAL,c:"#65717c"}, oak={m:M.LOG,c:"#914723"};
    B.box(0,-.151,0,.034,.363,.005,steel);
    B.fine(()=>{
      for(let i=0;i<23;i++){
        const h=i*.015-.14, q=[[.017,h,0],[.025,h-.007,0],[.017,h+.013,0]];
        B.poly(q,steel); B.poly(q.slice().reverse(),steel);
      }
    });
    for(const y of [.216,-.154]){
      B.log([0,y,-.075],[0,y,.075],.011,oak);
      B.box(0,y-.014,0,.039,.028,.023,{m:M.METAL,c:"#ad8447"});
    }
  },
  sapling(B) { B.bar([0, 0, 0], [.006, .10, 0], .008, { m: M.LOG, c: "#6b5236" }); for (const [x, y, z, r] of [[0, .10, 0, .034], [.014, .072, .012, .022], [-.012, .068, -.010, .020]]) B.blob(x, y, z, r, { m: M.LEAF, c: "#6d9a4a", sq: 1.1, seed: 3 + y * 90, tiny: 1 }); B.bar([.036, 0, .01], [.038, .13, .01], .006, { m: M.PLANK, c: "#a98a5e" }); },
};
/* what somebody has in their arms on the way to a workshop: the thing itself (it was a log, whatever they carried) */ const BEARS = { meat: "carrysmoked" }, bears = (R, h, n) => (h.g === "logs" ? "carrylog" + (R.timber ? sortAt(R.timber.stock, fr(n * .618) * R.timber.all(), R.timber.all()) : "") : BEARS[h.g] || ARMS[h.g] || "carrysack");
/* c: the crowd. One man on the log and one in the pit, the blade between them, going along the log as the work goes on */
export function sawing(c, T, t, size, big, night, put, shown) {
  const S = c.S, L = c.L, R = c.realm, Q = R && R.trades; if (!Q) return; for (const h of Q.hands) { const H = L.heightAt(h.px, h.py) + .02; if (!shown(S.project(h.px, H, h.py))) continue; const man = c.part("tr" + h.id, (p) => p.w === h.b, (p) => !p.w && R.people.age(p) >= 14); const full = h.st === "bring" || h.st === "tip", go = h.st === "fetch" || h.st === "bring", n = +h.id.slice(1); put(n % 3 ? "man" : "bearded", h.px + Math.cos(h.a) * .05 * (n & 1 ? 1 : -1), h.py, H, h.a, go ? full ? 6 : 1 : 5, go ? h.walked * 26 : t * 2.4, fr(n * .377), [.12, .075, .04], full ? [bears(R, h, n)] : null, 1, man || null); }
  for (const y of Q.yards()) {
    const b = y.b;
    if (b.type !== "sawmill" || !b.foot || S.sites?.hides(b.x,b.y)) continue;
    const origin = timberOrigin(b,L);
    if (!origin || !shown(S.project(origin.x,origin.h,origin.z), 3*S.cam.z)) continue;
    const {yaw,h}=origin, C=Math.cos(yaw), D=Math.sin(yaw), l=b.level || 1;
    const rig=localRig(T,origin);
    millDeck(rig,y);
    if(l===5) {driveMill(rig,y.run,!!y.run && Q.pace(y)>0); continue;}
    const at=(u,v)=>[origin.x+C*u+D*v,origin.z-D*u+C*v], h0=h+.012;
    const k=y.run ? clamp(y.run.t/y.run.T,0,1) : 0;
    PITS(l).forEach(([px, pz], i) => {
      const on = !!y.run, cycles = l < 3 ? 20 : 12, ph = k * cycles * PI * 2 + i*PI,
        bob = on ? Math.sin(ph)*.041 : 0,
        feed = k - (Math.sin(ph)-Math.sin(i*PI))/(cycles * PI * 2),
        u = .412 - .824 * (on ? feed : .5), have = on; if (have) { const [x, z] = at(px, pz); T.push(T.kit("sawlog"), [x, h0 + DECK + .012, z, yaw], [0, .5, 0, 1]); } if (!on) return; const [sx, sz] = at(px + u, pz); T.push(T.kit("pitsaw"), [sx, h0 + DECK + .018 + bob, sz, yaw], [0, .5, 0, 1]);
      /* Sawdust leaves the teeth on the downstroke. */ if (Math.cos(ph)<0 && Q.pace(y)>0) for (let q = 0; q < 3; q++) { const e = fr(k * cycles + q / 3 + i * .2); T.push(T.under, [sx + (hash2(q, i, 2) - .5) * .06, h0 + DECK * (1 - e), sz + (hash2(q, i, 3) - .5) * .06, .05 + .08 * e], [0, -.34 * (1 - e), 0, 0]); }
      if (l > 4 || night > .8) return; const m = (j) => c.part(`${b.id}/saw${i}${j}`, (p) => p.w === b.id, (p) => !p.w && R.people.age(p) >= 16); const top = m(0), low = m(1); const [ax, az] = at(px + u - .077, pz), [bx, bz] = at(px + u - .075, pz + .014); if (top !== null) put("bearded", ax, az, h0 + DECK + .062, yaw + PI / 2, 28, ph, .3 + i * .2, [.20, .135, .045], null, 1, top || null); if (low !== null) put("man", bx, bz, h0 + .001, yaw + PI / 2, 28, ph, .6 + i * .2, [.075, .10, .045], null, .94, low || null);
    });
  }
}
