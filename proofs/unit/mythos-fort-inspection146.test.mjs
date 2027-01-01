import { Trades } from "../../pillars/mythos/fort/js/trades.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Realm, MAKES, MORE, U, HOLDS, ROOM } from "../../pillars/mythos/fort/js/realm.js";
import { Haul, handCap } from "../../pillars/mythos/fort/js/haul.js";
import {
  artUrlFor,
  entityArtUrlFor,
  goodArtUrlFor,
  unitEntityId,
  productionFor,
  storageFor,
  footprintFor,
  cropEntityId,
  villagerEntityId,
} from "../../pillars/mythos/fort/js/detailpanel.js";
import { GROUPS } from "../../pillars/mythos/fort/js/menu.js";
import { stepsOf } from "../../pillars/mythos/fort/js/grades.js";
import { available, stockFacts } from "../../pillars/mythos/fort/js/inspect.js";
import { raidOutcome } from "../../pillars/mythos/fort/js/warn.js";
import { Mine, KEY, claimTown } from "../../pillars/mythos/fort/js/store.js";

test("Fort 146 · build choices, goods, units, world roles and the guide illustration partition the 512 files", () => {
  const root = new URL("../../pillars/mythos/fort/art/", import.meta.url);
  const m = JSON.parse(readFileSync(new URL("detail-art-manifest.json", root)));
  const paths = [];
  /* the Beacon (FD-35) is shown by its own model and has no painted plate */ const choices = GROUPS.flatMap((g) => g.list).filter((t) => t !== "beacon");
  assert.equal(new Set(choices).size, 138);
  for (const t of choices) {
    assert.deepEqual(m.items[t].levels, stepsOf(t), t);
    for (const level of stepsOf(t)) paths.push(artUrlFor(t, m, level));
  }
  assert.equal(paths.length, 393);
  assert.equal(m.goods.length, 77);
  for (const g of m.goods) paths.push(goodArtUrlFor(g.id, m));
  const entities = [
    ...Object.keys(U).map(unitEntityId),
    ...["wheat", "rye", "oats", "beans", "hemp", "flax", "barley", "greens", "rest"].map(cropEntityId),
    ...[{ age: 7 }, { trade: "farmer" }, { trade: "builder" }, {}].map((p) => villagerEntityId(p)),
    "haul_cart",
    "trade_ship",
    "construction_site",
    "wood_grove",
    "raider_camp",
    "trade_caravan",
    "unit_militia",
  ];
  assert.equal(entities.length, 42);
  for (const id of entities) paths.push(entityArtUrlFor(id, m));
  assert.deepEqual(
    paths.sort(),
    readdirSync(new URL("detail/", root))
      .filter((f) => f.endsWith(".svg"))
      .map((f) => "art/detail/" + f)
      .sort(),
  );
  assert.equal(new Set(paths).size, 512);
});

test("Fort 146 · production and storage use actual grade multipliers and dimensions", () => {
  const rate = (level) => productionFor({ type: "quarry", level }).outputs.find((o) => o.key === "stone").perMin;
  assert.deepEqual([1, 3, 5].map(rate), [9.6, 22.1, 38.4]);
  assert.equal(rate(3), Math.round(10 * MAKES.quarry.stone * MORE(3)) / 10);
  const store = storageFor({ type: "warehouse", level: 3, R: { res: { wood: 73.94 }, cap: { wood: 20000 } } });
  assert.equal(store.holds.find((g) => g.key === "wood").share, Math.round(HOLDS.warehouse.wood * ROOM(3)));
  assert.equal(store.holds.find((g) => g.key === "wood").have, 73);
  assert.equal(footprintFor({ type: "warehouse" }).text, "3×2");
  assert.equal(footprintFor({ type: "warehouse", b: { foot: [0, 0, 2, 3] } }).text, "2×3");
});

test("Fort 146 · pantry and payment previews do not spend or rebalance goods", () => {
  const R = Object.assign(Object.create(Realm.prototype), {
    res: { food: 10, logs: 4, beams: 16, planks: 0, stone: 50 },
    larder: { wheat: 9, rye: 2 },
    works: { a: { need: { stone: 7 }, got: { stone: 3 } } },
  });
  const before = JSON.stringify(R);
  assert.equal(available(R, "grain"), 10);
  assert.ok(stockFacts(R, "stone").some(([k, n]) => /due on site/.test(k) && n === "4"));
  const bill = { logs: 8, beams: 4, planks: 5, stone: 4 };
  const preview = R.preview(bill);
  assert.equal(JSON.stringify(R), before);
  assert.deepEqual(preview, R.draw(bill));
  assert.deepEqual(preview, { logs: 4, beams: 13, stone: 4 });
});

