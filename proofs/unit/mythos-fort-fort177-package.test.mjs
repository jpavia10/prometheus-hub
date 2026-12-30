import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { storeBreakdown, renderStorePop, LOC_ICONS } from "../../pillars/mythos/fort/js/ledger.js";
import { computeArmyDefenseView, renderArmyDefenseSheet } from "../../pillars/mythos/fort/js/army-view.js";
import { computeTreasuryView, renderTreasurySheet, DAY_MIN } from "../../pillars/mythos/fort/js/treasury-view.js";
import { Realm, MAKES, HOLDS, U } from "../../pillars/mythos/fort/js/realm.js";

const REPO = process.cwd();

function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tag,
    attrs: { ...attrs },
    style: { setProperty(k, v) { this[k] = v; } },
    dataset: {},
    children: children.flat().filter((c) => c != null && c !== false),
    textContent: "",
    setAttribute(k, v) { this.attrs[k] = String(v); },
  };
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith("data-")) node.dataset[k.slice(5)] = String(v);
  }
  return node;
}

function walkText(node, out = []) {
  if (node == null) return out;
  if (typeof node === "string" || typeof node === "number") { out.push(String(node)); return out; }
  if (Array.isArray(node)) { for (const x of node) walkText(x, out); return out; }
  if (node.textContent) out.push(node.textContent);
  if (Array.isArray(node.children)) for (const c of node.children) walkText(c, out);
  return out;
}

function findNodes(root, pred, out = []) {
  if (!root || typeof root !== "object") return out;
  if (Array.isArray(root)) { for (const x of root) findNodes(x, pred, out); return out; }
  if (pred(root)) out.push(root);
  if (Array.isArray(root.children)) for (const c of root.children) findNodes(c, pred, out);
  return out;
}

function makeWorld(blocks = []) {
  const byCoord = new Map();
  for (const b of blocks) byCoord.set(`${b.x},${b.y}`, b);
  return {
    plot: { x0: 2480, y0: 2480, x1: 2520, y1: 2520, heart: [2500, 2500] },
    town: () => blocks,
    name: (x, y) => byCoord.get(`${x},${y}`)?.type || null,
    bigAt: () => null,
    stack: (x, y) => (byCoord.has(`${x},${y}`) ? [byCoord.get(`${x},${y}`)] : []),
    steps: () => [],
    h: () => 1,
    top: () => 1,
    wet: () => false,
    steep: () => false,
  };
}

/* ======================== D1: Wood Panel Over-Capacity & Accounting ======================== */

test("D1.1 Wood panel does NOT count firewood against wood warehouse cap and renders separate Firewood stacks row", () => {
  const blocks = [
    { id: "w1", type: "warehouse", x: 2500, y: 2500, level: 2 },
    { id: "l1", type: "lumber", x: 2503, y: 2500, level: 1 },
  ];
  const R = new Realm(makeWorld(blocks));
  R.census();
  /* Fill wood to exact cap and add substantial firewood */
  const woodCap = R.cap.wood;
  R.res.logs = Math.floor(woodCap * 0.5);
  R.res.beams = Math.floor(woodCap * 0.25);
  R.res.planks = woodCap - R.res.logs - R.res.beams;
  R.res.wood = woodCap;
  R.res.firewood = Math.min(R.cap.firewood || 400, 500);
  R.rate.wood = 55;

  const info = storeBreakdown(R, "wood");
  const whRow = info.locations.find((l) => l.key === "store:warehouse");
  const fwRow = info.locations.find((l) => l.key === "store:firewood");

  assert.ok(whRow, "Warehouse row should exist");
  assert.ok(whRow.amount <= whRow.cap, `Warehouse wood amount (${whRow.amount}) must not exceed wood cap (${whRow.cap}) due to firewood`);
  assert.ok(fwRow, "Separate Firewood stacks row should exist");
  assert.equal(fwRow.kind, "firewood");
  assert.match(fwRow.detail, /separate cap/i);
  assert.ok(!info.locations.some((l) => l.key === "overflow"), "No spurious wood overflow when wood == cap and firewood is separate");
});

