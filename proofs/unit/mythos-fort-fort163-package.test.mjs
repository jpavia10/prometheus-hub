import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { Realm, U } from "../../pillars/mythos/fort/js/realm.js";
import {
  buildingInventoryData,
  renderBuildingInventory,
  hasBuildingInventory,
  formatEta,
} from "../../pillars/mythos/fort/js/building-inventory.js";
import {
  computeDefenseRating,
  renderDefenseRatingSheet,
  isDevMode,
} from "../../pillars/mythos/fort/js/defense-rating.js";
import {
  buildRaidReportData,
  renderRaidReport,
  renderEventHistorySheet,
} from "../../pillars/mythos/fort/js/raid-report.js";

function makeWorld(blocks = []) {
  return {
    plot: { x0: 2450, y0: 2450, x1: 2550, y1: 2550 },
    town: () => blocks,
    name: () => null,
    bigAt: () => null,
    stack: () => [],
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    wet: () => false,
    steep: () => false,
    get: () => [],
    grade: () => 1,
    loft: () => 0,
    paved: () => false,
  };
}

function makeMockEl() {
  return function el(tag, attrs = {}, ...kids) {
    const node = {
      tag,
      attrs: { ...(attrs || {}) },
      children: [],
      text() {
        return this.children.map((c) => (typeof c === "string" ? c : c && c.text ? c.text() : "")).join("");
      },
      findAll(pred, out = []) {
        if (pred(this)) out.push(this);
        for (const c of this.children) if (c && typeof c === "object" && c.findAll) c.findAll(pred, out);
        return out;
      },
    };
    for (const k of kids.flat()) {
      if (k == null || k === false) continue;
      node.children.push(typeof k === "number" ? String(k) : k);
    }
    return node;
  };
}

const mockFaces = {
  good(kind, cls = "bi-ic") {
    return {
      tag: "canvas",
      attrs: { class: cls, "data-sprite": kind },
      children: [],
      text: () => "",
      findAll(pred, out = []) {
        if (pred(this)) out.push(this);
        return out;
      },
    };
  },
};

test("fort163 D1: building inventory covers producing & storage buildings with contract stub vs Astra live takeover", () => {
  const blocks = [
    { id: "lum1", type: "lumber", x: 2490, y: 2500, level: 1 },
    { id: "saw1", type: "sawmill", x: 2494, y: 2500, level: 1 },
    { id: "q1", type: "quarry", x: 2498, y: 2500, level: 1 },
    { id: "wh1", type: "warehouse", x: 2502, y: 2500, level: 1 },
    { id: "gr1", type: "granary", x: 2506, y: 2500, level: 1 },
  ];
  const R = new Realm(makeWorld(blocks));
  R.res.wood = 240; R.res.logs = 160; R.res.beams = 40; R.res.planks = 40;
  R.res.stone = 180; R.res.food = 200;
  R.larder = { wheat: 80, bread: 60, fish: 60 };
  R.yards = new Map([
    ["lum1", { b: blocks[0], goods: { logs: 48, firewood: 16 } }],
    ["saw1", { b: blocks[1], goods: { beams: 24, planks: 36 }, waitingOn: "logs" }],
    ["q1", { b: blocks[2], goods: { stone: 160 }, full: true, halted: true }],
  ]);
  R.haul = {
    hands: [
      { id: 1, cart: true, st: "carry", x: 2491, y: 2500, from: [2490.5, 2500.5], store: "wh1", load: { logs: 40 }, path: { L: 20 }, s: 8 },
      { id: 2, cart: false, st: "carry", x: 2493, y: 2500, from: [2502.5, 2500.5], w: "saw1", load: { planks: 4 }, path: { L: 14 }, s: 4 },
    ],
  };

  for (const t of ["lumber", "sawmill", "quarry", "granary", "warehouse"]) {
    assert.equal(hasBuildingInventory(t), true, `${t} must have building inventory`);
  }

  // Lumber camp: contract stub labeled honestly + outbound cart with ETA
  const lum = buildingInventoryData(R, blocks[0]);
  assert.equal(lum.contractStub, true);
  assert.equal(lum.sourceKind, "contract-stub");
  assert.equal(lum.used, 64);
  assert.equal(lum.outbound.length, 1);
  assert.equal(lum.outbound[0].who, "Cart 1");
  assert.match(lum.outbound[0].etaText, /^~\d+s$/);

  // Quarry: full/halted plain-words status
  const q = buildingInventoryData(R, blocks[2]);
  assert.equal(q.isFull, true);
  assert.match(q.status, /Full — production paused until carriers clear space/i);

  // Sawmill: waiting on timber + inbound carrier
  const saw = buildingInventoryData(R, blocks[1]);
  assert.match(saw.status, /Waiting on timber/i);
  assert.equal(saw.inbound.length, 1);
  assert.equal(saw.inbound[0].who, "Porter 2");

  // Warehouse: live contract storage + inbound cart
  const wh = buildingInventoryData(R, blocks[3]);
  assert.equal(wh.contractStub, false);
  assert.equal(wh.sourceKind, "contract-storage");
  assert.ok(wh.capacity > 0);
  assert.equal(wh.inbound.length, 1);

  // Astra forward-compat: when Astra lands internalStore on a building, stub disappears automatically
  const astraSaw = {
    ...blocks[1],
    internalStore: {
      goods: { beams: 60, planks: 100 },
      capacity: 160,
      full: true,
      halted: true,
      haltReason: "Full — production paused until carriers clear space.",
    },
  };
  const liveSaw = buildingInventoryData(R, astraSaw);
  assert.equal(liveSaw.contractStub, false);
  assert.equal(liveSaw.sourceKind, "astra-live");
  assert.equal(liveSaw.used, 160);
  assert.equal(liveSaw.pct, 100);
  assert.equal(liveSaw.statusTone, "bad");

  // Render check: sub-resource icons rendered for every stored good
  const el = makeMockEl();
  const node = renderBuildingInventory(el, mockFaces, lum);
  const icons = node.findAll((n) => n.attrs && n.attrs.class && String(n.attrs.class).includes("bi-ic"));
  assert.equal(icons.length, 2, "Every stored good in lumber camp should render a sub-resource icon");
  assert.equal(formatEta(3), "Arriving");
});