test("Fort 146 · a short absence respects supplies and work on hold", () => {
  const R = Object.assign(Object.create(Realm.prototype), {
    last: 0,
    crew: 4,
    any: false,
    works: {
      a: { held: true, T: 100, t: 0 },
      b: { T: 100, t: 10, need: { stone: 20 }, got: {} },
      c: { T: 100, t: 1 },
    },
    haul: { reach: () => 0 },
  });
  R.away(50000);
  assert.equal(R.works.a.t, 0);
  assert.equal(R.works.b.t, 10);
  assert.ok(R.works.c.t > 1 && R.works.c.t <= 26);
  let elapsed = 0;
  R.step = (dt) => (elapsed += dt);
  R.acc = 0;
  R.advance(0.55);
  R.advance(0.95);
  assert.ok(Math.abs(elapsed - 1.5) < 1e-7);
});

test("Fort 146 · gathering accounts for returning loads once and keeps held site deliveries pending", () => {
  const R = { works: { w: { held: true, need: { stone: 10 }, got: { stone: 2 } } }, res: { stone: 12 } };
  const h = new Haul(R);
  h.hands = [
    { st: "back", load: { stone: 2 } },
    { st: "put", load: { stone: 5 } },
    { st: "take", load: { stone: 19 } },
  ];
  h.gather();
  h.gather();
  assert.equal(R.res.stone, 19);
  assert.equal(R.works.w.got.stone, 2);
});

test("Fort 146 · workshops dispatch the last unit and respect porter limits", () => {
  for (const [good, n] of [
    ["tools", 1],
    ["stone", 7],
    ["logs", 1],
    ["beams", 30],
  ]) {
    const y = { goods: { [good]: n }, x: 5, y: 6, k: "shop" };
    const R = { w: { town: () => [], camp: [0, 0] }, works: {}, yards: new Map([[y.k, y]]) };
    const h = new Haul(R);
    h.go = (hand, st) => {
      hand.st = st;
    };
    for (let i = 0; i < 34; i++) h.staff();
    const active = h.hands.filter((q) => q.load);
    assert.ok(active.length > 0, good);
    for (const q of active) assert.ok(q.cart || q.load[good] <= handCap(good), good);
    assert.ok(active.reduce((n, q) => n + q.load[good], 0) <= n);
  }
});

test("Fort 146 · raid losses distinguish stolen supplies from fallen defenders", () => {
  const result = raidOutcome({ won: true, n: 3, down: 3, took: {}, lost: ["guard"] });
  assert.match(result, /lost one defender/i);
  assert.doesNotMatch(result, /lost nothing|got away/i);
  assert.doesNotMatch(raidOutcome({ n: 1, down: 1, took: { stone: 3 } }), /got away/i);
});

const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k), setItem: (k, v) => m.set(k, v) };
};
test("Fort 146 · failed verification and blocked databases leave recovery history intact", async () => {
  for (const fail of [true, false]) {
    let drops = 0;
    const mine = new Mine({
      storage: memory(),
      vault: {
        get: async () => null,
        put: async () => {
          if (fail) throw new Error("blocked");
        },
        keys: async () => ["day-1999-05-01", "town-safe"],
        drop: async () => drops++,
      },
    });
    mine.write();
    await mine.vaultDone;
    assert.equal(mine.second, false);
    assert.equal(drops, 0);
    assert.match(mine.secondError, fail ? /blocked/ : /verification/);
  }
});

test("Fort 146 · an older in-flight backup cannot overwrite a later save", async () => {
  const map = new Map(),
    storage = memory();
  let release;
  const wait = new Promise((r) => (release = r));
  const mine = new Mine({
    storage,
    vault: {
      get: async (k) => map.get(k),
      put: async (k, v) => {
        if (!map.size) await wait;
        map.set(k, v);
      },
    },
  });
  mine.write();
  await Promise.resolve();
  mine.write();
  mine.write();
  release();
  await mine.vaultDone;
  assert.equal(map.get("joseph"), storage.getItem(KEY));
  assert.equal(mine.second, true);
});

test("Fort 146 · closing the writer releases both save streams to the next tab", async () => {
  let busy = false;
  const locks = {
    request: async (_, opts, cb) => {
      assert.ok(opts.ifAvailable);
      if (busy) return cb(null);
      busy = true;
      await cb({});
      busy = false;
    },
  };
  const page = new EventTarget();
  assert.equal(await claimTown(locks, page), true);
  assert.equal(await claimTown(locks, new EventTarget()), false);
  page.dispatchEvent(new Event("pagehide"));
  await Promise.resolve();
  assert.equal(await claimTown(locks, page), true);
  page.dispatchEvent(new Event("pagehide"));
});

