import { computeDefenseRating } from "./defense-rating.js";
import { OriginLedger } from "./origin-ledger.js";
import { breaking } from "./camp-breaking.js";
import { takeGround } from "./camp-life.js";
import { AssignmentRegistry } from "./assignment-contract.js";
import { OpeningFoundingController, OPENING_OBJECTIVE_CHAIN } from "./opening-founding.js";
import { DevelopmentLedger, UnlockRegistry, KingAttentionMachine } from "./development-rating.js";
import { OppressorRegimeController } from "./oppressor-regime.js";
import { DeepEconomyLedger } from "./deep-economy-research.js";
import { OtherLandsController } from "./other-lands-influence.js";
import { getProvisional } from "./provisional-config.js";
import { muster, column } from "./campaign-border.js";
import { FIRST_RATING, MUSTER, RECOVERY, drawRaid, headline, castFire } from "./raid-trial.js";
import { outputKey, roomForOutput, bindOutput, outputReceipts, restoreOutput } from "./production.js";
import { linkPits } from "./extraction.js";
import { addCrops, cropShares } from "./fields.js";
import { oreReceipt,holdHoist } from "./winding.js";
import { quarryFaces, quarryReceipt, quarryKey } from "./stonework.js";
import { effectiveBuilding, storeGoods, pendingInflow, inventoryAudit, allocateStorage } from "./inventory.js";
/* Joseph's realm: what things cost, what his town makes, and the soldiers he trains and leads. No drawing here (army.js draws and listens).
   Everything is in tiles of his fort. The town itself stays in store.js; this keeps only stores, soldiers and raiders, in a save of its own.
   Nothing here ever takes one of his pieces away: raiders steal from the stores and force gates, they don't knock his town down. */
import { BRISK } from "./lair.js"; import { unhurried, brisk } from "./gangs.js"; import { REACHES } from "./spells.js"; import { BOLTS } from "./skies.js"; import { RECIPE, give } from "./trades.js"; import { bite } from "./kit.js"; import { VAULT } from "./finery.js"; import { HITS } from "./timber.js"; import { REACH } from "./deep.js"; import { SETTERS, ROAMS } from "./woods.js"; import { BETTER, gradeOf, learn } from "./veterans.js"; import { rank } from "./grades.js"; import { isBuilding, TYPES, isSurface, isWater, tilesOf, plainPlan, homely } from "./pieces.js"; import { sizeOf, stepOf } from "./plan.js"; import { helps, VIEW } from "./adds.js"; import { purse, goodsOf, sum, WOOD, GOODS, WARES, WARE } from "./goods.js"; import { BILLS } from "./bills.js"; import { bedsIn, MEND as CURE } from "./ward.js"; import { wonder } from "./wonder.js";
export const SAVE = "prometheus.mythos.fort.realm.v1", RES = ["wood", "stone", "food", "iron", "gold"];
/* what is made at a place and carried in from there: gold is not, it is paid */
const OUT = ["wood", "stone", "clay", "sand", "food", "iron", "grapes", "wool", "hides", "milk", "feathers"], /* what a mine's iron weighs while it is still ore */ ORE = 1.5;
/* wood, stone and iron are counted finely: one log, beam, stack of planks or block that is seen is ten (Joseph, 23 Dec: "6 stone for a building isn't correct").
   Everything written below in the old, coarser count goes through c(), which makes four of each one. Prices, stores, what is made and what he had all grew alike */
export const FINE = 4, fine = (r) => (r === "wood" || r === "stone" || r === "iron" ? FINE : 1);
const c = (wood = 0, stone = 0, food = 0, iron = 0, gold = 0) => ({ wood: wood * FINE, stone: stone * FINE, food, iron: iron * FINE, gold }), finer = (o) => { const n = { ...o }; for (const r in n) if (r !== "hands") n[r] *= fine(r); return n; }, finely = (T) => Object.fromEntries(Object.entries(T).map(([k, o]) => [k, finer(o)]));
export const START = c(420, 260, 240, 30, 160);
/* the first level of each piece; what isn't here is free: earth roads, flowers, trees and grass */
export const COST = {
  wall: c(0, 6), gate: c(16, 24), tower: c(12, 48), stairs: c(0, 8), palisade: c(5), keep: c(380, 820, 0, 40, 220), barracks: c(120, 80), range: c(130, 30), stable: c(140, 40, 0, 0, 30), archer: c(34, 10), watchfire: c(6, 0, 0, 2), ballista: c(50, 0, 0, 20), catapult: c(90, 0, 0, 30), moat: c(0, 1), bridge: c(8),
  house: c(36, 6), cottage: c(22), townhouse: c(38, 24), roundhouse: c(18), manor: c(120, 130, 0, 0, 50), inn: c(90, 40, 0, 0, 20),
  farm: c(2), orchard: c(4), pasture: c(2), vineyard: c(4), lumber: c(30), sawmill: c(50, 10), forester: c(24, 4), weaver: c(50, 24, 0, 0, 10), tailor: c(44, 20, 0, 0, 10), curing: c(60, 6), winery: c(70, 30, 0, 10, 10), smithy: c(90, 90, 0, 40, 60), kiln: c(50, 70, 0, 0, 20), limekiln: c(40, 90, 0, 0, 20), glassworks: c(90, 90, 0, 10, 60), cooper: c(60, 30, 0, 10, 30), joiner: c(70, 20, 0, 5, 30), gaming: c(80, 60, 0, 5, 80), firehouse: c(60, 80, 0, 15, 40), graveyard: c(20, 60, 0, 0, 10), falconry: c(60, 30, 0, 5, 40), kennels: c(70, 20, 20, 5, 20), dairy: c(50, 60, 10, 5, 30), smokehouse: c(60, 50, 0, 5, 30), saltworks: c(60, 50, 0, 30, 30), goldsmith: c(70, 100, 0, 20, 140), scriptorium: c(90, 90, 0, 5, 70), masonry: c(70, 40, 0, 10, 30), dyehouse: c(70, 40, 0, 10, 40), apothecary: c(60, 60, 0, 0, 50), charcoal: c(26, 6), sty: c(30, 10), coop: c(20), tannery: c(60, 24), chandler: c(40, 14), ropewalk: c(70, 16), bowyer: c(46, 14), redlantern: c(90, 30, 0, 0, 60), serai: c(150, 130, 0, 10, 100), mine: c(80, 50), quarry: c(6), well: c(0, 12), windmill: c(90, 60), watermill: c(80, 60), greenhouse: c(60, 40, 0, 10), beehive: c(6), hunter: c(70, 10), haystack: c(1), dock: c(40),
  market: c(110, 60), forge: c(60, 60), granary: c(70), library: c(110, 160, 0, 0, 80), townhall: c(260, 420, 0, 20, 160), clocktower: c(60, 180, 0, 20, 60), chapel: c(80, 130), workshop: c(60, 20), warehouse: c(90, 30), tavern: c(70, 30, 0, 0, 20), bakery: c(40, 20), brewery: c(80, 40), healer: c(60, 30, 0, 0, 20), school: c(80, 60, 0, 0, 30), bank: c(60, 160, 0, 0, 120), embassy: c(90, 180, 0, 0, 120), bathhouse: c(60, 180, 0, 0, 60),
  street: c(0, 1), plaza: c(0, 1), fence: c(2), hedge: c(1), arch: c(0, 24), torch: c(2), lantern: c(1, 0, 0, 1), fountain: c(0, 60, 0, 0, 20), statue: c(0, 50, 0, 0, 30), banner: c(2, 0, 0, 0, 2), stall: c(8), cart: c(8), campfire: c(2), tent: c(8),
  brazier: c(0, 0, 0, 3, 1), flowers: c(1, 2), planter: c(1, 2, 0, 0, 1), rosearch: c(4, 0, 0, 0, 2), pergola: c(20, 10, 0, 0, 10), rosegarden: c(4, 30, 0, 0, 50), rider: c(0, 80, 0, 10, 90), bench: c(3, 2), sundial: c(0, 8, 0, 1, 6), signpost: c(3), barrels: c(6), crates: c(6), woodpile: c(8), weapons: c(4, 0, 0, 4), target: c(4), scarecrow: c(3),
  theater: c(240, 320, 0, 0, 200), observatory: c(80, 200, 0, 40, 160), magetower: c(160, 320, 0, 60, 240), shrine: c(0, 120, 0, 0, 80), lighthouse: c(60, 240, 0, 20, 60), eldertree: c(0, 0, 0, 0, 120), aqueduct: c(0, 16), orrery: c(40, 80, 0, 80, 200), cascade: c(0, 80, 0, 0, 30)
};
/* what a level takes. Stone and wood are never less than what is seen in the model at that level (bills.js counts it, piece by piece), and going up costs more each time:
   the first price again, half as much again, twice, and three times */
export const costOf = (type, to = 1) => { const k = COST[type]; if (!k) return null; const l = Math.max(1, Math.min(5, to)), m = l <= 1 ? 1 : type === "wall" ? [0, 1, 1, 1.6, 2.4, 2.4][l] : [0, 0, 1, 1.5, 2, 3][l], o = {}, seen = BILLS[type]; for (const r of RES) { const n = Math.max(Math.ceil(k[r] * m), seen && seen[r] ? seen[r][l - 1] : 0); if (n) o[r] = n; } return o; };
/* how much work and worth is in a price, in the old count */
export const heft = (o) => { let n = 0; for (const r in o) n += o[r] / fine(WOOD.includes(r) ? "wood" : r); return n; };
/* what a building makes in a minute with all its hands, at level 1 */
export const MAKES = finely({
  lumber: { hands: 4, wood: 13 }, sawmill: { hands: 3 }, forester: { hands: 1.5 }, weaver: { hands: 3 }, tailor: { hands: 2 }, curing: { hands: 1.5 }, quarry: { hands: .5, stone: 2.4, clay: 8, sand: 7 }, mine: { hands: 5, iron: 4, stone: 3 }, farm: { hands: .12, food: .85 }, orchard: { hands: .1, food: .8 }, pasture: { hands: .06, food: .55, wool: .4, hides: .05, milk: .5 }, vineyard: { hands: .1, gold: .14, grapes: .55 }, lavender: { hands: .1, gold: .11 }, hunter: { hands: 2, food: 9, hides: 1 }, beehive: { hands: .2, food: 1.2 }, greenhouse: { hands: 2, food: 9 }, dock: { hands: 2, food: 9 },
  market: { hands: 3, gold: 6 }, tavern: { hands: 1, gold: 2 }, inn: { hands: 2, gold: 3 }, bakery: { hands: 1 }, windmill: { hands: 1 }, watermill: { hands: 1 }, winery: { hands: 2 }, brewery: { hands: 2, gold: 3 }, workshop: { hands: 2, wood: 2, iron: .5 }, bank: { hands: 2, gold: 4.5 }, stall: { hands: .5, gold: .75 }, theater: { hands: 4, gold: 6 }, embassy: { hands: 2, gold: 3 }, townhall: { hands: 3, gold: 4 }, forge: { hands: 2 }, smithy: { hands: 4 }, kiln: { hands: 3 }, limekiln: { hands: 3 }, glassworks: { hands: 4 }, cooper: { hands: 3 }, joiner: { hands: 3 }, gaming: { hands: 3 }, firehouse: { hands: 2 }, bathhouse: { hands: 2 }, graveyard: { hands: 1 }, falconry: { hands: 2, food: 7, feathers: 1.2 }, kennels: { hands: 2 }, dairy: { hands: 3 }, smokehouse: { hands: 2 }, saltworks: { hands: 3 }, goldsmith: { hands: 3 }, scriptorium: { hands: 4 }, masonry: { hands: 3 }, dyehouse: { hands: 3 }, apothecary: { hands: 3 }, charcoal: { hands: 1 }, sty: { hands: 1.5 }, coop: { hands: .5 }, tannery: { hands: 3 }, chandler: { hands: 1.5 }, ropewalk: { hands: 3 }, bowyer: { hands: 2 }, redlantern: { hands: 4 }, serai: { hands: 4 }
});
/* what a level is worth (Joseph, 23 Dec: upgrading was only for looks). The same people and the same ground do more, so going up beats building a second one */
const lift = (T) => (l) => T[Math.max(1, Math.min(5, l || 1))]; export const MORE = lift([0, 1, 1.6, 2.3, 3.1, 4]), ROOM = lift([0, 1, 1.8, 2.8, 4, 5.5]), LODGE = lift([0, 1, 1.5, 2.1, 2.8, 3.6]), CHEER = { well: 1, fountain: 1, statue: 1, chapel: 1, tavern: 1, theater: 1, bathhouse: 1, library: 1.5, school: 1.5, clocktower: 1, garden: .1 };
/* a building he sized himself: what it costs climbs a little faster than its size, and so does what it gives. For a home a tile is a tile. A tower on one tile isn't doubled by a cottage at its foot, so anything
   smaller than three tiles counts as three (adds.js says what else a wing, a garden and a floor bring) */
export const bulkOf = (type, t) => { const s = sizeOf(plainPlan(type)), o = homely(type) ? 0 : Math.max(0, 3 - s); return (sizeOf(t) + o) / (s + o); }, planned = (b) => b && b.foot && b.foot[5] || "", bulk = (b) => b && b.foot && b.foot[5] ? bulkOf(b.type, b.foot[5]) : 1; const dear = (s) => s * (1 + .06 * (s - 1)), good = (s) => s * (1 + .05 * (s - 1)), grown = (s) => 1 + .85 * (s - 1); export { grown }; /* what a bigger one trains, mends and builds faster climbs slowly */ const quick = (s) => 1 + .3 * (s - 1);
export const BEDS = { cottage: 2, house: 3, roundhouse: 3, townhouse: 5, manor: 12, inn: 4, keep: 20, tent: 2, barracks: 10 };
/* how many live in one (Joseph, 24 Dec: "the house capacity is way too high"; a house dragged to its largest held 714). A household grows more slowly than its house, and a finer house is better lived in more than it is fuller:
   3 in a small house, about ten in one of two floors and four tiles, twenty in the largest, and twice that when it is at its finest. Soldiers sleep close together, so a barracks fills as before */
const HOUSED = lift([0, 1, 1.25, 1.5, 1.75, 2]); export const lodges = (type, l, size = 1) => { if (type === "barracks") return Math.round(BEDS[type] * LODGE(l) * good(size)); const n = BEDS[type] * Math.pow(size, .62); return Math.max(Math.round(n * HOUSED(l)), Math.round(n) + (l || 1) - 1); };
export const HOLDS = finely({ warehouse: { wood: 900, stone: 900, iron: 400 }, granary: { food: 900 }, keep: { wood: 600, stone: 600, food: 600, iron: 300, gold: 1200 }, townhall: { gold: 800 }, bank: { gold: 2000 }, market: { gold: 400 } });
/* what a carrier gives or asks at the market, in gold: he buys low and sells high, and a better market narrows the gap */
export const WORTH = { wood: .22 / FINE, stone: .26 / FINE, food: .2, iron: 1.1 / FINE }, LOT = { wood: 50 * FINE, stone: 50 * FINE, food: 50, iron: 10 * FINE };
const deal = (r, l) => { const v = WORTH[r] * LOT[r]; return { n: LOT[r], sell: Math.max(1, Math.floor(v * (.62 + .06 * l))), buy: Math.ceil(v * (1.62 - .09 * l)) }; };
const BASE = c(900, 900, 700, 300, 900); const crewOf = (l, s) => Math.round(l * 2 * quick(s));
/* soldiers. v tiles a second; reach and sight in tiles; cd seconds between blows */
export const U = {
  /* himself (hero.js): nobody trains him and nothing kills him */ lord: { name: "Lord Joseph", lord: 1, own: 1, hp: 420, dmg: 30, arm: 6, reach: .42, sight: 7, cd: 1.05, v: 1.2, body: "lord", gear: ["longswordg"], big: 1.06, time: 0, cost: c(), say: "He leads from the front, and nothing can kill him." },
  /* the three who came to him (companions.js), and the raiders' chief when he has changed sides (nemesis.js): own means nobody's soldier */ sebastian: { name: "Sebastian", own: 1, hero: 1, hp: 170, dmg: 9, arm: 1, reach: .44, sight: 4, cd: 1.5, v: 1.15, body: "sebastian", gear: [], time: 0, cost: c(), say: "He listens to people, and keeps out of the fighting." },
  sylade: { name: "Sylade", own: 1, hero: 1, hp: 290, dmg: 23, arm: 2, reach: .50, sight: 7, cd: 1.2, v: 1.2, body: "sylade", gear: [], time: 0, cost: c(), say: "Felled trees come back where he stands. In a fight roots hold the raiders fast." },
  prometheus: { name: "Prometheus", own: 1, hero: 1, hp: 320, dmg: 26, arm: 2, reach: .46, sight: 7, cd: 1.3, v: 1.1, body: "prometheus", gear: [], time: 0, cost: c(), say: "The workshop whose fire he feeds makes half as much again. What he strikes burns." },
  captain: { name: "The captain", own: 1, hero: 1, hp: 260, dmg: 22, arm: 3, reach: .42, sight: 7, cd: 1.35, v: 1.0, body: "bandit", gear: [], time: 0, cost: c(), say: "He led the raiders once. Now he rides for you, and some of his old friends stay at home." },
  sword: { name: "Swordsman", at: "barracks", cost: c(0, 0, 20, 6, 12), time: 14, hp: 115, dmg: 13, arm: 3, reach: .34, sight: 5, cd: 1.15, v: .95, body: "sword", gear: ["swordg", "shield"], say: "Holds the line." },
  spear: { name: "Spearman", at: "barracks", cost: c(12, 0, 20, 0, 6), time: 11, hp: 90, dmg: 9, arm: 1, reach: .44, sight: 5, cd: 1.25, v: 1, body: "spear", gear: ["spearg", "shield"], horseman: 16, say: "Stops anyone on a horse." },
  bow: { name: "Archer", at: "range", cost: c(16, 0, 18, 0, 8), time: 13, hp: 58, dmg: 10, arm: 0, reach: 5, sight: 6.5, cd: 1.9, v: 1, body: "bow", gear: ["bowg"], shot: 1, say: "Hits from far away. Keep them behind someone, or up on a wall." },
  axe: { name: "Axeman", at: "barracks", lv: 2, cost: c(10, 0, 24, 10, 14), time: 15, hp: 110, dmg: 19, arm: 1, reach: .38, sight: 5, cd: 1.4, v: 1, body: "axeman", gear: ["waraxe"], pierce: 4, say: "Cuts through armor." },
  pike: { name: "Pikeman", at: "barracks", lv: 3, cost: c(20, 0, 24, 8, 14), time: 16, hp: 115, dmg: 14, arm: 2, reach: .66, sight: 5, cd: 1.45, v: .92, body: "spear", gear: ["pikeg"], horseman: 28, say: "Strikes first, and no horse gets past." },
  heavy: { name: "Man-at-arms", at: "barracks", lv: 4, cost: c(0, 0, 36, 28, 34), time: 24, hp: 205, dmg: 20, arm: 7, reach: .36, sight: 5, cd: 1.25, v: .78, body: "heavy", gear: ["swordg", "shield"], needs: "forge", say: "Slow, and very hard to hurt. Needs a forge." },
  guard: { name: "King's guard", at: "barracks", lv: 5, cost: c(0, 0, 50, 36, 80), time: 34, hp: 260, dmg: 32, arm: 7, reach: .46, sight: 6, cd: 1.3, v: .95, body: "guard", gear: ["greatsword"], pierce: 3, needs: "keep", say: "The best you have. Needs a keep." },
  cross: { name: "Crossbowman", at: "range", lv: 3, cost: c(24, 0, 22, 12, 16), time: 18, hp: 80, dmg: 24, arm: 2, reach: 5.4, sight: 6.5, cd: 3.4, v: .9, body: "crossman", gear: ["crossbow"], shot: 1, pierce: 5, say: "Slow to load. Goes through plate." },
  long: { name: "Longbowman", at: "range", lv: 5, cost: c(40, 0, 28, 6, 34), time: 24, hp: 78, dmg: 17, arm: 1, reach: 7.6, sight: 8.5, cd: 2, v: 1, body: "bow", gear: ["longbow"], shot: 1, say: "Outranges everything." },
  rider: { name: "Rider", at: "stable", cost: c(0, 0, 36, 0, 22), time: 16, hp: 110, dmg: 12, arm: 1, reach: .42, sight: 6.5, cd: 1.1, v: 2.3, body: "spear", gear: ["spearg"], horse: "mount", bowman: 10, say: "Fast. Runs archers down." },
  knight: { name: "Knight", at: "stable", lv: 2, cost: c(0, 0, 50, 18, 40), time: 24, hp: 190, dmg: 20, arm: 4, reach: .44, sight: 6, cd: 1.25, v: 1.95, body: "knight", gear: ["lance", "shield"], horse: "warhorse", bowman: 8, needs: "forge", say: "Slow to train, hard to stop. Needs a forge." },
  harch: { name: "Horse archer", at: "stable", lv: 4, cost: c(20, 0, 44, 6, 40), time: 24, hp: 105, dmg: 12, arm: 1, reach: 4.6, sight: 7, cd: 1.8, v: 2.3, body: "bow", gear: ["bowg"], horse: "mount", shot: 1, say: "Shoots from the saddle and is gone." },
  mender: { name: "Mender", at: "healer", cost: c(0, 0, 30, 0, 34), time: 20, hp: 74, dmg: 5, arm: 0, reach: .34, sight: 6, cd: 1.6, v: 1.05, body: "mender", gear: ["satchel"], art: 1, say: "Heals the hurt beside her, and a whole ring of men at once. She keeps out of the fighting." },
  lamp: { name: "Lightbearer", at: "healer", lv: 3, cost: c(0, 0, 40, 6, 80), time: 28, hp: 66, dmg: 5, arm: 0, reach: .40, sight: 6.5, cd: 1.6, v: .95, body: "bearer", gear: ["lantern"], art: 1, say: "Sends healing light to men far off. Keep someone in front of him." },
  raider: { name: "Raider", hp: 70, dmg: 8, arm: 0, reach: .34, sight: 5, cd: 1.3, v: .92, body: "raider", gear: [], foe: 1 }, hunter: { name: "Raider archer", hp: 46, dmg: 6, arm: 0, reach: 4.2, sight: 6, cd: 2.2, v: .95, body: "hunter", gear: [], shot: 1, foe: 1 }, chief: { name: "Raider chief", hp: 260, dmg: 20, arm: 3, reach: .42, sight: 6, cd: 1.6, v: .85, body: "bandit", gear: [], foe: 1, big: 1.14 }
};
for (const k in U) U[k].id = k;
export const TRAINS = { barracks: ["spear", "sword", "axe", "pike", "heavy", "guard"], range: ["bow", "cross", "long"], stable: ["rider", "knight", "harch"], healer: ["mender", "lamp"] };
/* what guards the town by itself: it shoots at any raider in reach, with nobody to pay */
export const GUNS = {
  townhall:{dmg:5,cd:3.1,reach:4.5,height:1.8},
  keep:{dmg:12,cd:6.2,reach:8.5,height:2.7,volley:3},
  magetower:{dmg:17,cd:4.4,reach:7.5,height:2.5,boom:1.05,spell:"frost"},
  archer: { dmg: 9, cd: 1.7, reach: 6.5 }, ballista: { dmg: 46, cd: 5, reach: 9 }, catapult: { dmg: 26, cd: 6.5, reach: 11, boom: 1.3 } }; const GATE = 260;
