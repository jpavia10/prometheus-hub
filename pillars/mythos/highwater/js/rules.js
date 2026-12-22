/* Highwater's rules, all in one place: what can be built and what it costs, who does what, who fights how. No drawing here. */
export const RES = ["wood", "stone", "food", "iron", "gold"];
export const START = { wood: 160, stone: 60, food: 140, iron: 0, gold: 60 }, SETTLERS = 8, DAY = 600, SEASON_DAYS = 3, SEASONS = ["spring", "summer", "autumn", "winter"];
/* w is across the front, d is front to back, in tiles of two metres. time is seconds for one pair of hands */
export const B = {
  hall: { name: "Hall", cat: "Town", w: 6, d: 6, cost: {}, time: 26, beds: 10, holds: { wood: 260, stone: 260, food: 260, iron: 120 }, jobs: 3, job: "forage", hp: 900, one: 1, say: "The heart of the town. Everything starts here." },
  house: { name: "House", cat: "Town", w: 3, d: 3, cost: { wood: 30 }, time: 26, beds: 4, hp: 260, say: "A home for four. New settlers sail in when there's a bed." },
  longhouse: { name: "Big house", cat: "Town", w: 4, d: 3, cost: { wood: 50, stone: 40 }, time: 44, beds: 9, hp: 420, say: "Home for nine under one slate roof." },
  well: { name: "Well", cat: "Town", w: 2, d: 2, cost: { stone: 20 }, time: 14, hp: 160, joy: 4, say: "Clean water close by. People like it." },
  tavern: { name: "Tavern", cat: "Town", w: 4, d: 4, cost: { wood: 70, stone: 40, gold: 30 }, time: 50, jobs: 1, job: "keep", hp: 380, joy: 14, say: "Somewhere to sit in the evening. Happy people work faster." },
  statue: { name: "Statue", cat: "Town", w: 2, d: 2, cost: { stone: 60, gold: 40 }, time: 40, hp: 300, joy: 7, say: "Something to be proud of." },
  bridge: { name: "Bridge", cat: "Town", w: 1, d: 1, cost: { wood: 8 }, time: 6, hp: 500, flat: 1, bridge: 1, say: "Draw it from one bank to the other." },
  torch: { name: "Torch", cat: "Town", w: 1, d: 1, cost: { wood: 3 }, time: 3, hp: 30, say: "Light after dark." },
  garden: { name: "Flowers", cat: "Town", w: 1, d: 1, cost: { wood: 2 }, time: 3, hp: 20, joy: 1, say: "A little colour." },
  woodcutter: { name: "Woodcutter", cat: "Gather", w: 4, d: 3, cost: { wood: 20 }, time: 20, jobs: 3, job: "wood", reach: 34, hp: 240, say: "Fells real trees and carries the logs home. Put it beside the woods." },
  forester: { name: "Forester", cat: "Gather", w: 3, d: 3, cost: { wood: 35 }, time: 24, jobs: 2, job: "plant", reach: 17, hp: 200, say: "Plants new trees, so the woods never run out." },
  quarry: { name: "Quarry", cat: "Gather", w: 5, d: 5, cost: { wood: 45 }, time: 34, jobs: 4, job: "stone", near: "stone", hp: 420, say: "Cuts stone. It has to stand at the grey rocks." },
  mine: { name: "Iron mine", cat: "Gather", w: 5, d: 4, cost: { wood: 60, stone: 30 }, time: 44, jobs: 4, job: "iron", near: "iron", hp: 420, say: "Digs iron for swords and mail. It has to stand at the rust-red rocks." },
  field: { name: "Wheat field", cat: "Food", w: 5, d: 5, cost: { wood: 15 }, time: 16, jobs: 2, job: "farm", hp: 120, flat: 1, say: "Sown in spring, cut when it's gold. Rests in winter." },
  pasture: { name: "Sheep pasture", cat: "Food", w: 5, d: 5, cost: { wood: 40 }, time: 22, jobs: 1, job: "herd", hp: 160, flat: 1, say: "A steady living, winter too." },
  fisher: { name: "Fisher's hut", cat: "Food", w: 3, d: 3, cost: { wood: 30 }, time: 22, jobs: 2, job: "fish", shore: 1, hp: 200, say: "Fish all year. Put it at the edge of the river, the lake or the sea." },
  mill: { name: "Windmill", cat: "Food", w: 3, d: 3, cost: { wood: 60, stone: 40 }, time: 44, jobs: 1, job: "mill", hp: 380, say: "Turns wheat into flour: half as much food again from every field." },
  granary: { name: "Granary", cat: "Store", w: 3, d: 3, cost: { wood: 50 }, time: 28, holds: { food: 400 }, hp: 300, say: "Keeps 400 more food, up where the rats can't climb." },
  storehouse: { name: "Storehouse", cat: "Store", w: 5, d: 4, cost: { wood: 60 }, time: 32, holds: { wood: 400, stone: 400, iron: 200 }, hp: 360, say: "Room for much more wood, stone and iron. Put it near the work." },
  market: { name: "Market", cat: "Store", w: 5, d: 5, cost: { wood: 70, stone: 30 }, time: 44, jobs: 2, job: "trade", hp: 360, joy: 4, say: "Brings in gold, and swaps what you have for what you need." },
  smithy: { name: "Smithy", cat: "Store", w: 4, d: 3, cost: { wood: 50, stone: 50 }, time: 44, jobs: 1, job: "smith", hp: 380, say: "Better blades, bows and mail for everyone who fights." },
  barracks: { name: "Barracks", cat: "Defend", w: 6, d: 5, cost: { wood: 80, stone: 60 }, time: 60, trains: ["sword", "spear"], hp: 700, say: "Trains swordsmen and spearmen." },
  range: { name: "Archery range", cat: "Defend", w: 6, d: 5, cost: { wood: 100, stone: 20 }, time: 54, trains: ["bow"], hp: 460, say: "Trains archers." },
  stable: { name: "Stable", cat: "Defend", w: 6, d: 4, cost: { wood: 110, stone: 30, gold: 30 }, time: 60, trains: ["rider", "knight"], hp: 520, say: "Trains riders, and knights once you have iron." },
  spire: { name: "Mage's tower", cat: "Defend", w: 3, d: 3, cost: { stone: 140, wood: 40, gold: 120 }, time: 80, trains: ["mage"], hp: 620, say: "Trains mages: fire from the sky, and light that heals." },
  watchtower: { name: "Watchtower", cat: "Defend", w: 2, d: 2, cost: { wood: 30, stone: 50 }, time: 40, tower: 1, hp: 520, say: "Watches for raiders and shoots at them by itself." },
  wall: { name: "Stone wall", cat: "Defend", w: 1, d: 1, cost: { stone: 3 }, time: 4, hp: 420, line: 1, say: "Draw it with a finger: straight, slanted or curved." },
  steps: { name: "Wall stairs", cat: "Defend", w: 1, d: 1, cost: { stone: 15 }, time: 12, hp: 320, stair: 1, say: "Put them against a stone wall, then send soldiers up." },
  palisade: { name: "Palisade", cat: "Defend", w: 1, d: 1, cost: { wood: 3 }, time: 3, hp: 160, line: 1, say: "A quick wall of sharpened logs." },
  gate: { name: "Gate", cat: "Defend", w: 1, d: 1, cost: { wood: 12, stone: 8 }, time: 10, hp: 360, line: 1, gate: 1, say: "Put it in a wall. Your people pass, raiders don't." },
};
export const CATS = ["Town", "Gather", "Food", "Store", "Defend"];
export const U = {
  sword: { name: "Swordsman", at: "barracks", cost: { food: 20, gold: 12, iron: 6 }, time: 14, hp: 115, dmg: 13, arm: 3, reach: .95, cd: 1.15, v: 1.55, body: "sword", gear: ["swordg", "shield"], melee: 1, say: "Holds the line." },
  spear: { name: "Spearman", at: "barracks", cost: { food: 20, wood: 12, gold: 6 }, time: 11, hp: 90, dmg: 9, arm: 1, reach: 1.35, cd: 1.25, v: 1.6, body: "spear", gear: ["spearg", "shield"], melee: 1, bonus: { horse: 16 }, say: "Stops anyone on a horse." },
  bow: { name: "Archer", at: "range", cost: { food: 18, wood: 16, gold: 8 }, time: 13, hp: 58, dmg: 10, arm: 0, reach: 11, cd: 1.9, v: 1.65, body: "bow", gear: ["bowg"], shot: "arrow", say: "Hits from far away. Keep them behind someone." },
  rider: { name: "Rider", at: "stable", cost: { food: 36, gold: 22 }, time: 16, hp: 110, dmg: 12, arm: 1, reach: 1.25, cd: 1.1, v: 3.5, body: "spear", gear: ["spearg"], horse: "mount", melee: 1, bonus: { shot: 10 }, say: "Fast. Runs archers down." },
  knight: { name: "Knight", at: "stable", cost: { food: 50, gold: 40, iron: 18 }, time: 24, hp: 190, dmg: 20, arm: 4, reach: 1.35, cd: 1.25, v: 3.0, body: "knight", gear: ["lance", "shield"], horse: "warhorse", melee: 1, bonus: { shot: 8 }, say: "Slow to train, hard to stop." },
  mage: { name: "Mage", at: "spire", cost: { food: 30, gold: 70 }, time: 26, hp: 60, dmg: 22, arm: 0, reach: 9.5, cd: 3.2, v: 1.5, body: "mage", gear: ["staff"], shot: "fire", area: 1.7, say: "Throws fire. Can also call down a storm of it, or heal your people." },
  raider: { name: "Raider", hp: 72, dmg: 9, arm: 0, reach: .95, cd: 1.3, v: 1.5, body: "raider", gear: ["club", "shield"], melee: 1, foe: 1 },
  hunter: { name: "Raider archer", hp: 48, dmg: 7, arm: 0, reach: 9, cd: 2.2, v: 1.55, body: "hunter", gear: ["bowg"], shot: "arrow", foe: 1 },
  chief: { name: "Raider chief", hp: 260, dmg: 22, arm: 3, reach: 1.15, cd: 1.6, v: 1.45, body: "raider", gear: ["axe", "shield"], melee: 1, foe: 1, big: 1.25 },
};
export const ARTS = { rain: { name: "Rain of fire", cost: 0, cd: 45, reach: 14, r: 3.4, dmg: 46, say: "Fire falls where you point." }, heal: { name: "Healing light", cd: 35, reach: 12, r: 4, heal: 60, say: "Everyone of yours in the light is mended." } };
export const FORGE = [
  { id: "blade", name: "Sharper blades", cost: { iron: 40, gold: 30 }, say: "Swords, spears and lances hit a quarter harder." }, { id: "mail", name: "Thicker mail", cost: { iron: 60, gold: 40 }, say: "Everyone who fights takes less from every blow." },
  { id: "string", name: "Better bows", cost: { wood: 60, iron: 20, gold: 30 }, say: "Arrows fly further and hit harder." }, { id: "tools", name: "Steel tools", cost: { iron: 50, gold: 20 }, say: "Woodcutters, quarrymen and miners work a quarter faster." }];