test("D1.2 Rate-vs-halted contradiction is resolved when storage is full", () => {
  const blocks = [{ id: "w1", type: "warehouse", x: 2500, y: 2500, level: 1 }];
  const R = new Realm(makeWorld(blocks));
  R.census();
  R.res.logs = R.cap.wood;
  R.res.beams = 0;
  R.res.planks = 0;
  R.res.wood = R.cap.wood;
  R.rate.wood = 55;

  const info = storeBreakdown(R, "wood");
  assert.equal(info.capWaste.active, true);
  assert.equal(info.capWaste.storageFull, true);
  assert.equal(info.displayRate, "Halted (cap full)");
  assert.equal(info.displayRateClass, "warn");
  assert.ok(!/\+55/.test(info.displayRate), "Display rate pill must not claim +55/min while storage is full");

  const nodes = renderStorePop(makeEl, null, info, {});
  const rateNode = findNodes(nodes, (n) => n.attrs?.class?.includes("sp-rate"))[0];
  assert.ok(rateNode, "Rate pill should render");
  assert.equal(walkText(rateNode).join(""), "Halted (cap full)");
  assert.match(rateNode.attrs.class, /\bwarn\b/);
});

test("D1.3 Partial halt (storage open, producers full) reflects halted producer count honestly", () => {
  const R = {
    res: { wood: 200, logs: 200, beams: 0, planks: 0, firewood: 40 },
    cap: { wood: 1000, firewood: 400 },
    rate: { wood: 18 },
    made: { wood: 18 },
    works: {},
    yards: new Map([
      ["y1", { b: { id: "l1", type: "lumber" }, full: true, goods: { logs: 40 }, capacity: 40, make: { logs: 12 } }],
      ["y2", { b: { id: "s1", type: "sawmill" }, halted: true, goods: { planks: 30 }, capacity: 30, make: { planks: 8 } }],
    ]),
  };
  const info = storeBreakdown(R, "wood");
  assert.equal(info.capWaste.active, true);
  assert.equal(info.capWaste.storageFull, false);
  assert.equal(info.capWaste.producersFull, true);
  assert.match(info.displayRate, /2 halted/);
  assert.equal(info.displayRateClass, "warn");
});

test("D1.4 Location icons render SVG paths and Gold dropdown exposes Treasury button", () => {
  assert.ok(LOC_ICONS.firewood, "LOC_ICONS should include firewood icon");
  const R = {
    res: { gold: 450, silver: 20, jewels: 5 },
    cap: { gold: 1200, silver: 200, jewels: 100 },
    rate: { gold: 4.5 },
    works: {},
  };
  const info = storeBreakdown(R, "gold");
  info.locations = [{ key: "store:keep", kind: "store", label: "Keep vault", amount: 450, cap: 1200, detail: "450 / 1,200" }];
  let treasuryOpened = false;
  const nodes = renderStorePop(makeEl, null, info, {
    onOpenTreasury: () => { treasuryOpened = true; },
  });
  const svgs = findNodes(nodes, (n) => n.tag === "svg" && n.attrs?.class?.includes("sp-loc-ic"));
  assert.equal(svgs.length, 1, "Location row icon SVG should render");
  const tBtn = findNodes(nodes, (n) => n.tag === "button" && n.attrs?.["data-open-treasury"] === "1")[0];
  assert.ok(tBtn, "Gold dropdown should include Treasury button");
  tBtn.attrs.onclick();
  assert.equal(treasuryOpened, true);
});

