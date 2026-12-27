/* fort115: Heavy loads (e.g. 24-stone wall) must use a cart/wagon; foot porters carry light loads only. */
import test from "node:test";
import assert from "node:assert/strict";
import { Realm, costOf } from "../../pillars/mythos/fort/js/realm.js";
import { Haul, MAN, CART, HEAVY, HEAVY_CART, HEAVY_HAND } from "../../pillars/mythos/fort/js/haul.js";
import { footFor, tilesOf } from "../../pillars/mythos/fort/js/pieces.js";
import { sum } from "../../pillars/mythos/fort/js/goods.js";

let nn = 0;
const B = (type, x, y, o = {}) => {
  const f = footFor(type, o.rotation || 0);
  return { id: "c" + ++nn, type, x, y, rotation: 0, level: 1, ...(f ? { foot: f } : {}), ...o };
};

function world(list) {
  const w = {
    plot: { x0: 2125, y0: 2125 },
    list,
    camp: [2504.6, 2502.6],
    town: () => w.list,
    name: (x, y) => {
      x = Math.floor(x);
      y = Math.floor(y);
      let t = null;
      for (const b of w.list) if (tilesOf(b).some(([a, c]) => a === x && c === y)) t = b.type;
      return t;
    },
    get: (x, y) => w.list.filter((b) => tilesOf(b).some(([a, c]) => a === x && c === y)),
    bigAt: () => null,
    stack: () => 1,
    steps: () => 0,
    h: () => 0,
    top: () => 1,
    climb: () => 0,
    wet: () => false,
    steep: () => false,
  };
  return w;
}

const town = (list) => {
  const w = world(list);
  const r = new Realm(w, null, 1e12);
  r.raid.at = 1e9;
  new Haul(r, null);
  return [r, r.haul, w];
};

const run = (r, s, f) => {
  for (let i = 0; i < s * 10; i++) {
    r.step(0.1);
    if (f) f(i);
  }
};

test("fort115: single 24-stone wall tile is hauled by cart, never hand-carried by foot porters", () => {
  const [r, h, w] = town([B("warehouse", 2512, 2500)]);
  const wall = B("wall", 2500, 2510);
  assert.equal(costOf("wall").stone, 24);
  assert.ok(r.pay(costOf("wall"), 1, "wall"));
  const [id] = r.lay([{ up: wall }]);
  assert.equal(r.works[id].need.stone, 24);

  let cartTrips = 0;
  let footStoneLoads = 0;
  let maxCartStone = 0;
  const seenCarts = new Set();

  run(r, 120, () => {
    for (const q of h.hands) {
      if (q.w !== id || !q.load) continue;
      if (q.cart) {
        if (!seenCarts.has(q.id + ":" + q.st) && q.st === "carry") {
          seenCarts.add(q.id + ":" + q.st);
          cartTrips++;
        }
        maxCartStone = Math.max(maxCartStone, q.load.stone || 0);
      } else if ((q.load.stone || 0) > 0) {
        footStoneLoads++;
      }
    }
    for (const e of r.events.splice(0)) {
      if (e.type === "built") {
        const up = e.tiles.flatMap((t) => t.up);
        w.list = [...w.list, ...up];
        r.changed(up);
      }
    }
  });

  assert.equal(r.works[id], undefined, "wall finished building");
  assert.equal(cartTrips, 1, "single cart delivered all 24 stone in one trip");
  assert.equal(maxCartStone, 24, "cart carried literal 24 stone");
  assert.equal(footStoneLoads, 0, "no foot porter hand-carried wall stone");
});

test("fort115: multi-tile wall stretch (96 stone) uses carts and never exceeds CART capacity", () => {
  const [r, h, w] = town([B("warehouse", 2512, 2500)]);
  const walls = Array.from({ length: 4 }, (_, i) => B("wall", 2500 + i, 2510));
  assert.ok(r.pay({ stone: 96 }));
  const [id] = r.lay(walls.map((up) => ({ up })));

  let cartCarried = 0;
  let footHeavy = 0;
  run(r, 140, () => {
    for (const q of h.hands) {
      if (q.w !== id || !q.load) continue;
      assert.ok(sum(q.load) <= (q.cart ? CART : MAN));
      if (q.cart && q.st === "carry") cartCarried = Math.max(cartCarried, q.load.stone || 0);
      if (!q.cart && (q.load.stone || 0) >= HEAVY_CART) footHeavy++;
    }
    for (const e of r.events.splice(0)) {
      if (e.type === "built") {
        const up = e.tiles.flatMap((t) => t.up);
        w.list = [...w.list, ...up];
        r.changed(up);
      }
    }
  });

  assert.equal(r.works[id], undefined, "4-tile wall stretch finished");
  assert.equal(cartCarried, 96, "cart hauled full 96 stone load");
  assert.equal(footHeavy, 0, "no foot porter carried heavy stone load");
});

test("fort115: light loads (lantern / farm) are hand-carried by porters without dispatching carts", () => {
  const [r, h, w] = town([B("warehouse", 2512, 2500)]);
  const lamp = B("lantern", 2500, 2510);
  assert.ok(r.pay(costOf("lantern"), 1, "lantern"));
  const [id] = r.lay([{ up: lamp }]);

  let cartDispatched = 0;
  let footCarried = 0;
  run(r, 120, () => {
    for (const q of h.hands) {
      if (q.w !== id || !q.load) continue;
      if (q.cart) cartDispatched++;
      else {
        footCarried++;
        for (const [g, amt] of Object.entries(q.load)) {
          if (HEAVY.has(g)) assert.ok(amt <= HEAVY_HAND, `hand-carried ${g}=${amt} exceeds HEAVY_HAND`);
        }
      }
    }
    for (const e of r.events.splice(0)) {
      if (e.type === "built") {
        const up = e.tiles.flatMap((t) => t.up);
        w.list = [...w.list, ...up];
        r.changed(up);
      }
    }
  });

  assert.equal(r.works[id], undefined, "lantern finished");
  assert.equal(cartDispatched, 0, "light lantern job did not dispatch a cart");
  assert.ok(footCarried > 0, "foot porters carried the light load");
});

test("fort115: salvage heap of 24 stone is collected by cart, not hand-carried", () => {
  const [r, h] = town([B("warehouse", 2512, 2500)]);
  for (const k in r.rate) r.rate[k] = 0; r.made = {}; r.yards = new Map(); r.saw = () => {}; r.census = () => r.rate;
  r.res.stone = 200;
  const startStone = r.res.stone;
  h.heap(2500, 2510, { stone: 24 });

  let cartPicked = 0;
  let footPicked = 0;
  run(r, 100, () => {
    for (const q of h.hands) {
      if (!q.load || !(q.load.stone > 0)) continue;
      if (q.cart) cartPicked++;
      else footPicked++;
    }
  });

  assert.equal(h.heaps.length, 0, "stone heap cleared");
  assert.ok(cartPicked > 0, "cart collected 24-stone salvage heap");
  assert.equal(footPicked, 0, "foot porter did not hand-carry 24-stone salvage heap");
  assert.ok(Math.abs(r.res.stone - (startStone + 24)) < 0.01, "24 stone conserved to stores");
});