export const TRADE = { wood: [2.6, 1.2], stone: [3.2, 1.6], food: [2.4, 1.0], iron: [6, 3.2] }; /* gold for one: to buy, to sell */
/* what to do next, for someone who has never played: each is checked by the game, and pays a little */
export const STEPS = [
  { id: "hall", say: "Choose where your hall goes", why: "It's free. Everything else starts there, so pick open ground near trees and water.", show: "hall", ok: (s) => s.builds.some((b) => b.type === "hall"), pay: { wood: 20 } },
  { id: "wood", say: "Build a woodcutter by the trees", why: "Wood builds everything else.", show: "woodcutter", ok: (s) => s.has("woodcutter"), pay: { wood: 30 } },
  { id: "homes", say: "Build two houses", why: "New settlers sail in when there's a bed for them.", show: "house", ok: (s) => s.count("house") >= 2, pay: { food: 40 } },
  { id: "food", say: "Find a way to feed everyone", why: "A fisher's hut on the water works all year. Fields give more, but not in winter.", show: "fisher", ok: (s) => s.has("fisher") || s.has("field") || s.has("pasture"), pay: { food: 40 } },
  { id: "granary", say: "Build a granary", why: "Food you can't store is food you lose.", show: "granary", ok: (s) => s.has("granary"), pay: { gold: 30 } },
  { id: "stone", say: "Open a quarry at the grey rocks", why: "You need stone for towers, walls and the big buildings.", show: "quarry", ok: (s) => s.has("quarry"), pay: { stone: 40 } },
  { id: "store", say: "Build a storehouse near the work", why: "Shorter walks, and room for more.", show: "storehouse", ok: (s) => s.has("storehouse"), pay: { gold: 30 } },
  { id: "army", say: "Build a barracks and train three soldiers", why: "Raiders live in the woods and the hills. Sooner or later they'll come.", show: "barracks", ok: (s) => s.people.filter((p) => p.side === 0 && p.unit).length >= 3, pay: { gold: 40 } },
  { id: "bows", say: "Build an archery range", why: "A few archers behind a few swords beat either alone.", show: "range", ok: (s) => s.has("range"), pay: { gold: 40 } },
  { id: "walls", say: "Put an archer up on a wall", why: "Build a stone wall and a flight of stairs against it. Choose your archers and tap the wall. From up there they shoot further and are harder to hit.", show: "steps", ok: (s) => s.people.some((p) => p.side === 0 && p.wp && p.h != null && !p.path), pay: { stone: 60, gold: 30 } },
  { id: "camp", say: "Drive the raiders out of a camp", why: "Choose your soldiers, then tap the camp. The nearest is the old one on the southwest coast.", ok: (s) => s.camps.some((c) => c.done), pay: { gold: 80, iron: 30 } },
  { id: "bridge", say: "Build a bridge over the river", why: "Iron, stone and berries are on the far side. So is a raider camp, and a bridge works both ways.", show: "bridge", ok: (s) => s.has("bridge"), pay: { wood: 60, gold: 40 } },
  { id: "iron", say: "Open an iron mine at the red rocks", why: "Iron makes swordsmen and knights.", show: "mine", ok: (s) => s.has("mine"), pay: { gold: 50 } },
  { id: "horse", say: "Build a stable and ride out", why: "Riders cross the map in no time.", show: "stable", ok: (s) => s.people.some((p) => p.side === 0 && p.unit && U[p.unit].horse), pay: { gold: 60 } },
  { id: "mage", say: "Raise a mage's tower", why: "Fire from the sky, and light that heals.", show: "spire", ok: (s) => s.people.some((p) => p.unit === "mage"), pay: { gold: 80 } },
  { id: "free", say: "Clear every camp", why: "Then the whole valley is yours.", ok: (s) => s.camps.every((c) => c.done), pay: { gold: 200 } }];
/* the ship: seconds to sail in, to unload, and to leave */
export const SHIP = { in: 26, stay: 10, out: 30 };
export const CAMPS = [{ x: -112, z: 52, n: ["raider", "raider", "raider", "hunter"], gold: 70, name: "The camp on the coast" }, { x: 112, z: -22, n: ["raider", "raider", "raider", "raider", "hunter", "hunter", "hunter"], gold: 130, name: "The camp in the hills" }, { x: -108, z: -86, n: ["raider", "raider", "raider", "raider", "raider", "raider", "hunter", "hunter", "hunter", "chief"], gold: 240, name: "The chief's camp in the deep woods" }];