test("fort163 D2: hidden defense rating readout computes defenses + wealth pull and stays gated behind dev affordance", () => {
  const blocks = [
    ...Array.from({ length: 20 }, (_, i) => ({ id: `w${i}`, type: "wall", x: 2495 + i, y: 2495, level: 2 })),
    { id: "g1", type: "gate", x: 2500, y: 2495, level: 2 },
    { id: "t1", type: "tower", x: 2495, y: 2495, level: 2 },
    { id: "th1", type: "townhall", x: 2500, y: 2500, level: 2 },
    { id: "mt1", type: "magetower", x: 2504, y: 2500, level: 1 },
  ];
  const R = new Realm(makeWorld(blocks));
  R.res.gold = 450; R.res.silver = 10; R.res.wood = 300; R.res.stone = 250;
  R.man("sword", 0, 2500, 2501);
  R.man("bow", 0, 2501, 2501);
  R.man("knight", 0, 2502, 2501);

  const rating = computeDefenseRating(R);
  assert.match(rating.proposalNotice, /ASTRA RAID NUMBERS LIVE.*PROVISIONAL/i);
  assert.ok(rating.defenseScore > 100);
  assert.ok(rating.wealthPull > 0);
  assert.equal(rating.combinedRating, Math.round((rating.defenseScore + rating.wealthPull) * 10) / 10);
  assert.equal(rating.components.find((c) => c.id === "keep").count, 0);
  assert.equal(rating.components.find((c) => c.id === "townhall").count, 1);
  assert.equal(rating.components.find((c) => c.id === "magetower").count, 1);
  assert.equal(rating.components.find((c) => c.id === "soldiers").count, 3);
  assert.ok(rating.proposed.ceiling >= rating.proposed.minRaiders);
  assert.ok(rating.proposed.cadenceMin >= 8 && rating.proposed.cadenceMin <= 22);

  // Adding a keep (when Astra lands it) increases rating automatically
  blocks.push({ id: "k1", type: "keep", x: 2508, y: 2500, level: 2 });
  const withKeep = computeDefenseRating(R);
  assert.equal(withKeep.components.find((c) => c.id === "keep").count, 1);
  assert.ok(withKeep.defenseScore > rating.defenseScore);

  // Dev affordance gating: hidden for normal players, visible with ?dev=1 / ?debug=1 / ?keep / localStorage
  assert.equal(isDevMode({ search: "" }, { getItem: () => null }), false);
  assert.equal(isDevMode({ search: "?town=joseph" }, { getItem: () => null }), false);
  assert.equal(isDevMode({ search: "?dev=1" }, { getItem: () => null }), true);
  assert.equal(isDevMode({ search: "?debug=1" }, { getItem: () => null }), true);
  assert.equal(isDevMode({ search: "?keep" }, { getItem: () => null }), true);
  assert.equal(isDevMode({ search: "" }, { getItem: (k) => (k === "fort-dev" ? "1" : null) }), true);

  // Render check
  const el = makeMockEl();
  const nodes = renderDefenseRatingSheet(el, withKeep, {});
  const text = nodes.map((n) => n.text()).join(" ");
  assert.match(text, /PROVISIONAL/i);
  assert.match(text, /NEXT RAID/i);
});