/* an archer up on a tower: a better tower and each floor he adds to it lets him shoot farther still */
export const loftOf = (l, floors) => .2 * (Math.min(5, l || 1) - 1) + floors * VIEW;
/* what a building does at a level, a line each: what it is, and how much. The card sets one level beside the next, so he sees what an upgrade buys before he pays */
const num = (v) => (v >= 20 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString("en-US");
export function facts(type, l = 1, plan = "") {
  const size = plan ? bulkOf(type, plan) : 1, big = grown(size), x = helps(type, plan || ""), o = [], h = HOLDS[type], m = MAKES[type], g = GUNS[type], more = MORE(l) * big; if (h) for (const r of RES) if (h[r]) o.push([`Holds ${r}`, num(h[r] * ROOM(l) * big)]); if (BEDS[type]) o.push(["Homes for", num(lodges(type, l, size))]); else if (x.beds) o.push(["Homes for", num(Math.round(x.beds * LODGE(l)))]); if (m) for (const r of RES) if (m[r]) o.push([`Makes ${r} a minute`, num(m[r] * more)]); if (m) for (const r of WARES) if (m[r]) o.push([`Makes ${WARE[r].call} a minute`, num(m[r] * more)]);
  if (RECIPE[type]) o.push([RECIPE[type].tells[0], num(60 / RECIPE[type].secs * RECIPE[type].tells[1] * more)]); if (type === "mine") o.push(["Levels it can go down", REACH[l]]); if (type === "serai") o.push(["Traders are housed", ["", "plainly", "decently", "well", "richly", "like princes"][l]]); if (type === "smithy") o.push(["It can make", l > 3 ? "tools, weapons, horseshoes, armor" : l > 1 ? "tools, weapons, horseshoes" : "tools"]); if (type === "forester") o.push(["Foresters out planting", String(SETTERS(l))], ["How far they go, in tiles", String(ROAMS(l))]);
  if (type === "windmill" || type === "watermill") o.push(["Without a bakery, extra food from your fields", num(14 * more)]); if (TRAINS[type]) o.push(["Training speed", `${Math.round((100 + 25 * (l - 1)) * quick(size))}%`]); if (g) o.push(["Damage a shot", num(g.dmg * MORE(l) * x.guns)], ["Reach in tiles", num(g.reach + .5 * (l - 1) + x.reach)]); if (type === "tower") o.push(["Archers on it reach farther by", `${num(1.6 + loftOf(l, x.reach / VIEW))} tiles`]); if (type === "gate") o.push(["Strength", num(GATE * MORE(l))]);
  if (type === "market") o.push([`${LOT.wood} wood sells for`, `${deal("wood", l).sell} gold`], [`${LOT.wood} wood costs`, `${deal("wood", l).buy} gold`]); if (type === "healer") o.push(["Beds for the wounded", String(bedsIn(l, size))], ["Mends each of them a second", num(CURE[Math.max(1, Math.min(5, l))])]); if (type === "magetower") o.push(["A wood they can wake, in tiles across", num(REACHES[l] * 2)], ["Calls rain", l > 1 ? "yes" : "from level 2"], ["Bolts of lightning", l > 2 ? String(BOLTS[l]) : "from level 3"]); if (type === "workshop") o.push(["Builders it adds", String(crewOf(l, size))]); if (type === "wall") o.push(["Of a blow from below, soldiers on it take", `${Math.round(COVER[Math.min(4, l)] * 100)}%`]); if (type === "wall" || type === "palisade") o.push(["Raiders each tile keeps away", `${Math.round((type === "wall" ? l - 1 : (l - 1) / 2) * SCARE * 1000) / 10}%`]); if (CHEER[type] || x.joy) o.push(["All work goes faster by", `${num((CHEER[type] || 0) * more + x.joy)}%`]); return o;
}
/* the soldiers a level adds */
export const unlocks = (type, l) => (TRAINS[type] || []).filter((u) => (U[u].lv || 1) === l).map((u) => U[u].name);
/* what to do next, one at a time, each with something for the stores. ok(has, realm) says whether it's done; a town that is past one skips it, paid */
/* who gets more done with good rope, and how much */ export const HAULS = { mine: 1.15, quarry: 1.12, lumber: 1.12, dock: 1.15 };
export const GOALS = [
  { id: "wood", say: "Build a lumber camp", ok: (h) => h.lumber, gift: c(50), visibleArrival: true, arrivalKind: "envoy_wagon" },
  /* Joseph, 1 Jan 2027: struggle for stone, do not raise starting stone. Quarry
     tiles cost only wood (24 a tile), so four tiles laid while the lumber camp
     fells the sawmill logs earn the 180 stone three homes need. This goal must
     come before homes or Next pushes him into a wall with no explanation. */
  { id: "quarry4", say: "Lay a 4x4 quarry (16 tiles) — stone for homes and warehouse comes from here, not the wagons", n: 16, count: (h) => h.quarry || 0, gift: c(0, 20), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "homes", say: "Build three homes", n: 3, count: (h) => (h.house || 0) + (h.cottage || 0) + (h.townhouse || 0) + (h.roundhouse || 0) + (h.manor || 0), gift: c(35, 25), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "fields", say: "Sow eight fields", n: 8, count: (h) => (h.farm || 0) + (h.orchard || 0) + (h.pasture || 0), gift: c(0, 0, 70), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "granary", say: "Build a granary", ok: (h) => h.granary, gift: c(40, 20, 60), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "stone", say: "Lay eight tiles of quarry", n: 8, count: (h) => h.quarry || 0, gift: c(0, 20), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "barracks", say: "Build a barracks", ok: (h) => h.barracks, gift: c(0, 0, 35, 20, 35), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "four", say: "Train four soldiers", n: 4, count: (h, R) => R.mine().length, gift: c(35, 35, 35), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "market", say: "Open a market", ok: (h) => h.market, gift: c(0, 0, 0, 0, 70), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "wall", say: "Raise thirty lengths of wall enclosing the town", n: 30, count: h => h.wall || 0, gift: c(0, 160), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "gate", say: "Give the enclosing wall a working gate", ok: (h, R) => (R && typeof R.wallDefense === "function" ? R.wallDefense().functionalGate : !!h.gate), gift: c(35, 35, 0, 10), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "range", say: "Build an archery range", ok: (h) => h.range, gift: c(60, 0, 25), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "bows", say: "Train four archers", n: 4, count: (h, R) => R.mine().filter((m) => m.u === "bow").length, gift: c(50, 0, 35, 0, 25), visibleArrival: true, arrivalKind: "envoy_wagon" },
  /* nobody can beat a raid that isn't coming: until one is near, this waits aside and the next goal shows. wait: not now */ { id: "win", say: "Beat a raid", wait: (R) => !R.siege && (R.peace || !!(R.pact && R.pact.still && R.pact.still()) || R.raid.at - R.t > 240), ok: (h, R) => R.wins > 0, gift: c(70, 70, 50, 25, 70), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "iron", say: "Dig a mine and raise a forge", ok: (h) => h.mine && h.forge, gift: c(0, 0, 0, 50, 35), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "store", say: "Build a warehouse and a granary", ok: (h) => h.warehouse && h.granary, gift: c(90, 90), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "knights", say: "Train two knights", n: 2, count: (h, R) => R.mine().filter((m) => m.u === "knight").length, gift: c(0, 0, 70, 35, 95), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "keep", say: "Raise the keep", ok: (h) => h.keep, gift: c(180, 180, 120, 60, 240), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "saw", say: "Build a sawmill and a forester's house", ok: (h) => h.sawmill && h.forester, gift: c(60, 20, 40, 0, 40), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "cloth", say: "Grow hemp, and build a weaver and a tailor", ok: (h) => h.weaver && h.tailor, gift: c(40, 0, 80, 0, 60), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "dress", say: "Dress twenty of your people in new clothes", n: 20, count: (h, R) => (R.comforts ? R.comforts.dressed : 20), gift: c(60, 0, 60, 0, 100), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "bread", say: "Build a mill and a bakery", ok: (h) => (h.windmill || h.watermill) && h.bakery, gift: c(80, 40, 120, 0, 60), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "beer", say: "Sow barley, and build a brewery and a tavern", ok: (h) => h.brewery && h.tavern, gift: c(80, 40, 80, 0, 90), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "smith", say: "Build a blacksmith, and put tools in twenty hands", n: 20, count: (h, R) => (R.kit ? R.kit.tooled : 20), gift: c(80, 80, 40, 60, 80), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "pigs", say: "Keep pigs and hens", ok: (h) => h.sty && h.coop, gift: c(60, 20, 120, 0, 60), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "boots", say: "Build a tannery, and put boots on twenty people", n: 20, count: (h, R) => (R.comforts ? R.comforts.booted : 20), gift: c(80, 40, 60, 20, 90), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "light", say: "Build a candlemaker, and light every table", ok: (h, R) => h.chandler && (!R.comforts || R.comforts.glow > .5), gift: c(40, 40, 60, 0, 120), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "guests", say: "Build a caravanserai for the traders", ok: (h) => h.serai, gift: c(60, 60, 120, 0, 150), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "rope", say: "Sow flax, and build a ropewalk and a bowyer", ok: (h) => h.ropewalk && h.bowyer, gift: c(80, 40, 60, 20, 90), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "fine", say: "Build a brick kiln, a lime kiln and a masons' yard", ok: (h) => h.kiln && h.limekiln && h.masonry, gift: c(60, 120, 80, 20, 100), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "cure", say: "Build an apothecary and a dyers' house", ok: (h) => h.apothecary && h.dyehouse, gift: c(60, 40, 80, 0, 120), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "panes", say: "Build a glassworks, and put glass in your people's windows", ok: (h) => h.glassworks, gift: c(60, 60, 60, 20, 120), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "clean", say: "Heat a bathhouse, and let half your people bathe", ok: (h, R) => h.bathhouse && (!R.baths || R.baths.clean >= .5), gift: c(60, 40, 40, 0, 80), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "hunt", say: "Build a hunter's lodge, kennels and a falconry", ok: (h) => h.hunter && h.kennels && h.falconry, gift: c(60, 20, 120, 10, 80), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "rest", say: "Give your dead a graveyard", ok: (h) => h.graveyard, gift: c(40, 80, 40, 0, 60), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "smoke", say: "Build a smokehouse, and hang forty smoked fish and hams for a bad day", n: 40, count: (h, R) => (!h.smokehouse ? 0 : R.res ? Math.floor(R.res.smoked || 0) : 40), gift: c(60, 40, 80, 0, 80), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "cheese", say: "Build a dairy, and give your children milk", ok: (h, R) => h.dairy && (!R.cellars || R.cellars.milky > .5), gift: c(60, 40, 80, 0, 80), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "salt", say: "Build a saltworks, and put salt on every table", ok: (h, R) => h.saltworks && (!R.comforts || R.comforts.salty > .5), gift: c(60, 60, 40, 10, 100), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "rings", say: "Build a goldsmith's, and see ten couples in new rings", n: 10, count: (h, R) => (!h.goldsmith ? 0 : R.finery ? Math.floor(R.finery.rings) : 10), gift: c(60, 60, 60, 20, 160), visibleArrival: true, arrivalKind: "envoy_wagon" },
  { id: "books", say: "Build a scriptorium, and put ten books of your own on the shelf", n: 10, count: (h, R) => (!h.scriptorium ? 0 : R.res ? Math.floor(R.res.books || 0) : 10), gift: c(80, 60, 60, 0, 140), visibleArrival: true, arrivalKind: "envoy_wagon" }
];
const D8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]], hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, STEP = .1, FAR = 90;


export const SCRAP = { stone: .5, iron: .4, wood: .3 };
/* what reaches a man on a wall from below, by the wall's grade; and how many raiders think better of it for each tile and step */
export const COVER = [1, .5, .42, .34, .26], SCARE = .0025;
// These yards own their paid materials until receipt or demolition.
// Keep them at zero pace when the job drops out of the staffing list.
const keepsBatch = type => Object.hasOwn(RECIPE,type);
export const producesGoods = type => keepsBatch(type) || OUT.some(g => MAKES[type]?.[g]>0);
export const LIVE_SYSTEMS_SCHEMA_VERSION = 2;

/* Explicit versioned migration for live systems (economy, influence, ratings,
   unlocks, king attention, oppressor dial). Pre-PR15 saves (version 0 / absent)
   migrate cleanly with zero invented households or workers. */
export function migrateLiveSystemsSave(save) {
  if (!save || typeof save !== "object") return { version: LIVE_SYSTEMS_SCHEMA_VERSION, migratedFrom: 0, data: null };
  const raw = save.liveSystems && typeof save.liveSystems === "object" ? save.liveSystems : null;
  const ver = Number(save.liveSystemsVersion ?? raw?.version ?? 0) || 0;
  if (!raw || ver < 1) {
    return {
      version: LIVE_SYSTEMS_SCHEMA_VERSION,
      migratedFrom: ver,
      data: {
        devLedger: save.devLedger || null,
        unlockRegistry: save.unlockRegistry || null,
        kingAttention: save.kingAttention || null,
        oppressorRegime: save.oppressorRegime || null,
        deepEconomy: save.deepEconomy || null,
        otherLands: save.otherLands || null,
      },
    };
  }
  return {
    version: LIVE_SYSTEMS_SCHEMA_VERSION,
    migratedFrom: ver,
    data: {
      devLedger: raw.devLedger || null,
      unlockRegistry: raw.unlockRegistry || null,
      kingAttention: raw.kingAttention || null,
      oppressorRegime: raw.oppressorRegime || null,
      deepEconomy: raw.deepEconomy || null,
      otherLands: raw.otherLands || null,
    },
  };
}


const ECONOMY_HOUSING_TYPES = new Set(["house", "cottage", "townhouse", "roundhouse", "manor", "inn"]);
/* Sync deep-economy households/workers from real standing houses + assignments.
   Prunes demolished houses (gold returns to treasury) and unassigned workers.
   Shared by Realm.step payday; fort-live-ui syncEconomyFromRealm mirrors it. */
export function syncDeepEconomy(R) {
  if (!R || !R.deepEconomy) return null;
  const eco = R.deepEconomy;
  eco.treasuryGold = Math.max(0, Math.round(R.res?.gold || 0));
  const blocks = (R.w && typeof R.w.town === "function" ? R.w.town() : []) || [];
  const houses = blocks.filter((b) => b && ECONOMY_HOUSING_TYPES.has(b.type));
  const houseIds = houses.map((h) => `house_${h.id || `${h.x}_${h.y}`}`);
  const houseSet = new Set(houseIds);
  for (const [hid, h] of [...eco.households.entries()]) {
    if (!houseSet.has(hid)) { eco.treasuryGold += Math.max(0, h.gold || 0); eco.households.delete(hid); }
  }
  houses.forEach((h, i) => {
    if (!eco.households.has(houseIds[i])) eco.registerHousehold(houseIds[i], { gold: 0, rentPerCycle: getProvisional("economy.rent_per_cycle"), taxRate: getProvisional("economy.household_tax_rate") });
  });
  const assigned = R.assignments && R.assignments.byPerson ? R.assignments.byPerson : new Map();
  for (const pid of [...eco.workers.keys()]) if (!assigned.has(pid) || !houseIds.length) eco.workers.delete(pid);
  if (houseIds.length) {
    for (const [personId, rec] of assigned.entries()) {
      const workplaceId = typeof rec === "string" ? rec : rec?.buildingId;
      const existing = eco.workers.get(personId);
      if (!existing) eco.registerWorker(personId, { householdId: houseIds[0], workplaceId, wagePerCycle: getProvisional("economy.wage_per_cycle") });
      else { existing.workplaceId = workplaceId; if (!eco.households.has(existing.householdId)) existing.householdId = houseIds[0]; }
    }
  }
  return eco;
}

export class Realm {
  /* world: { plot, town() -> blocks, name(x, y) -> piece on a tile, bigAt(x, y), stack(x, y), steps(x, y), h(x, y) ground, top(x, y) height of a wall's walk, wet(x, y), steep(x, y) } */
  constructor(world, save, now = Date.now()) {
    this.campaign = save?.campaign || null;
    this.w = world; const p = world.plot; this.x0 = p.x0 - FAR; this.y0 = p.y0 - FAR; this.N = 750 + FAR * 2; this.res = purse(world.refugeeStart && !save && !world.town().length ? {} : START); this.spent = null; this.men = []; this.queue = {}; this.shots = []; this.events = []; this.id = 1; this.t = 0; this.acc = 0; this.free = false; this.peace = false; this.wins = 0; this.next = 0; this.siege = null; this.casualties = []; this.raidHistory = []; this.raid = { at: 900, n: 0 }; this.forced = {}; this.gates = {}; this.seed = 11; this.camps = []; this.stopped = {}; this.works = {}; this.crew = 2; this.instant = false; this.last = now; this.baseCampBeds = 9; /* reconciled single truth: 9 named founding refugees (3 starting houses x 3 beds) */ this.originLedger = new OriginLedger(); this.assignments = new AssignmentRegistry(); this.opening = new OpeningFoundingController({ world: this.w, ledger: this.originLedger }); this.openingObjectives = OPENING_OBJECTIVE_CHAIN; this.devLedger = new DevelopmentLedger(); this.unlockRegistry = new UnlockRegistry(); this.kingAttention = new KingAttentionMachine(); this.oppressorRegime = new OppressorRegimeController(); this.deepEconomy = new DeepEconomyLedger({ treasuryGold: Math.max(0, Math.round(this.res.gold || 0)), originLedger: this.originLedger }); this.otherLands = new OtherLandsController(); this.liveSystemsVersion = LIVE_SYSTEMS_SCHEMA_VERSION; this._lastLiveDay = 0;
    const n = this.N * this.N; this.nav = null; this.g = new Float32Array(n * 2); this.from = new Int32Array(n * 2); this.mark = new Uint32Array(n * 2); this.run = 0; this.waiting = [];
    if (save) this.restore(save); else if (this.w.town().length > 0) this.opening.markEstablished(); this.opening.syncAssignments(this.assignments); this.census(); if (save) this.away(now);
  }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; let h = this.seed; h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
  say(type, o = {}) {
    if(this.onDamage && (type==="forced"||type==="fire"))this.onDamage(type,o);
    if (this.pact) this.pact.hear(type, o); if (this.foe) this.foe.hear(type, o); if (this.annals) this.annals.hear(type, o); this.events.push({ type, ...o }); if (this.events.length > 200) this.events.shift(); }

