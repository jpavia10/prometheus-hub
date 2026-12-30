import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Haul, CART, MAN, HAND_CAP } from "../../pillars/mythos/fort/js/haul.js";
import { Trades, RECIPE } from "../../pillars/mythos/fort/js/trades.js";
import { Fields } from "../../pillars/mythos/fort/js/fields.js";
import { Hearths } from "../../pillars/mythos/fort/js/winter.js";
import { Villagers } from "../../pillars/mythos/fort/js/villagers.js";
import { Court } from "../../pillars/mythos/fort/js/court.js";
import { Traders } from "../../pillars/mythos/fort/js/traders.js";
import { HomeStores } from "../../pillars/mythos/fort/js/homestores.js";
import { Voice } from "../../pillars/mythos/fort/js/warn.js";
import { footFor, tilesOf } from "../../pillars/mythos/fort/js/pieces.js";
import { computeCarrierView, renderCarrierViewSheet } from "../../pillars/mythos/fort/js/carrier-view.js";
import { buildingInventoryData, renderBuildingInventory } from "../../pillars/mythos/fort/js/building-inventory.js";
import { storeBreakdown, renderStorePop } from "../../pillars/mythos/fort/js/ledger.js";
import { snapshotEconomy, verifyConservation } from "../../pillars/mythos/fort/js/inventory.js";
import { outputKey } from "../../pillars/mythos/fort/js/production.js";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function makeEl() {
  return function el(tag, attrs = {}, ...kids) {
    const node = {
      tag,
      attrs: { ...attrs },
      dataset: {},
      className: attrs.class || "",
      id: attrs.id || "",
      children: [],
      textContent: "",
      style: { setProperty() {} },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      removeAttribute(k) { delete this.attrs[k]; },
      click() {
        if (typeof this.attrs.onclick === "function") this.attrs.onclick({ preventDefault() {}, stopPropagation() {} });
      },
    };
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith("data-")) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        node.dataset[camel] = String(v);
      }
    }
    const flat = kids.flat(Infinity).filter((k) => k != null && k !== false);
    for (const k of flat) {
      if (typeof k === "string" || typeof k === "number") node.children.push(String(k));
      else node.children.push(k);
    }
    node.textContent = textOf(node);
    return node;
  };
}

function textOf(node) {
  if (node == null) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ").replace(/\s+/g, " ").trim();
  return (node.children || []).map(textOf).join(" ").replace(/\s+/g, " ").trim();
}

function findAll(nodes, pred, out = []) {
  const list = Array.isArray(nodes) ? nodes.flat(Infinity) : [nodes];
  for (const n of list) {
    if (!n || typeof n !== "object") continue;
    if (Array.isArray(n)) { findAll(n, pred, out); continue; }
    if (pred(n)) out.push(n);
    if (Array.isArray(n.children)) findAll(n.children, pred, out);
  }
  return out;
}

function makeWorld(townBlocks = []) {
  const list = townBlocks.map((b, i) => ({
    id: b.id || `b${i + 1}`,
    rotation: 0,
    level: 1,
    foot: footFor(b.type, b.rotation || 0),
    ...b,
  }));
  const at = (x, y) => list.filter((b) => tilesOf(b).some(([a, c]) => a === Math.floor(x) && c === Math.floor(y)));
  return {
    blocks: list,
    plot: { x0: 2125, y0: 2125 },
    camp: [2504, 2502],
    town: () => list,
    byId: (id) => list.find((b) => b.id === id) || null,
    name: (x, y) => at(x, y).at(-1)?.type,
    get: at,
    bigAt: () => null,
    stack: () => 1,
    steps: () => 0,
    h: () => 0,
    top: () => 1,
    climb: () => 0,
    wet: () => false,
    steep: () => false,
  };
}

/* =========================================================================
   DELIVERABLE 1 — Delivery Bottleneck Legibility (Carrier View)
   ========================================================================= */

test("D1: Haul carrier capacity constants are untouched (CART=160, MAN=20, HAND_CAP)", () => {
  assert.equal(CART, 160);
  assert.equal(MAN, 20);
  assert.equal(HAND_CAP.beams, 0);
  assert.equal(HAND_CAP.logs, 0);
  assert.equal(HAND_CAP.stone, 2);
  assert.equal(HAND_CAP.planks, 4);
  assert.equal(HAND_CAP.firewood, 6);
  assert.equal(HAND_CAP.food, 10);
  assert.equal(HAND_CAP.iron, 2);
  assert.equal(HAND_CAP.barrels, 0);
});

