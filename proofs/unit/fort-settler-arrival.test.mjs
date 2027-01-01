/* Joseph, 1 Jan 2027: early new settlers all come from off the map by boat or
   caravan and unload supplies; births are 0-1 and useless for a long time.
   Housing vacancy triggers a travelling party, travel takes time, homes do
   not fill the instant they stand. */
import test from "node:test"; import assert from "node:assert/strict";
import { Villagers } from "../../pillars/mythos/fort/js/villagers.js";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { FOOT, footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { getProvisional } from "../../pillars/mythos/fort/js/provisional-config.js";
let n = 0; const T0 = Date.UTC(2026, 11, 24), B = (type, x, y, o = {}) => ({ id: "b" + n++, owner: "joseph", type, x, y, rotation: 0, level: 1, ...(FOOT[type] ? { foot: footFor(type, 0) } : {}), ...o });
const world = (L) => { const w = { list: L, plot: { x0: 2125, y0: 2125 }, town: () => w.list, name: () => "", stack: () => 0, steps: () => 0, get: () => [], h: () => 0, top: () => 0, climb: () => 0, wet: () => false, steep: () => false }; return w; };
const town = (L, save) => { const w = world(L), r = new Realm(w, save || null, T0); r.people = new Villagers(r, save && save.people, T0); r.census(); return [r, r.people, w]; };
const some = () => [B("house", 2500, 2500), B("house", 2502, 2500), B("lumber", 2510, 2500)];

test("provisional arrival config is flagged and sane", () => {
  const cfg = getProvisional("settlement.arrival");
  assert.ok(cfg.earlyPop > 9 && cfg.travelSeconds > 0);
  assert.ok(cfg.perAdult.food > 0 && cfg.perAdult.logs > 0);
});

test("first filling grants no supplies and nobody is born into a small town", () => {
  const [r, p] = town(some());
  assert.ok(p.L.length > 0 && p.L.length < getProvisional("settlement.arrival").earlyPop);
  assert.equal(p.news.filter((e) => e.k === "came").length, 0, "initial fill is not an arrival");
  const before = { ...r.res };
  for (let i = 0; i < 40; i++) p.family(p.L[0].h, 3);
  assert.equal(p.news.filter((e) => e.k === "born").length, 0, "no births while the town is small");
  assert.ok(p.news.some((e) => e.k === "came" && e.mode === "caravan" && e.goods.food > 0));
  assert.ok(r.res.food > before.food && r.res.logs > before.logs, "supplies unloaded into stores");
});

test("housing vacancy triggers travel, not instant fill; arrival unloads supplies once", () => {
  const L = some(), [r, p, w] = town(L);
  const pop0 = p.L.length, food0 = r.res.food;
  w.list = [...L, B("house", 2520, 2500), B("house", 2522, 2500)]; r.w.town = w.town; r.census();
  assert.equal(p.L.length, pop0, "new homes do not fill instantly");
  assert.ok(p.enRoute > (r.t || 0) && p.pending > 0, "a party is travelling");
  r.t = p.enRoute + 1; p.tick(1, T0);
  assert.ok(p.L.length > pop0, "the party arrives after travel");
  const came = p.news.filter((e) => e.k === "came");
  assert.ok(came.length >= 1 && came[0].goods && came[0].goods.food > 0);
  assert.ok(r.res.food > food0, "arrival supplies in stores");
  assert.ok(p.log.some(([, t]) => /came by caravan/.test(t)), "chronicle says how they came");
  assert.ok(p.arrivalScene && p.arrivalScene.mode === "caravan" && p.arrivalScene.ids.length >= 1 && p.arrivalScene.goods.food > 0, "visible walk-in scene carries party, mode and supplies");
});

test("a dock means they come by boat", () => {
  const [r, p] = town([...some(), B("dock", 2490, 2490)]);
  r.census(); assert.equal(p.arrivalMode(), "boat");
});

test("travel delay responds to hunger and the town's good name", () => {
  const [r, p] = town(some());
  const base = p.travelDelay();
  r.hungry = true; assert.ok(p.travelDelay() > base, "hunger lengthens travel / deters");
  r.hungry = false; p.mood = 1; assert.ok(p.travelDelay() <= base, "a happy town draws people faster");
});

test("reload neither farms supplies nor loses the travelling party", () => {
  const L = some(), [r, p, w] = town(L);
  w.list = [...L, B("house", 2520, 2500)]; r.w.town = w.town; r.census();
  assert.ok(p.enRoute > 0);
  const save = JSON.parse(JSON.stringify(r.save(T0)));
  const [r2, p2] = town(w.list, save);
  assert.ok(p2.enRoute > 0, "party still travelling after reload");
  assert.equal(p2.news.filter((e) => e.k === "came").length, 0, "no supplies farmed on reload");
  void r2;
});

test("later settlers bring a cow when food is tight, never at founding; she gives food and meat", () => {
  const [r, p] = town(some());
  assert.equal(r.livestock || 0, 0, "founding fill brings no cow");
  r.res.food = 0; r.hungry = true; r.census();
  const foodRate0 = r.rate.food;
  p.family(p.L[0].h, 3);
  assert.ok(p.news.some((e) => e.k === "came" && e.cow === 1), "arrival led a cow in");
  assert.equal(r.livestock, 1);
  assert.ok(p.arrivalScene.cow === 1, "cow walks in the arrival scene");
  assert.ok(p.log.some(([, t]) => /cow/.test(t)), "chronicle mentions the cow");
  r.census(); assert.ok(r.rate.food > foodRate0, "cow milk/food eases the balance");
  const save = JSON.parse(JSON.stringify(r.save(T0)));
  const [r2] = town(some(), save); assert.equal(r2.livestock, 1, "cow persists in save");
  const foodBefore = r.res.food, meat = r.slaughterCow();
  assert.ok(meat > 0 && r.livestock === 0 && r.res.food > foodBefore, "slaughter yields meat into stores");
});