test("Fort 146 · a lone wagon keeps the lead job, accounts for incoming loads and obeys priority", () => {
  const foundation = (n) => ({ k: "up", need: { stone: 20 }, got: { stone: n } });
  const works = { a: foundation(14), b: foundation(5), c: foundation(0), d: foundation(2) };
  const h = new Haul({ w: { town: () => [] }, works });
  const order = () => h.order().map(([k]) => k);
  assert.deepEqual(order(), ["a", "c", "d", "b"]);
  h.hands.push({ cart: true, st: "carry", drops: [{ id: "c", load: { stone: 14 } }] });
  assert.deepEqual(order(), ["a", "d", "b", "c"]);
  works.b.pri = 1;
  assert.deepEqual(order(), ["b", "a", "d", "c"]);
  h.R.w.town = () => [{ type: "warehouse", level: 1 }];
  assert.deepEqual(order(), ["b", "a", "c", "d"]);
});

test("Fort 146 · home deliveries alternate with ordinary supply runs and never outrank a marked job", () => {
  const h = new Haul({ w: { town: () => [] }, works: { site: { k: "up" }, urgent: { pri: 1 } } });
  h.loads.basket = { load: true, homeId: "cottage" };
  const order = () => h.order().map(([k]) => k);
  assert.deepEqual(order(), ["urgent", "site", "basket"]);
  h.homeTurn = true;
  assert.deepEqual(order(), ["urgent", "basket", "site"]);
});

test("Fort 146 · workshop state distinguishes products, blocked doors and the next pickup", () => {
  for (const [type, action, product] of [
    ["sty", "Fattening pigs", "ham"],
    ["coop", "Laying eggs", "eggs"],
  ]) {
    const b = { id: "stall", type };
    const y = { b, tray: {}, goods: { food: 4 }, run: { out: { food: 4 } } };
    const trades = new Trades({ yards: new Map([[b.id, y]]) });
    assert.ok(trades.say(b).includes(action));
    assert.doesNotMatch(trades.say(b), /bread/);
    y.run = null;
    assert.ok(trades.say(b).includes("Waiting for pickup · 4 " + product));
    y.why = "full";
    assert.match(trades.say(b), /no more room/);
    y.why = "still";
    assert.match(trades.say(b), /Waiting for workers/);
  }
});

test("Fort 146 · calculating a path cannot erase or turn a building payment into a number", () => {
  const world = {
    plot: { x0: 2125, y0: 2125 },
    town: () => [],
    camp: [2504.6, 2502.6],
    name: () => null,
    get: () => [],
    bigAt: () => null,
    stack: () => 1,
    steps: () => 0,
    h: () => 0,
    top: () => 1,
    climb: () => 0,
    wet: () => false,
    steep: () => false,
  };
  const R = new Realm(world, null, 1e12);
  new Haul(R);
  const hall = { id: "hall", type: "townhall", level: 4, x: 2501, y: 2503, rotation: 0 };
  Object.assign(R.res, {
    stone: R.worth(hall).stone,
    planks: 9000,
    beams: 9000,
    logs: 9000,
    iron: 9000,
    gold: 9000,
    ashlar: 150,
    lime: 60,
  });
  assert.ok(R.pay(R.worth(hall), 1, hall.type));
  const bill = { ...R.spent };
  assert.ok(bill.stone > 40);
  assert.ok(R.route(2501.5, 2505.5, 2511.5, 2506.5, 0, 0, 0));
  assert.ok(R.routeCost > 0);
  assert.deepEqual(R.spent, bill);
  R.serve();
  assert.equal(R.routeCost, 0);
  assert.deepEqual(R.spent, bill);
  const job = R.job(hall, "up");
  assert.ok(job.need.ashlar > 0 && job.need.lime > 0);
  assert.equal(R.res.ashlar + job.need.ashlar, 150);
  assert.equal(R.res.lime + job.need.lime, 60);
});

test("Fort 146 · extra workshop logs do not push a wood species out of the visible warehouse stock", async () => {
  const { yardShares, placeRack } = await import("../../pillars/mythos/fort/js/stockyard.js");
  const timber = { stock: { oak: 120, pine: 120, ash: 120, yew: 120 }, all: () => 660 };
  const stores = [1, 2].map((level, i) => ({
    type: "warehouse",
    x: 2500 + i * 6,
    y: 2500,
    level,
    foot: [0, 0, 3, 2],
  }));
  const counts = {};
  for (const { bays } of yardShares({ logs: 480 }, stores, null)) {
    placeRack(bays[0], true, timber, (key) => {
      const kind = key.replace(/^[ps]_logs_/, "");
      counts[kind] = (counts[kind] || 0) + 1;
    });
  }
  assert.deepEqual(counts, timber.stock);
});