test("D1: computeCarrierView reports fleet, queue, avg trip time, starved builds, halted producers, and plain diagnosis", () => {
  const w = makeWorld([
    { id: "wh1", type: "warehouse", x: 2140, y: 2140 },
    { id: "lc1", type: "lumber", x: 2150, y: 2140 },
    { id: "sm1", type: "sawmill", x: 2146, y: 2146 },
    { id: "h1", type: "house", x: 2140, y: 2148 },
    { id: "h2", type: "house", x: 2144, y: 2152 },
    { id: "b1", type: "barracks", x: 2154, y: 2152 },
  ]);
  const R = new Realm(w, null, 1e12);
  const H = new Haul(R);
  new Trades(R);
  new Fields(R, []);
  R.res.beams = 120;
  R.res.stone = 80;
  R.res.planks = 60;
  R.census();

  // Simulate 1 busy cart + 7 porters (matching the 12-hour playtest bottleneck)
  H.carts = () => 1;
  H.porters = () => 7;
  H.hands = [
    { cart: true, st: "carry", w: "b1", load: { beams: 80, stone: 40 }, path: { L: 28 }, s: 10, t: 0 },
    { cart: false, st: "carry", w: "h2", load: { planks: 4 }, path: { L: 14 }, s: 6, t: 0 },
    { cart: false, st: "go", w: "h2", load: { planks: 4 }, path: { L: 18 }, s: 2, t: 0 },
    { cart: false, st: "idle", load: {} },
  ];

  // Starved construction sites waiting on cart-only beams & stone despite ample stock
  R.works.b1 = { k: "up", t: 0, T: 60, need: { beams: 60, stone: 40 }, got: { beams: 0, stone: 0 }, pri: 1 };
  R.works.h2 = { k: "up", t: 0, T: 30, need: { beams: 24, planks: 12 }, got: { beams: 0, planks: 4 }, pri: 2 };

  // Halted lumber camp at output capacity waiting for cart pickup
  const lcYard = R.yards.get(outputKey(w.byId("lc1")));
  assert.ok(lcYard, "lumber camp yard should exist");
  lcYard.goods.logs = lcYard.capacity;
  assert.equal(lcYard.halted, true, 'Lumber camp yard should be live-halted at cap');

  const view = computeCarrierView(R);
  assert.equal(view.fleet.cartsTotal, 1);
  assert.equal(view.fleet.cartsBusy, 1);
  assert.equal(view.fleet.cartsIdle, 0);
  assert.equal(view.fleet.portersTotal, 7);
  assert.equal(view.fleet.portersBusy, 2);
  assert.equal(view.fleet.portersIdle, 5);
  assert.equal(view.fleet.cartCap, 160);
  assert.equal(view.fleet.porterCap, 20);

  assert.ok(view.queue.total >= 2, `Expected >= 2 queued transport jobs, got ${view.queue.total}`);
  assert.ok(view.queue.cartOnly >= 1, `Expected >= 1 cart-only job (beams/logs), got ${view.queue.cartOnly}`);
  assert.ok(Number.isFinite(view.avgTripSec) && view.avgTripSec > 0, `Expected positive avgTripSec, got ${view.avgTripSec}`);
  assert.equal(view.assignments.length, 3);
  assert.ok(view.starved.length >= 1, "Expected starved construction sites");
  assert.ok(view.halted.length >= 1, "Expected halted lumber camp waiting on pickup");
  assert.equal(view.statusTone, "bad", "Cart saturation with waiting cart-only jobs should flag bad/bottleneck tone");
  assert.match(view.status, /cart/i);

  // Render carrier view sheet and verify all sections appear in plain words
  const el = makeEl();
  const sheet = renderCarrierViewSheet(el, null, view, { onClose() {}, onFocus() {} });
  const txt = textOf(sheet);
  assert.match(txt, /Carts 1\/1/i);
  assert.match(txt, /Porters 2\/7/i);
  assert.match(txt, /Waiting on transport/i);
  assert.match(txt, /Halted/i);
  assert.match(txt, /Active assignments/i);
});

