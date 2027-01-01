/* Every piece in the fort: one list, read by the game, the pack tool and the tests.
   surface  the piece is ground (drawn by the ground shader, merged with its neighbours); the number is its surface id
   link     the piece joins its neighbours (walls, fences, hedges, aqueducts)
   paint    dragging lays a line or a field of it
   lit      its windows glow at night
   Adding a piece: add it here, model it in models.js, add its name to validate_world.py. The unit test checks all three agree. */
import { SIZED, readPlan, goodPlan, planFoot } from "./plan.js";
export const CATS = ["Defense", "Housing", "Resources", "Town", "Land", "Nature", "Life", "Decor", "Wonder"];
const T = (cat, label, color, o = {}) => ({ cat, label, color, ...o });
export const TYPES = {
  wall: T("Defense", "Wall", "#a39a8b", { link: "wall", paint: 1, say: "Joins on every side, slants too. Tap a wall to raise it." }),
  gate: T("Defense", "Gate", "#978c7c", { link: "wall", say: "Always open. The road runs through." }),
  tower: T("Defense", "Tower", "#978c7c", { link: "wall", lit: 1, say: "Stands with the wall beside it." }),
  stairs: T("Defense", "Stairs", "#ada393", { paint: 1, say: "Climbs to the wall beside it. Tap a wall to put stairs on top, up to a higher one." }),
  palisade: T("Defense", "Palisade", "#7d5c3c", { link: "palisade", paint: 1, isNew: 1, say: "Sharpened logs. Joins itself." }),
  keep: T("Defense", "Keep", "#a89e8c", { lit: 1, isNew: 1, say: "The last strong house." }),
  barracks: T("Defense", "Barracks", "#a9744f", { lit: 1, say: "Trains swordsmen and spearmen." }),
  range: T("Defense", "Archery Range", "#8f9a5c", { lit: 1, isNew: 1, say: "Trains archers." }),
  archer: T("Defense", "Archer Post", "#7d8c5c", { lit: 1 }),
  watchfire: T("Defense", "Watchfire", "#e07b39", { isNew: 1, say: "An iron basket that burns all night." }),
  ballista: T("Defense", "Ballista", "#7a5a3a"),
  catapult: T("Defense", "Catapult", "#6a4a2a"),
  moat: T("Defense", "Moat", "#3a6ea8", { surface: 8, water: 1, paint: 1 }),
  bridge: T("Defense", "Bridge", "#a98a5f", { surface: 9, water: 1, paint: 1, say: "Lay it across water." }),
  house: T("Housing", "House", "#c8a165", { lit: 1 }),
  cottage: T("Housing", "Cottage", "#d8c49a", { lit: 1 }),
  townhouse: T("Housing", "Townhouse", "#d9b99a", { lit: 1, isNew: 1, say: "Tall and narrow. A row of them makes a street." }),
  roundhouse: T("Housing", "Roundhouse", "#b8a27a", { lit: 1, isNew: 1 }),
  manor: T("Housing", "Manor", "#b8a8c8", { lit: 1 }),
  inn: T("Housing", "Inn", "#c89a6a", { lit: 1 }),
  farm: T("Resources", "Farm Field", "#6f9e3f", { surface: 1, paint: 1 }),
  orchard: T("Resources", "Orchard", "#4f8e3f", { surface: 2, paint: 1 }),
  pasture: T("Resources", "Pasture", "#8fae4f", { surface: 3, paint: 1 }),
  vineyard: T("Resources", "Vineyard", "#5a7a3a", { surface: 10, paint: 1 }),
  lumber: T("Resources", "Lumber Camp", "#8a6a45", { lit: 1 }),
  mine: T("Resources", "Mine", "#5a5a5a"),
  quarry: T("Resources", "Quarry", "#9a958c", { surface: 13, paint: 1 }),
  well: T("Resources", "Well", "#7a8a9a"),
  windmill: T("Resources", "Windmill", "#d8c8a8", { lit: 1 }),
  watermill: T("Resources", "Watermill", "#a0907a", { lit: 1, isNew: 1, say: "Its wheel turns. Put it by water." }),
  greenhouse: T("Resources", "Greenhouse", "#a8d8c8", { lit: 1, isNew: 1 }),
  sawmill: T("Resources", "Sawmill", "#a07a4c", { isNew: 1, lit: 1, say: "Timber goes in, beams and planks come out." }), forester: T("Resources", "Forester", "#5f7f45", { isNew: 1, say: "Sets a sapling by every stump, so the woods come back." }), winery: T("Resources", "Press House", "#7a4a5c", { isNew: 1, lit: 1, say: "Grapes from your vineyards are trodden and pressed here, and become wine." }), curing: T("Resources", "Curing Barn", "#8d7648", { isNew: 1, lit: 1, say: "Hemp tops hang here till they are dry, and come out as smokeleaf." }), weaver: T("Resources", "Weaver", "#5f7fa0", { isNew: 1, lit: 1, say: "Hemp is soaked, spun, woven and dyed: cloth." }), tailor: T("Resources", "Tailor", "#a8555c", { isNew: 1, lit: 1, say: "Cloth becomes tunics and cloaks your people wear." }),
  hunter: T("Resources", "Hunter's Lodge", "#6f5a3c", { lit: 1, isNew: 1, say: "Put it out by the woods or on open land: that is where the deer are." }), falconry: T("Resources", "Falconry", "#6d7480", { isNew: 1, lit: 1, say: "Hawks bring small game and feathers, and by day they see raiders first." }), kennels: T("Resources", "Kennels", "#8a6442", { isNew: 1, lit: 1, say: "With hounds your hunters bring home more, and at night the hounds smell raiders first. They want grain." }), dairy: T("Resources", "Dairy", "#e6d9b0", { isNew: 1, lit: 1, say: "Goats of its own, and the milk of your pastures. Your children drink it, and the rest becomes cheese, which keeps." }), smokehouse: T("Resources", "Smokehouse", "#97543c", { isNew: 1, lit: 1, say: "Fish and meat hang in the smoke until they keep. In winter your people live on them, and when the granary is empty nobody goes hungry." }), saltworks: T("Resources", "Saltworks", "#dfe3df", { isNew: 1, lit: 1, say: "Brine from a well, boiled down to salt over a long fire. No mine has to be dug for it." }), goldsmith: T("Resources", "Goldsmith", "#e0b048", { isNew: 1, lit: 1, say: "Silver and coins become cups, chains and rings. Married people wear them, and traders pay well for the rest. From level 4 he has a strongroom." }), scriptorium: T("Resources", "Scriptorium", "#c6bca8", { isNew: 1, lit: 1, say: "Books, written by hand on skins. With a school or a library your people learn to read from them, and clerks who read bring in more gold." }),
  beehive: T("Resources", "Beehive", "#e0b83a"),
  haystack: T("Resources", "Haystack", "#d8b45a", { isNew: 1 }),
  dock: T("Resources", "Dock", "#8a6a4a"),
  market: T("Town", "Market", "#d9b45b", { lit: 1 }),
  forge: T("Town", "Forge", "#6e6e6e", { lit: 1, say: "Ore from the mine is smelted into iron here." }), kiln: T("Town", "Brick kiln", "#a4523a", { isNew: 1, lit: 1, say: "Clay is fired into bricks, roof tiles and pots here." }), cooper: T("Town", "Cooper", "#8a6238", { isNew: 1, lit: 1, say: "Planks are bent over a fire into barrels here." }), joiner: T("Town", "Joiner", "#a87a48", { isNew: 1, lit: 1, say: "Planks are made into chairs, tables and beds here." }), gaming: T("Town", "Gaming house", "#7a2c34", { isNew: 1, lit: 1, say: "Dice, cards and, from level 3, a cockfight ring in the yard." }), firehouse: T("Town", "Firehouse", "#8f4227", { isNew: 1, lit: 1, say: "Buckets, ladders, hooks and a water cart stand ready here. Fires are rarer, and sooner out." }), glassworks: T("Town", "Glassworks", "#8fb79c", { isNew: 1, lit: 1, say: "Sand is melted and blown into glass here, for the windows of your town." }), limekiln: T("Town", "Lime kiln", "#c9c3b5", { isNew: 1, lit: 1, say: "Limestone is burnt to lime here, for mortar and plaster." }), masonry: T("Town", "Masons' yard", "#cbc2ad", { isNew: 1, lit: 1, say: "Rough stone goes in and squared blocks come out." }), dyehouse: T("Town", "Dyers", "#244c80", { isNew: 1, lit: 1, say: "Blue, red and yellow dye, from woad, madder and weld." }), apothecary: T("Town", "Apothecary", "#5b7a3c", { isNew: 1, lit: 1, say: "Herbs from the garden are made into medicine." }), smithy: T("Town", "Blacksmith", "#5a5f68", { isNew: 1, lit: 1, say: "Tools for every trade, and weapons, horseshoes and armor as the smithy grows." }), serai: T("Town", "Caravanserai", "#cdb083", { isNew: 1, lit: 1, say: "A walled court where traders from far away are taken in and fed. Well hosted, they stay longer and ask less." }), sty: T("Resources", "Pigsty", "#8a6a52", { isNew: 1, say: "Ham, lard and hides. With a wood near by the pigs live on acorns and cost you nothing." }), coop: T("Resources", "Henhouse", "#c9a35c", { isNew: 1, say: "Eggs every day for a handful of grain, and feathers for arrows." }), tannery: T("Town", "Tannery", "#7a4a2a", { isNew: 1, lit: 1, say: "Hides become leather in pits of oak bark, and leather becomes boots and saddles." }), redlantern: T("Town", "The Red Lantern", "#a5322c", { isNew: 1, lit: 1, say: "Opens at dusk, for grown men and women. Good for the mood and the purse. The one who keeps it hears of trouble early." }), ropewalk: T("Town", "Ropewalk", "#b8995e", { isNew: 1, lit: 1, say: "Hemp becomes rope, in a straight line five tiles long. Mines, quarries, docks and builders haul with it." }), bowyer: T("Town", "Bowyer", "#7a5a3c", { isNew: 1, lit: 1, say: "Bows of yew and ash, and strings twisted from linen thread. For your archers." }), chandler: T("Town", "Candlemaker", "#d8b85c", { isNew: 1, lit: 1, say: "Candles from lard or beeswax, one for every table." }), charcoal: T("Resources", "Charcoal Burner", "#4a4038", { isNew: 1, say: "Timber smolders under earth for days and becomes charcoal, which gets more iron out of the ore." }),
  granary: T("Town", "Granary", "#cbb26a"),
  stable: T("Defense", "Stable", "#9c7a4d", { lit: 1, say: "Trains riders and knights." }),
  library: T("Town", "Library", "#7a6aa8", { lit: 1 }),
  townhall: T("Town", "Town Hall", "#c8b88a", { lit: 1 }),
  clocktower: T("Town", "Clock Tower", "#c9b18a", { lit: 1, isNew: 1, say: "Its hands keep the real time." }),
  chapel: T("Town", "Chapel", "#e8e0d0", { lit: 1 }),
  workshop: T("Town", "Workshop", "#a88a6a", { lit: 1 }),
  warehouse: T("Town", "Warehouse", "#9a7a5a", { lit: 1 }),
  tavern: T("Town", "Tavern", "#b87a4a", { lit: 1 }),
  bakery: T("Town", "Bakery", "#e0b070", { lit: 1 }),
  brewery: T("Town", "Brewery", "#b07a3a", { lit: 1 }),
  healer: T("Town", "Healer", "#e8e8e0", { lit: 1 }),
  school: T("Town", "School", "#d8c88a", { lit: 1 }),
  bank: T("Town", "Bank", "#d8d0b0", { lit: 1 }),
  embassy: T("Town", "Embassy", "#c8b8d8", { lit: 1 }),
  bathhouse: T("Town", "Bathhouse", "#a8c8d8", { lit: 1, say: "Your people wash in hot water here. It wants firewood." }), graveyard: T("Town", "Graveyard", "#7f8a6a", { isNew: 1, lit: 1, say: "Your dead lie here, each under a stone with their name." }),
  road: T("Land", "Road", "#b49b6d", { surface: 4, paint: 1 }),
  street: T("Land", "Cobble Street", "#a8a096", { surface: 11, paint: 1, isNew: 1 }),
  plaza: T("Land", "Plaza", "#c8c0b0", { surface: 5, paint: 1 }),
  garden: T("Land", "Garden", "#5d9e6a", { surface: 6, paint: 1 }),
  pond: T("Land", "Pond", "#4a90c8", { surface: 7, water: 1, paint: 1 }),
  fence: T("Land", "Fence", "#a98a5f", { link: "fence", paint: 1 }),
  hedge: T("Land", "Hedge", "#4d7a3c", { link: "hedge", paint: 1, isNew: 1 }),
  arch: T("Land", "Archway", "#c8bca4", { isNew: 1 }),
  torch: T("Land", "Torch", "#ff8c42"),
  lantern: T("Land", "Street Lantern", "#ffc46b", { isNew: 1 }),
  fountain: T("Land", "Fountain", "#7ab8d8"),
  statue: T("Land", "Statue", "#b8b8c0"),
  banner: T("Land", "Banner", "#c9a227"),
  tree: T("Nature", "Tree", "#2e6b34", { flora: "oak" }),
  pine: T("Nature", "Pine", "#2c5a40", { flora: "pine", isNew: 1 }),
  birch: T("Nature", "Birch", "#8fae5c", { flora: "birch", isNew: 1 }),
  willow: T("Nature", "Willow", "#7f9f52", { flora: "willow", isNew: 1 }),
  blossom: T("Nature", "Blossom Tree", "#eaa7bd", { flora: "blossom", isNew: 1 }),
  boulder: T("Nature", "Boulder", "#8d8a84", { isNew: 1 }),
  reeds: T("Nature", "Reeds", "#9aa35a", { isNew: 1 }),
  meadow: T("Nature", "Wildflowers", "#d9a6c8", { surface: 14, paint: 1, isNew: 1 }),
  lavender: T("Nature", "Lavender", "#8f7fc4", { surface: 15, paint: 1, isNew: 1 }),
  stall: T("Life", "Market Stall", "#d8804a", { isNew: 1 }),
  cart: T("Life", "Cart", "#8a6238", { isNew: 1 }),
  campfire: T("Life", "Campfire", "#ff8a3a", { isNew: 1 }),
  tent: T("Life", "Tent", "#e2d3b0", { isNew: 1 }),
  brazier: T("Decor", "Brazier", "#c9752f", { lit: 1, isNew: 1 }),
  flowers: T("Decor", "Flower Bed", "#c2566e", { isNew: 1 }),
  planter: T("Decor", "Potted Tree", "#5a8a44", { isNew: 1 }),
  rosearch: T("Decor", "Rose Arch", "#d98a94", { isNew: 1 }),
  pergola: T("Decor", "Pergola", "#7d9a52", { isNew: 1 }),
  rosegarden: T("Decor", "Rose Garden", "#c23b4a", { isNew: 1 }),
  rider: T("Decor", "The Rider", "#6f9a86", { say: "Lord Joseph on his horse. Stone, then bronze, then gold.", isNew: 1 }),
  bench: T("Decor", "Bench", "#8a6442", { isNew: 1 }),
  sundial: T("Decor", "Sundial", "#ddd4c1", { isNew: 1 }),
  signpost: T("Decor", "Signpost", "#a07a50", { isNew: 1 }),
  barrels: T("Decor", "Barrels", "#7a5636", { isNew: 1 }),
  crates: T("Decor", "Crates", "#a77f52", { isNew: 1 }),
  woodpile: T("Decor", "Firewood", "#8b6540", { isNew: 1 }),
  weapons: T("Decor", "Weapon Rack", "#6f7378", { isNew: 1 }),
  target: T("Decor", "Training Dummies", "#c9a75a", { isNew: 1 }),
  scarecrow: T("Decor", "Scarecrow", "#b8965a", { isNew: 1 }),
  theater: T("Wonder", "Theater", "#d8a8b8", { lit: 1 }),
  observatory: T("Wonder", "Observatory", "#8a9ac8", { lit: 1 }),
  shrine: T("Wonder", "Shrine", "#e8d8a8"),
  beacon: T("Wonder", "The Beacon", "#e8d9a8", { lit: 1, isNew: 1, say: "Ten stages and several weeks. At night its light goes over your whole land." }),
  lighthouse: T("Wonder", "Lighthouse", "#e8e0d0", { lit: 1 }),
  eldertree: T("Wonder", "Elder Tree", "#5f8f3f", { isNew: 1, say: "Old before the first wall." }),
  aqueduct: T("Wonder", "Aqueduct", "#c9bba0", { link: "aqueduct", paint: 1, isNew: 1, say: "Arches that carry water. Joins itself." }),
  magetower: T("Wonder", "Mages' tower", "#6f8fb0", { lit: 1, isNew: 1, say: "They study what can be learned, and a little of what can't." }),
  orrery: T("Wonder", "Orrery", "#d9b45b", { isNew: 1, say: "Brass rings that never stop turning." }),
  cascade: T("Wonder", "Cascade", "#8fc4d6", { isNew: 1, say: "Water falling over stone." })
};
/* the tiles beside a wall tower that belong to it: its guardhouse and its yard. Never a piece of its own, so no list shows it, and the walls next to them don't take them for tower */
Object.defineProperty(TYPES, "annex", { value: T("Defense", "Tower", "#978c7c"), enumerable: false });
export const under = (b, x, y) => (b.type === "tower" && (x !== b.x || y !== b.y) ? "annex" : b.type);
export const isSurface = (t) => !!(TYPES[t] && TYPES[t].surface);
export const isWater = (t) => !!(TYPES[t] && TYPES[t].water);
export const isBuilding = (t) => !!TYPES[t] && !TYPES[t].surface && !TYPES[t].link && !TYPES[t].flora;
export const WALL_H = 0.6;   // one wall level, in tiles
export const plotOf = (plots, x, y) => plots.find((p) => x >= p.center[0] - p.radius && x < p.center[0] + p.radius && y >= p.center[1] - p.radius && y < p.center[1] + p.radius) || null;
/* what may share a tile: walls stack on walls, and one stair may stand on a wall */
export const share = (a, b) => (a === "wall" && (b === "wall" || b === "stairs")) || (a === "stairs" && b === "wall");

