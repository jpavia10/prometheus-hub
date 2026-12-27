/* fort117: Joseph hand-carry caps per good — foot porters obey HAND_CAP strictly; carts haul everything over cap or 0-cap. */
import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Haul, HAND_CAP, handCap, needsCart } from "../../pillars/mythos/fort/js/haul.js";
import { footFor, tilesOf } from "../../pillars/mythos/fort/js/pieces.js";

let nn = 0;
const B = (type, x, y, o = {}) => {
  const f = footFor(type, o.rotation || 0);
  return { id: "hc" + ++nn, type, x, y, rotation: 0, level: 1, ...(f ? { foot: f } : {}), ...o };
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

test("fort117: HAND_CAP matches Joseph's explicit and inferred per-good limits", () => {
  const expected = {
    stone: 2,
    beams: 0,
    logs: 0,
    planks: 4,
    gold: 200,
    firewood: 6,
    iron: 2,
    food: 10,
    bread: 10,
    grain: 10,
    flour: 10,
    tools: 2,
    cloth: 2,
    clothes: 2,
    barrels: 0,
    water: 2,
    blankets: 2,
  };
  for (const [g, cap] of Object.entries(expected)) {
    assert.equal(HAND_CAP[g], cap, `HAND_CAP.${g} should be ${cap}`);
    assert.equal(handCap(g), cap, `handCap(${g}) should be ${cap}`);
  }
});

test("fort117: needsCart returns false at or below HAND_CAP and true above cap or for 0-cap goods", () => {
  assert.equal(needsCart({ stone: 2 }), false);
  assert.equal(needsCart({ stone: 3 }), true);
  assert.equal(needsCart({ beams: 1 }), true);
  assert.equal(needsCart({ logs: 1 }), true);
  assert.equal(needsCart({ barrels: 1 }), true);
  assert.equal(needsCart({ planks: 4 }), false);
  assert.equal(needsCart({ planks: 5 }), true);
  assert.equal(needsCart({ gold: 200 }), false);
  assert.equal(needsCart({ gold: 201 }), true);
  assert.equal(needsCart({ firewood: 6 }), false);
  assert.equal(needsCart({ firewood: 7 }), true);
  assert.equal(needsCart({ iron: 2 }), false);
  assert.equal(needsCart({ iron: 3 }), true);
  assert.equal(needsCart({ food: 10 }), false);
  assert.equal(needsCart({ food: 11 }), true);
  assert.equal(needsCart({ tools: 2 }), false);
  assert.equal(needsCart({ tools: 3 }), true);
  assert.equal(needsCart({ cloth: 2 }), false);
  assert.equal(needsCart({ clothes: 3 }), true);
  assert.equal(needsCart({ water: 2 }), false);
  assert.equal(needsCart({ water: 3 }), true);
});

test("fort117: 2 stone is hand-carried, while 3 stone or 1 beam dispatches a cart", () => {
  const [r1, h1] = town([B("warehouse", 2512, 2500)]);
  const j1 = (h1.loads["s2"] = { load: true, x: 2500, y: 2510, yard: [2500, 2510, 1, 1], need: { stone: 2 }, got: {} });
  let cart1 = 0, foot1 = 0;
  run(r1, 90, () => {
    for (const q of h1.hands) if (q.w === "s2" && q.load) { if (q.cart) cart1++; else foot1++; }
  });
  assert.equal(j1.got.stone, 2);
  assert.equal(cart1, 0, "2 stone must not dispatch a cart");
  assert.ok(foot1 > 0, "2 stone hand-carried by foot porter");

  const [r2, h2] = town([B("warehouse", 2512, 2500)]);
  const j2 = (h2.loads["s3"] = { load: true, x: 2500, y: 2510, yard: [2500, 2510, 1, 1], need: { stone: 3 }, got: {} });
  let cart2 = 0, foot2 = 0;
  run(r2, 90, () => {
    for (const q of h2.hands) if (q.w === "s3" && q.load) { if (q.cart) cart2++; else foot2++; }
  });
  assert.equal(j2.got.stone, 3);
  assert.ok(cart2 > 0, "3 stone must dispatch a cart");
  assert.equal(foot2, 0, "3 stone must not be hand-carried");

  const [r3, h3] = town([B("warehouse", 2512, 2500)]);
  const j3 = (h3.loads["b1"] = { load: true, x: 2500, y: 2510, yard: [2500, 2510, 1, 1], need: { beams: 1 }, got: {} });
  let cart3 = 0, foot3 = 0;
  run(r3, 90, () => {
    for (const q of h3.hands) if (q.w === "b1" && q.load) { if (q.cart) cart3++; else foot3++; }
  });
  assert.equal(j3.got.beams, 1);
  assert.ok(cart3 > 0, "1 beam (cap 0) must dispatch a cart");
  assert.equal(foot3, 0, "1 beam must never be hand-carried");
});