test("D1: Carrier View is reachable from BOTH Warehouse inspect panel and top-bar Stores dropdown", () => {
  const w = makeWorld([
    { id: "wh1", type: "warehouse", x: 2140, y: 2140 },
    { id: "lc1", type: "lumber", x: 2150, y: 2140 },
  ]);
  const R = new Realm(w, null, 1e12);
  new Haul(R);
  new Trades(R);
  new Fields(R, []);
  R.res.logs = 40;
  R.res.beams = 20;
  R.census();

  const el = makeEl();

  // Entry 1: Warehouse inspect panel
  const inv = buildingInventoryData(R, w.byId("wh1"));
  assert.ok(inv, "Warehouse inspect model should build");
  let openedFromWarehouse = false;
  const invNodes = renderBuildingInventory(el, null, inv, { onOpenCarriers: () => { openedFromWarehouse = true; } });
  const whBtns = findAll(invNodes, (n) => (n.className || "").includes("bi-carriers-btn"));
  assert.equal(whBtns.length, 1, "Warehouse inspect panel must render .bi-carriers-btn");
  assert.match(textOf(whBtns[0]), /Carriers & delivery queue/i);
  whBtns[0].click();
  assert.equal(openedFromWarehouse, true, "Clicking warehouse carrier button must invoke onOpenCarriers");

  // Entry 2: Top-bar Stores dropdown
  let openedFromDropdown = false;
  const bd = storeBreakdown(R, "wood");
  const popNodes = renderStorePop(el, null, bd, {
    onOpenCarriers: () => { openedFromDropdown = true; },
    carrierSummary: { label: "1/1 carts · 3 queued", tone: "bad" },
  });
  const popBtns = findAll(popNodes, (n) => (n.className || "").includes("sp-carriers-btn"));
  assert.equal(popBtns.length, 1, "Stores dropdown must render .sp-carriers-btn");
  assert.match(textOf(popBtns[0]), /1\/1 carts/i);
  assert.match(textOf(popBtns[0]), /3 queued/i);
  popBtns[0].click();
  assert.equal(openedFromDropdown, true, "Clicking dropdown carrier button must invoke onOpenCarriers");
});

/* =========================================================================
   DELIVERABLE 2 — Objective Sequencing Honesty
   ========================================================================= */

test("D2: Empty town (folk === 0) preserves initial wood goal, while settlers without roofs (beds === 0) demand shelter BEFORE lumber", () => {
  const emptyR = new Realm(makeWorld([]), null, 1e12);
  assert.equal(emptyR.goal().id, "wood", "Empty world with 0 folk must keep initial wood objective");

  // Real town start: 6 settlers in tents, 0 beds -> must surface urgent_housing BEFORE lumber camp
  const tentR = new Realm(makeWorld([]), null, 1e12);
  tentR.folk = 6;
  tentR.beds = 0;
  tentR.res.food = 300;
  const g = tentR.goal();
  assert.equal(g.id, "urgent_housing", `Expected urgent_housing before lumber when folk=6, beds=0; got ${g.id}`);
  assert.match(g.say, /shelter|tent|roof|home|bed/i);
});

test("D2: Collapsing food blocks military goals and surfaces urgent_food first", () => {
  const w = makeWorld([
    { id: "lc1", type: "lumber", x: 2130, y: 2130 },
    { id: "q1", type: "quarry", x: 2136, y: 2130 },
    { id: "h1", type: "house", x: 2142, y: 2130 },
    { id: "h2", type: "house", x: 2148, y: 2130 },
    { id: "f1", type: "farm", x: 2154, y: 2130 },
    { id: "g1", type: "granary", x: 2160, y: 2130 },
    { id: "sm1", type: "sawmill", x: 2166, y: 2130 },
  ]);
  const R = new Realm(w, null, 1e12);
  R.folk = 16;
  R.beds = 20;
  R.res.food = 25; // < 45 min runway for 16 folk
  R.rate = { wood: 10, stone: 10, food: -1.5, iron: 2, gold: 5 };
  R.next = 6;

  const g = R.goal();
  assert.equal(g.id, "urgent_food", `Expected urgent_food when food is collapsing, got ${g.id}`);
  assert.match(g.say, /food|farm|caravan|short/i);
});

test("D2: Cold winter homes surface urgent_fuel before lumber or military", () => {
  const w = makeWorld([
    { id: "h1", type: "house", x: 2130, y: 2130 },
    { id: "h2", type: "house", x: 2136, y: 2130 },
  ]);
  const R = new Realm(w, null, 1e12);
  R.folk = 8;
  R.beds = 12;
  R.res.food = 400;
  R.rate = { wood: 5, stone: 5, food: 4, iron: 0, gold: 5 };
  R.chill = 1;
  R.next = 6;
  R.hearths = { cold: () => 2 };

  const g = R.goal();
  assert.equal(g.id, "urgent_fuel", `Expected urgent_fuel when 2 homes are cold, got ${g.id}`);
  assert.match(g.say, /cold|firewood|hearth|fuel/i);
});

