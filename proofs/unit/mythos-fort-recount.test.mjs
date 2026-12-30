/* fort169: a cart on its way to a home is not a building that has gone. raise() walks the haulers' own list, which holds deliveries
   (haul.js, loads) beside the building sites; each of them used to make the whole town be counted again, on every step of the clock. */
import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { footFor, tilesOf } from "../../pillars/mythos/fort/js/pieces.js";

let nn = 0;
const B = (type, x, y) => { const f = footFor(type, 0); return { id: "rc" + ++nn, type, x, y, rotation: 0, level: 1, ...(f ? { foot: f } : {}) }; };
const world = (list) => ({
  plot: { x0: 2125, y0: 2125 }, list, camp: [2504.6, 2502.6], town: () => list,
  name: (x, y) => list.filter((b) => tilesOf(b).some(([a, c]) => a === Math.floor(x) && c === Math.floor(y))).at(-1)?.type ?? null,
  get: (x, y) => list.filter((b) => tilesOf(b).some(([a, c]) => a === x && c === y)),
  bigAt: () => null, stack: () => 1, steps: () => 0, h: () => 0, top: () => 1, climb: () => 0, wet: () => false, steep: () => false,
});
const town = (list) => { const R = new Realm(world(list)); R.instant = R.free = false; new Haul(R, null); R.census(); return R; };
const counted = (R, f) => { let n = 0; const own = R.census; R.census = function (...a) { n++; return own.apply(this, a); }; try { f(); } finally { R.census = own; } return n; };
const load = (b, need) => ({ load: true, homeId: b.id, x: b.x + .5, y: b.y + .5, yard: [b.x + .5, b.y + .5, 1, 1], need, got: {}, banked: {} });

test("Homes waiting for food and firewood do not make the town be counted again", () => {
  const homes = [B("house", 2500, 2500), B("house", 2504, 2500), B("cottage", 2508, 2500)], R = town([...homes, B("warehouse", 2512, 2506)]);
  for (const b of homes) R.haul.loads["home:" + b.id] = load(b, { food: 20 });
  assert.equal(R.haul.order().filter(([, w]) => w.load).length, 3, "the deliveries are on the list raise() walks");
  assert.equal(counted(R, () => { for (let i = 0; i < 50; i++) R.raise(.1); }), 0);
  assert.equal(Object.keys(R.haul.loads).length, 3, "and they are still on their way");
});

test("A cart that is loading for another town does not either", () => {
  const R = town([B("house", 2500, 2500)]);
  R.haul.loads["v:claude"] = { load: 1, need: { food: 40 }, got: {}, yard: [2501, 2501, 0, 0], t: 0, T: 1, x: 2501, y: 2501 };
  assert.equal(counted(R, () => { for (let i = 0; i < 50; i++) R.raise(.1); }), 0);
});

test("A site whose building really has gone is still struck off, and counted once", () => {
  const b = B("house", 2500, 2500), R = town([b]);
  R.works.gone = { k: "up", t: 0, T: 10, hands: 1, need: { planks: 4 }, got: {} };
  R.haul.loads["home:" + b.id] = load(b, { food: 20 });
  assert.equal(counted(R, () => { for (let i = 0; i < 20; i++) R.raise(.1); }), 1);
  assert.equal(R.works.gone, undefined);
});

test("Building goes on beside the deliveries: the crew comes, works, and says when it is done", () => {
  const home = B("house", 2500, 2500), b = B("cottage", 2506, 2500), R = town([home, b]);
  R.haul.loads["home:" + home.id] = load(home, { food: 20 });
  R.works[b.id] = { k: "up", t: 0, T: 4, hands: 0, eta: 0, men: 0 };
  for (let i = 0; i < 400 && R.works[b.id]; i++) R.raise(.1);
  assert.equal(R.works[b.id], undefined);
  assert.ok(R.events.some((e) => e.type === "built" && e.id === b.id));
});