/* ---------- how much ground a building takes ----------
   One tile is the ground of one small house. A bigger building covers more: tiles across its front, then front to back. Anything not listed
   stands on a single tile. A block that covers more than its own tile says so: foot: [tiles left of x, tiles above y, width, depth, facing].
   Facing: 0 south (down the map's y), 1 east, 2 north, 3 west. A big building from before 22 Dec 2026 without a foot is still one tile. */
export const FOOT = { keep: [7, 7], barracks: [4, 3], range: [4, 3], manor: [3, 3], inn: [2, 2], lumber: [3, 2], mine: [3, 3], windmill: [2, 2], watermill: [2, 2], greenhouse: [3, 2], market: [3, 3], forge: [2, 2], granary: [2, 2], stable: [3, 2], library: [3, 3], townhall: [5, 4], clocktower: [2, 2], chapel: [3, 2], workshop: [2, 2], warehouse: [3, 2], tavern: [2, 2], brewery: [3, 2], healer: [2, 2], school: [3, 2], bank: [3, 2], embassy: [3, 3], bathhouse: [3, 3], theater: [5, 5], observatory: [3, 3], magetower: [4, 4], lighthouse: [3, 3], beacon: [13, 13], shrine: [2, 2], eldertree: [3, 3], orrery: [3, 3], fountain: [2, 2], sawmill: [3, 2], forester: [2, 2], curing: [2, 2], winery: [3, 2], smithy: [3, 3], kiln: [3, 3], limekiln: [3, 3], glassworks: [3, 3], cooper: [3, 3], joiner: [3, 3], gaming: [3, 3], firehouse: [3, 3], graveyard: [3, 3], falconry: [3, 3], kennels: [3, 3], dairy: [3, 3], smokehouse: [3, 3], saltworks: [3, 3], goldsmith: [3, 3], scriptorium: [3, 3], masonry: [3, 3], dyehouse: [3, 3], apothecary: [3, 3], charcoal: [2, 2], serai: [4, 4], sty: [2, 2], coop: [2, 1], tannery: [3, 2], chandler: [2, 2], ropewalk: [5, 2], bowyer: [2, 2], redlantern: [3, 2], weaver: [3, 2], tailor: [2, 2], pergola: [2, 2], rider: [2, 2], rosegarden: [3, 3] };
export const footFor = (type, rot = 0) => { const f = FOOT[type]; if (!f) return null; const [w, d] = rot & 1 ? [f[1], f[0]] : f; return [(w - 1) >> 1, (d - 1) >> 1, w, d, rot & 3]; };
/* the buildings he can size: homes all of a piece, and the others by what he adds round them (plan.js). Not what runs (walls, fences), grows, or is only set down */
const ADDS = new Set(["hunter", "sawmill", "forester", "curing", "winery", "smithy", "kiln", "limekiln", "glassworks", "cooper", "joiner", "gaming", "firehouse", "graveyard", "falconry", "kennels", "dairy", "smokehouse", "saltworks", "goldsmith", "scriptorium", "masonry", "dyehouse", "apothecary", "charcoal", "serai", "sty", "coop", "tannery", "chandler", "ropewalk", "bowyer", "redlantern", "weaver", "tailor", "tower", "barracks", "range", "stable", "archer", "keep", "watchfire", "ballista", "catapult", "manor", "inn", "roundhouse", "lumber", "mine", "windmill", "watermill", "greenhouse", "market", "forge", "granary", "warehouse", "library", "townhall", "clocktower", "chapel", "workshop", "tavern", "bakery", "brewery", "healer", "school", "bank", "embassy", "bathhouse", "theater", "observatory", "magetower", "shrine", "lighthouse", "orrery", "well", "fountain", "statue", "dock"]);
export const homely = (t) => SIZED.has(t), sizable = (t) => SIZED.has(t) || ADDS.has(t);
/* the ground the building itself has, tiles across and deep; null for a home */
export const coreFor = (type) => homely(type) ? null : FOOT[type] || [1, 1];
/* what it is before he adds anything */
export const plainPlan = (type, rot = 0) => { if (homely(type)) return SIZED.get(type); const [a, b] = coreFor(type), [w, d] = rot & 1 ? [b, a] : [a, b]; return Array(d).fill("c".repeat(w)).join("/"); };
export const planOf = (b) => b.foot && b.foot[5] || plainPlan(b.type, b.foot ? b.foot[4] : b.rotation || 0);
/* the foot a plan is stored with: a building as it comes has the foot it always had */
/* a tower he has sized keeps its plan even when it is plain again */
export const footOf = (type, t, i, j, face) => type !== "tower" && t === plainPlan(type, face) ? homely(type) ? null : footFor(type, face) : planFoot(t, i, j, face);
export const tilesOf = (b) => { if (!b.foot) return [[b.x, b.y]]; const [l, t, w, d, , plan] = b.foot, o = [], p = plan ? readPlan(plan) : null; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (!p || p.at(i, j)) o.push([b.x - l + i, b.y - t + j]); return o; };
/* soft ground and plants make way for a building that covers them. They stay in the world and show again when it goes */
export const gives = (t) => { const T = TYPES[t]; return !!T && (!!T.flora || t === "hedge" || t === "reeds" || t === "boulder" || !!T.surface && !T.water && !["road", "street", "quarry", "bridge"].includes(t)); };
/* a foot that could be right: whole numbers, its own tile inside it, the size its type has */
export const goodFoot = (b) => { const f = b.foot; if (!f) return true; if (Array.isArray(f) && f.length === 6) { /* one he sized himself */ if (!sizable(b.type) || !goodPlan(f[5], coreFor(b.type)) || !f.slice(0, 5).every(Number.isInteger)) return false; const p = readPlan(f[5]); return p.w === f[2] && p.d === f[3] && f[4] >= 0 && f[4] < 4 && f[0] >= 0 && f[1] >= 0 && p.at(f[0], f[1]) > 0; } if (!Array.isArray(f) || f.length !== 5 || !f.every(Number.isInteger)) return false; const [l, t, w, d, r] = f, F = FOOT[b.type]; return !!F && r >= 0 && r < 4 && l >= 0 && t >= 0 && l < w && t < d && (r & 1 ? w === F[1] && d === F[0] : w === F[0] && d === F[1]); };
export const footCode = (f) => { if (!f) return 0; /* more ground than the small count has room for */ if (!f[5] && (f[2] > 7 || f[3] > 7)) return `w${f.slice(0, 5).join("_")}`; if (f[5] && (f[2] > 7 || f[3] > 7 || /[a-z]/.test(f[5]))) return `e${f[0]}_${f[1]}_${f[4]}.${f[5]}`; const n = 1 + f[0] + f[1] * 8 + f[2] * 64 + f[3] * 512 + f[4] * 4096; return f[5] ? n + "." + f[5] : n; };
export const footFrom = (c) => typeof c === "string" && c[0] === "w" ? (/^w\d+(_\d+){4}$/.test(c) ? c.slice(1).split("_").map(Number) : [0, 0, 0, 0, 0]) : typeof c === "string" && c[0] === "e" ? ((m) => { if (!m) return [0, 0, 0, 0, 0]; const p = readPlan(m[4]); return [+m[1], +m[2], p.w, p.d, +m[3], m[4]]; })(/^e(\d+)_(\d+)_(\d)\.([0-3gcdef/]+)$/.exec(c)) : typeof c === "string" && c.includes(".") ? [...footFrom(+c.split(".")[0]), c.split(".")[1]] : c ? (c--, [c & 7, (c >> 3) & 7, (c >> 6) & 7, (c >> 9) & 7, (c >> 12) & 3]) : null;
/* what is seen on a tile with these pieces on it, in the order they were set: the top one, or the wall with its height and the stair up it */
export function shows(s) { const walls = s.filter((v) => v.type === "wall").length, t = walls ? s[walls - 1] : s[s.length - 1], up = walls && s.find((v) => v.type === "stairs"); return { type: t ? t.type : null, level: t ? t.level : 0, rot: t ? t.rotation : 0, stack: walls, steps: up ? 1 + (up.rotation & 3) : 0 }; }
/* water-adjacent placement requirement (e.g. watermill wheel must touch river, pond or moat) */
export const needsWater = (t) => t === "watermill";
export function hasAdjacentWater(tiles, isWetTile) { const own = new Set(tiles.map(([x, y]) => x + "," + y)); for (const [x, y] of tiles) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!own.has(nx + "," + ny) && isWetTile(nx, ny)) return true; } return false; }
