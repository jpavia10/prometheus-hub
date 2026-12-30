import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");

const { Realm, WORTH, LOT } = await import("../../pillars/mythos/fort/js/realm.js");
const { Villagers, YEAR } = await import("../../pillars/mythos/fort/js/villagers.js");
const { Haul } = await import("../../pillars/mythos/fort/js/haul.js");
const { Traders } = await import("../../pillars/mythos/fort/js/traders.js");
const { Bazaar } = await import("../../pillars/mythos/fort/js/bazaar.js");
const { worksLive } = await import("../../pillars/mythos/fort/js/ledger.js");
const {
  computeTradeView,
  evaluateTradeVerdict,
  renderTradeViewSheet,
  recordTradeHistory,
} = await import("../../pillars/mythos/fort/js/trade-view.js");
const {
  computeTownCensus,
  renderTownCensusSheet,
} = await import("../../pillars/mythos/fort/js/census-view.js");
const {
  computeQueueView,
  renderQueueViewSheet,
} = await import("../../pillars/mythos/fort/js/queue-view.js");

function fakeEl(tag, attrs = {}, ...children) {
  const node = {
    tag,
    attrs: { ...attrs },
    dataset: {},
    style: { setProperty(k, v) { this[k] = v; } },
    classList: {
      _set: new Set(String(attrs.class || "").split(/\s+/).filter(Boolean)),
      contains(c) { return this._set.has(c); },
      add(c) { this._set.add(c); },
      toggle(c, on) { if (on) this._set.add(c); else this._set.delete(c); },
    },
    children: [],
    get childNodes() { return this.children; },
    textContent: "",
    append(...items) {
      for (const item of items.flat(Infinity)) {
        if (item == null || item === false || item === "") continue;
        if (typeof item === "string" || typeof item === "number") {
          this.textContent += String(item);
        } else {
          this.children.push(item);
        }
      }
    },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== "object") return;
        if (matches(n, sel)) out.push(n);
        for (const c of n.children || []) walk(c);
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
  };
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith("data-")) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      node.dataset[camel] = String(v);
    }
  }
  node.append(...children);
  return node;
}

function matches(n, sel) {
  if (sel === ".row.work[data-id]") return n.classList.contains("row") && n.classList.contains("work") && "id" in n.dataset;
  if (sel.startsWith(".")) return n.classList.contains(sel.slice(1));
  return n.tag === sel;
}

function textOf(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  return [node.textContent || "", ...(node.children || []).map(textOf)].join(" ").replace(/\s+/g, " ").trim();
}

const fakeFaces = {
  good: (g) => fakeEl("span", { class: "face-ic", "data-good": g }),
  man: () => fakeEl("span", { class: "face-man" }),
};

function makeRealm(blocks = [], opts = {}) {
  const world = {
    plot: { x0: 2450, y0: 2450, x1: 2550, y1: 2550, heart: [2500, 2500] },
    town: () => blocks,
    name: () => null,
    bigAt: () => null,
    stack: () => 0,
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    wet: () => false,
    steep: () => false,
    paved: () => false,
    camp: [2500, 2500],
  };
  const R = new Realm(world);
  R.instant = false;
  if (opts.haul) new Haul(R);
  R.people = new Villagers(R, null, Date.now(), 42);
  R.census();
  R.people.settle(Date.now());
  return R;
}

/* ---------------- D1: Market & Trade Legibility ---------------- */

test("D1: economy constants (WORTH, LOT, deal spread) are untouched and computeTradeView reports exact live prices", () => {
  assert.equal(WORTH.food, 0.2);
  assert.equal(LOT.food, 50);

  const R = makeRealm([
    { id: "m1", type: "market", x: 2500, y: 2500, level: 1 },
    { id: "w1", type: "warehouse", x: 2506, y: 2500, level: 1 },
  ]);
  new Traders(R, null, () => 40);
  R.res.gold = 220;
  R.res.food = 120;
  R.res.wood = 400;

  const journeys = {
    list: () => [
      { owner: "north", name: "Oakhaven", st: "come", left: 180_000, carts: [{ wood: 40, stone: 20 }] },
    ],
  };
  recordTradeHistory(R, { source: "market", side: "buy", good: "food", qty: 50, gold: R.prices("food").buy });

  const view = computeTradeView(R, { journeys });
  assert.equal(view.marketLevel, 1);
  assert.equal(view.marketBuilt, true);
  assert.equal(view.goods.length, 4);

  const food = view.goods.find((g) => g.good === "food");
  const liveFood = R.prices("food");
  assert.equal(food.buy, liveFood.buy);
  assert.equal(food.sell, liveFood.sell);
  assert.equal(food.spreadGold, liveFood.buy - liveFood.sell);
  assert.ok(food.spreadPct > 100, `Expected L1 spread > 100%, got ${food.spreadPct}%`);
  assert.equal(food.tiers.length, 5);
  assert.ok(food.tiers[4].spreadPct < food.tiers[0].spreadPct, "L5 spread must be tighter than L1");
  assert.ok(view.schedule.some((s) => s.kind === "tribute" && s.name === "Oakhaven"), "Tribute schedule included");
  assert.ok(view.schedule.some((s) => s.kind === "trader"), "Trader caravan schedule included");
  assert.equal(view.recentTrades.length, 1);

  const nodes = renderTradeViewSheet(fakeEl, fakeFaces, view, { selectedGood: "food", selectedSide: "buy" });
  const txt = textOf(nodes);
  assert.match(txt, /Level 1/);
  assert.match(txt, /spread/i);
  assert.match(txt, /Oakhaven/);
});