  /* ---- the town's books ---- */
  /* ---- builders (Joseph, 23 Dec: "building and deconstructing requires a builder to do it, so that it takes time") ----
     works: what is being built, by block id: { k: "up" new, "grow" changed, "down" for good, "move"; t of T seconds done; hands: how many are on it;
     eta: seconds until they get there; was: the block as it stood; to: where a moved one goes }. Until it is done the town has only what stood before. */
  toil(b, was) { if (wonder(b.type)) return 420; /* wonder.js says how long a stage takes */ const c = was ? this.toward(b, was) : this.worth(b); let n = heft(c); if (was && !n) n = heft(this.toward(was, b)) * .5; const T = Math.max(9, Math.min(420, 10 + n * .21)); return Math.round(isBuilding(b.type) ? unhurried(T) : T); }
  /* small things he sets down himself: a lamp, a cart, a bench */
  needsCrew(b) { if (b.type === "tower" && b.foot) return !this.instant; /* one he has sized is a building like any other */ if (wonder(b.type)) return !this.instant; if (this.instant || isSurface(b.type) || TYPES[b.type].flora || TYPES[b.type].link || ["stairs", "gate", "tower"].includes(b.type)) return false; return heft(this.worth(b)) >= 16; }
  /* how many it takes is as it was: that goes by how much there is to do, not by how long they take over it */ hands(T) { return Math.max(2, Math.min(4, 1 + Math.round(brisk(T) / 45))); }
  /* a small piece: a length of wall, a field, a lamp, a stair. It is laid by people too, stretch by stretch (lay). What costs nothing and grows is his to set down */
  laid(b) { return !this.instant && !!this.haul && !this.needsCrew(b) && (!!COST[b.type] || b.type === "road"); }
  /* the block a job is about */
  about(id, w = this.works[id]) { return w && w.tiles ? w.tiles[0].up[0] || w.tiles[0].was[0] : this.blocks().get(id); }
  job(b, k, o = {}) {
    const H = this.haul, T = this.toil(b, k === "grow" ? o.was : null), w = this.works[b.id] = { k, t: 0, T: this.free && !H ? Math.min(7, T) : k === "down" ? Math.round(T * .55) : k === "move" ? Math.round(T * .45) : T, hands: o.hands || 0, eta: 0, ...(o.was ? { was: o.was } : {}), ...(o.to ? { to: o.to } : {}) }; if (k === "up" && o.moved) { w.T = Math.round(w.T * .7) || 5; w.moved = 1; }
    if (H && !this.instant) { if (k === "up" || k === "grow") { if (o.src) w.src = o.src; if (o.moved) this.spent = null; H.bill(w, goodsOf(k === "grow" ? this.toward(b, o.was) : this.worth(b), b.type, b.level || 1)); if (w.hewn) w.T = Math.round(w.T * (1 + .4 * w.hewn / Math.max(1, WOOD.reduce((a, g) => a + (w.need[g] || 0), 0)))); if (!o.moved && !o.src) this.finer(w, b.level || 1); w.bond=1; } if (k === "grow") { const g = goodsOf(this.salvage(this.toward(o.was, b)), b.type, 1); if (sum(g)) w.salv = g; } if (k === "down") w.salv = goodsOf(this.salvage(this.worth(b)), b.type, b.level || 1); if (this.wonder && wonder(b.type)) this.wonder.begin(w, b, k); }
    this.deeds = (this.deeds || 0) + 1; this.census(); return w;
  }
  /* fine work: from level 3 the builders put squared blocks, bricks and roof tiles in place of stone and planks he has paid for already, which go back to the stores; and with mortar they are quicker. In whole pieces */
  finer(w, l) { if (this.free || !w.need) return; const p = this.res, n = w.need, swap = (from, to, share, rate) => { const k = Math.floor(Math.min((n[from] || 0) * share, (p[to] || 0) / rate) / 10) * 10, q = Math.round(k * rate); if (k < 10) return; n[from] -= k; if (n[from] < .01) delete n[from]; n[to] = (n[to] || 0) + q; p[to] -= q; p[from] += k; }; const stones = n.stone || 0; if (l > 2) { swap("stone", "ashlar", .5, .75); swap("stone", "brick", .4, 1); swap("planks", "rooftile", .4, 1); } if (stones >= 40 && p.lime >= 10) { const k = Math.min(Math.floor(p.lime / 10) * 10, Math.max(10, Math.round(stones / 150) * 10)); n.lime = k; p.lime -= k; w.T = Math.max(6, Math.round(w.T * .8)); w.limed = 1; } }
  /* small pieces to be laid. list: [{ up, was }], in the order he drew them. They are put into stretches of up to eight tiles, each a job of its own; a tile is his when its stretch is done */
  lay(list, o = {}) {
    const at = new Map(), order = []; for (const { up, was } of list) { const q = up || was, k = q.x + "," + q.y; let t = at.get(k); if (!t) { at.set(k, t = { x: q.x, y: q.y, up: [], was: [] }); order.push(t); } if (up) t.up.push(up); if (was) t.was.push(was); }
    /* painted with a finger, tile after tile: the next one joins the stretch before it, as long as nobody has set out for it */ if (o.join && this.lastLay && order.length) { const w = this.works[this.lastLay]; if (w && w.tiles && !w.hands && this.haul && !this.haul.hands.some((h) => h.w === this.lastLay)) { const keep = w.tiles; const p = keep[keep.length - 1]; if ((p.up[0] || p.was[0]).type === (order[0].up[0] || order[0].was[0]).type && !p.up.length === !order[0].up.length && keep.length < 8 && Math.max(Math.abs(p.x - order[0].x), Math.abs(p.y - order[0].y)) <= 1) { const spent = this.spent; this.spent = null; order.unshift(...keep); delete this.works[this.lastLay]; o = { ...o, was: w, spent }; } } }
    const runs = []; for (const t of order) { const r = runs[runs.length - 1], p = r && r[r.length - 1], n = (t.up[0] || t.was[0]).type; if (r && (p.up[0] || p.was[0]).type === n && !p.up.length === !t.up.length && Math.max(Math.abs(p.x - t.x), Math.abs(p.y - t.y)) <= 1) r.push(t); else runs.push([t]); } /* no stretch longer than eight, and none a lonely tile at the end */ for (let i = 0; i < runs.length; i++) { const r = runs[i], n = Math.ceil(r.length / 8); if (n > 1) { const m = Math.ceil(r.length / n); runs.splice(i, 1, ...Array.from({ length: n }, (_, k) => r.slice(k * m, (k + 1) * m)).filter((q) => q.length)); i += n - 1; } } const ids = [];
    for (const tiles of runs) { let h = 0; const need = {}, salv = {}, put = (o, g) => { for (const k in g) o[k] = (o[k] || 0) + g[k]; }; for (const t of tiles) { for (const b of t.up) { const w = t.was.find((q) => q.id === b.id), c = w ? this.toward(b, w) : this.worth(b); h += heft(c); put(need, goodsOf(c, b.type, b.level || 1)); if (w) put(salv, goodsOf(this.salvage(this.toward(w, b)), b.type, 1)); } for (const w of t.was) if (!o.src && !t.up.some((b) => b.id === w.id)) { const c = this.worth(w); h += heft(c) * .5; put(salv, goodsOf(this.salvage(c), w.type, w.level || 1)); } }
      const id = o.was && !ids.length ? this.lastLay : "lay" + this.id++, w = this.works[id] = { k: tiles.some((t) => t.up.length) ? "lay" : "pull", t: 0, T: Math.max(4, Math.round(tiles.length * 2.6 + h * .42)), hands: 0, eta: 0, tiles }; if (this.haul) { if (o.src) { if (sum(need)) w.src = o.src; this.spent = null; } this.haul.bill(w, need); if (sum(salv)) w.salv = salv; } ids.push(id); this.lastLay = id; }
    this.deeds = (this.deeds || 0) + 1; this.census(); return ids;
  }
  cancel(id) { const w = this.works[id], b = this.about(id); if (w && b && this.haul) this.haul.drop(id, w, b); delete this.works[id]; this.census(); return w; }
  atWork() { let n = 0; for (const id in this.works) n += this.works[id].hands; return n; }
  /* the tiles a moved building will stand on, or a stretch is to be laid on, are spoken for */
  promised(x, y, not) { for (const id in this.works) { const w = this.works[id]; if (id === not) continue; if (w.tiles) { const t = w.tiles.find((q) => q.x === x && q.y === y); if (t) return (t.up[0] || t.was[0]).type; } else if (w.to && tilesOf(w.to).some(([a, b]) => a === x && b === y)) return w.to.type; } return this.campHeld?.has(x + "," + y) || this.campWays?.has(x + "," + y) ? "camp" : ""; }
  /* the job that is to lay this tile */
  layAt(x, y) { for (const id in this.works) if (this.works[id].tiles && this.works[id].tiles.some((q) => q.x === x && q.y === y)) return id; return ""; }
  raise(dt) {
    const H = this.haul; let spare = this.free ? 99 : this.crew - this.atWork(); const L = H ? H.order() : Object.entries(this.works), want = (w) => w.won ? 4 : Math.max(1, Math.min(8, w.men || this.hands(w.T))), ready = (id, w) => !H || !w.need || H.started(id, w); let readyIdle = L.filter(([id, w]) => !w.won && !w.held && !w.hands && ready(id, w)).length; const busyPorters = H ? H.hands.filter((h) => !h.of && !h.cart && h.st !== "idle").length : 0, helperBoost = this.free ? 1 : 1 + Math.min(.5, Math.max(0, (this.spare || 0) - busyPorters) * .08);
    for (const [id, w] of L) {
      if (w.load) continue; /* a delivery to a home or a caravan (haul.js): the carriers see to it, and there is nothing here to build */
      const b = this.about(id, w); if (!b) { delete this.works[id]; this.census(); continue; } if (w.held) { w.hands = 0; continue; }
      /* the Beacon has only the builders nobody else is waiting for */ if (w.won && w.hands && spare <= 0 && L.some(([i, o]) => !o.won && !o.hands && !o.held && ready(i, o))) { spare += w.hands; w.hands = 0; this.crewAt = [b.x, b.y]; continue; }
      if (!w.hands) { if (spare <= 0 || !ready(id, w)) continue; const share = H && !this.free && !w.men && !w.pri && readyIdle > 1 ? Math.max(1, Math.floor(spare / readyIdle)) : want(w); w.hands = Math.min(spare, want(w), share); spare -= w.hands; readyIdle = Math.max(0, readyIdle - 1); w.still = 0; const from = this.crewAt || this.centre() || [b.x, b.y]; w.eta = this.free && !H ? .4 : Math.max(1.5, Math.min(12, hyp(from[0] - b.x, from[1] - b.y) / 1.6)); w.from = [from[0], from[1]]; continue; }
      if (w.eta > 0) { w.eta = Math.max(0, w.eta - dt); if (!w.eta) { this.census(); this.say("started", { id, b }); } continue; }
      if ((w.men || w.won) && w.hands !== want(w)) { const d = Math.max(-w.hands + 1, Math.min(spare, want(w) - w.hands)); w.hands += d; spare -= d; }
      let step = dt * Math.pow(w.hands / this.hands(w.T), .8) * helperBoost; if (H && w.need) { const max = H.reach(w) * w.T - w.t; w.wait = max < step && H.reach(w) < 1; if (w.wait) { step = Math.max(0, max); w.still = (w.still || 0) + dt; /* nothing left to build with, and somebody else has: they go there */ if (w.still > 5 && spare <= 0 && L.some(([i, o]) => o !== w && !o.hands && !o.held && ready(i, o) && !(o.need && (!sum(o.got) && sum(o.need) || H.reach(o) * o.T - o.t < 1)))) { spare += w.hands; w.hands = 0; this.crewAt = [b.x, b.y]; continue; } } else w.still = 0; } w.t += step;
      if (H && w.salv) { const p = Math.min(1, w.t / w.T), g = {}; let any = 0; for (const k in w.salv) { const n = Math.floor(w.salv[k] * p / 10) * 10 - (w.gave && w.gave[k] || 0); if (n > 0) { g[k] = n; any = 1; } } if (any || p >= 1) { w.gave = w.gave || {}; if (p >= 1) for (const k in w.salv) g[k] = w.salv[k] - (w.gave[k] || 0); for (const k in g) w.gave[k] = (w.gave[k] || 0) + g[k]; const y = H.yard(id, w, b); H.heap(y[0], y[1], g); } }
      if (w.t < w.T) continue; this.crewAt = [b.x, b.y]; delete this.works[id]; this.census(); this.say("built", { id, b, k: w.k, to: w.to, hands: w.hands, was: w.was, tiles: w.tiles, yard: w.yard }); if (this.wonder && wonder(b.type)) this.wonder.stood(b, w.k);
    }
  }
  pauseProduction(id,paused) {
    if(paused)this.stopped[id]=1;
    else delete this.stopped[id];
    // The HUD only displays rates. Reassign work before the next receipt.
    this.census();
  }
  census() {
    const T = this.w.town(), cap = { ...BASE }, make = { wood: 0, stone: 0, food: 0, iron: 0, gold: 0 }; let houseBeds = 0, want = 0, mills = 0, joy = 0, heals = 0; this.fair = 0; this.guns = []; const old = this.gunTime = this.gunTime || {}; const has = this.has = {}, farms = { n: 0 }; const rooms = [], slots = []; let yard = 0, vault = 0; for (const b0 of T) { const b = effectiveBuilding(this, b0); if (!b) continue; const l = b.level || 1, s = bulk(b), k = MORE(l) * grown(s) * (b.type === "hunter" ? (this.w.game ? this.w.game(b, T) : 1) * (this.hunt ? this.hunt.help() : 1) : b.type === "falconry" && this.w.game ? .5 + .5 * this.w.game(b, T) : b.type === "lumber" && this.fellers ? this.fellers.yieldOf(b) : 1), x = helps(b.type, planned(b)); if (b.type === "workshop") yard += crewOf(l, s); joy += x.joy; has[b.type] = (has[b.type] || 0) + 1; if (b.type === "market") this.fair = Math.max(this.fair, l); if (BEDS[b.type]) { const n = lodges(b.type, l, bulk(b)); houseBeds += n; rooms.push({ b: b0, n }); } else if (x.beds) { const n = Math.round(x.beds * LODGE(l)); if (n) { houseBeds += n; rooms.push({ b: b0, n }); } } if (HOLDS[b.type]) for (const r in HOLDS[b.type]) cap[r] += Math.round(HOLDS[b.type][r] * ROOM(l) * grown(s)); if (b.type === "goldsmith") vault = Math.max(vault, VAULT[l] || 0); const m = MAKES[b.type]; const marketStock = b.type !== "market" || this.free || ((this.res.wood || 0) + (this.res.stone || 0) + (this.res.food || 0) + (this.res.iron || 0) + WARES.reduce((a, g) => a + (this.res[g] || 0), 0)) > 0; if (m && !this.stopped[b.id] && !(this.fires && this.fires.shut(b0.id))) { const hands = Math.round(m.hands * grown(s) * 2) / 2; want += hands; slots.push({ b: b0, n: hands, l: k }); for (const r of RES) if (m[r] && (r !== "gold" || marketStock)) make[r] += m[r] * k * (b.type === "lumber" && this.hearths ? this.hearths.timber(b) : 1) * (r === "gold" && this.finery ? this.finery.clerks(b.type) : 1); if (b.type === "farm") { if (this.fields) make.food -= m.food * k; else farms.n += m.food * k; } } if ((b.type === "windmill" || b.type === "watermill") && !this.stopped[b.id] && !this.fires?.shut(b.id)) mills += k; if (CHEER[b.type]) joy += CHEER[b.type] * k; if (b.type === "healer") heals += k; const g = GUNS[b.type]; if (g) { const f = b.foot || [0, 0, 1, 1]; if (old[b.id] === undefined) old[b.id] = 0; this.guns.push({ id: b.id, g, x: b.x - f[0] + f[2] / 2, y: b.y - f[1] + f[3] / 2, dmg: g.dmg * MORE(l) * x.guns, reach: g.reach + .5 * (l - 1) + x.reach, h: (g.height || (b.type === "archer" ? 1.1 : .4)) + x.reach / VIEW * .5 }); } }
    joy += Math.min(6, Math.max(0, this.kinds() - 1) * 1.2); if (this.comforts) joy += this.comforts.joy(); if (this.baths) joy += this.baths.joy(); if (this.cellars) joy += this.cellars.joy(); if (this.finery) joy += this.finery.joy(); if (this.hearths) joy += this.hearths.joy(); if (this.kit) joy += this.kit.joy(); if (this.traders) joy += this.traders.joy(); /* more than one thing to eat */
    if (this.fields) { this.fields.look(); for (const f of this.fields.L) { const v = this.fields.rate(f) / Math.max(.25, this.work || 0); farms.n += v; make.food += v; } }
    /* with a forge in town the miners send up ore, and iron is what the forge makes of it: this is what may be looked for */ this.smelt = 0; if (has.forge && this.trades && make.iron) make.iron = this.smelt = Math.min(make.iron * ORE, slots.reduce((a, s) => a + (s.b.type === "forge" ? s.l : 0), 0) * 33) * .85;
    this.millFood=!has.bakery && mills ? Math.min(farms.n*.5,mills*14)/mills : 0;
    make.food+=this.millFood*mills; /* Joseph: settler cows graze pasture (or the common for the first) and give milk/food, easing a slow food start */ this.cows = this.livestock || 0; if (this.cows) make.food += Math.min(this.cows, 1 + (has.pasture || 0)) * (getProvisional("settlement.arrival").cowFoodPerMin || .55); /* with a baker in town the mill's flour is bread, and he can see it (trades.js) */ const army = this.men.filter((m) => !m.side && m.hp > 0 && !U[m.u].own).length + (this.far ? this.far.length : 0) + Object.values(this.queue).reduce((a, q) => a + q.length, 0); /* families from the camp share the roof of whoever spoke for them (peace.js) */ const openingActive = Boolean(this.opening && !this.opening.established && this.opening.phase !== "camp_complete"); const rawCampBeds = openingActive ? 0 : (this.opening && this.opening.established && houseBeds > 0) ? 0 : Math.max(0, (this.baseCampBeds ?? 0) - houseBeds); let beds = houseBeds + rawCampBeds; this.campBeds = rawCampBeds; if (this.pact) beds += this.pact.lodge(rooms); this.crew = 2 + yard; this.beds = beds; this.heals = heals; this.army = army; const folk = this.folk = Math.max(Math.round(beds * .35), beds - army) /* beds say how many may live here; the people themselves say who can work (fort222) */;
    this.any = T.length > 0; this.rooms = rooms; this.slots = slots;
    if (this.people) this.people.settle();
    const hands = this.workers = this.people && this.people.L.length ? this.people.L.filter((q) => !q.m && this.people.age(q) >= 14).length : folk;
    const k = hands <= 0 ? 0 : (want > 0 ? Math.min(1, hands / want) : 1); const spare = this.spare = Math.max(0, hands - want); /* whoever has no work picks up fallen wood and loose stone, so nobody is ever stuck */ this.want = Math.ceil(want); this.work = k; /* what the cards of wells and chapels promise, and on top of it how his people feel: well looked after, they get more done (villagers.js) */ this.joy = Math.max(.8, 1 + Math.min(.25, joy * .01) + (this.people ? this.people.lift : 0)); this.rate = {}; /* with nothing to eat they still tend the fields, but the rest slows */ for (const r of RES) this.rate[r] = make[r] * k * this.joy * (this.hungry && r !== "food" ? .5 : 1); { const eats = ((this.people && this.people.L.length ? this.people.L.length : folk) * .32 + army * .7) * (this.comforts ? this.comforts.thrift() : 1); /* some of it is cheese, and in the cold a quarter comes from the smoke (cellars.js) */ this.eaten = eats * (this.cellars ? this.cellars.eats(eats) : 1); this.rate.food -= this.eaten; } if (T.length) { this.rate.wood += spare * .4 * FINE; const loose = spare * getProvisional("opening.loose_stone_rate") * FINE; this.rate.stone += loose; this.looseStone = { people: spare, perMin: loose }; } else { this.looseStone = { people: 0, perMin: 0 }; this.rate.wood = 0; this.rate.stone = 0; this.rate.food = this.eaten = 0; } { /* what a store holds of each of the other goods */ let k = 240; for (const b0 of T) { const b = effectiveBuilding(this, b0); if (b && b.type === "warehouse") k += 240 * ROOM(b.level || 1); } for (const g of WARES) cap[g] = Math.round(g === "firewood" ? k * 4 : k); /* there is a lot of it, and it lies in stacks out of doors */ } cap.gold += vault; this.cap = cap; this.any = T.length > 0; if (this.haul) this.places(); return this.rate;
  }
  /* where what is made lies until it is fetched: at each workshop, and for fields and pits one place for every few tiles that touch. Coins need no carrier */
  places() {
    const F = this.work * this.joy, slow = this.hungry ? .5 : 1, old = this.yards || new Map(), Y = new Map(); this.made = {}; for (const f of this.fields ? this.fields.L : []) { const k = "field|" + f.id, o = old.get(k), at = this.fields.yard(f), v = this.fields.rate(f) * this.joy; Y.set(k, o ? Object.assign(o, { b:f.b, x: at[0], y: at[1] }) : { k, b: f.b, make: {}, goods: {}, kinds: {}, x: at[0], y: at[1] }); this.made.food = (this.made.food || 0) + v; }
    for (const s of this.slots) { if (this.fields && s.b.type === "farm") continue; const b = s.b, m = MAKES[b.type], k = outputKey(b); let y = Y.get(k); for (const r of OUT) { if (!m[r] || r === "clay" && !(this.has && this.has.kiln) || r === "sand" && !(this.has && this.has.glassworks) || r === "milk" && !(this.has && this.has.dairy)) continue; if (!y) { const o = old.get(k); Y.set(k, y = o ? Object.assign(o, { make: {}, fells: 0, b }) : { k, b, make: {}, goods: {} }); { const d = k === b.id ? this.door(b) : [b.x + .5, b.y + .5]; y.x = d[0]; y.y = d[1]; } } const up = r === "iron" && this.smelt > 0, q = up ? "ore" : r; let v = m[r] * s.l * F * (b.type === "dock" && this.traders && this.traders.crafts.north ? 1.5 : 1) * (this.kit && this.kit.roped && HAULS[b.type] ? HAULS[b.type] : 1) * (r === "food" ? 1 : slow) * (up ? ORE : 1); if (b.type === "lumber" && this.hearths) { y.fells = (y.fells || 0) + v; v *= this.hearths.timber(b); } y.make[q] = (y.make[q] || 0) + v; this.made[q] = (this.made[q] || 0) + v; } /* and what comes from deeper down (deep.js) */ if (y && b.type === "mine" && this.deep) for (const [g, q] of this.deep.yields(b)) { const v = m.iron * s.l * F * slow * q; y.make[g] = (y.make[g] || 0) + v; this.made[g] = (this.made[g] || 0) + v; } } if (this.smelt > 0) this.made.iron = this.smelt * F * slow;
    for (const s of this.slots) if (RECIPE[s.b.type]) { const b = s.b, o = old.get(b.id), d = this.door(b); if (o && o.tray) Y.set(b.id, Object.assign(o, { b, x:d[0], y:d[1], make: {}, big: s.l / MORE(b.level || 1) })); else Y.set(b.id, { k: b.id, b, make: {}, goods: {}, tray: {}, big: s.l / MORE(b.level || 1), x: d[0], y: d[1] }); }
    // Before a bakery is built the same food allowance is still ground
    // at a mill. Collect it there instead of crediting the pantry on a tick.
    if(this.millFood)for(const s of this.slots) {
      if(s.b.type!=="windmill" && s.b.type!=="watermill")continue;
      const y=Y.get(s.b.id), v=this.millFood*s.l*F;
      y.make.food=v;
      this.made.food=(this.made.food||0)+v;
    }
    // Stopping a business never delivers its stock. Keep the same rack,
    // paid inputs and work in progress at zero pace, even through a fire.
    for (const b of this.w.town()) {
      if (!producesGoods(b.type) || this.fields && b.type==="farm") continue;
      const k=outputKey(b), active=Y.has(k), previous=old.get(k);
      if (!active && (effectiveBuilding(this,b) || previous && this.works[b.id]?.k!=="up")) {
        const [x,z]=k===b.id ? this.door(b) : [b.x+.5,b.y+.5];
        const y=previous || {k,goods:{},...(keepsBatch(b.type)?{tray:{}}:{})};
        Y.set(k,Object.assign(y,{b,x,y:z,make:{},fells:0}));
      }
      if(b.type==="mine" && Y.has(k))holdHoist(Y.get(k),this.t,!active);
    }
    for (const y of Y.values()) bindOutput(y);
    for (const [k, o] of old) if (!Y.has(k)) {
      if (keepsBatch(o.b.type) && o.run) for (const g in o.run.need) give(this,g,o.run.need[g],o.run.inputKinds);
      if (o.tray) for (const g in o.tray) give(this, g, o.tray[g], o.inputKinds); storeGoods(this, o.goods, { mode: "keep" });
      if (o.kinds && this.larder) addCrops(this.larder,o.kinds,o.goods.food);
    } /* the place is gone: what lay there is taken in */ this.yards = Y;
    restoreOutput(this,cropShares);
    this.trades?.restoreBatches?.();
    if(this.has?.quarry || this.quarries?.size){
      quarryFaces(this);
      linkPits(this,this.quarries);
    }
  }
  pileFull(y) { return !roomForOutput(y); }
  quarryWait(q) {
    if(!q)return "Waiting for work";
    if(this.stopped[q.b.id])return "Work paused";
    if(this.fires?.shut(q.b.id))return "Closed by fire";
    if(this.instant)return "Instant building";
    if(!(q.rate>0))return "Waiting for workers";
    if(this.res.stone>=this.cap.stone)return "Stone stores full";
    const y=this.yards.get(quarryKey(q.b));
    return !y || !roomForOutput(y) ? "Waiting for pickup" : "";
  }
  gain(mins) { const own = this.haul && !this.instant && this.yards && this.yards.size ? this.made : null;
    // One inflow scan per resource, even if many faces are cutting stone.
    // Reserve each receipt immediately so a large tick cannot overbook space.
    if (own) {
      const remaining = Object.create(null);
      for (const y of this.yards.values()) for (const r in y.make) {
        if (this.fellers && !this.asleep && y.b.type === "lumber") continue;
        const space=roomForOutput(y);
        if (!space) continue;
        // Away from town, a hunter's fresh catch can replace existing food.
        const room = remaining[r] ??= r === "food" && this.asleep ? Infinity
          : Math.max(0, (this.cap[r] ?? Infinity) - (this.res[r] || 0) - pendingInflow(this,r));
        const n = Math.min(space,room,y.make[r]*mins);
        if (!(n>0)) continue;
        remaining[r] -= n;
        const g = r === "wood" ? "logs" : r;
        y.goods[g] = (y.goods[g] || 0) + n; if (this.originLedger) this.originLedger.recordCreation({ commodity: g, qty: n, originType: "production", originRef: { buildingId: y.b?.id || "producer" }, location: { kind: "yard", id: y.b?.id || "yard" }, tick: Math.floor(this.t) });
        if (r==="stone" && y.faces && !this.asleep) quarryReceipt(y,n);
        if (y.b?.type==="mine" && !this.asleep) oreReceipt(y,g,n,this.t);
      }
    }
    const homeFed = this.homes && this.eaten > 0 ? this.homes.consume("food", this.eaten * mins).taken : 0; this.capStatus = this.capStatus || {}; for (const r of RES) { const had = this.res[r], extra = r === "food" ? homeFed : 0, net = (this.rate[r] - (own ? own[r] || 0 : 0)) * mins + extra, cap = Math.max(this.cap[r], had + Math.min(0, net)); const rawNext = had + net; const nextVal = clamp(rawNext, 0, cap); const overflow = rawNext > cap + 1e-6 ? rawNext - cap : 0; const prevOv = (this.capStatus[r]?.overflow || 0) + overflow; this.capStatus[r] = { resource: r, value: Math.round(nextVal), cap: Math.round(this.cap[r] || 0), full: nextVal >= (this.cap[r] || 0) - 0.5 && (this.cap[r] || 0) > 0, halted: overflow > 0 || (nextVal >= (this.cap[r] || 0) - 0.5 && net > 0), overflow: Math.round(prevOv * 10) / 10 }; this.res[r] = nextVal; if (this.originLedger && nextVal > had + 1e-6) this.originLedger.recordCreation({ commodity: r === "wood" ? "logs" : r, qty: nextVal - had, originType: "extraction", originRef: { buildingId: "town_gather" }, location: { kind: "warehouse", id: "main" }, tick: Math.floor(this.t) }); } this.saw(mins); this.pantry(); const h = this.res.food <= 0 && this.rate.food < 0 && homeFed < this.eaten * mins * .99 && !(this.cellars && this.cellars.feed(-this.rate.food * mins)); if (h !== !!this.hungry) { this.hungry = h; this.census(); if (h) this.say("hungry"); } }
  /* what the food in the stores is: so much wheat, so many beans, fish, apples. What nobody can say the kind of is bread. All of it is eaten alike */
  pantry() { const L = this.larder = this.larder || {}; let n = 0; for (const k in L) n += L[k]; const d = this.res.food - n; if (d > .001) L.bread = (L.bread || 0) + d; else if (d < -.001) { const q = n > 0 ? Math.max(0, this.res.food) / n : 0; for (const k in L) { L[k] *= q; if (L[k] < .05) delete L[k]; } } }
  /* food of one kind has been brought in */
  shelve(kind, n) { if (!(n > 0)) return; this.pantry(); this.larder[kind] = (this.larder[kind] || 0) + n; this.larder.bread = Math.max(0, (this.larder.bread || 0) - n); if (this.larder.bread < .05) delete this.larder.bread; }
  /* how many kinds there are enough of to put on every table */
  kinds() { const L = this.larder || {}; return Object.keys(L).filter((k) => L[k] >= 12).length + (this.cellars ? this.cellars.kinds() : 0); }
  /* logs are sawn into beams and planks all the time, a little by hand and more at a lumber camp, so that there is some of each */
  saw(mins) { if (!(this.folk > 0) || !this.has.sawmill) return; const p = this.res, n = p.wood; if (n < 40) return; /* Beams and planks are made only at a sawmill, where he can see it (trades.js batches, fetched and carried by named hands). No sawmill, no beams or planks appearing in the stores (Joseph, 1 Jan 2027: the pre-sawmill trickle was invisible production). While he is here the visible batches do the work; this abstract conversion is only the away simulation (asleep) or a headless town with no trades. The wagons bring the sawmill beams and planks ready-sawn (provisional-config opening.wagon_templates), so removing the trickle cannot soft-lock the opening; building costs are unchanged. */ if (this.trades && !this.asleep) return; let v = 92 * Math.min(1, this.work || 0) * this.has.sawmill * mins; for (const [w, share] of p.beams <= p.planks ? [["beams", .36], ["planks", .26]] : [["planks", .26], ["beams", .36]]) { const k = Math.min(v, Math.max(0, n * share - p[w]), Math.max(0, p.logs - n * .15)); p.logs -= k; const sawnOut = this.timber && k > 0 ? this.timber.sawn({ [w]: k })[w] : k; p[w] += sawnOut; if (this.originLedger && sawnOut > 1e-6) this.originLedger.recordCreation({ commodity: w, qty: sawnOut, originType: "production", originRef: { buildingId: "sawmill" }, location: { kind: "warehouse", id: "main" }, tick: Math.floor(this.t) }); v -= k; } }
  /* while he was away the town worked on, up to eight hours, at half pace; nobody raids an empty chair */
  /* use(minutes): what the town wears out, burns and eats in that time. It is taken a third of an hour at a time, in turn with what the fields give and the workshops make, so that a long absence leaves the shelves as they are on any other day. Before, eight hours of work were
     stopped by a full shelf, then eight hours of use emptied it, and the barley for the ale came in after that: every time he came back there was no ale, no candle and no salt (tools/fort/weeks.mjs, FD-22) */
  away(now, use = null) { this.gone = now - this.last; if (this.haul && now - this.last > 6e4) this.haul.settle(); if (this.ward && now - this.last > 5e3) this.ward.settle((now - this.last) / 1e3); const mins = clamp((now - this.last) / 6e4, 0, 480); { /* the builders go on with it */ let left = clamp((now - this.last) / 1e3, 0, 28800) * this.crew / 2; for (const id in this.works) { const w = this.works[id];
      if (w.held || w.won) continue; /* the Beacon has its own way of going on (wonder.js) */
      // Use the same material limit as a visible site and leave completion to its live callback.
      const reach = w.need && this.haul ? this.haul.reach(w) : 1;
      const hands = Math.min(this.crew, w.men || this.hands(w.T));
      const work = !this.haul ? left : mins * 30 * Math.pow(hands / this.hands(w.T), .8);
      const k = Math.min(left, work, w.T - w.t - .5, reach*w.T-w.t); if (k > 0) { w.t += k; left -= k; } if (left <= 0) break; } } this.last = now; if (mins < 2 || !this.any) return null; const was = Object.fromEntries(RES.map((r) => [r, this.res[r]])); const k = use ? Math.max(1, Math.ceil(mins / 20)) : 1, part = mins / k, rest = {}; for (let i = 0; i < k; i++) { this.rate.food = Math.max(0, this.rate.food); this.asleep = true; const hadLogs = this.fellers ? this.fellers.piles() : 0; this.gain(part * .5); if (this.fellers) this.fellers.away(part, this.fellers.piles() - hadLogs, now - (k - 1 - i) * part * 6e4); if (this.trades) this.trades.away(part * .5, rest); this.asleep = false; if (this.fields) this.fields.away(part * .5); if (this.haul && !this.instant) this.haul.settle(); if (use) use(part); } this.census(); const got = {}; for (const r of RES) if (this.res[r] - was[r] >= 1) got[r] = Math.floor(this.res[r] - was[r]); this.back = Object.keys(got).length ? { mins: Math.round(mins), got } : null; return this.back; }
  /* every absence goes by one rule, whether he closed the game or only looked away: the town works, and its people wear out, burn, drink and dig as they do when he watches. Before, a closed game stood the workshops
     still while everything was used up, and a page left open did the reverse (tools/fort/weeks.mjs, FD-1) */
  absent(from, now = Date.now()) { this.last = Math.min(from, now); const m = Math.min(480, (now - from) / 6e4), b = this.away(now, m > 2 ? (q) => { if (this.deep) this.deep.away(q * .5); if (this.comforts) this.comforts.away(q); if (this.baths) this.baths.away(q); if (this.cellars) this.cellars.away(q * .5); /* he is not there to see it, and they eat half as much, from the granary and from the smoke */ if (this.finery) this.finery.away(q); if (this.hunt) this.hunt.away(q); if (this.hearths) this.hearths.away(q, now); if (this.homes) this.homes.away(q); if (this.kit) this.kit.away(q); /* the Beacon last: it has what the others left */ if (this.wonder) this.wonder.away(q); } : null); if (m > 2) { if (this.fires) this.fires.away(m); if (this.traders) this.traders.tick(now, true); if (this.trio) this.trio.gone(m); if (this.court) this.court.away(m); if (this.graves) { if (this.people) this.people.now = now; this.graves.pass(now); this.graves.fresh = null; } } return b; }
  /* a full granary: what is brought in takes the place of what there is most of, so that there is some of everything. Even: brought down evenly, the fullest bins first */
  even(over) { const L = this.larder; for (let k = 0; over > .01 && k < 400; k++) { const A = Object.keys(L).sort((a, b) => L[b] - L[a]); if (!A.length) return; const top = L[A[0]], same = A.filter((g) => top - L[g] < .01), next = A[same.length] ? L[A[same.length]] : 0, cut = Math.min(over, Math.max(.01, top - next) * same.length); for (const g of same) L[g] = Math.max(0, L[g] - cut / same.length); over -= cut; } }
  swap(kind, n) { if (!(n > .01)) return; this.pantry(); n = Math.min(n, this.res.food); this.even(n); this.larder[kind] = (this.larder[kind] || 0) + n; }
  short(cost, times = 1) { if (this.free || !cost) return null; for (const r of RES) if (cost[r] && this.res[r] < cost[r] * times) return { r, n: Math.ceil(cost[r] * times - this.res[r]) }; return null; }
  /* everything he's still missing for something, in words */
  lack(cost) { if (this.free || !cost) return ""; const L = RES.filter((r) => cost[r] && this.res[r] < cost[r]).map((r) => `${Math.ceil(cost[r] - this.res[r]).toLocaleString("en-US")} more ${r} (you have ${Math.floor(this.res[r]).toLocaleString("en-US")} of ${Math.ceil(cost[r]).toLocaleString("en-US")})`); return L.length ? L.slice(0, -1).join(", ") + (L.length > 1 ? " and " : "") + L[L.length - 1] : ""; }
  /* the market's prices for one lot, for the best market he has */
  prices(r) { const l = this.fair || 0; return l && WORTH[r] ? deal(r, l) : null; }
  /* dir 1 buys a lot, -1 sells one. Returns what stood in the way, or nothing */
  trade(r, dir) {
    const p = this.prices(r);
    if (!p) return "Build a market to trade.";
    // The button quotes one lot. Both sides must fit before either is debited.
    if (dir > 0) {
      if (this.res.gold < p.buy) return `You need ${p.buy - Math.floor(this.res.gold)} more gold.`;
      if (this.res[r] >= this.cap[r]) return `Your ${r} store is full.`;
      if (this.res[r] + p.n > this.cap[r]) return `Make room for ${p.n} ${r} before buying this lot.`;
      this.res.gold -= p.buy;
      this.res[r] += p.n;
    } else {
      if (this.res[r] < p.n) return `You have less than ${p.n} ${r}.`;
      if (this.res.gold >= this.cap.gold) return "Your gold store is full.";
      if (this.res.gold + p.sell > this.cap.gold) return `Make room for ${p.sell} gold before selling this lot.`;
      this.res[r] -= p.n;
      this.res.gold += p.sell;
    }
    this.deeds = (this.deeds || 0) + 1;
    this.say("traded");
    return "";
  }
  /* NEON-FIX-08 (fort162): deterministic wall enclosure around town core, multi-tile footprints, tight wall bbox, and honest raid-damage/mending tracking */
  wallDefense() {
    const T = this.w && this.w.town ? this.w.town() : [];
    const walls = new Set(), intactGates = [], breachedGates = [], allGates = [], cores = [];
    const CORE = new Set(["house", "cottage", "townhouse", "roundhouse", "manor", "keep", "warehouse", "granary", "townhall", "barracks"]);
    const WALL = new Set(["wall", "palisade", "tower", "archer"]);
    const wallTileKeys = new Set();
    let wallCount = 0, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, mendingIn = 0;
    const key = (x, y) => `${x},${y}`;
    const expandBox = (x, y) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; };
    const gateForcedUntil = (b) => {
      if (!this.forced) return 0;
      let until = 0;
      for (const [tx, ty] of tilesOf(b)) {
        const q = this.q(tx, ty);
        if (q >= 0 && this.forced[q] > this.t) until = Math.max(until, this.forced[q]);
      }
      return until;
    };
    for (const b of T) {
      if (this.works && this.works[b.id] && this.works[b.id].k === "up") continue;
      if (b.type === "wall") wallCount++;
      if (WALL.has(b.type)) {
        for (const [tx, ty] of tilesOf(b)) {
          const k = key(tx, ty);
          walls.add(k);
          if (b.type === "wall") wallTileKeys.add(k);
          expandBox(tx, ty);
        }
      } else if (b.type === "gate") {
        allGates.push(b);
        const until = gateForcedUntil(b);
        if (until > this.t) {
          breachedGates.push(b);
          mendingIn = Math.max(mendingIn, Math.ceil(until - this.t));
        } else {
          intactGates.push(b);
        }
        for (const [tx, ty] of tilesOf(b)) expandBox(tx, ty);
      } else if (CORE.has(b.type)) {
        cores.push(b);
      }
    }
    const intactGateSet = new Set();
    for (const g of intactGates) for (const [tx, ty] of tilesOf(g)) intactGateSet.add(key(tx, ty));
    const solid = new Set([...walls, ...intactGateSet]);
    let gateInWall = false;
    for (const g of intactGates) {
      let adj = 0;
      const seen = new Set();
      for (const [gx, gy] of tilesOf(g)) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const nk = key(gx + dx, gy + dy);
          if (walls.has(nk) && !seen.has(nk)) { seen.add(nk); adj++; }
        }
      }
      if (adj >= 2) gateInWall = true;
    }
    const definition = "Continuous wall ring enclosing at least one core building, with a gate seated between two wall tiles.";
    const roads = new Set();
    for (const b of T) if (b.type === "street" || b.type === "plaza") for (const [rx, ry] of tilesOf(b)) roads.add(key(rx, ry));
    let roadThroughGate = false;
    for (const g of intactGates) {
      for (const [gx, gy] of tilesOf(g)) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (roads.has(key(gx + dx, gy + dy))) { roadThroughGate = true; break; }
        }
        if (roadThroughGate) break;
      }
      if (roadThroughGate) break;
    }
    let enclosed = false, functionalGate = false;
    const gapTiles = [];
    const interiorTiles = new Set();
    if (walls.size >= 4 && Number.isFinite(minX)) {
      const x0 = minX - 2, x1 = maxX + 2, y0 = minY - 2, y1 = maxY + 2;
      const W = x1 - x0 + 1, H = y1 - y0 + 1;
      if (W * H <= 120000) {
        const grid = new Uint8Array(W * H); /* 0=unvisited, 1=solid, 2=outside */
        for (const k of solid) {
          const sep = k.indexOf(",");
          const sx = +k.slice(0, sep), sy = +k.slice(sep + 1);
          if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) grid[(sy - y0) * W + (sx - x0)] = 1;
        }
        const qx = new Int32Array(W * H), qy = new Int32Array(W * H);
        let qh = 0, qt = 0;
        grid[0] = 2; qx[qt] = x0; qy[qt] = y0; qt++;
        while (qh < qt) {
          const cx = qx[qh], cy = qy[qh]; qh++;
          const idx0 = (cy - y0) * W + (cx - x0);
          if (cx + 1 <= x1 && grid[idx0 + 1] === 0) { grid[idx0 + 1] = 2; qx[qt] = cx + 1; qy[qt] = cy; qt++; }
          if (cx - 1 >= x0 && grid[idx0 - 1] === 0) { grid[idx0 - 1] = 2; qx[qt] = cx - 1; qy[qt] = cy; qt++; }
          if (cy + 1 <= y1 && grid[idx0 + W] === 0) { grid[idx0 + W] = 2; qx[qt] = cx; qy[qt] = cy + 1; qt++; }
          if (cy - 1 >= y0 && grid[idx0 - W] === 0) { grid[idx0 - W] = 2; qx[qt] = cx; qy[qt] = cy - 1; qt++; }
        }
        const isOutside = (x, y) => {
          if (x < x0 || x > x1 || y < y0 || y > y1) return true;
          return grid[(y - y0) * W + (x - x0)] === 2;
        };
        const isSolid = (x, y) => {
          if (x < x0 || x > x1 || y < y0 || y > y1) return false;
          return grid[(y - y0) * W + (x - x0)] === 1;
        };
        for (let y = y0 + 1; y < y1; y++) {
          for (let x = x0 + 1; x < x1; x++) {
            if (grid[(y - y0) * W + (x - x0)] === 0) interiorTiles.add(key(x, y));
          }
        }
        if (cores.length) {
          enclosed = cores.some((c) => tilesOf(c).some(([cx, cy]) => !isOutside(cx, cy) && !isSolid(cx, cy)));
        } else {
          enclosed = interiorTiles.size > 0;
        }
        if (!enclosed) {
          // A missing block between opposing segments is a better lead than
          // an arbitrary empty tile beside a wall. For an open arc, look along
          // the line of each free end. These are suggestions, never a gap count.
          const candidates = new Map();
          const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
          for (const wk of solid) {
            const [wx, wy] = wk.split(",").map(Number);
            const tip = dirs.filter(([dx,dy]) => solid.has(key(wx+dx,wy+dy))).length <= 1;
            for (const [dx,dy] of dirs) {
              const x=wx+dx, y=wy+dy, k=key(x,y);
              if (x<minX || x>maxX || y<minY || y>maxY || solid.has(k)) continue;
              const opposite=solid.has(key(x+dx,y+dy));
              if (!tip && !opposite) continue;
              const straight=solid.has(key(wx-dx,wy-dy));
              const rank=opposite ? 3 : straight ? 2 : 1;
              if ((candidates.get(k)?.rank || 0)<rank) candidates.set(k,{x,y,rank});
            }
          }
          const ranked = [...candidates.values()].sort((a,b)=>b.rank-a.rank || a.y-b.y || a.x-b.x);
          for (const {x,y} of ranked.slice(0,16)) gapTiles.push([x,y]);
        }
        if (enclosed && gateInWall) {
          for (const g of intactGates) {
            let touchesOut = false, touchesIn = false;
            for (const [gx, gy] of tilesOf(g)) {
              for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const nx = gx + dx, ny = gy + dy;
                if (isSolid(nx, ny)) continue;
                if (isOutside(nx, ny)) touchesOut = true; else touchesIn = true;
              }
            }
            if (touchesOut && touchesIn) { functionalGate = true; break; }
          }
        }
      }
    }
    const roadGuidance = intactGates.length > 0 && !roadThroughGate
      ? "Lay a street through your gate so wagons and townsfolk move smoothly inside."
      : "";
    const feedback = breachedGates.length
      ? `${breachedGates.length === 1 ? "A gate was" : `${breachedGates.length} gates were`} forced by raiders and ${breachedGates.length === 1 ? "is" : "are"} being mended (${mendingIn}s left).`
      : wallCount < 30 && !enclosed ? `Build ${30-wallCount} more wall lengths${enclosed ? "." : " and close the perimeter around your town."}`
      : !enclosed ? `${wallCount} lengths built. Enclose a home or town building.${gapTiles.length ? " Check the highlighted section first." : ""}`
      : !allGates.length ? "Add a gate along the enclosing wall (placing a gate on a wall tile replaces it automatically)."
      : !gateInWall ? "Place the gate inside the wall line (touching walls on both sides), not standing alone."
      : !functionalGate ? "Ensure the gate connects the enclosed interior to the outside."
      : roadGuidance ? `Perimeter enclosed with a functional gate. ${roadGuidance}`
      : "Perimeter enclosed with a functional gate and road access.";
    return { definition, wallCount, wallTiles: wallTileKeys.size, gateCount: allGates.length, intactGates: intactGates.length, breachedGates: breachedGates.length, mendingIn, enclosed, gateInWall, functionalGate, gapTiles, missingSegments: gapTiles.length, roadThroughGate, roadGuidance, interiorTiles, feedback };
  }
  /* Automatic post-raid gate mending: damaged and forced gates mend steadily once raiders are cleared */
  mendGates(dt = 1) {
    if (!this.forced) this.forced = {};
    if (!this.gates) this.gates = {};
    const pace = this.siege ? 0 : (3 + Math.min(4, this.crew || 2)) * dt;
    for (const qStr of Object.keys(this.forced)) {
      const q = +qStr;
      if (!this.siege && this.forced[q] > this.t) this.forced[q] -= dt; /* 2x faster mending once raid ends */
      if (this.forced[q] <= this.t) {
        delete this.forced[q];
        const gx = this.x0 + (q % this.N), gy = this.y0 + ((q / this.N) | 0);
        const gateB = this.w && this.w.get ? this.w.get(gx, gy).find((b) => b.type === "gate") : null;
        if (gateB) this.gates[q] = { hp: GATE * MORE(gateB.level) };
        this.say("gatemended", { x: gx, y: gy });
      }
    }
    if (pace > 0) {
      for (const qStr of Object.keys(this.gates)) {
        const q = +qStr, g = this.gates[q];
        if (!g) continue;
        const gx = this.x0 + (q % this.N), gy = this.y0 + ((q / this.N) | 0);
        const gateB = this.w && this.w.get ? this.w.get(gx, gy).find((b) => b.type === "gate") : null;
        const maxHp = GATE * MORE(gateB && gateB.level);
        if (g.hp < maxHp) g.hp = Math.min(maxHp, g.hp + pace);
      }
    }
  }
  /* NEON-FIX-05: state-aware emergency objective prioritization */
  urgentGoal() {
    const foodRate = (this.rate && Number.isFinite(this.rate.food)) ? this.rate.food : 0;
    const foodMins = foodRate < -0.05 ? (this.res.food / (-foodRate)) : Infinity;
    const foodCollapsing = this.folk > 0 && foodRate < -0.5 && (this.res.food < Math.max(20, (this.eaten || 1) * 15) || foodMins < 45);
    const winterFoodCrunch = this.folk > 0 && (this.chill || 0) >= 0.9 && foodRate < -0.2 && foodMins < 62.5;
    if (this.hungry || foodCollapsing || winterFoodCrunch) {
      return {
        id: "urgent_food", urgent: true, priority: 1,
        say: "Resolve food shortage — sow fields, add pastures, or build a granary",
        reason: this.hungry ? "Townsfolk are starving." : winterFoodCrunch ? "Winter food stores will not last." : "Food stores are collapsing.",
        now: 0, done: false, gift: c(0),
      };
    }
    const needBeds = (this.folk || 0) + (this.army || 0);
    const haveBeds = this.beds || 0;
    if (this.folk > 0 && needBeds > haveBeds) {
      return {
        id: "urgent_housing", urgent: true, priority: 2,
        say: haveBeds === 0 ? "Build shelter — settlers are sleeping in the open" : "Build housing — settlers lack beds",
        reason: `${needBeds - haveBeds} people lack a roof.`,
        now: 0, done: false, gift: c(0),
      };
    }
    if (!this.free && this.folk > 6 && (this.chill || 0) > 0.1 && this.hearths && typeof this.hearths.cold === "function" && this.hearths.cold()) {
      return {
        id: "urgent_fuel", urgent: true, priority: 2.5,
        say: "Cut firewood — homes are cold",
        reason: "No firewood left in winter; warm homes before expanding.",
        now: 0, done: false, gift: c(0),
      };
    }
    if (!this.peace && (this.folk || 0) >= 12 && (this.mine ? this.mine().length : (this.army || 0)) === 0 && (this.siege || (this.raid && this.raid.at - this.t < 300))) {
      return { id: "urgent_defense", urgent: true, priority: 2.6, say: this.has && this.has.barracks ? "Train defenders before the raid arrives" : "Build a barracks and train defenders", reason: "No active garrison while raiders threaten the town.", now: 0, done: false, gift: c(0) };
    }
    /* Joseph, 1 Jan 2027: the founding clothes and blankets cover about twelve people.
       Past that, a shortage prompts the chain that replaces them: sheep on pasture,
       wool to the weaver for cloth, cloth to the tailor for clothes and blankets. */
    if (!this.free && (this.folk || 0) > 12) {
      const home = this.homes && this.homes.totals ? this.homes.totals().have : {};
      const spare = (this.res.clothes || 0) + (home.clothes || 0), blankets = (this.res.cloth || 0) + (home.blankets || 0);
      const dressed = this.comforts ? this.comforts.dressed : this.folk;
      if ((spare < this.folk * .5 || blankets < Math.max(4, this.folk * .34) || dressed < this.folk) && !(this.has && this.has.tailor && this.has.weaver && this.has.pasture)) {
        const step = !(this.has && this.has.pasture) ? "lay pasture for sheep (wool)" : !(this.has && this.has.weaver) ? "build a weaver (wool and hemp into cloth)" : "build a tailor (cloth into clothes and blankets)";
        return { id: "urgent_clothing", urgent: true, priority: 3, say: `Clothes and blankets are running short — ${step}`, reason: `${this.folk} people, ${Math.floor(spare)} spare clothes and ${Math.floor(blankets)} blankets' worth of cloth; winter needs both in every house.`, now: 0, done: false, gift: c(0) };
      }
    }
    if (!this.free && this.any && this.res.wood < 5 && this.res.stone < 5 && this.res.gold < 10 && (this.rate && this.rate.wood || 0) <= .1) {
      return { id: "urgent_economy", urgent: true, priority: 4, say: "Restore basic material production (lumber camp or quarry)", reason: "Timber, stone, and gold are exhausted.", now: 0, done: false, gift: c(0) };
    }
    const arrearsNow = (this.deepEconomy && this.deepEconomy.totals && this.deepEconomy.totals.wagesArrears) || 0;
    if (!this.free && (this.folk || 0) > 0 && !(this.has && (this.has.market || this.has.stall)) && (((this.rate && this.rate.gold) || 0) < -0.05 || arrearsNow > 0)) {
      return {
        id: "urgent_market", urgent: true, priority: 4.5,
        say: "Open a market or stall for gold income",
        reason: arrearsNow > 0 ? `Wages are in arrears (${arrearsNow}g owed) with no market or stall.` : "Gold is draining with no market or stall bringing in coin.",
        now: 0, done: false, gift: c(0),
      };
    }
    return null;
  }
  blockingNeedFor(g) {
    if (!g) return null;
    const mil = ["barracks", "four", "range", "bows", "knights"].includes(g.id);
    if (mil) {
      const foodRate = (this.rate && Number.isFinite(this.rate.food)) ? this.rate.food : 0;
      if (this.folk > 0 && foodRate < -0.25) {
        return {
          id: "urgent_food", urgent: true, priority: 1,
          say: "Stabilize food before raising military — sow fields or add a granary",
          reason: "Food is draining; expanding the garrison now would worsen the shortage.",
          blockedGoal: g.id, nextGoal: g.id, now: 0, done: false, gift: c(0),
        };
      }
      if (g.id === "four" && !(this.has && this.has.barracks)) {
        return { ...this.goalNow(GOALS.find((q) => q.id === "barracks")), blockedGoal: g.id, reason: "A barracks must stand before soldiers can train." };
      }
      if (g.id === "bows" && !(this.has && this.has.range)) {
        return { ...this.goalNow(GOALS.find((q) => q.id === "range")), blockedGoal: g.id, reason: "An archery range must stand before archers can train." };
      }
      if (g.id === "knights" && !(this.has && this.has.stable)) {
        return { id: "urgent_stable", urgent: true, priority: 3, say: "Build a stable before training knights", reason: "Knights require a standing stable.", blockedGoal: g.id, nextGoal: g.id, now: 0, done: false, gift: c(0) };
      }
      if (["four", "bows", "knights"].includes(g.id) && !this.free && this.folk > 0 && (this.spare || 0) < 1 && ((this.folk || 0) + (this.army || 0)) >= (this.beds || 0)) {
        return {
          id: "urgent_housing", urgent: true, priority: 2,
          say: "Build housing — no spare townsfolk left to train",
          reason: "Every bed is occupied; add homes before recruiting soldiers.",
          blockedGoal: g.id, nextGoal: g.id, now: 0, done: false, gift: c(0),
        };
      }
    }
    return null;
  }
  goal() {
    if (this.opening?.journey && !this.opening.established) {
      if (this.opening.phase !== "camp_complete") return null;
      // Keep the existing goal/reward indices stable in saved towns.
      if (!this.has.lumber) return this.goalNow(GOALS[0]);
      if (!this.has.sawmill && this.next <= 1) return this.goalNow({
        id: "saw", say: "Build a sawmill", ok: h => h.sawmill, gift: c(0)
      });
      /* Joseph, 1 Jan 2027: the temporary stockpile is emptied into its proper
         places — lumber camp, sawmill, three homes, granary, warehouse and
         quarry — in whatever order he builds them, until nothing lies on the
         ground. The stacks deplete piece by piece as goods are spent/carried
         (camp-stock.js) and are carried into the first store (camp-moving.js);
         this goal counts the six destinations so completion is visible. */
      if ((this.has.quarry || 0) < 16) return this.goalNow(GOALS[1]); /* fort238: quarry before homes, stone is spent to zero by sawmill */
      const dest = (h) => (h.lumber ? 1 : 0) + (h.sawmill ? 1 : 0) + (((h.house || 0) + (h.cottage || 0) + (h.townhouse || 0) + (h.roundhouse || 0) + (h.manor || 0)) >= 3 ? 1 : 0) + (h.granary ? 1 : 0) + (h.warehouse ? 1 : 0) + ((h.quarry || 0) >= 16 ? 1 : 0);
      if (dest(this.has) < 6) return this.goalNow({ id: "stockpile", say: "Empty the temporary stockpile into its proper places — lumber camp, sawmill, three homes, granary, warehouse, quarry — nothing left on the ground", n: 6, count: dest, gift: c(0) });
      if (!this.opening.journey.stockpileDone) { this.opening.journey.stockpileDone = 1; this.say("goal", { L: [{ id: "stockpile", say: "The temporary stockpile is empty — everything is in its proper place", now: 6, n: 6, done: true }] }); }
    }
    const late = (this.later || []).map((id) => GOALS.find((q) => q.id === id)).find((q) => q && !q.wait(this)), g = late || GOALS[this.next || 0];
    const urg = this.urgentGoal();
    if (urg) {
      const covered = g && ((urg.id === "urgent_food" && (g.id === "fields" || g.id === "granary")) || (urg.id === "urgent_housing" && g.id === "homes") || (urg.id === "urgent_fuel" && g.id === "wood") || (urg.id === "urgent_defense" && ["barracks", "four", "bows", "knights", "win"].includes(g.id)) || (urg.id === "urgent_economy" && (g.id === "wood" || g.id === "stone")) || (urg.id === "urgent_market" && g.id === "market"));
      if (!covered) return { ...urg, nextGoal: g ? g.id : null };
    }
    const blocked = this.blockingNeedFor(g);
    if (blocked) return blocked;
    return g ? this.goalNow(g) : null;
  }
  goalNow(g) {
    if (g.id === "wall" || g.id === "gate") {
      const d = this.wallDefense();
      const gate = g.id === "gate", now = gate ? 0 : g.count(this.has,this);
      const done = gate ? d.functionalGate : now >= g.n && d.enclosed;
      if (done) return { ...g, now, done };
      const waiting = d.breachedGates > 0;
      const close = !d.enclosed && (gate || now >= g.n);
      const gapNote = d.gapTiles && d.gapTiles.length ? ` (${d.gapTiles.length} gap${d.gapTiles.length === 1 ? "" : "s"} — tap Next to jump to opening)` : " (connect wall ends into a closed ring)";
      const extra = waiting ? { say: "Gate under repair", n: undefined, mending: true }
        : close ? { say: `Close the perimeter · ${d.wallCount} walls built${gapNote}`, n: undefined, closeWall: true,
                    wallTarget: d.gapTiles[0] }
        : {};
      return { ...g, now, done, hint:d.feedback, ...extra };
    }
    if (g.id === "fields") {
      const n = Math.min(g.n, g.count(this.has, this));
      let laying = 0;
      for (const w of Object.values(this.works || {})) {
        if (w && w.tiles && w.b && ["farm", "orchard", "pasture"].includes(w.b.type)) laying += w.tiles.length;
      }
      const say = laying > 0 && n < g.n ? `Sow eight fields (${n}/${g.n} built, ${laying} laying)` : g.say;
      return { ...g, say, now: n, laying, done: n >= g.n };
    }
    const n = g.count ? Math.min(g.n, g.count(this.has, this)) : 0;
    return { ...g, now:n, done:g.count ? n >= g.n : !!g.ok(this.has, this) };
  }
  goals() { let g; const L = [], pay = (q) => { if (q.gift) { storeGoods(this, q.gift, { mode: "strict" }); if (this.originLedger) { for (const [rk, rv] of Object.entries(q.gift)) if (rv > 0) this.originLedger.recordCreation({ commodity: rk === "wood" ? "logs" : rk, qty: rv, originType: "offmap_arrival", originRef: { eventId: "goal_" + q.id, arrivalKind: q.arrivalKind || "envoy_wagon" }, location: { kind: "warehouse", id: "main" }, tick: Math.floor(this.t || 0) }); } this.say("arrival", { goalId: q.id, kind: q.arrivalKind || "envoy_wagon", goods: q.gift }); } L.push(q); }; for (const id of new Set(this.later || [])) { const q = GOALS.find((v) => v.id === id), n = q && this.goalNow(q); if (!q || n.done) { this.later = this.later.filter((v) => v !== id); if (q) pay(n); } }
    while ((g = GOALS[this.next || 0]) && ((g = this.goalNow(g)).done || g.wait && g.wait(this))) { this.next = (this.next || 0) + 1; if (g.done) pay(g); else (this.later = this.later || []).push(g.id); } if (L.length) this.say("goal", { L }); return L; }
  /* what is paid leaves the stores as it lies there: beams for beams, planks for planks. When there aren't enough of one kind, another kind stands in for it and is hewn on the spot, which takes longer.
     spent: the goods that went out, for the carriers */
  pay(cost, times = 1, type, goods) { this.spent = null; if (this.free || !cost) return true; { const s = this.short(cost, times); if (s) { if (this.wonder) this.wonder.yield(s.r); return false; } } const all = {}; for (const r in cost) all[r] = cost[r] * times; this.spent = this.draw(goods || goodsOf(all, type)); return true; }
  // Preview uses a copy so the confirmation can name the same timbers as the paid bill.
  preview(goods) { return this.draw(goods, {...this.res}); }
  draw(goods, p = this.res) { const out = {}; let miss = 0; for (const g in goods) { const n = goods[g]; if (!WOOD.includes(g)) { p[g] -= n; out[g] = n; continue; } const k = Math.min(n, p[g]); p[g] -= k; if (k > 0) out[g] = (out[g] || 0) + k; miss += n - k; } for (const w of WOOD) { if (miss <= 0) break; const k = Math.min(miss, p[w]); p[w] -= k; if (k > 0) out[w] = (out[w] || 0) + k; miss -= k; } return out; }
  /* what can be picked out of the remains (Joseph, 23 Dec: "you don't get all the resources back. It's kind of like scavenging"). Dressed stone lasts, timber splits, and what was paid in gold and food is gone */
  salvage(cost) { const o = {}; for (const r in cost) { const n = Math.floor(cost[r] * (SCRAP[r] || 0)); if (n) o[r] = n; } return o; }
  /* Joseph, 1 Jan 2027: new settlers come from off the map by boat or caravan and
     unload supplies that help progression (villagers.js came()). The goods enter
     the stores through the same binding-capacity path as goal gifts, origin-logged
     as an off-map arrival; the arrival event is what a future walk-in/unloading
     animation hangs off. Returns what was actually accepted. */
  /* Joseph: a settler cow can be slaughtered for meat when food is desperate; milk/food while she lives (census), meat once. */
  slaughterCow() { if (!(this.livestock > 0)) return 0; this.livestock--; const meat = getProvisional("settlement.arrival").cowMeat || 24; storeGoods(this, { meat }, { mode: "keep" }); this.say("cow", { meat }); if (this.census) this.census(); return meat; }
  settlerArrival(goods, meta = {}) { const mode = meta.mode === "boat" ? "boat" : "caravan", { accepted } = storeGoods(this, goods, { mode: "strict" }); if (this.originLedger) for (const [g, q] of Object.entries(accepted)) if (q > 0) this.originLedger.recordCreation({ commodity: g, qty: q, originType: "offmap_arrival", originRef: { eventId: "settler_" + Math.floor(this.t || 0) + "_" + mode, arrivalKind: "settler_" + mode }, location: { kind: "warehouse", id: "main" }, tick: Math.floor(this.t || 0) }); this.say("arrival", { kind: "settler_" + mode, mode, goods: accepted, people: meta.people || 0, adults: meta.adults || 0 }); return accepted; }
  refund(cost, part = .5) { if (this.free || !cost) return; const o = {}; for (const r in cost) { const n = Math.floor(cost[r] * part); if (n > 0) o[r] = n; } storeGoods(this, o, { mode: "keep" }); }
  audit() { return inventoryAudit(this); }
  storage() { return allocateStorage(this); }
  storageCapStatus() {
    const out = [];
    for (const r of RES) {
      const cap = Math.round(this.cap?.[r] || 0);
      const val = Math.round(this.res?.[r] || 0);
      const st = this.capStatus?.[r];
      const full = cap > 0 && val >= cap;
      const halted = Boolean(st?.halted || (full && (this.rate?.[r] || 0) > 0));
      if (full || halted) {
        const buildingHint = r === "food" ? "Granary" : "Warehouse";
        out.push({
          resource: r,
          value: val,
          cap,
          full,
          halted,
          overflow: st?.overflow || 0,
          notice: `${r[0].toUpperCase() + r.slice(1)} full (${val}/${cap}) — production halted; build a ${buildingHint}.`,
        });
      }
    }
    return out;
  }
  /* what he already spent to raise a piece to its level */
  worth(b) { const o = {}; for (let l = 1; l <= (b.level || 1); l++) { const k = costOf(b.type, l); if (k) for (const r in k) o[r] = (o[r] || 0) + k[r]; } const s = bulk(b); if (s !== 1) for (const r in o) o[r] = Math.round(o[r] * dear(s)); return o; }
  /* what it takes to get from what stands there to what he wants; nothing for what gets smaller */
  toward(b, was) { const n = this.worth(b), o = was && was.type === b.type ? this.worth(was) : {}, c = {}; for (const r in n) if (n[r] > (o[r] || 0)) c[r] = n[r] - (o[r] || 0); return c; }

  /* ---- the ground people walk ---- 0 open, 1 blocked, 2 stairs up a wall, 3 a wall's walk, 4 a gate */
  q(x, y) { const i = Math.floor(x) - this.x0, j = Math.floor(y) - this.y0; return i < 1 || j < 1 || i >= this.N - 1 || j >= this.N - 1 ? -1 : j * this.N + i; }
  look(x, y) { if (this.lair && this.lair.wall && this.lair.wall.has(Math.floor(x) + "," + Math.floor(y))) return 1; /* the raiders' wall */ const n = this.w.name(x, y); if (n) { if (n === "wall" || n === "tower") return 3; if (n === "gate") return 4; if (n === "stairs") return 2; const T = TYPES[n]; if (isWater(n)) return n === "bridge" ? 0 : 1; if (isSurface(n) || T.flora || ["lantern", "torch", "banner", "reeds", "haystack", "beehive", "campfire"].includes(n)) return 0; return 1; } return this.w.wet(x, y) || this.w.steep(x, y) || this.campHeld && this.campHeld.has(Math.floor(x) + "," + Math.floor(y)) ? 1 : 0; }
  map() { if (this.nav) return this.nav; const N = this.N, A = this.nav = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) A[j * N + i] = this.look(this.x0 + i, this.y0 + j); return A; }
  /* his town changed: read those tiles again, and count again */
  changed(list) { this.ver = (this.ver || 0) + 1; if (this.nav) for (const b of list) for (const [x, y] of tilesOf(b)) { const q = this.q(x, y); if (q >= 0) this.nav[q] = this.look(x, y); } this.census(); for (const m of this.men) if (m.path && !m.up) m.stale = 1; }
  open(q, side) { const k = this.map()[q]; return k === 0 || k === 2 || k === 4; } /* raiders plan a way through a gate too, and are stopped at it (gateway) */
  /* a way over two floors: the ground, and the walks along the tops of walls. A node is a tile, plus N*N when it is up there */
  route(sx, sy, tx, ty, side, up0, up1) {
    const N = this.N, NN = N * N, A = this.map(), a = this.q(sx, sy), z = this.q(tx, ty); if (a < 0 || z < 0) return null; const S = a + (up0 ? NN : 0), wall = A[z] === 3 || A[z] === 4 && up1, E = z + (up1 && wall ? NN : 0); if (!(up1 && wall) && !this.open(z, side)) return null; if (S === E) return [[tx, ty, up1 && wall ? 1 : 0]];
    const run = ++this.run, g = this.g, F = this.from, M = this.mark, heap = [], hf = [], ex = z % N, ey = (z / N) | 0; const push = (f, n) => { let i = heap.length; heap.push(n); hf.push(f); while (i) { const k = (i - 1) >> 1; if (hf[k] <= f) break; heap[i] = heap[k]; hf[i] = hf[k]; i = k; } heap[i] = n; hf[i] = f; }, pop = () => { const t = heap[0], n = heap.pop(), f = hf.pop(), L = heap.length; if (L) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= L) break; if (k + 1 < L && hf[k + 1] < hf[k]) k++; if (hf[k] >= f) break; heap[i] = heap[k]; hf[i] = hf[k]; i = k; } heap[i] = n; hf[i] = f; } return t; };
    const H = (n) => { const q = n % NN, dx = Math.abs(q % N - ex), dy = Math.abs((q / N | 0) - ey); return Math.max(dx, dy) + .414 * Math.min(dx, dy); }; g[S] = 0; M[S] = run; F[S] = -1; push(H(S), S); let near = S, nd = H(S), spent = 0, hit = -1; const closed = this.shut || (this.shut = new Uint32Array(NN * 2));
    while (heap.length && spent < 70000) { const n = pop(); if (closed[n] === run) continue; closed[n] = run; spent++; if (n === E) { hit = n; break; } const hi = n >= NN, q = hi ? n - NN : n, x = q % N, y = q / N | 0, d0 = H(n); if (d0 < nd && hi === (E >= NN)) { nd = d0; near = n; }
      for (let i = 0; i < 8; i++) { const [dx, dy] = D8[i], X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= N - 1 || Y >= N - 1) continue; const k = Y * N + X, t = A[k]; let m = -1, e = i > 3 ? 1.414 : 1;
        if (hi) { if (t === 3 || t === 4) { if (!this.level(q, k)) continue; m = k + NN; } else if (t === 2 && i < 4) { m = k; e = 1.8; } else if (!side && i < 4 && t === 0 && this.foot(q) === k) { m = k; e = 2.6; } else continue; }
        else { if (this.open(k, side)) { if (i > 3 && (!this.open(y * N + X, side) || !this.open(Y * N + x, side))) continue; m = k; if (t === 0 && !side) { const nm = this.road && this.road[k]; if (nm) e *= .8; } } else if ((t === 3) && i < 4 && (A[q] === 2 || !side && this.foot(k) === q)) { m = k + NN; e = A[q] === 2 ? 1.8 : 2.6; } else continue; }
        const ng = g[n] + e; if (M[m] !== run || ng < g[m]) { M[m] = run; g[m] = ng; F[m] = n; push(ng + H(m), m); } } }
    this.routeCost = (this.routeCost || 0) + spent; if (hit < 0) { if (up1 && wall || near === S) return null; hit = near; } const P = []; for (let n = hit; n >= 0; n = F[n]) { const hi = n >= NN, q = hi ? n - NN : n; P.push([this.x0 + q % N + .5, this.y0 + (q / N | 0) + .5, hi ? 1 : 0]); } P.reverse(); if (hit === E) P[P.length - 1] = [tx, ty, P[P.length - 1][2]];
    /* walk straight where nothing is in the way */ const o = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 24); while (j > i + 1 && !this.clear(P[i], P[j], side, P, i, j)) j--; o.push(P[j]); i = j; } o.shift(); return o;
  }
  /* two stretches of wall walk are one floor when they are near the same height, or a stair stands between them */
  level(a, b) { const N = this.N, xa = this.x0 + a % N, ya = this.y0 + (a / N | 0), xb = this.x0 + b % N, yb = this.y0 + (b / N | 0), A = this.w.stack(xa, ya) || 1, B = this.w.stack(xb, yb) || 1, tower = this.w.name(xa, ya) !== "wall" || this.w.name(xb, yb) !== "wall"; return Math.abs(A - B) < 1 || tower || this.w.steps(xa, ya) || this.w.steps(xb, yb); }
  clear(a, b, side, P, i, j) { for (let k = i; k <= j; k++) if (P[k][2] !== a[2]) return false; if (a[2]) { for (let k = i; k <= j; k++) { const t = (b[0] - a[0]) * (P[k][1] - a[1]) - (b[1] - a[1]) * (P[k][0] - a[0]); if (Math.abs(t) > .3 * hyp(b[0] - a[0], b[1] - a[1])) return false; } return true; } const L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L * 3), ux = -(b[1] - a[1]) / (L || 1) * .22, uy = (b[0] - a[0]) / (L || 1) * .22; for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; for (const s of [-1, 1]) { const q = this.q(x + ux * s, y + uy * s); if (q < 0 || !this.open(q, side)) return false; } } return true; }
  /* how high someone stands */
  /* inside a tower (Joseph, 23 Dec 2026): he goes in at the door of the wall he comes along, or at the foot, and out at another, and is not seen in between. Only when the tower itself is where he is going
     does he come out on its roof. Says at what height he is, or null when he is in the open */
  within(m) { if (!m.up || !m.path || m.pi >= m.path.length) return null; const X = Math.floor(m.x), Y = Math.floor(m.y); if (this.w.name(X, Y) !== "tower") return null; const e = m.path[m.path.length - 1], dx = m.x - X - .5, dy = m.y - Y - .5; if (e[2] && Math.floor(e[0]) === X && Math.floor(e[1]) === Y && hyp(dx, dy) < .16) return null; const o = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), nx = X + Math.round(Math.cos(o * Math.PI / 4)), ny = Y + Math.round(Math.sin(o * Math.PI / 4)), n = this.w.name(nx, ny); return n === "wall" ? this.w.top(nx, ny) : n === "gate" || n === "tower" ? this.w.top(X, Y) - .5 : this.w.h(nx + .5, ny + .5); }
  /* the tile the door at a tower's foot opens on, for his own people */
  foot(k) { if (!this.w.foot) return -1; if (this.feetOf !== (this.ver || 0)) { this.feetOf = this.ver || 0; this.feet = new Map(); } let f = this.feet.get(k); if (f === undefined) { const x = this.x0 + k % this.N, y = this.y0 + (k / this.N | 0), t = this.w.name(x, y) === "tower" ? this.w.foot(x, y) : null; f = t ? this.q(t[0], t[1]) : -1; this.feet.set(k, f); } return f; }
  high(m) { const w = this.within(m); if (w !== null) return w; if (m.lift && m.lair && m.st === "stand" && !m.path && hyp(m.x - m.hx, m.y - m.hy) < .35) return this.w.h(m.x, m.y) + m.lift; /* up on the raiders' lookout */ const q = this.q(m.x, m.y); if (q < 0) return this.w.h(m.x, m.y); const k = this.map()[q]; if (k === 1) { m.up = 0; return this.w.h(m.x, m.y); } /* never place spearmen/soldiers on building roofs */ if (m.up && (k === 3 || k === 4)) { const u = U[m.u]; if (u && !u.shot && !u.lord && this.w.name(Math.floor(m.x), Math.floor(m.y)) !== "wall") { m.up = 0; return this.w.h(m.x, m.y); } return this.w.top(Math.floor(m.x), Math.floor(m.y)); } if (k === 2) return this.w.climb(m.x, m.y); return this.w.h(m.x, m.y); }

  /* ---- people ---- */
  man(u, side, x, y) { const k = U[u], m = { id: this.id++, u, side, x, y, yaw: this.rnd() * 6.28, hp: k.hp, max: k.hp, st: "stand", ph: this.rnd() * 6, sd: this.rnd(), v: k.v * (.95 + .1 * this.rnd()), path: null, pi: 0, cd: this.rnd(), aim: 0, up: 0, band: 0, px: x, py: y }; this.men.push(m); return m; }
  by(id) { if (!this.idx || this.idxn !== this.men.length || this.idxi !== this.id) { this.idx = new Map(this.men.map((m) => [m.id, m])); this.idxn = this.men.length; this.idxi = this.id; } return this.idx.get(id); }
  /* is there wood enough within a walk of the sty for pigs to find acorns in */
  acorns(y) { const W = this.fellers && this.fellers.W; if (!W) return false; if (y.oak && this.t - y.oak[1] < 60) return y.oak[0]; let n = 0; const L = W.near ? W.near(y.x, y.y, 12) : []; n = Array.isArray(L) ? L.length : +L || 0; y.oak = [n >= 6, this.t]; return y.oak[0]; }
  unit(m) { return U[m.u]; }
  mine() { return this.men.filter((m) => !m.side && m.hp > 0 && !U[m.u].own); }
  /* ---- training ---- */
  canTrain(b, u) { const k = U[u]; if (!k || k.at !== b.type) return "Not here."; if (this.works[b.id]) return "The builders haven't finished it."; if ((b.level || 1) < (k.lv || 1)) return `Upgrade to level ${rank(b.type, k.lv)[0]}.`; if (k.needs && !this.has[k.needs]) return `Build a ${k.needs} first.`; const L = this.queue[b.id] || []; if (L.length >= 8) return "Eight at a time."; if (!this.free && this.folk < 1) return "Everyone has work. Build more homes first."; const s = this.short(k.cost); return s ? `${s.n} more ${s.r} needed.` : ""; }
  train(b, u) { const why = this.canTrain(b, u); if (why) return why; this.deeds = (this.deeds || 0) + 1; this.pay(U[u].cost); (this.queue[b.id] = this.queue[b.id] || []).push({ u, left: U[u].time / ((1 + .25 * ((b.level || 1) - 1)) * quick(bulk(b))) }); this.census(); return ""; }
  untrain(b) { const L = this.queue[b.id]; if (!L || !L.length) return; const q = L.pop(); this.refund(U[q.u].cost, 1); if (!L.length) delete this.queue[b.id]; this.census(); }
  drill(dt) { for (const id in this.queue) { const L = this.queue[id], b = this.blocks().get(id); if (!b) { for (const q of L) this.refund(U[q.u].cost, 1); delete this.queue[id]; this.census(); continue; } L[0].left -= dt; if (L[0].left > 0) continue; const q = L.shift(); if (!L.length) delete this.queue[id]; const [x, y] = this.door(b), m = this.man(q.u, 0, x, y); m.yaw = this.face(b); this.say("trained", { m, b }); const f = this.flag && this.flag[id]; if (f) this.go(m, f[0], f[1]); else { const edge = this.perimeter(m); if (edge) { m.beat = edge; m.leg = 1; m.rest = 0; this.go(m, edge[1][0], edge[1][1]); } else { const spot = this.beside(x, y, m); if (spot) this.go(m, spot[0], spot[1]); } } this.census(); } }
  blocks() { const T = this.w.town(); if (this.bt !== T) { this.bt = T; this.bm = new Map(T.map((b) => [b.id, b])); } return this.bm; }
  face(b) { const f = b.foot ? b.foot[4] : b.rotation || 0; return f * Math.PI / 2; }
  door(b) { if (b.foot && b.foot[5]) return stepOf(b); const f = b.foot || [0, 0, 1, 1, b.rotation || 0], x0 = b.x - f[0], y0 = b.y - f[1], cx = x0 + f[2] / 2, cy = y0 + f[3] / 2; for (let k = 0; k < 4; k++) { const r = (f[4] + k) % 4, x = r === 1 ? x0 + f[2] + .5 : r === 3 ? x0 - .5 : cx, y = r === 0 ? y0 + f[3] + .5 : r === 2 ? y0 - .5 : cy, q = this.q(x, y); if (q >= 0 && this.open(q, 0)) return [x, y]; } return [cx, y0 + f[3] + .5]; }
  beside(x, y, m) { for (let i = 0; i < 60; i++) { const a = i * 2.4, d = .5 + Math.sqrt(i) * .34, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, q = this.q(X, Y); if (q < 0 || this.map()[q] !== 0) continue; if (!this.men.some((o) => o !== m && o.hp > 0 && hyp((o.path ? o.gx : o.x) - X, (o.path ? o.gy : o.y) - Y) < .3)) return [X, Y]; } return null; }
  /* ---- orders ---- */
  go(m, x, y, up = 0, then = null) { m.gx = x; m.gy = y; m.gu = up; m.then = then; m.path = null; m.stale = 0; if (!m.asked) { m.asked = 1; this.waiting.push(m); } m.st = "move"; }
  // The routing budget is independent of the materials paid for a site.
  serve() { this.routeCost = 0; while (this.waiting.length && this.routeCost < 24000) { const m = this.waiting.shift(); m.asked = 0; if (m.hp <= 0) continue; m.path = this.route(m.x, m.y, m.gx, m.gy, m.side, m.up, m.gu); m.pi = 0; if (!m.path) { m.st = "stand"; m.px = m.x; m.py = m.y; if (!m.side) this.say("noway", { m }); } } }
  /* places in rows for a group: horses to the sides, blades in front, bows behind, facing the way they go */
  /* where each of them stands. form: block, line, wedge or ring, facing dir (radians, x to y); along: a line he drew, [[x, y], [x, y]]. Blades in front, bows behind or inside. Nobody crosses the whole group to get to his place: in each row they keep their order from left to right. */
  ranks(ms, x, y, dir, form = "block", along = null) {
    const n = ms.length; let cx = 0, cy = 0; for (const m of ms) { cx += m.x / n; cy += m.y / n; } let a = dir ?? Math.atan2(y - cy, x - cx), span = 0; if (along) { const [p, q] = along, L = hyp(q[0] - p[0], q[1] - p[1]) || .01; x = (p[0] + q[0]) / 2; y = (p[1] + q[1]) / 2; span = L; a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2; if (Math.cos(a) * (x - cx) + Math.sin(a) * (y - cy) < -.3) a += Math.PI; } this.facing = a; if (n === 1) return [[x, y]];
    const fx = Math.cos(a), fy = Math.sin(a), gap = ms.some((m) => U[m.u].horse) ? .5 : .34, rank = (m) => U[m.u].art ? 3 : U[m.u].shot ? 2 : U[m.u].horse ? 1 : 0, /* the healers behind everyone */ L = ms.map((m, i) => i).sort((p, q) => rank(ms[p]) - rank(ms[q])), rows = []; /* rows: [how far back, [places along the row]] */
    const even = (k, w) => Array.from({ length: k }, (_, i) => (i - (k - 1) / 2) * w); if (along) { const wide = clamp(Math.floor(span / gap) + 1, 2, n), front = Math.min(wide, n); for (let k = 0, r = 0; k < n; k += front, r++) { const m = Math.min(front, n - k); rows.push([r * gap, even(m, m > 1 ? r ? Math.min(span / (front - 1), gap * 2.2) : span / (m - 1) : 0)]); } } else if (form === "line") { const bows = ms.filter((m) => rank(m) >= 2).length, first = n - bows; let r = 0; for (const c of first ? [first, bows] : [bows]) for (let k = 0; k < c; k += 14) rows.push([gap * r++, even(Math.min(14, c - k), gap)]); } else if (form === "wedge") { for (let k = 0, r = 0; k < n; r++) { const m = Math.min(2 * r + 1, n - k); rows.push([r * gap, even(m, gap * .95)]); k += m; } } else if (form !== "ring") { const wide = Math.max(2, Math.ceil(Math.sqrt(n * 2))); for (let k = 0, r = 0; k < n; k += wide, r++) rows.push([r * gap, even(Math.min(wide, n - k), gap)]); }
    const P = []; if (form === "ring" && !along) { const inn = ms.filter((m) => rank(m) >= 2).length, out = n - inn; const put = (m, R) => { for (let i = 0; i < m; i++) { const t = a + i / m * 6.28319; P.push([x + Math.cos(t) * R, y + Math.sin(t) * R, t]); } }; const R = Math.max(.55, out * gap / 6.28319); if (out && inn) { put(out, Math.max(R, inn * .3 / 6.28319 + .4)); put(inn, inn === 1 ? 0 : Math.max(.2, inn * .3 / 6.28319)); } else put(n, Math.max(.4, n * gap / 6.28319)); } else for (const [back, cols] of rows) for (const c of cols) P.push([x - fx * back - fy * c, y - fy * back + fx * c, a]);
    const res = new Array(n); let k = 0; const groups = form === "ring" && !along ? [n] : rows.map((r) => r[1].length); for (const m of groups) { const who = L.slice(k, k + m); if (form !== "ring" || along) who.sort((p, q) => (-fy * (ms[p].x - cx) + fx * (ms[p].y - cy)) - (-fy * (ms[q].x - cx) + fx * (ms[q].y - cy))); who.forEach((i, e) => { let [X, Y, t] = P[k + e]; const q = this.q(X, Y); if (q < 0 || !this.open(q, 0)) { const b = this.beside(x, y, ms[i]); if (b) [X, Y] = b; else { X = x; Y = y; } } res[i] = [X, Y, t]; }); k += m; } return res;
  }
  /* ids of his soldiers; o: {x, y} a place, {foe} someone to fight, {wall: [x, y]} a stretch of wall to man */
  order(ids, o) {
    const ms = ids.map((i) => this.by(i)).filter((m) => m && !m.side && m.hp > 0 && !m.asks && !m.goes); if (!ms.length) return 0; for (const m of ms) { m.beat = null; m.keen = null; if (U[m.u].lord && this.hero) this.hero.sent(); else if (U[m.u].hero && this.trio && this.trio.of(m.u)) this.trio.of(m.u).sent(); if (this.ward) this.ward.free(m); if (this.arts) this.arts.free(m); } if (o.beat) return this.patrol(ms, o); if (o.foe) { const e = this.by(o.foe); for (const m of ms) { if (U[m.u].art) { /* she comes along, and stops short of him */ const d = e ? hyp(e.x - m.x, e.y - m.y) : 0; if (d > 3.4) this.go(m, e.x + (m.x - e.x) * 2.8 / d, e.y + (m.y - e.y) * 2.8 / d); continue; } m.aim = o.foe; m.st = "hunt"; m.set = 1; } return ms.length; }
    if (o.wall) { const T = this.posts(o.wall[0], o.wall[1], ms.length); let n = 0; for (const [i, m] of ms.entries()) { const t = T[i % T.length], k = Math.floor(i / T.length); m.aim = 0; m.set = 0; this.go(m, t[0] + .5 + (k % 2 ? .22 : k ? -.22 : 0), t[1] + .5 + (k > 2 ? .22 : 0), 1); n++; } return n; }
    const P = this.ranks(ms, o.x, o.y, o.dir, o.form, o.along); /* on an attack nobody gets there before the others */ const pace = Math.min(...ms.map((m) => m.v)) * 1.04; ms.forEach((m, i) => { m.aim = 0; m.set = 0; this.go(m, P[i][0], P[i][1]); /* an attack: they fight whoever they meet on the way, and then go on */ if (o.keen) { m.pace = pace; m.keen = [P[i][0], P[i][1]]; } const t = P[i][2]; m.face = t === undefined ? undefined : Math.atan2(Math.cos(t), Math.sin(t)); }); this.spots = P; return ms.length;
  }
  /* there and back again, until he tells them otherwise: from where they stand to the place he tapped, in their formation. They break off for a raider and then take it up again */
  patrol(ms, o) {
    const n = ms.length, cx = ms.reduce((a, m) => a + m.x / n, 0), cy = ms.reduce((a, m) => a + m.y / n, 0), [x, y] = o.beat, dir = Math.atan2(y - cy, x - cx), A = this.ranks(ms, cx, cy, dir, o.form), B = this.ranks(ms, x, y, dir, o.form), clear = (p, m) => { const q = this.q(p[0], p[1]); return q >= 0 && this.open(q, 0) ? [p[0], p[1]] : this.beside(p[0], p[1], m); };
    let k = 0; ms.forEach((m, i) => { const a = clear(A[i], m), z = clear(B[i], m); if (!a || !z) return; m.aim = 0; m.set = 0; m.beat = [a, z]; m.leg = 1; m.rest = 0; m.face = undefined; this.go(m, z[0], z[1]); k++; }); this.spots = B; return k;
  }
  /* default perimeter patrol around the town's outer edge for newly trained or unpatrolled soldiers */
  perimeter(m) {
    const C = this.centre(); if (!C) return null;
    let far = 4; for (const b of this.w.town()) far = Math.max(far, hyp(b.x - C[0], b.y - C[1]));
    const r = Math.min(far + 2.5, 48), base = Math.atan2(m.y - C[1], m.x - C[0]);
    const pick = (ang) => { for (const dr of [0, -2, 2, -4, 4]) { const R = Math.max(2, r + dr), x = C[0] + Math.cos(ang) * R, y = C[1] + Math.sin(ang) * R, q = this.q(x, y); if (q >= 0 && this.open(q, 0)) return [x, y]; const b = this.beside(x, y, m); if (b) return b; } return null; };
    const a = pick(base), b = pick(base + Math.PI * .75) || pick(base - Math.PI * .75) || pick(base + Math.PI);
    return a && b && hyp(a[0] - b[0], a[1] - b[1]) >= 2 ? [a, b] : null;
  }
  patrolEdge(ids) {
    const ms = ids.map((i) => this.by(i)).filter((m) => m && !m.side && m.hp > 0 && !U[m.u].own && !m.asks && !m.goes);
    let k = 0; for (const m of ms) { const edge = this.perimeter(m); if (!edge) continue; m.aim = 0; m.set = 0; m.keen = null; m.beat = edge; m.leg = 1; m.rest = 0; m.face = undefined; this.go(m, edge[1][0], edge[1][1]); k++; }
    return k;
  }
  /* the nearest places to stand along a wall, one for each soldier */
  posts(x, y, n) { const N = this.N, A = this.map(), s = this.q(x, y), o = [], seen = new Set([s]), Q = [s]; while (Q.length && o.length < Math.max(n, 1)) { const q = Q.shift(), X = this.x0 + q % N, Y = this.y0 + (q / N | 0); o.push([X, Y]); for (const [dx, dy] of D8) { const k = q + dy * N + dx; if (!seen.has(k) && (A[k] === 3 || A[k] === 4) && this.level(q, k)) { seen.add(k); Q.push(k); } } } return o; }
  stop(ids) { for (const i of ids) { const m = this.by(i); if (m) { m.path = null; m.aim = 0; m.beat = null; m.keen = null; m.st = "stand"; m.px = m.x; m.py = m.y; } } }
  dismiss(ids) { this.deeds = (this.deeds || 0) + 1; const req = new Set(ids), S = new Set(); for (const m of this.men) if (req.has(m.id) && !m.side && m.hp > 0 && !U[m.u]?.own) { S.add(m.id); this.refund(U[m.u].cost, .25); } if (this.people && S.size) { if (this.people.freed) { for (const id of S) this.people.freed.add(id); } else this.people.freed = new Set(S); } this.men = this.men.filter((m) => !(S.has(m.id) && !m.side)); this.census(); }

  /* ---- fighting ---- */
  foeOf(m, r, raidOnly = false) { let best = null, bd = r * r; const calm = this.pact && this.pact.still(); if (calm && m.lair) return null; for (const o of this.men) { if (o.side === m.side || o.hp <= 0 || o.inn || o.abroad || o.spent > 0 || m.spent > 0 || calm && o.lair || raidOnly && (!o.raid || o.lair)) continue; const dx = o.x - m.x, dy = o.y - m.y, d = dx * dx + dy * dy; if (d < bd && (U[m.u].shot || !!o.up === !!m.up)) { bd = d; best = o; } } return best; }
  think(m, dt) {
    /* a bolt fell beside him (skies.js) */ if (m.stun > 0) { m.stun -= dt; m.cd = Math.max(m.cd, .3); return; }
    if (this.ward && this.ward.holds(m)) { m.cd -= dt; return; } if (m.cast && this.arts && this.arts.castOf(m)) { m.eyes = undefined; return; } /* she is gathering: nothing else until it is done */
    if(m.sorcerer && castFire(this,m,dt))return;
    const k = U[m.u]; m.cd -= dt; if (m.hit > 0) m.hit -= dt; const moving = m.path && m.pi < m.path.length;
    m.eye = (m.eye || 0) - dt; let e = m.aim ? this.by(m.aim) : null; if (e && e.hp <= 0) { e = null; m.aim = 0; m.set = 0; } const reach = k.reach + (m.up && k.shot ? 1.6 + (this.w.loft ? this.w.loft(Math.floor(m.x), Math.floor(m.y)) : 0) : 0);
    if (!e && m.eye <= 0 && !k.art && !m.boss && !m.asks && !m.goes && (m.st !== "move" || m.side || m.beat || m.keen)) { m.eye = .35 + this.rnd() * .2; e = this.foeOf(m, m.up && !k.shot ? 2.4 : Math.max(k.sight, reach)); if (!e && !m.side && !m.up && !k.own && this.siege) e = this.foeOf(m, 999, true); if (e) { m.aim = e.id; if (m.st !== "hunt") { m.px = m.x; m.py = m.y; } m.st = "hunt"; } }
    if (m.lair && m.st === "hunt" && hyp(m.x - m.hx, m.y - m.hy) > 15) { m.aim = 0; m.eye = 3; m.path = null; this.go(m, m.hx, m.hy); return; }
    if (m.st === "hunt" && e) { const d = hyp(e.x - m.x, e.y - m.y), own = m.up && !k.shot ? 2.2 : reach; if (d <= own) { m.path = null; m.yaw = turn(m.yaw, Math.atan2(e.x - m.x, e.y - m.y), dt * 10); if (m.cd <= 0) { m.cd = k.cd * (.92 + .16 * this.rnd()) * (m.str && k.shot ? .88 : 1); if (m.str && k.shot && this.rnd() < 1 / 60) m.str = 0; /* it snapped */ m.sw = 0; m.act = k.shot ? "shoot" : "swing"; const throws = m.up && !k.shot; if (k.shot || throws) { const good = k.shot && m.quiver > 0; if (good) m.quiver--; this.shots.push({ x0: m.x, y0: m.y, h0: this.high(m) + .18, x: e.x, y: e.y, to: e.id, t: 0, T: Math.max(.2, d / 9), dmg: throws ? 7 : k.dmg * (good ? 1.15 : 1), by: m.id, side: m.side }); } else m.blow = { to: e.id, at: k.cd * .38 }; } return; }
      if (m.up) { if (!m.set) { m.aim = 0; m.st = "stand"; } return; } if (!m.side && !m.set && !m.keen && !e.raid && hyp(m.x - m.px, m.y - m.py) > k.sight * 1.6) { m.aim = 0; this.go(m, m.px, m.py); return; } m.re = (m.re || 0) - dt; if (!moving || m.re <= 0) { m.re = .7 + this.rnd() * .4; const q = this.q(e.x, e.y); if (d < 6 && q >= 0 && !e.up && this.clear([m.x, m.y, 0], [e.x, e.y, 0], m.side, [], 1, 0)) { m.path = [[e.x, e.y, 0]]; m.pi = 0; } else if (!m.asked) { m.gx = e.x; m.gy = e.y; m.gu = 0; m.asked = 1; this.waiting.push(m); } } this.walk(m, dt); return; }
    if (m.st === "hunt") { m.st = "stand"; if (m.keen) this.go(m, m.keen[0], m.keen[1]); else if (!m.side && !m.up && hyp(m.x - m.px, m.y - m.py) > .6) this.go(m, m.px, m.py); if (m.side) this.prowl(m); } if (m.path) { if (m.stale) { m.stale = 0; if (!m.asked) { m.asked = 1; this.waiting.push(m); } } if (this.walk(m, dt)) { m.path = null; m.st = "stand"; m.keen = null; m.eyes = m.lair ? m.home : m.face; m.px = m.x; m.py = m.y; if (m.then) { const f = m.then; m.then = null; f(m); } } } else if (!m.asked && m.st === "move") m.st = "stand"; else if (m.beat && m.st === "stand" && !m.asked && (m.rest = (m.rest || 0) + dt) > 2.4) { m.rest = 0; m.leg = m.leg ? 0 : 1; this.go(m, m.beat[m.leg][0], m.beat[m.leg][1]); } else if (m.eyes !== undefined && m.st === "stand") { m.yaw = turn(m.yaw, m.eyes, dt * 6); if (Math.abs((m.yaw - m.eyes) % 6.28319) < .02) m.eyes = undefined; }
  }
  walk(m, dt) { if (!m.path) return false; const t = m.path[m.pi]; if (!t) return true; const dx = t[0] - m.x, dy = t[1] - m.y, d = hyp(dx, dy), v = (m.keen && m.pace ? Math.min(m.v, m.pace) : m.v) * (m.stroll ? .5 : m.brisk ? BRISK : 1) * dt * (m.slow ? .62 : m.sick && m.hp < m.max * .45 ? .4 : 1) * (m.up || this.map()[this.q(m.x, m.y)] === 2 ? .7 : 1); m.yaw = turn(m.yaw, Math.atan2(dx, dy), dt * 9); m.ph += v * 26; m.gone = 1; if (m.side && d > .001 && this.gateway(m, dx / d, dy / d)) return false; const nx = d <= v ? t[0] : m.x + dx / d * v, ny = d <= v ? t[1] : m.y + dy / d * v; if (!m.up && !t[2]) { const nq = this.q(nx, ny); if (nq >= 0 && this.map()[nq] === 1) { m.stale = 1; return false; } } /* patrols/soldiers never walk through buildings */ if (d <= v) { m.x = t[0]; m.y = t[1]; m.up = t[2]; m.pi++; return m.pi >= m.path.length; } if (t[2] !== m.up && d < .55) m.up = t[2]; m.x = nx; m.y = ny; return false; }
  hurt(e, d, by, magic) { const k = U[e.u], b = by && U[by.u]; if (this.foe) d = this.foe.blow(e, d, by, b, magic); if (by && by.u === "prometheus" && this.trio) this.trio.struck(e); if (by && by.xp) d *= BETTER[gradeOf(by.xp)]; if (by && by.arm) d *= bite(by.arm); if (by && by.yew > 1) d *= HITS; if (by && by.sad) d *= 1.10; if (b) { if (k.horse && b.horseman) d += b.horseman; if (k.shot && b.bowman) d += b.bowman; } if (e.up && by && !by.up && !(magic && by.sorcerer)) d *= COVER[Math.max(1, Math.min(4, this.w.grade ? this.w.grade(e.x, e.y) : 1))]; e.hp -= Math.max(1.5, d - Math.max(0, k.arm - (b && b.pierce || 0))); e.hit = .3; if (!e.aim && by && !k.art && !e.boss && (e.st !== "move" || e.keen)) { e.aim = by.id; e.st = "hunt"; } if (e.lair && by && this.lair) this.lair.alarm(by); if (e.lair && this.pact && !(by && by.side)) this.pact.struck(); if (k.lord && e.hp < 1) { e.hp = 1; if (!(e.spent > 0) && this.hero) this.hero.fallBack(); return; } if (e.hp <= 0) { if (e.side && by && !by.side && by.hp > 0 && learn(by, e.u === "chief" ? 1 : .25)) this.say("better", { m: by }); if (!e.side) { this.deeds = (this.deeds || 0) + 1; const rec = this.recordCasualty(e, this.siege ? "raid" : "skirmish"); if (this.siege) (this.siege.lost = this.siege.lost || []).push({ u: e.u, name: rec.name, age: rec.age, role: rec.role, kin: rec.kin, x: rec.x, y: rec.y }); } e.hp = 0; e.dead = 0; e.path = null; e.st = "dead"; this.say("died", { m: e }); if (e.side && e.took) { /* he falls with it still on him: it comes back */ for (const r in e.took) { this.res[r] = Math.min(Math.max(this.cap[r], this.res[r]), this.res[r] + e.took[r]); if (this.siege) { this.siege.took[r] = Math.max(0, (this.siege.took[r] || 0) - e.took[r]); this.siege.wonBack = this.siege.wonBack || {}; this.siege.wonBack[r] = (this.siege.wonBack[r] || 0) + e.took[r]; } } this.say("saved", { took: e.took }); e.took = null; } if (e.side) { if (this.siege && e.raid) { this.siege.down++; this.siege.gold += e.u === "chief" ? 30 : 4; } this.res.gold = Math.min(Math.max(this.cap.gold, this.res.gold), this.res.gold + (e.u === "chief" ? 30 : 4)); } this.census(); } }
  /* the archer towers, ballistas and catapults look after themselves */
  battery(dt) {
    const foes=this.men.some(m=>m.side && m.hp>0);
    for (const g of this.guns) {
      const left=this.gunTime[g.id]=Math.max(0,(this.gunTime[g.id]||0)-dt);
      if(left || !foes)continue;
      // A keep fires from three embrasures, splitting the volley between
      // nearby attackers. No extra crew, ammunition or economy debit.
      const targets=[];
      let nearest=null, bd=g.reach*g.reach;
      for(const m of this.men)if(m.side && m.hp>0){
        if(g.g.height && m.lair)continue;
        const d=(m.x-g.x)**2+(m.y-g.y)**2;
        if(g.g.volley && d<g.reach*g.reach)targets.push({m,d});
        if(d<bd){bd=d;nearest=m}
      }
      if(!nearest)continue;
      // Only the two existing siege machines use up rope.
      const cord=(g.g===GUNS.ballista || g.g===GUNS.catapult) && this.res.rope>=1/30;
      if(cord && !this.free)this.res.rope-=1/30;
      this.gunTime[g.id]=g.g.cd*(cord ? .84 : 1)*(.92+.16*this.rnd());
      if(targets.length)targets.sort((a,b)=>a.d-b.d);
      const count=g.g.volley||1;
      for(let i=0;i<count;i++){
        const e=targets.length ? targets[i%targets.length].m : nearest;
        const off=i-(count-1)/2;
        const dx=e.x-g.x,dy=e.y-g.y,d=hyp(dx,dy);
        const f=.68*off/Math.max(.01,d);
        this.shots.push({x0:g.x+f*dy,y0:g.y-f*dx,h0:g.h,x:e.x,y:e.y,to:e.id,t:0,
          T:Math.max(.2,d/9)+i*.12,dmg:g.dmg,side:0,boom:g.g.boom||0,spell:g.g.spell});
      }
    }
  }
  flights(dt) { for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i]; s.t += dt / s.T; if (s.t < 1) continue; this.shots.splice(i, 1); if (s.boom) {
      for(const m of this.men)if(!!m.side!==!!s.side && m.hp>0 && !m.inn && !(m.spent>0)){
        const d=hyp(m.x-s.x,m.y-s.y);
        if(d>=s.boom)continue;
        this.hurt(m,s.dmg*(1-.5*d/s.boom),this.by(s.by),!!s.spell);
        if(s.spell==="frost" && m.hp>0)m.stun=Math.max(m.stun||0,.65);
      }
      continue;
    } const e = this.by(s.to); if (e && e.hp > 0 && hyp(e.x - s.x, e.y - s.y) < .7) this.hurt(e, s.dmg, this.by(s.by)); } for (const m of this.men) { if (m.act) { m.sw = (m.sw || 0) + dt / Math.min(.8, U[m.u].cd * .7); if (m.blow && m.sw > .45) { const e = this.by(m.blow.to); m.blow = null; if (e && e.hp > 0 && hyp(e.x - m.x, e.y - m.y) < U[m.u].reach + .35) this.hurt(e, U[m.u].dmg, m); } if (m.sw >= 1) m.act = null; } } }
  /* they keep a little room between them */
  part() { const M = new Map(); for (const m of this.men) { if (m.hp <= 0 || this.ward && this.ward.holds(m)) continue; const k = Math.floor(m.x * 2) * 4096 + Math.floor(m.y * 2); const L = M.get(k); L ? L.push(m) : M.set(k, [m]); } for (const m of this.men) { if (m.hp <= 0 || m.up || this.ward && this.ward.holds(m)) continue; const cx = Math.floor(m.x * 2), cy = Math.floor(m.y * 2); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const o of M.get((cx + i) * 4096 + cy + j) || []) { if (o.id <= m.id || o.up) continue; const dx = o.x - m.x, dy = o.y - m.y, d = hyp(dx, dy), war = m.act || o.act || m.st === "hunt" && o.st === "hunt", w = U[m.u].horse || U[o.u].horse ? war ? .40 : .34 : war ? .31 : .22; /* a man swinging a sword needs room */ if (d >= w) continue; const p = (w - d) * (war ? .42 : .25), ux = d > .001 ? dx / d : Math.cos(m.id), uy = d > .001 ? dy / d : Math.sin(m.id); this.nudge(o, ux * p, uy * p); this.nudge(m, -ux * p, -uy * p); } } }
  nudge(m, x, y) { const q = this.q(m.x + x, m.y + y); if (q >= 0 && this.open(q, m.side) && !(m.side && this.map()[q] === 4 && !(this.forced[q] > this.t))) { m.x += x; m.y += y; } }

  /* ---- raiders ---- */
  /* the share of a raid that stays at home when it sees better walls */
  strong() { let n = 0; for (const b of this.w.town()) if (b.type === "wall") n += (b.level || 1) - 1; else if (b.type === "palisade") n += ((b.level || 1) - 1) / 2; return Math.min(.35, n * SCARE); }
  centre() { const T = this.w.town(); let x = 0, y = 0, n = 0; for (const b of T) if (!isSurface(b.type) && !TYPES[b.type].flora) { x += b.x; y += b.y; n++; } return n ? [x / n, y / n, n] : null; }
  /* how a raid went, once the last of them is down or gone */
  recordCasualty(e, cause = "raid") {
    const V = this.people, who = V && V.L.find((q) => q.m === e.id);
    const home = who && who.h && V.block ? V.block(who.h) : null;
    const kin = who && V.kin ? V.kin(who).slice(0, 6).map(([q, rel]) => ({ id: q.id, name: V.name(q), rel })) : [];
    const rec = { id: e.id, personId: who ? who.id : null, unit: e.u, unitName: U[e.u] ? U[e.u].name : e.u, name: who ? V.name(who) : (U[e.u] ? U[e.u].name : "Soldier"), age: who ? V.age(who) : null, role: who ? V.trade(who) : (U[e.u] ? U[e.u].name : "Soldier"), homeId: who ? who.h || null : null, homeType: home ? home.type : null, kin, cause, raid: this.raid ? this.raid.n : 0, at: Date.now(), x: Math.round(e.x), y: Math.round(e.y) };
    this.casualties = this.casualties || [];
    this.casualties.push(rec);
    if (this.casualties.length > 200) this.casualties.shift();
    return rec;
  }
  recoveryGuidance() {
    const steps = [], army = this.mine ? this.mine().length : (this.army || 0), folk = this.folk || 0, beds = this.beds || 0, has = this.has || {};
    const recentLosses = this.lastRaid && this.lastRaid.lost ? this.lastRaid.lost.length : 0;
    const severity = army === 0 && recentLosses > 0 ? "critical" : recentLosses >= 3 || (this.lastRaid && !this.lastRaid.won) ? "high" : recentLosses > 0 ? "moderate" : "calm";
    if (this.hungry || (this.res && this.res.food < Math.max(15, folk * 1.5))) steps.push("Stabilize food first (farms, pastures, or granary) so surviving folk recover health.");
    if (army === 0) steps.push(has.barracks ? "Train a fresh garrison at your barracks before the next raid." : "Build a barracks and train at least 4 soldiers to defend the town.");
    else if (army < Math.max(4, Math.ceil(folk / 10))) steps.push(`Reinforce your garrison (${army} active): train additional ${has.range ? "archers or soldiers" : "soldiers"}.`);
    if (!has.healer && (recentLosses > 0 || this.men.some((m) => !m.side && m.hp > 0 && m.hp < m.max))) steps.push("Build a healer's house to treat wounded defenders between raids.");
    if (folk + army > beds) steps.push("Add housing so new settlers and families can replace fallen townsfolk.");
    if (!has.wall || (has.wall || 0) < 20) steps.push("Extend perimeter walls and add a defended gate to slow future raiders.");
    const summary = severity === "critical" ? "Garrison wiped out — rebuild defenses immediately." : severity === "high" ? "Heavy losses sustained — prioritize recovery before expansion." : severity === "moderate" ? "Town survived with casualties — reinforce garrison and care for the wounded." : "Garrison intact.";
    return { severity, summary, recentLosses, totalCasualties: (this.casualties || []).length, steps };
  }
  recordMended(m, b, status = "Mended") {
    if (!m || m.side) return null;
    const target = this.siege || (this.lastRaid && (Date.now() - (this.lastRaid.at || 0) < 300000) ? this.lastRaid : null);
    if (!target) return null;
    const V = this.people, who = V && V.L.find((q) => q.m === m.id);
    const entry = {
      id: m.id,
      u: m.u,
      name: who ? V.name(who) : (U[m.u] ? U[m.u].name : "Defender"),
      age: who ? V.age(who) : null,
      role: who ? V.trade(who) : (U[m.u] ? U[m.u].name : "Soldier"),
      healer: b && TYPES[b.type] ? TYPES[b.type].label : "Healer's house",
      status,
      x: Math.round(b ? b.x : m.x),
      y: Math.round(b ? b.y : m.y),
    };
    target.mended = target.mended || [];
    const idx = target.mended.findIndex((q) => q.id === entry.id || (q.name === entry.name && q.role === entry.role));
    if (idx >= 0) target.mended[idx] = entry;
    else target.mended.push(entry);
    return entry;
  }
  settle() {
    const g = this.siege; if (!g || this.men.some((m) => m.side && !m.lair && m.hp > 0)) return;
    this.siege = null;
    const won = g.down * 2 >= g.n; if (won) this.wins++;
    const mended = (g.mended || []).slice();
    for (const m of this.men) {
      if (!m.side && m.hp > 0 && m.inn && !mended.some((q) => q.id === m.id)) {
        const V = this.people, who = V && V.L.find((q) => q.m === m.id);
        mended.push({ id: m.id, u: m.u, name: who ? V.name(who) : (U[m.u] ? U[m.u].name : "Defender"), age: who ? V.age(who) : null, role: who ? V.trade(who) : (U[m.u] ? U[m.u].name : "Soldier"), healer: "Healer's house", status: "In healer's care", x: Math.round(m.x), y: Math.round(m.y) });
      }
    }
    const rep = { raidNum: g.raidNum || (this.raid ? this.raid.n : 0), won, down: g.down, n: g.n, ran: Math.max(0, g.n - g.down), took: { ...(g.took || {}) }, wonBack: { ...(g.wonBack || {}) }, gold: g.gold || 0, lost: (g.lost || []).slice(), mended, hit: (g.hit || []).map((h) => ({ ...h, took: { ...h.took } })), from: g.from || null, at: Date.now() };
    if(g.story){
      rep.story=g.story;
      if(g.startedWith>0 && !this.defendersReady()){
        this.raid.recoveryUntil=this.t+RECOVERY;
        this.raid.at=Math.max(this.raid.at,this.raid.recoveryUntil+MUSTER);
        this.raid.said=0;
        rep.recoveryUntil=this.raid.recoveryUntil;
      }
    }
    this.lastRaid = rep;
    this.raidHistory = this.raidHistory || [];
    this.raidHistory.unshift(rep);
    if (this.raidHistory.length > 10) this.raidHistory.length = 10;
    rep.guidance = this.recoveryGuidance();
    this.say("over", rep);
  }
  /* who tells him first that raiders are on their way, and how many seconds ahead: the scouts, somebody who heard it at the Red Lantern, or his hawks and hounds (hunt.js) */
  warned() { const w = this.hunt ? this.hunt.watch() : { by: "", in: 60 }; return this.has && this.has.redlantern && this.comforts && this.comforts.night && w.in < 150 ? { by: "lantern", in: 150 } : w; }
  defendersReady(){
    return this.men.filter(m=>!m.side && !U[m.u].own && m.hp>0 && !m.inn && !(m.spent>0)).length;
  }
  raids() {
    this.settle();
    if(this.peace || this.free && !this.army){
      if(this.campaign)this.campaign.approach=null;
      this.raid.said=0;
      return;
    }
    const C=this.centre();
    if(!C){this.raid.at=Math.max(this.raid.at,this.t+420);return}
    const live=this.men.some(m=>m.side && m.hp>0 && m.raid);
    if(live){
      if(this.siege && !this.siege.startedWith)this.siege.startedWith=this.defendersReady();
      return;
    }
    {
      if(this.raid.recoveryUntil>this.t)return;
      if(!this.raid.n){const floor=getProvisional("raids.first_earliest_seconds");if(this.raid.at<floor+MUSTER)this.raid.at=floor+MUSTER;}
      // Check the first threshold periodically, never run an enclosure
      // flood fill each animation frame. Leave time for scouts to warn.
      if(!this.raid.n && this.raid.at-this.t>MUSTER && this.t>=(this.readDefenseAt||0)){
        this.readDefenseAt=this.t+5;
        /* first raid never before the provisional floor, however fast the
           rating climbs: longer building times need a taught defense first */
        const floor=getProvisional("raids.first_earliest_seconds");
        if(this.t<floor)this.raid.at=Math.max(this.raid.at,floor+MUSTER);
        else if(computeDefenseRating(this).defenseScore>=FIRST_RATING)this.raid.at=this.t+MUSTER;
      }
    }
    if(this.campaign && this.t<this.raid.at && this.raid.at-this.t<=MUSTER &&
        this.campaign.approach?.due!==this.raid.at && this.triedAt!==this.raid.at){
      this.triedAt=this.raid.at;
      const plan=drawRaid(computeDefenseRating(this),()=>this.rnd());
      muster(this,C,plan,Math.max(2,Math.min(plan.ceiling,Math.round(plan.size*(this.foe?this.foe.fewer():1)))));
    }
    if(this.t<this.raid.at){
      const lead=this.warned();
      if(this.raid.said && this.raid.at-this.t>=lead.in)this.raid.said=0;
      if(!this.raid.said && this.raid.at-this.t<lead.in){
        this.raid.said=1;this.say("scouts",{in:Math.ceil(this.raid.at-this.t),by:lead.by});
      }
      return;
    }
    const reading=computeDefenseRating(this);
    const approach=this.campaign?.approach?.due===this.raid.at?this.campaign.approach:null;
    if(this.campaign)this.campaign.approach=null;
    const plan=approach?.plan||drawRaid(reading,()=>this.rnd());
    const n=++this.raid.n;
    const size=approach?.army.length||Math.max(2,Math.min(plan.ceiling,Math.round(plan.size*(this.foe?this.foe.fewer():1))));
    /* with peace in the camp these are strangers from farther off (peace.js) */ const far0 = this.pact && this.pact.lair && this.pact.still(); if (far0) this.pact.strange++; this.raid.at = this.t + plan.delay * (this.pact && this.pact.lair ? this.pact.slow() : 1); this.raid.said = 0; let far = 0; for (const b of this.w.town()) far = Math.max(far, hyp(b.x - C[0], b.y - C[1])); let at = approach?column(approach,this.t).slice(0,2):null;
    if(at&&!this.route(...at,C[0],C[1],1,0,0))at=null;
    /* they come from their camp, if it stands (lair.js). It lies over his border, minutes away on foot, so the raid begins where their road comes near the town */ if (!at && this.lair && this.lair.on && !far0 && plan.story==="bandits") at = this.nearing(this.route(this.lair.x + 5, this.lair.y, C[0], C[1], 1, 0, 0), C, Math.min(far + 34, 330)); for (let k = 0; k < 40 && !at; k++) { const a = this.rnd() * 6.28, d = Math.min(far + 34, 330), x = C[0] + Math.cos(a) * d, y = C[1] + Math.sin(a) * d, q = this.q(x, y); if (q >= 0 && this.map()[q] === 0 && this.route(x, y, C[0], C[1], 1, 0, 0)) at = [x, y]; } if (!at) { /* walled in all round with no gate: they give up and look elsewhere */ this.raid.at = this.t + 420; return; } const led = far0 || plan.story!=="bandits" || !reading.proposed.chiefLikely ? false : this.foe ? this.foe.rides(n) : n % 4 === 0; if (this.foe) this.foe.start(led); if (led && this.lair && this.lair.on) this.men = this.men.filter((m) => !(m.lair && m.u === "chief")); /* he can only be in one place */ for (let i = 0; i < size; i++) { const u = plan.story==="wizard" && !i ? "hunter" : plan.story==="revolt" ? "raider" : i === 0 && led ? "chief" : i % (led && this.foe && this.foe.trick === "blades" ? 2 : 3) === (led && this.foe && this.foe.trick === "blades" ? 1 : 2) ? "hunter" : "raider", m = this.man(u, 1, at[0] + (this.rnd() - .5) * 3, at[1] + (this.rnd() - .5) * 3); m.raid = n; if(approach)m.marchId=approach.army[i].id; if(plan.story==="wizard" && !i)m.sorcerer=true; if (far0 || plan.story==="revolt") m.far = 1; this.prowl(m); } this.siege = { story:plan.story,startedWith:this.defendersReady(),ceiling:plan.ceiling,raidNum: n, n: size, down: 0, took: {}, wonBack: {}, gold: 0, lost: [], mended: [], hit: [], from: [Math.round(at[0]), Math.round(at[1])] }; this.say("raid", { word:headline(plan.story,size),n: size, x: at[0], y: at[1], ...(far0 ? { far: 1 } : {}), ...(led && this.foe ? { chief: this.foe.name, word: this.foe.word(size) } : {}) }); }
  /* the first place on a way that is no further than d from C */
  nearing(way, C, d) { if (!way) return null; let a = [this.lair.x + 5, this.lair.y]; for (const b of way) { const L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L)); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; if (hyp(x - C[0], y - C[1]) <= d) return [x, y]; } a = b; } return a.slice(0, 2); }
  /* where a raider heads: a store to rob, or home with what they took */
  prowl(m) { if (m.leave) { m.st = "move"; if (!m.asked && !m.path) this.go(m, m.hx, m.hy); m.then = (q) => { q.hp = 0; q.fled = 1; if (this.lair && q.took && !q.far) this.lair.add(q.took); }; return; } if (m.lair) { if (hyp(m.x - m.hx, m.y - m.hy) > .3) this.go(m, m.hx, m.hy); return; } if (m.hx === undefined) { m.hx = m.x; m.hy = m.y; } const T = this.w.town().filter((b) => HOLDS[b.type] || b.type === "house" || b.type === "cottage" || b.type === "townhouse" || b.type === "market"); let best = null, bd = 1e9; for (const b of T) { const d = hyp(b.x - m.x, b.y - m.y) * (HOLDS[b.type] ? .6 : 1) * (.8 + .4 * this.rnd()); if (d < bd) { bd = d; best = b; } } if (!best) return; const [x, y] = this.door(best); this.go(m, x, y, 0, (q) => { q.busy = 3; q.loot = best.id; }); }
  /* a shut gate in the way: they hammer at it, and it gives after a while */
  gateway(m, ux, uy) { let q = -1; for (const f of [.3, .6, .9]) { const k = this.q(m.x + ux * f, m.y + uy * f); if (k >= 0 && this.map()[k] === 4 && !(this.forced[k] > this.t)) { q = k; break; } } if (q < 0 || this.map()[this.q(m.x, m.y)] === 4) return false; const g = this.gates[q] = this.gates[q] || { hp: GATE * MORE((this.w.get(this.x0 + q % this.N, this.y0 + (q / this.N | 0)).find((b) => b.type === "gate") || {}).level) }; if (m.cd <= 0) { m.cd = U[m.u].cd; m.sw = 0; m.act = "swing"; g.hp -= U[m.u].dmg; if (g.hp <= 0) { this.forced[q] = this.t + 75; delete this.gates[q]; this.say("forced", { x: this.x0 + q % this.N, y: this.y0 + (q / this.N | 0) }); } } return true; }
  plunder(m, dt) { if (!m.busy) return; m.busy -= dt; if (m.busy > 0) return; m.busy = 0; const took = {}; for (const r of ["food", "gold", "wood"]) { const n = Math.floor(Math.min(this.res[r], Math.floor((Math.floor(this.res[r] * .03) + 6 * fine(r)) * (r === "gold" && this.finery ? this.finery.loses() : 1)))); this.res[r] -= n; took[r] = n; if (this.siege) this.siege.took[r] = (this.siege.took[r] || 0) + n; } if (this.siege && Object.values(took).some((v) => v > 0)) { let near = null, best = 9; for (const b of (this.w.town ? this.w.town() : [])) { const d = hyp(b.x - m.x, b.y - m.y) * (HOLDS[b.type] ? .6 : 1); if (d < best) { best = d; near = b; } } const key = near ? near.id : `${Math.round(m.x)},${Math.round(m.y)}`, list = this.siege.hit = this.siege.hit || []; let rec = list.find((h) => h.id === key); if (!rec) { rec = { id: key, type: near ? near.type : "store", x: near ? near.x : Math.round(m.x), y: near ? near.y : Math.round(m.y), took: {} }; list.push(rec); } for (const r in took) if (took[r] > 0) rec.took[r] = (rec.took[r] || 0) + took[r]; } m.took = took; this.say("robbed", { m, took }); m.leave = 1; this.prowl(m); }

  /* their camp stands: what lies on the stockpile is his to spend */
  camped() {
    if (this.opening.journey) this.opening.square(); this.opening.transferStagingToStores(this, storeGoods);
    if (this.opening.depot()) {
      this.w.camp = this.opening.depot();
      const [x,y] = this.opening.campCenter();
      if (this.hero?.m) Object.assign(this.hero.m, {x:x-.87,y:y+.27,rx:x-.87,ry:y+.27});
      this.deepEconomy.treasuryGold = this.res.gold;
    }
    this.census();
    this.say("opening_camp_complete", { site: this.opening.selectedSite });
  }

  step(dt) {
    const founding = this.opening && !this.opening.established && this.opening.phase !== "camp_complete";
    if (!founding || !this.opening.journey) this.t += dt;
    if (founding) {
      const prevPhase = this.opening.phase;
      this.opening.step(dt * (this.opening.pace || 1)); /* fort238: founding was ~3min real-time and read as stalled; plan/ledger unchanged. How fast, says opening-founding.js */
      if (this.opening.phase !== prevPhase) {
        this.opening.syncAssignments(this.assignments);
        if (this.opening.phase === "camp_complete") this.camped();
      }
      // A player choosing a site may take as long as they need before the raid clock starts.
      if (this.opening.journey) return;
    }
    /* an older arrival that was closed in the middle of the unloading opens with the camp standing: what they brought is his all the same */ if (this.opening?.journey && !this.opening.established && this.opening.stagingTransferredToStores === false) this.camped();
    /* a spare wagon is being taken apart: what has been laid down by now is his */ if (this.opening?.journey) { if (this.opening.journey.breaking) breaking(this, storeGoods); if ((this.campLook = (this.campLook || 0) - dt) <= 0) { this.campLook = 1; takeGround(this); } }
    if (this.annals) this.annals.step(dt); if (this.spells) this.spells.step(dt); if (this.hero && !this.hero.m?.abroad) this.hero.step(dt); if (this.trio) this.trio.step(dt); if (this.fires) this.fires.step(dt); this.serve(); for (const m of this.men) { if (m.abroad) continue; if (m.hp <= 0) { m.dead = (m.dead || 0) + dt; continue; } if (m.busy) { this.plunder(m, dt); m.eye -= dt; if (m.eye <= 0) { const e = this.foeOf(m, 2); m.eye = .4; if (e) { m.busy = 0; m.aim = e.id; m.st = "hunt"; } } continue; } this.think(m, dt); } if (this.guns.length) this.battery(dt); this.flights(dt); this.pt = (this.pt || 0) + dt; if (this.pt > .11) { this.pt = 0; this.part(); } this.drill(dt); if (this.haul) this.haul.step(dt); if (this.fellers && !this.instant) this.fellers.step(dt); if (this.trades && !this.instant) this.trades.step(dt); if (this.ward) this.ward.step(dt); if (this.arts) this.arts.step(dt); this.raise(dt); if (this.men.some((m) => m.hp <= 0 && (m.dead > 14 || m.fled))) this.men = this.men.filter((m) => m.hp > 0 || !m.fled && m.dead <= 14); const s = Math.floor(this.t); if (this.fields) { this.ft = (this.ft || 0) + dt; if (this.ft >= .2) { this.fields.step(this.ft); this.ft = 0; } } if (s !== this.sec) { this.sec = s; const liveDay = Math.floor(this.t / 60); if (liveDay > (this._lastLiveDay || 0)) { this._lastLiveDay = liveDay; if (this.otherLands && typeof this.otherLands.advanceDay === "function") { const arrived = this.otherLands.advanceDay(liveDay); for (const ev of arrived) this.say("other_lands_transit", { transitId: ev.id, kind: ev.type, landId: ev.landId, status: ev.status }); } if (this.deepEconomy) { const cadence = getProvisional("economy.payday_interval_days"); if (liveDay - (this.deepEconomy.lastPaydayDay || 0) >= cadence) { syncDeepEconomy(this); if (this.deepEconomy.workers.size > 0) { const storeGold = Math.max(0, Math.round(this.res.gold || 0)); const payRes = this.deepEconomy.runBatchedPayday(liveDay); if (payRes && payRes.executed) { const delta = this.deepEconomy.treasuryGold - storeGold, pay = () => { this.res.gold = Math.max(0, (this.res.gold || 0) + delta); }; if (this.books) this.books.as("wages", pay); else pay(); this.say("batched_payday", { day: liveDay, net: -delta, people: this.deepEconomy.workers.size, wagesPaid: payRes.cyclePaid, backToTreasury: payRes.cycleRents + payRes.cycleTaxes, arrearsCount: payRes.unpaidWorkers.length, cycleUnpaid: payRes.cycleUnpaid }); } } } } } this.gain(1 / 60); this.raids(); this.mendGates(1); if (this.lair) this.lair.second(); if (this.foe) this.foe.second(); if (this.pact) this.pact.second(); if (this.trio) this.trio.second(); if (this.court) this.court.second(); if (this.graves) this.graves.second(); if (this.comforts) this.comforts.second(); if (this.baths) this.baths.second(); if (this.cellars) this.cellars.second(); if (this.finery) this.finery.second(); if (this.timber) this.timber.second(); if (this.hunt) this.hunt.second(); if (this.hearths) this.hearths.second(); if (this.homes) this.homes.second(); if (this.fires) this.fires.second(); if (this.kit) this.kit.second(); if (this.deep) this.deep.second(); if (this.wonder) this.wonder.second(); if (this.traders) this.traders.tick(); if (this.people) { this.people.tick(1, Date.now()); /* someone enlisted, came home or fell */ const n = this.men.reduce((a, m) => a + (!m.side && m.hp > 0 && !U[m.u].own ? m.id * 7 + 1 : 0), 0) + Object.values(this.queue).reduce((a, q) => a + q.length, 0) * 1e6; if (n !== this.muster) { this.muster = n; this.census(); } } /* rest closes a scratch, and no more than that; the rest is the healer's work (ward.js) */ if (this.ward) { for (const m of this.men) if (!m.side && m.hp > 0 && m.hp < m.max * .6 && m.st === "stand") m.hp = Math.min(m.max * .6, m.hp + .12); } else if (this.has.healer) for (const m of this.men) if (!m.side && m.hp > 0 && m.hp < m.max && m.st === "stand") m.hp = Math.min(m.max, m.hp + 1.5 * Math.min(8, this.heals)); } }
  advance(dt) { this.acc += clamp(dt, 0, 1.5); let n = 0; while (this.acc + 1e-9 >= STEP && n < 15) { this.step(STEP); this.acc -= STEP; n++; } this.acc = Math.max(0,this.acc); return this.acc / STEP; }

  /* ---- keeping ---- */
  save(now = Date.now()) {
    const r = (v) => Math.round(v * 100) / 100, larder = { ...this.larder };
    // Uncollected harvest is already included in lies("food"). Preserve
    // its varieties here without touching the live pantry or transit.
    for (const y of this.yards?.values() || []) if(y.kinds) addCrops(larder,y.kinds,y.goods.food);
    const due = this.trades ? this.trades.owed(larder) : {}, lies = (g) => (this.yards ? [...this.yards.values()].reduce((a, y) => a + (y.goods[g] || 0), 0) : 0) + (due[g] || 0); return { v: 1, ...(this.campaign ? {campaign:this.campaign} : {}), fine: FINE, outputs:outputReceipts(this), batches:this.trades?.batches?.(), ...(this.called ? { called: this.called } : {}), walls: this.graded ? 1 : 0, at: now, res: { ...Object.fromEntries(RES.map((k) => [k, r(k === "wood" ? this.res.wood + lies("logs") + lies("beams") + lies("planks") : this.res[k] + lies(k))])), beams: r(this.res.beams + lies("beams")), planks: r(this.res.planks + lies("planks")), ...Object.fromEntries(WARES.map((g) => [g, r(this.res[g] + lies(g))]).filter((e) => e[1] > 0)) }, free: this.free ? 1 : 0, peace: this.peace ? 1 : 0, t: r(this.t), raid: this.raid, ...(this.siege ? { siege: this.siege, forced: this.forced, raiders: this.men.filter((m) => m.side && m.hp > 0).map((m) => [m.id, m.u, r(m.x), r(m.y), r(m.hp), r(m.yaw), m.raid || 0, m.took || null]) } : {}), id: this.id, men: this.men.filter((m) => !m.side && m.hp > 0).map((m) => [m.id, m.u, r(m.x), r(m.y), r(m.hp), m.up, m.band, r(m.yaw), ...(m.beat || m.inn || m.post || m.xp ? [m.beat ? m.beat.flat().map(r) : 0] : []), ...(m.inn || m.post || m.xp ? [[m.inn || 0, m.post ? m.post.map((v) => r(+v || 0)) : 0]] : []), ...(m.xp ? [r(m.xp)] : [])]), queue: this.queue, stopped: this.stopped, flag: this.flag || {}, next: this.next, ...(this.later && this.later.length ? { later: this.later } : {}), wins: this.wins, form: this.form || "block", ...(this.people ? { people: this.people.save() } : {}), deeds: this.deeds || 0, livestock: this.livestock || 0, works: Object.entries(this.works).map(([id, w]) => [id, w.k, r(w.t), w.T, w.was || 0, w.to || 0, ...(w.need || w.tiles || w.salv ? [Object.fromEntries(["need", "got", "bond", "salv", "gave", "pri", "men", "held", "src", "tiles", "moved"].filter((k) => w[k]).map((k) => [k, w[k]]))] : [])]), ...(this.haul ? { heaps: this.haul.save() } : {}), ...(this.fellers ? { woods: this.fellers.W.save() } : {}), ...(this.comforts ? { comforts: this.comforts.save() } : {}), ...(this.baths ? { baths: this.baths.save() } : {}), ...(this.cellars ? { cellars: this.cellars.save() } : {}), ...(this.finery ? { finery: this.finery.save() } : {}), ...(this.timber ? { timber: this.timber.save() } : {}), ...(this.hunt ? { hunt: this.hunt.save() } : {}), ...(this.hearths ? { hearths: this.hearths.save() } : {}), ...(this.homes ? { homes: this.homes.save() } : {}), ...(this.fires ? { fires: this.fires.save() } : {}), ...(this.kit ? { kit: this.kit.save() } : {}), ...(this.deep ? { deep: this.deep.save() } : {}), ...(this.traders ? { traders: this.traders.save() } : {}), ...(this.lair ? { lair: this.lair.save() } : {}), ...(this.trio ? { trio: this.trio.save() } : {}), ...(this.foe ? { foe: this.foe.save() } : {}), ...(this.pact ? { pact: this.pact.save() } : {}), ...(this.court ? { court: this.court.save() } : {}), ...(this.graves ? { graves: this.graves.save() } : {}), ...(this.fields ? { fields: this.fields.save() } : {}), ...(this.larder || Object.keys(larder).length ? { larder: Object.fromEntries(Object.entries(larder).map(([k, v]) => [k, r(v)])) } : {}), ...(this.casualties && this.casualties.length ? { casualties: this.casualties.slice(-200) } : {}), ...(this.raidHistory && this.raidHistory.length ? { raidHistory: this.raidHistory.slice(0, 10) } : {}), ...(this.originLedger ? { originLedger: this.originLedger.toJSON() } : {}), ...(this.assignments ? { assignments: this.assignments.toJSON() } : {}), ...(this.opening ? { opening: this.opening.toJSON() } : {}), liveSystemsVersion: LIVE_SYSTEMS_SCHEMA_VERSION, liveSystems: { version: LIVE_SYSTEMS_SCHEMA_VERSION, ...(this.devLedger ? { devLedger: this.devLedger.toJSON() } : {}), ...(this.unlockRegistry ? { unlockRegistry: this.unlockRegistry.toJSON() } : {}), ...(this.kingAttention ? { kingAttention: this.kingAttention.toJSON() } : {}), ...(this.oppressorRegime ? { oppressorRegime: this.oppressorRegime.toJSON() } : {}), ...(this.deepEconomy ? { deepEconomy: this.deepEconomy.toJSON() } : {}), ...(this.otherLands ? { otherLands: this.otherLands.toJSON() } : {}) }, ...((this.voice && typeof this.voice.save === "function" ? this.voice.save() : (this.savedEvents || [])).length ? { events: (this.voice && typeof this.voice.save === "function" ? this.voice.save() : this.savedEvents).slice(-30) } : {}) }; }
  restore(s) { if (!s || s.v !== 1) return; this.savedOutputs=Array.isArray(s.outputs) ? s.outputs : null; this.savedBatches=Array.isArray(s.batches) ? s.batches : null; /* a town from before the finer count: what he had grew as the prices did, and nothing is lost */ this.graded = !!s.walls; /* what he calls his town */ this.called = typeof s.called === "string" ? s.called.slice(0, 26) : ""; const up = s.fine ? 1 : FINE; { const q = s.res || {}, n = (k) => (Number.isFinite(q[k]) ? Math.max(0, q[k]) * (fine(k) > 1 ? up : 1) : null), w = n("wood"), o = {}; for (const k of ["stone", "food", "iron", "gold"]) o[k] = n(k) ?? this.res[k]; for (const g of WARES) if (q[g] > 0) o[g] = +q[g]; this.res = purse(o); if (w === null) this.res.wood = START.wood; else if (Number.isFinite(q.beams) && Number.isFinite(q.planks)) { this.res.beams = Math.max(0, q.beams); this.res.planks = Math.max(0, q.planks); this.res.logs = Math.max(0, w - q.beams - q.planks); } else Object.assign(this.res, { logs: w * .4, beams: w * .35, planks: w * .25 }); } if (s.larder && typeof s.larder === "object") { this.larder = {}; for (const k in s.larder) if (/^[a-z]+$/.test(k) && s.larder[k] > 0) this.larder[k] = +s.larder[k]; } this.free = !!s.free; this.peace = !!s.peace; this.t = +s.t || 0; this.raid = s.raid && Number.isFinite(s.raid.at) ? { at: Math.max(s.raid.at, this.t + 240), n: s.raid.n | 0, ...(s.raid.said ? { said: 1 } : {}), ...(Number.isFinite(s.raid.recoveryUntil) && s.raid.recoveryUntil>0 ? {recoveryUntil:s.raid.recoveryUntil} : {}) } : this.raid; for (const a of s.men || []) { if (!U[a[1]] || U[a[1]].foe) continue; const m = this.man(a[1], 0, a[2], a[3]); m.id = a[0]; if (a[10] > 0) { m.xp = +a[10]; m.max = Math.round(m.max * BETTER[gradeOf(m.xp)] * 10) / 10; } m.hp = clamp(a[4], 1, m.max); m.up = a[5] ? 1 : 0; m.band = a[6] | 0; m.yaw = a[7] || 0; if (Array.isArray(a[8]) && a[8].length === 4 && a[8].every(Number.isFinite)) m.beat = [a[8].slice(0, 2), a[8].slice(2)]; if (Array.isArray(a[9])) { if (typeof a[9][0] === "string" && a[9][0]) { m.inn = a[9][0]; m.st = "inn"; } if (Array.isArray(a[9][1]) && a[9][1].every(Number.isFinite)) m.post = a[9][1]; } } if (s.siege && typeof s.siege === "object") { this.siege = s.siege; this.forced = s.forced && typeof s.forced === "object" ? s.forced : {}; for (const a of s.raiders || []) { if (!U[a[1]]) continue; const m = this.man(a[1], 1, a[2], a[3]); m.id = a[0]; m.hp = clamp(a[4], 1, m.max); m.yaw = a[5] || 0; m.raid = a[6] || 0; if (a[7]) m.took = a[7]; } }
    this.id = Math.max(this.id, s.id | 0, ...this.men.map((m) => m.id + 1), 1); this.queue = s.queue && typeof s.queue === "object" ? s.queue : {}; for (const k in this.queue) { this.queue[k] = (this.queue[k] || []).filter((q) => q && U[q.u] && !U[q.u].foe && Number.isFinite(q.left)); if (!this.queue[k].length) delete this.queue[k]; } this.stopped = s.stopped || {}; this.flag = s.flag || {}; this.next = clamp(s.next | 0, 0, GOALS.length); this.later = Array.isArray(s.later) ? s.later.filter((id) => GOALS.some((g) => g.id === id && g.wait)) : []; this.wins = s.wins | 0; if (["block", "line", "wedge", "ring"].includes(s.form)) this.form = s.form; this.deeds = s.deeds | 0; this.livestock = Math.max(0, s.livestock | 0); this.last = +s.at || this.last; this.casualties = Array.isArray(s.casualties) ? s.casualties.slice(-200).filter((c) => c && typeof c.name === "string").map((c) => ({ ...c, kin: Array.isArray(c.kin) ? c.kin.slice(0, 6) : [] })) : []; this.raidHistory = Array.isArray(s.raidHistory) ? s.raidHistory.slice(0, 10).filter((r) => r && typeof r === "object") : []; this.lastRaid = this.raidHistory[0] || null; if (s.originLedger) this.originLedger = OriginLedger.fromJSON(s.originLedger); if (s.assignments) this.assignments = AssignmentRegistry.fromJSON(s.assignments); if (s.opening) { this.opening = OpeningFoundingController.fromJSON(s.opening, { world: this.w }); this.opening.ledger = this.originLedger; } else if (this.w.town().length > 0 || (s.t || 0) > 30 || (s.deeds || 0) > 0) { this.opening.markEstablished(); } const migrated = migrateLiveSystemsSave(s); this.liveSystemsVersion = migrated.version; this._lastLiveDay = Math.floor((this.t || 0) / 60); if (migrated.data?.devLedger) this.devLedger = DevelopmentLedger.fromJSON(migrated.data.devLedger); if (migrated.data?.unlockRegistry) this.unlockRegistry = UnlockRegistry.fromJSON(migrated.data.unlockRegistry); if (migrated.data?.kingAttention) this.kingAttention = KingAttentionMachine.fromJSON(migrated.data.kingAttention); if (migrated.data?.oppressorRegime) this.oppressorRegime = OppressorRegimeController.fromJSON(migrated.data.oppressorRegime); if (migrated.data?.deepEconomy) { this.deepEconomy = DeepEconomyLedger.fromJSON(migrated.data.deepEconomy, { originLedger: this.originLedger }); } else { this.deepEconomy = new DeepEconomyLedger({ treasuryGold: Math.max(0, Math.round(this.res.gold || 0)), originLedger: this.originLedger }); } if (migrated.data?.otherLands) this.otherLands = OtherLandsController.fromJSON(migrated.data.otherLands); this.savedEvents = Array.isArray(s.events) ? s.events.slice(-30).filter((e) => e && typeof e.text === "string") : []; if (this.voice && typeof this.voice.restore === "function" && this.savedEvents.length) this.voice.restore(this.savedEvents);  for (const w of Array.isArray(s.works) ? s.works : []) if (Array.isArray(w) && typeof w[0] === "string" && ["up", "grow", "down", "move", "lay", "pull"].includes(w[1]) && (!["lay", "pull"].includes(w[1]) || w[6] && Array.isArray(w[6].tiles) && w[6].tiles.length && w[6].tiles.every((t) => Array.isArray(t.up) && Array.isArray(t.was) && t.up.length + t.was.length)) && w[2] >= 0 && w[3] > 0) this.works[w[0]] = { k: w[1], t: +w[2], T: +w[3], hands: 0, eta: 0, ...(w[4] ? { was: w[4] } : {}), ...(w[5] ? { to: w[5] } : {}), ...(w[6] && typeof w[6] === "object" ? w[6] : {}) }; }
}
const turn = (a, b, k) => { let d = (b - a) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return a + clamp(d, -k, k); };