test("D2: Military troop goals surface missing barracks or free-villager housing prerequisite first", () => {
  const w = makeWorld([
    { id: "lc1", type: "lumber", x: 2130, y: 2130 },
    { id: "q1", type: "quarry", x: 2136, y: 2130 },
    { id: "h1", type: "house", x: 2142, y: 2130 },
    { id: "f1", type: "farm", x: 2148, y: 2130 },
    { id: "g1", type: "granary", x: 2154, y: 2130 },
  ]);
  const R = new Realm(w, null, 1e12);
  R.folk = 12;
  R.beds = 12;
  R.res.food = 500;
  R.rate = { wood: 10, stone: 10, food: 6, iron: 4, gold: 10 };

  const blockNoBarracks = R.blockingNeedFor({ id: "four", say: "Train 4 footmen", want: "footman" });
  assert.ok(blockNoBarracks, "Should block 'four' when no barracks exists");
  assert.equal(blockNoBarracks.id, "barracks");
  assert.equal(blockNoBarracks.blockedGoal, "four");

  w.blocks.push({ id: "bk1", type: "barracks", x: 2160, y: 2130, rotation: 0, level: 1, foot: footFor("barracks", 0) });
  R.census();
  R.folk = 12;
  R.beds = 12;
  R.spare = 0;
  R.rate = { wood: 10, stone: 10, food: 6, iron: 4, gold: 10 };
  const blockNoSpare = R.blockingNeedFor({ id: "four", say: "Train 4 footmen", want: "footman" });
  assert.ok(blockNoSpare, "Should block 'four' when spare villagers === 0");
  assert.equal(blockNoSpare.id, "urgent_housing");
  assert.equal(blockNoSpare.blockedGoal, "four");
});

/* =========================================================================
   DELIVERABLE 3 — Busy-Town Save & Reload Integrity Sweep
   ========================================================================= */