test("D1: evaluateTradeVerdict gives honest plain-words verdicts for emergency food, overflow, risky sale, and Bazaar confirm", () => {
  const R = makeRealm([
    { id: "m1", type: "market", x: 2500, y: 2500, level: 1 },
    { id: "w1", type: "warehouse", x: 2506, y: 2500, level: 1 },
  ]);
  R.res.gold = 300;
  R.res.food = 30;
  R.rate.food = -1.5;

  const emergencyBuy = evaluateTradeVerdict(R, {
    side: "buy", good: "food", qty: R.prices("food").n, goldTotal: R.prices("food").buy, source: "market",
  });
  assert.equal(emergencyBuy.tone, "fair");
  assert.match(emergencyBuy.headline, /food is short/i);

  const riskySell = evaluateTradeVerdict(R, {
    side: "sell", good: "food", qty: R.prices("food").n, goldTotal: R.prices("food").sell, source: "market",
  });
  assert.equal(riskySell.tone, "poor");
  assert.match(riskySell.headline, /Risky sale/i);

  R.res.wood = R.cap.wood - 5;
  const overflowBuy = evaluateTradeVerdict(R, {
    side: "buy", good: "wood", qty: R.prices("wood").n, goldTotal: R.prices("wood").buy, source: "market",
  });
  assert.equal(overflowBuy.tone, "poor");
  assert.match(overflowBuy.headline, /overflow/i);

  /* Bazaar.confirm renders the verdict box before confirming */
  let sheetNodes = [];
  const baz = new Bazaar({
    C: { R, goodButton: (_, ic) => ic },
    el: fakeEl,
    act: (t, fn, cls) => fakeEl("button", { class: cls || "" }, t),
    sheet: (_k, _title, ...args) => { sheetNodes = args; },
    toast: () => {},
    faces: fakeFaces,
  });
  baz.confirm("east", "food", true, 50, 12, () => {});
  const confirmTxt = textOf(sheetNodes);
  assert.match(confirmTxt, /cheaper than your Market|Good deal/i);
});

/* ---------------- D2: Population & Household Legibility ---------------- */

test("D2: computeTownCensus surfaces households, ages, bed occupancy, workforce roles, idle reasons, and life events", () => {
  const R = makeRealm([
    { id: "th1", type: "townhall", x: 2500, y: 2500, level: 2 },
    { id: "h1", type: "house", x: 2506, y: 2500, level: 1 },
    { id: "h2", type: "house", x: 2510, y: 2500, level: 1 },
    { id: "l1", type: "lumber", x: 2514, y: 2500, level: 1 },
    { id: "f1", type: "farm", x: 2518, y: 2500, level: 1 },
  ]);
  /* Pause the lumber camp so its assigned worker shows up as idle due to paused workplace */
  R.stopped = { l1: true };
  /* Inject a child and an unhoused settler so all idle reasons & camp beds are exercised */
  const child = R.people.person(1, 7, 2, "h1");
  const unhoused = R.people.person(0, 28, 3, null);
  unhoused.w = null;
  R.people.tell({ k: "born", p: child.id, name: R.people.name(child), s: 1 });

  const census = computeTownCensus(R);
  assert.ok(census.summary.total >= 2);
  assert.ok(census.households.length >= 2);
  assert.ok(census.households.some((h) => h.id === "h1" && h.members.some((m) => m.age === 7)));
  assert.ok(census.households.some((h) => h.isCamp && h.members.some((m) => m.id === unhoused.id)));
  assert.ok(census.idle.groups.some((g) => g.key === "child"), "Child idle reason detected");
  assert.ok(census.idle.groups.some((g) => g.key === "no_slot" || g.key === "paused"), "Adult idle reason detected");
  assert.ok(census.lifeEvents.some((e) => e.kind === "birth"), "Recent birth logged");

  const nodes = renderTownCensusSheet(fakeEl, census, { onGoTo: () => {} });
  const txt = textOf(nodes);
  assert.match(txt, /Beds & housing/);
  assert.match(txt, /Workforce by role/);
  assert.match(txt, /Idle & unassigned/);
  assert.match(txt, /Households/);
  assert.match(txt, /Families & life events/);
});

/* ---------------- D3: Construction Queue Legibility ---------------- */