test("fort163 D3: post-raid report tracks fell (with kin), mended, looted, wonBack, and persists across save/restore", () => {
  const blocks = [
    { id: "wh1", type: "warehouse", x: 2500, y: 2500, level: 1 },
    { id: "hl1", type: "healer", x: 2504, y: 2500, level: 1 },
  ];
  const R = new Realm(makeWorld(blocks));
  const soldier1 = R.man("sword", 0, 2501, 2501);
  const soldier2 = R.man("bow", 0, 2502, 2501);
  const raider1 = R.man("raider", 1, 2503, 2501);
  raider1.raid = 1;
  raider1.took = { food: 30, gold: 20 };

  // Mock people with name, age, trade, and kin
  R.people = {
    L: [
      { id: "p1", m: soldier1.id, h: "h1" },
      { id: "p2", m: soldier2.id, h: "h2" },
    ],
    name: (p) => (p.id === "p1" ? "Alden" : "Bram"),
    age: (p) => (p.id === "p1" ? 29 : 24),
    trade: (p) => (p.id === "p1" ? "Swordsman" : "Archer"),
    kin: (p) => (p.id === "p1" ? [[{ id: "p3" }, "wife"]] : []),
    settle: () => {},
    save: () => null,
  };
  const origName = R.people.name;
  R.people.name = (p) => (p.id === "p3" ? "Mara" : origName(p));

  R.siege = {
    raidNum: 3,
    n: 4,
    down: 2,
    took: { food: 45, gold: 25 },
    wonBack: {},
    gold: 8,
    lost: [],
    mended: [],
    hit: [{ id: "wh1", type: "warehouse", x: 2500, y: 2500, took: { food: 45, gold: 25 } }],
    from: [2480, 2490],
  };

  // Soldier 1 falls in the raid
  R.hurt(soldier1, 999, raider1, false);
  // Soldier 2 is mended at healer's house
  R.recordMended(soldier2, blocks[1], "Mended");
  // Raider 1 falls carrying loot -> wonBack recorded
  R.hurt(raider1, 999, soldier2, false);

  // Settle raid
  R.settle();
  assert.ok(R.lastRaid, "lastRaid should be set after settle()");
  assert.equal(R.raidHistory.length, 1);
  assert.equal(R.lastRaid.down, 3);
  assert.equal(R.lastRaid.ran, 1);
  assert.equal(R.lastRaid.lost.length, 1);
  assert.equal(R.lastRaid.lost[0].name, "Alden");
  assert.equal(R.lastRaid.lost[0].age, 29);
  assert.equal(R.lastRaid.lost[0].role, "Swordsman");
  assert.equal(R.lastRaid.lost[0].kin[0].name, "Mara");
  assert.equal(R.lastRaid.mended.length, 1);
  assert.equal(R.lastRaid.mended[0].name, "Bram");
  assert.equal(R.lastRaid.wonBack.food, 30);
  assert.equal(R.lastRaid.wonBack.gold, 20);

  // Save & restore preserves raidHistory and lastRaid
  const saved = R.save();
  assert.equal(saved.raidHistory.length, 1);
  const R2 = new Realm(makeWorld(blocks));
  R2.restore(saved);
  assert.equal(R2.raidHistory.length, 1);
  assert.equal(R2.lastRaid.lost[0].name, "Alden");
  assert.equal(R2.lastRaid.mended[0].name, "Bram");
  assert.equal(R2.lastRaid.wonBack.food, 30);

  // Legacy save without raidHistory restores cleanly
  const legacy = { ...saved };
  delete legacy.raidHistory;
  const R3 = new Realm(makeWorld(blocks));
  R3.restore(legacy);
  assert.deepEqual(R3.raidHistory, []);
  assert.equal(R3.lastRaid, null);

  // Render complete raid report + event history
  const el = makeMockEl();
  const data = buildRaidReportData(R2, R2.lastRaid);
  const nodes = renderRaidReport(el, mockFaces, data, { history: R2.raidHistory });
  const text = nodes.map((n) => n.text()).join(" ");
  assert.match(text, /Alden/);
  assert.match(text, /Age 29/);
  assert.match(text, /Mara \(wife\)/);
  assert.match(text, /Bram/);
  assert.match(text, /Warehouse/);
  assert.match(text, /Recovered from fallen raiders/);

  const histNodes = renderEventHistorySheet(el, {
    events: [{ id: 1, text: "Traders arrived", category: "traders", hasAction: true, acted: false, label: "Meet them", at: Date.now() }],
    raids: R2.raidHistory,
  });
  const histText = histNodes.map((n) => n.text()).join(" ");
  assert.match(histText, /Raid beaten/);
  assert.match(histText, /Traders arrived/);
});

test("fort163 release hygiene: the same release, at least 163, with all three modules precached", () => {
  const root = path.resolve(process.cwd());
  const stamp = fs.readFileSync(path.join(root, "DEPLOY_STAMP.txt"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const release = stamp.match(/fort(\d+)-places9/);
  assert.ok(Number(release?.[1]) >= 163);
  assert.equal(sw.match(/fort\d+-places9/)?.[0],release[0]);
  assert.match(sw, /building-inventory\.js/);
  assert.match(sw, /defense-rating\.js/);
  assert.match(sw, /raid-report\.js/);
});