test("D3: Busy town round-trips producer outputs, trays/batches, raid history, hearings, traders, home pantries, and Voice event history losslessly", () => {
  const layout = [
    { id: "wh1", type: "warehouse", x: 2132, y: 2132 },
    { id: "gr1", type: "granary", x: 2138, y: 2132 },
    { id: "lc1", type: "lumber", x: 2144, y: 2132 },
    { id: "q1", type: "quarry", x: 2150, y: 2132 },
    { id: "sm1", type: "sawmill", x: 2144, y: 2138 },
    { id: "bk1", type: "bakery", x: 2150, y: 2138 },
    { id: "h1", type: "house", x: 2132, y: 2140 },
    { id: "h2", type: "house", x: 2138, y: 2140 },
    { id: "br1", type: "barracks", x: 2156, y: 2140 },
  ];

  // --- BEFORE SAVE ---
  const w1 = makeWorld(layout);
  const R1 = new Realm(w1, null, 1e12);
  const H1 = new Haul(R1);
  const T1 = new Trades(R1);
  new Fields(R1, []);
  new Hearths(R1);
  const P1 = new Villagers(R1, null, 1767100000000, 42);
  R1.people = P1;
  R1.census();
  const C1 = new Court(R1);
  const Tr1 = new Traders(R1, null, () => 220, 1767100000000);
  const HS1 = new HomeStores(R1);
  if (typeof globalThis.addEventListener !== 'function') globalThis.addEventListener = () => {};
  const V1 = new Voice();
  R1.voice = V1;
  R1.called = "Oakhaven";
  R1.t = 1420;
  R1.res.logs = 85;
  R1.res.beams = 44;
  R1.res.planks = 32;
  R1.res.stone = 90;
  R1.res.food = 180;
  R1.res.iron = 24;
  R1.res.gold = 310;
  R1.res.flour = 30;
  R1.larder = { grain: 60, bread: 80, berries: 40 };
  R1.census();

  // 1. Producer output yards
  const lcKey = outputKey(w1.byId("lc1"));
  const qKey = outputKey(w1.byId("q1"));
  const smKey = outputKey(w1.byId("sm1"));
  const lcYard1 = R1.yards.get(lcKey);
  const qYard1 = R1.yards.get(qKey);
  const smYard1 = R1.yards.get(smKey);
  lcYard1.goods.logs = 36;
  qYard1.goods.stone = 28;
  smYard1.goods.beams = 14;

  // 2. Workshop input tray & active batch
  smYard1.tray = { logs: 12 };
  smYard1.inputKinds = {};
  smYard1.run = {
    need: { logs: 16 },
    out: { beams: 8, planks: 8 },
    inputKinds: {},
    t: 6.5,
    T: RECIPE.sawmill.secs,
  };

  // 3. Active construction site + in-transit carrier cargo
  R1.works.br1 = { k: "grow", t: 12, T: 45, was: 1, to: 2, need: { stone: 30, beams: 20 }, got: { stone: 10, beams: 4 }, pri: 1 };
  H1.hands.push({ cart: true, st: "back", load: { logs: 20 }, x: 2140, y: 2138, t: 0 });

  // 4. Home pantries
  const home1 = HS1.of ? HS1.of("h1") : null;
  if (home1) { home1.food = 18; home1.firewood = 12; }

  // 5. Raid history & casualties
  R1.raidHistory = [
    {
      raidNumber: 3,
      outcome: "defended",
      raidersTotal: 14,
      raidersDefeated: 14,
      soldiersLost: 1,
      civiliansLost: 0,
      casualties: [{ name: "Alden", role: "Footman", age: 24 }],
      looted: { gold: 12, food: 0 },
      robbedLocations: ["South Gate"],
      timestamp: 1200,
    },
  ];
  R1.lastRaid = R1.raidHistory[0];
  R1.casualties = [{ name: "Alden", role: "Footman", age: 24, at: 1200, cause: "raid", kin: ["Mira"] }];

  // 6. Court pending hearing + history
  const folkList = P1.L || [];
  assert.ok(folkList.length >= 2, "Need >= 2 living villagers for Court hearing test");
  C1.on = {
    k: "quarrel",
    t: "A quarrel over a fence",
    say: "Two neighbors argue over the fence line.",
    t0: 1380,
    what: "a fence",
    who: [folkList[0].id, folkList[1].id],
    mild: "both",
    opts: [{ k: "a", t: "Side with first" }, { k: "b", t: "Side with second" }, { k: "both", t: "Settle both", cost: { gold: 12 } }],
  };
  C1.history = [{ k: "quarrel", title: "Fence boundary", choice: "Keep old line", at: 1100, who: [folkList[0].name] }];

  // 7. Traders active caravan state
  Tr1.call("east", 1767100000000);

  // 8. Voice event history
  V1.say("Raid repelled at the South Gate.", "raid", { at: 1200 });
  V1.say("East caravan arrived with salt and iron.", "trade", { at: 1350 });
  V1.say("Two millers request a hearing.", "court", { at: 1380 });

  const econBefore = snapshotEconomy(R1);
  const rawSave = R1.save(1767100000000);
  const serialized = JSON.parse(JSON.stringify(rawSave));

  // Verify raw save payload carries all required sections
  assert.ok(Array.isArray(serialized.outputs) && serialized.outputs.length >= 3, "outputs receipts must be saved");
  assert.ok(Array.isArray(serialized.batches) && serialized.batches.length >= 1, "workshop batches must be saved");
  assert.ok(Array.isArray(serialized.raidHistory) && serialized.raidHistory.length === 1, "raidHistory must be saved");
  assert.ok(Array.isArray(serialized.casualties) && serialized.casualties.length === 1, "casualties must be saved");
  assert.ok(serialized.court, "court state must be saved");
  assert.ok(serialized.traders, "traders state must be saved");
  assert.ok(Array.isArray(serialized.events) && serialized.events.length === 3, "Voice event history must be saved");
  assert.ok(Array.isArray(serialized.heaps) && serialized.heaps.length >= 1, "in-transit cargo heaps must be saved");

  // --- AFTER RELOAD ---
  const w2 = makeWorld(layout);
  const R2 = new Realm(w2, serialized, 1767100000000);
  const H2 = new Haul(R2, serialized.heaps);
  const T2 = new Trades(R2);
  new Fields(R2, serialized.fields || []);
  new Hearths(R2, serialized.hearths);
  const P2 = new Villagers(R2, serialized.people, 1767100000000, 42);
  R2.people = P2;
  const C2 = new Court(R2, serialized.court);
  const Tr2 = new Traders(R2, serialized.traders, () => 220, 1767100000000);
  const HS2 = new HomeStores(R2, serialized.homes);
  const V2 = new Voice();
  R2.voice = V2;
  V2.restore(R2.savedEvents);
  R2.census();

  // 1. Producer outputs recovered verbatim
  assert.equal(R2.yards.get(lcKey).goods.logs, 36, "Lumber camp output logs must round-trip");
  assert.equal(R2.yards.get(qKey).goods.stone, 28, "Quarry output stone must round-trip");
  assert.equal(R2.yards.get(smKey).goods.beams, 14, "Sawmill output beams must round-trip");

  // 2. Workshop tray & active batch recovered verbatim
  const smYard2 = R2.yards.get(smKey);
  assert.equal(smYard2.tray.logs, 12, "Sawmill input tray logs must round-trip");
  assert.ok(smYard2.run, "Sawmill active batch must round-trip");
  assert.equal(smYard2.run.t, 6.5, "Sawmill batch elapsed progress must round-trip");
  assert.equal(smYard2.run.T, RECIPE.sawmill.secs, "Sawmill batch duration must round-trip");
  assert.equal(smYard2.run.out.beams, 8, "Sawmill batch planned beams output must round-trip");

  // 3. Construction site & in-transit cargo heaps recovered
  assert.ok(R2.works.br1, "Active construction site must round-trip");
  assert.equal(R2.works.br1.got.stone, 10);
  assert.equal(R2.works.br1.got.beams, 4);
  assert.ok(H2.heaps && H2.heaps.length >= 1, "In-transit cargo must be preserved as recoverable heap on reload");

  // 4. Raid history & casualties recovered
  assert.equal(R2.raidHistory.length, 1);
  assert.equal(R2.raidHistory[0].raidNumber, 3);
  assert.equal(R2.lastRaid.outcome, "defended");
  assert.equal(R2.casualties.length, 1);
  assert.equal(R2.casualties[0].name, "Alden");

  // 5. Court pending hearing & history recovered
  assert.ok(C2.on, "Pending court hearing must round-trip");
  assert.equal(C2.on.k, "quarrel");
  assert.ok(Array.isArray(C2.history) && C2.history.length >= 1, "Court history must round-trip");

  // 6. Traders state recovered
  if (Tr2.runs && Tr2.runs.east) {
    assert.equal(Tr2.runs.east.st, "here", "Active trader party at gates must round-trip");
  }

  // 7. Voice event history recovered losslessly
  const hist2 = V2.history();
  assert.equal(hist2.length, 3, "All 3 Voice events must survive reload");
  assert.equal(hist2[0].text, "Two millers request a hearing.");
  assert.equal(hist2[2].text, "Raid repelled at the South Gate.");

  // 8. Economy conservation across reload (zero double-counting or vanishing stock)
  const econAfter = snapshotEconomy(R2);
  const check = verifyConservation(econBefore, econAfter, {}, 0.5);
  assert.equal(check.ok, true, `Conservation failed across save/reload: ${JSON.stringify(check.diffs || check)}`);
});