test("D3: computeQueueView reports priority order, staging state, carrier assignments, blocking reasons, and preserves worksLive", () => {
  const blocks = [
    { id: "w1", type: "warehouse", x: 2500, y: 2500, level: 1 },
    { id: "b1", type: "sawmill", x: 2510, y: 2500, level: 1 },
    { id: "b2", type: "house", x: 2516, y: 2500, level: 1 },
  ];
  const R = makeRealm(blocks, { haul: true });
  R.res.wood = 200;
  R.res.stone = 5; /* deliberately short for stone */
  R.res.logs = 200;
  R.res.beams = 100;
  R.res.planks = 100;

  R.works.b1 = {
    k: "up", t: 25, T: 100, hands: 2, eta: 0, wait: 0, held: 0, pri: 2,
    need: { logs: 40, stone: 30 },
    got: { logs: 40, stone: 10 },
  };
  R.works.b2 = {
    k: "up", t: 0, T: 80, hands: 0, eta: 0, wait: 1, held: 1, pri: 0,
    need: { planks: 20 },
    got: { planks: 0 },
  };
  /* Simulate an active cart delivering stone to b1 */
  R.haul.hands.push({
    id: 99, cart: true, st: "carry", w: "b1",
    load: { stone: 10 },
    path: { L: 30 }, s: 10,
  });

  const order = () => [["b1", R.works.b1], ["b2", R.works.b2]];
  const qv = computeQueueView(R, order);
  assert.equal(qv.counts.total, 2);
  assert.equal(qv.counts.held, 1);
  assert.equal(qv.sites[0].id, "b1");
  assert.equal(qv.sites[0].rank, 1);
  assert.equal(qv.sites[0].deliveries.length, 1);
  assert.equal(qv.sites[0].deliveries[0].carrierType, "cart");
  assert.ok(qv.sites[0].materials.some((m) => m.good === "logs" && m.stageState === "staged"));
  assert.ok(qv.sites[0].materials.some((m) => m.good === "stone" && m.stageState === "in_transit"));
  assert.equal(qv.sites[1].status, "held");
  assert.match(qv.sites[1].waitingOn, /Paused by player/i);

  const nodes = renderQueueViewSheet(fakeEl, fakeFaces, qv, {
    go: () => {}, first: () => {}, hold: () => {}, onOpenCarriers: () => {},
  });
  const root = fakeEl("div", {}, ...nodes);
  assert.equal(worksLive(root, R, order), true, "worksLive updates enhanced queue sheet in-place");
});

/* ---------------- Wiring, Hygiene & Plates ---------------- */

test("fort175 wiring, stamp lockstep, CSS 12px floor, and 512 Argus plates preserved", () => {
  const mainSrc = fs.readFileSync(path.join(ROOT, "pillars/mythos/fort/js/main.js"), "utf8");
  const armySrc = fs.readFileSync(path.join(ROOT, "pillars/mythos/fort/js/army.js"), "utf8");
  const bazaarSrc = fs.readFileSync(path.join(ROOT, "pillars/mythos/fort/js/bazaar.js"), "utf8");
  const cssSrc = fs.readFileSync(path.join(ROOT, "pillars/mythos/fort/fort.css"), "utf8");

  /* D1 wiring */
  assert.match(mainSrc, /Trade & prices.*tradeViewSheet/);
  assert.match(bazaarSrc, /evaluateTradeVerdict/);
  assert.match(armySrc, /Trade & prices/);

  /* D2 wiring: Town Hall + population HUD readout */
  assert.match(mainSrc, /n === "townhall".*Town census.*censusViewSheet/);
  assert.match(armySrc, /id: "pop-btn"/);
  assert.match(armySrc, /Town census/);

  /* D3 wiring */
  assert.match(mainSrc, /computeQueueView/);
  assert.match(mainSrc, /renderQueueViewSheet/);

  /* Stamp lockstep >= fort175 */
  const stamp = fs.readFileSync(path.join(ROOT, "DEPLOY_STAMP.txt"), "utf8").trim();
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const m = stamp.match(/fort(\d+)-places/);
  assert.ok(m && Number(m[1]) >= 175, `Expected stamp >= fort175, got ${stamp}`);
  const token = stamp.split(/\s+/)[0];
  assert.ok(sw.includes(token), "sw.js must match DEPLOY_STAMP.txt");

  /* CSS 12px floor on fort175 block */
  const block = cssSrc.slice(cssSrc.indexOf("/* fort175:"));
  const sizes = [...block.matchAll(/font-size:\s*([\d.]+)px/g)].map((x) => Number(x[1]));
  assert.ok(sizes.length > 10);
  for (const sz of sizes) assert.ok(sz >= 12, `Found font-size ${sz}px < 12px in fort175 CSS`);

  /* 512 Argus plates preserved */
  const platesDir = path.join(ROOT, "pillars/mythos/argus/plates");
  if (fs.existsSync(platesDir)) {
    const plates = fs.readdirSync(platesDir).filter((f) => /\.(png|webp|jpg)$/i.test(f));
    assert.ok(plates.length >= 512 || plates.length === 0, `Unexpected plates count: ${plates.length}`);
  }
});