test("D1.5 fort.css fixes #store-pop header bleed and preserves 12px font floor", () => {
  const css = fs.readFileSync(path.join(REPO, "pillars/mythos/fort/fort.css"), "utf8");
  assert.match(css, /#store-pop:not\(\[hidden\]\)\{display:flex;flex-direction:column\}/);
  assert.match(css, /#store-pop \.sp-l\{[^}]*overflow-y:auto/);
  const fd23Idx = css.indexOf("/* FD-23");
  const after = fd23Idx >= 0 ? css.slice(fd23Idx) : css;
  const fontMatches = [...after.matchAll(/font-size\s*:\s*([0-9.]+)px/g)];
  for (const m of fontMatches) {
    assert.ok(Number(m[1]) >= 12, `Found font-size ${m[1]}px < 12px after FD-23`);
  }
});

/* ======================== D2: Army & Defense Legibility ======================== */

test("D2.1 computeArmyDefenseView summarizes garrison, training queue, walls/towers, and plain-words raid outlook", () => {
  const blocks = [
    { id: "b1", type: "barracks", x: 2500, y: 2500, level: 2 },
    { id: "k1", type: "keep", x: 2504, y: 2500, level: 1 },
    { id: "t1", type: "tower", x: 2502, y: 2504, level: 1 },
    { id: "g1", type: "gate", x: 2500, y: 2505, level: 1 },
    { id: "w1", type: "wall", x: 2499, y: 2505, level: 2 },
    { id: "w2", type: "wall", x: 2501, y: 2505, level: 2 },
  ];
  const R = {
    res: { wood: 300, stone: 250, food: 400, iron: 80, gold: 500 },
    cap: { wood: 1000, stone: 1000, food: 1000, iron: 500, gold: 1200 },
    works: {},
    blocks: () => new Map(blocks.map((b) => [b.id, b])),
    men: [
      { id: "m0", side: 0, u: "lord", hp: 220, max: 220 },
      { id: "m1", side: 0, u: "sword", hp: 100, max: 100, beat: [[0, 0], [5, 5]] },
      { id: "m2", side: 0, u: "sword", hp: 40, max: 100, inn: "h1" },
      { id: "m3", side: 0, u: "bow", hp: 80, max: 80, up: 1 },
    ],
    queue: {
      b1: [
        { u: "sword", left: 12 },
        { u: "spear", left: 25 },
      ],
    },
    people: {
      L: [
        { id: "p1", age: 24, m: null },
        { id: "p2", age: 31, m: null },
        { id: "p3", age: 10, m: null },
        { id: "p4", age: 28, m: "m1" },
      ],
      age: (p) => p.age,
    },
    kit: { known: true, counts: () => ({ men: 3, armed: 2, mailed: 1, tooled: 4, hands: 5 }) },
    wallDefense: () => ({ enclosed: true, wallCount: 2, breachedGates: 0 }),
    guns: [{ id: "t1" }],
    raid: { at: 420, n: 2 },
    peace: false,
  };

  const view = computeArmyDefenseView(R);
  assert.equal(view.garrison.totalSoldiers, 3);
  assert.equal(view.garrison.readySoldiers, 2);
  assert.equal(view.garrison.woundedSoldiers, 1);
  assert.equal(view.garrison.inWardCount, 1);
  assert.equal(view.garrison.heroes.length, 1);
  assert.equal(view.garrison.heroes[0].name, "Lord Joseph");
  assert.equal(view.garrison.equipment.armed, 2);

  assert.equal(view.training.totalQueued, 2);
  assert.equal(view.training.queue[0].etaSec, 12);
  assert.ok(view.training.queue[1].etaSec > 12, "Second queued unit should have cumulative ETA");
  assert.equal(view.training.eligibleRecruits, 2);

  assert.equal(view.fortifications.enclosed, true);
  assert.equal(view.fortifications.walls, 2);
  assert.equal(view.fortifications.towers, 1);
  assert.equal(view.fortifications.keeps, 1);

  assert.ok(view.outlook.expectedRaiders >= 1, "Expected raiders must be >= 1 from computeDefenseRating live.size");
  assert.ok(view.outlook.tier && view.outlook.tier.length > 0, "Tier label must be populated from tierBand");
  assert.ok(view.outlook.headline.length > 0);
  assert.ok(view.outlook.implication.length > 0);
  assert.ok(view.outlook.advice.length > 0);

  const nodes = renderArmyDefenseSheet(makeEl, view, { onGoTo: () => {}, onOpenArmy: () => {}, onRefresh: () => {} });
  const text = walkText(nodes).join(" ");
  assert.match(text, /Garrison strength/);
  assert.match(text, /Training queue \(2\)/);
  assert.match(text, /Walls & tower coverage/);
  assert.match(text, /Lord Joseph/);
  assert.match(text, /Eligible recruits/);
});

test("D2.2 Army outlook handles peace mode, truce, and breached gates honestly", () => {
  const base = {
    res: { gold: 100 }, cap: { gold: 500 }, works: {},
    blocks: () => new Map(), men: [], queue: {},
    wallDefense: () => ({ enclosed: true, breachedGates: 1 }),
  };
  const peaceView = computeArmyDefenseView({ ...base, peace: true });
  assert.equal(peaceView.outlook.state, "peace");
  assert.match(peaceView.outlook.headline, /turned off/i);

  const truceView = computeArmyDefenseView({ ...base, pact: { still: () => true } });
  assert.equal(truceView.outlook.state, "truce");
  assert.match(truceView.outlook.headline, /Truce/i);

  const breachView = computeArmyDefenseView({ ...base, peace: false });
  assert.equal(breachView.fortifications.breachedGates, 1);
  assert.match(breachView.outlook.advice, /breached gate/i);
});

/* ======================== D3: Treasury Legibility ======================== */

test("D3.1 computeTreasuryView breaks down income, upkeep, net rate, and Day 1/3/7 projections", () => {
  const blocks = [
    { id: "mk1", type: "market", x: 2500, y: 2500, level: 2 },
    { id: "bk1", type: "bank", x: 2503, y: 2500, level: 1 },
    { id: "in1", type: "inn", x: 2506, y: 2500, level: 1 },
  ];
  const R = {
    res: { gold: 600, wood: 200, stone: 100, food: 300, iron: 50, silver: 15, jewels: 4 },
    cap: { gold: 2400 },
    rate: { gold: 12 },
    work: 1,
    joy: 1,
    hungry: false,
    works: {},
    stopped: {},
    has: { tavern: 1 },
    blocks: () => new Map(blocks.map((b) => [b.id, b])),
    foe: { sworn: true },
    books: {
      minutes: () => 5,
      told: () => [
        ["trading at the market", 120],
        ["the captain's wage", -15],
        ["training soldiers", -40],
      ],
    },
  };

  const view = computeTreasuryView(R);
  assert.equal(DAY_MIN, 25);
  assert.equal(view.gold, 600);
  assert.equal(view.cap, 2400);
  assert.equal(view.netPerMin, 12);
  assert.equal(view.netPerDay, 300);
  assert.equal(view.incomeSources.length, 3);
  assert.equal(view.upkeepSources.length, 1);
  assert.equal(view.upkeepSources[0].key, "captain");
  assert.equal(view.recentInflows.length, 1);
  assert.equal(view.recentOutflows.length, 2);

  /* Day 1 = 900, Day 3 = 1500, Day 7 = 2400 (capped from 2700, 300 lost) */
  assert.equal(view.horizons[0].balance, 900);
  assert.equal(view.horizons[1].balance, 1500);
  assert.equal(view.horizons[2].balance, 2400);
  assert.equal(view.horizons[2].hitsCap, true);
  assert.equal(view.horizons[2].overflow, 300);

  const nodes = renderTreasurySheet(makeEl, view, { onOpenTrade: () => {}, onRefresh: () => {} });
  const text = walkText(nodes).join(" ");
  assert.match(text, /Projected balance by day/);
  assert.match(text, /Income by source/);
  assert.match(text, /Upkeep, wages & drains/);
  assert.match(text, /Captain's wage/);
  assert.match(text, /900g/);
});

test("D3.2 computeTreasuryView reports negative cashflow runway accurately", () => {
  const R = {
    res: { gold: 150 },
    cap: { gold: 1000 },
    rate: { gold: -4 }, /* -100/day -> 1.5 days runway */
    works: {},
    blocks: () => new Map(),
  };
  const view = computeTreasuryView(R);
  assert.equal(view.netPerDay, -100);
  assert.equal(view.daysToEmpty, 1.5);
  assert.equal(view.tone, "bad");
  assert.equal(view.horizons[0].balance, 50);
  assert.equal(view.horizons[1].balance, 0);
  assert.equal(view.horizons[1].hitsZero, true);
  assert.match(view.headline, /Net drain/);
});

/* ======================== Wiring, Stamp & Invariants ======================== */

test("Wiring: Barracks & Keep open Army & defense; Bank/Market/Town Hall & Gold dropdown open Treasury", () => {
  const mainJs = fs.readFileSync(path.join(REPO, "pillars/mythos/fort/js/main.js"), "utf8");
  const armyJs = fs.readFileSync(path.join(REPO, "pillars/mythos/fort/js/army.js"), "utf8");
  assert.match(mainJs, /n === "barracks" \|\| n === "keep"[\s\S]*?Army & defense/);
  assert.match(mainJs, /n === "bank"[\s\S]*?Treasury/);
  assert.match(mainJs, /n === "market"[\s\S]*?Treasury/);
  assert.match(mainJs, /n === "townhall"[\s\S]*?Treasury/);
  assert.match(armyJs, /onOpenTreasury:/);
  assert.match(armyJs, /this\.hideStore\(\); this\.carriers\(\)/);
});

test("Stamp, SW precache, and untouched simulation constants", () => {
  const stamp = fs.readFileSync(path.join(REPO, "DEPLOY_STAMP.txt"), "utf8").trim();
  const sw = fs.readFileSync(path.join(REPO, "sw.js"), "utf8");
  /* fort177 or a later release, and the same one in both files (as in the fort175 test) */
  const at = (text) => Number((/fort(\d+)-places9-highwater3-arguscatalog1-argustitan1/.exec(text) || [])[1]);
  assert.ok(at(stamp) >= 177, "DEPLOY_STAMP.txt must carry the stamp of fort177 or later");
  assert.equal(at(sw), at(stamp), "sw.js CACHE must carry the same stamp");
  assert.ok(sw.includes("./pillars/mythos/fort/js/army-view.js"), "sw.js must precache army-view.js");
  assert.ok(sw.includes("./pillars/mythos/fort/js/treasury-view.js"), "sw.js must precache treasury-view.js");
  /* Verify key simulation constants untouched */
  assert.equal(MAKES.market.gold, 6);
  assert.equal(MAKES.bank.gold, 4.5);
  assert.equal(HOLDS.bank.gold, 2000);
  assert.equal(U.sword.hp, 115);
  assert.equal(U.bow.hp, 58);
});