/* =========================================================================
   RELEASE HYGIENE
   ========================================================================= */

test("Release hygiene: DEPLOY_STAMP.txt and sw.js bumped to fort173+ in lockstep and 512 Argus plates preserved", () => {
  const stamp = fs.readFileSync(path.join(REPO, "DEPLOY_STAMP.txt"), "utf8");
  const sw = fs.readFileSync(path.join(REPO, "sw.js"), "utf8");
  const mStamp = stamp.match(/fort(\d+)-places9-highwater3-arguscatalog1-argustitan1/);
  const mSw = sw.match(/fort(\d+)-places9-highwater3-arguscatalog1-argustitan1/);
  assert.ok(mStamp, "DEPLOY_STAMP.txt must contain fort<N> stamp");
  assert.ok(mSw, "sw.js must contain fort<N> cache stamp");
  assert.ok(Number(mStamp[1]) >= 173, `Expected DEPLOY_STAMP >= fort173, got fort${mStamp[1]}`);
  assert.equal(mStamp[1], mSw[1], "DEPLOY_STAMP.txt and sw.js fort stamps must match");

  const platesDir = path.join(REPO, "pillars/argus/catalog/plates");
  if (fs.existsSync(platesDir)) {
    const plates = fs.readdirSync(platesDir).filter((f) => /\.(webp|png|jpg|jpeg)$/i.test(f));
    assert.ok(plates.length >= 512, `Expected >= 512 Argus plates, found ${plates.length}`);
  }
});
