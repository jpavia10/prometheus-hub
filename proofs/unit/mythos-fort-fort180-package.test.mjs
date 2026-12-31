import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { computeHealthView, renderHealthSheet } from "../../pillars/mythos/fort/js/health-view.js";
import { computeMoraleView, renderMoraleSheet } from "../../pillars/mythos/fort/js/morale-view.js";
import { computeRoadsView, renderRoadsSheet } from "../../pillars/mythos/fort/js/roads-view.js";

function makeEl() {
  return function el(tag, attrs = {}, ...children) {
    const node = {
      tag,
      attrs: { ...attrs },
      children: [],
      classList: {
        _set: new Set(String(attrs.class || "").split(/\s+/).filter(Boolean)),
        add(c) { this._set.add(c); },
        contains(c) { return this._set.has(c); },
      },
      append(...xs) {
        for (const x of xs) {
          if (x === null || x === undefined || x === false) continue;
          this.children.push(x);
        }
      },
      get childNodes() { return this.children; },
      text() {
        return this.children
          .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : c && typeof c.text === "function" ? c.text() : ""))
          .join(" ");
      },
    };
    node.append(...children);
    return node;
  };
}

function textOf(nodes) {
  return nodes.map((n) => (typeof n === "string" ? n : n?.text?.() || "")).join("\n");
}

describe("fort180 D1 — Health & healer legibility", () => {
  it("surfaces wounded soldiers, sick villagers, ward capacity, medicine 1.5x boost, and recovery ETAs", () => {
    const healerB = { id: "h1", type: "healer", level: 2, x: 10, y: 12 };
    const apothB = { id: "a1", type: "apothecary", level: 1, x: 12, y: 12 };
    const bathB = { id: "b1", type: "bathhouse", level: 1, x: 14, y: 12 };

    const R = {
      w: { town: () => [healerB, apothB, bathB] },
      works: {},
      res: { medicine: 6, honey: 12, wine: 4 },
      cap: { medicine: 40 },
      heals: 1,
      hungry: false,
      men: [
        { id: 1, side: 0, u: "foot", hp: 30, max: 100, inn: "h1", x: 10, y: 12 },
        { id: 2, side: 0, u: "archer", hp: 20, max: 80, inn: null, sick: "h1", x: 18, y: 14 },
        { id: 3, side: 0, u: "foot", hp: 100, max: 100, inn: null, x: 15, y: 15 },
      ],
      ward: {
        houses: () => [healerB],
        inside: (b) => (b.id === "h1" ? [{ id: 1, side: 0, u: "foot", hp: 30, max: 100, inn: "h1" }] : []),
        teams: [{ id: "t1", w: 2, b: [4, 5], h: "h1", st: "carry" }],
      },
      people: {
        L: [
          { id: 10, m: 1, hp: 100 },
          { id: 11, m: 2, hp: 100 },
          { id: 12, m: null, hp: 52, h: "house1" },
          { id: 13, m: null, hp: 96, h: "house1" },
        ],
        name: (p) => ({ 10: "Alden Ward", 11: "Bram Stone", 12: "Clara Miller", 13: "Dora Miller" }[p.id]),
        age: (p) => ({ 10: 26, 11: 22, 12: 34, 13: 31 }[p.id] || 30),
        trade: (p) => (p.id === 12 ? "Baker" : "Guard"),
        staff: (id) => (id === "h1" ? [{ id: 99 }] : []),
        at: () => [11, 13],
      },
      baths: { places: () => 40, clean: 0.85, heat: 0.9, health: () => 3.4, say: () => "Warm and clean." },
      trades: { say: () => "Brewing medicine from honey." },
    };

    const data = computeHealthView(R);
    assert.equal(data.summary.totalPatients, 3);
    assert.equal(data.summary.woundedSoldiers, 2);
    assert.equal(data.summary.sickVillagers, 1);
    assert.equal(data.summary.criticalCount, 2); // Alden (30%) and Bram (25%)
    assert.equal(data.summary.bedsUsed, 1);
    assert.equal(data.summary.bedsTotal, 4); // Lv 2 healer = 4 beds
    assert.equal(data.summary.litterTeams, 1);
    assert.equal(data.summary.medicineStock, 6);
    assert.equal(data.summary.medicineActive, true);
    assert.equal(data.bathhouse.cleanPct, 85);

    // Bedded soldier Alden: missing 70 HP, Lv2 MEND=3 * 1.5 meds = 4.5 HP/s -> ceil(70/4.5) = 16s
    const alden = data.patients.find((p) => p.name === "Alden Ward");
    assert.ok(alden);
    assert.equal(alden.severity, "critical");
    assert.equal(alden.etaSec, 16);
    assert.match(alden.etaText, /16s.*meds/);

    // Sick villager Clara (< 60 HP with medicine stocked) -> queued for +25 HP dose
    const clara = data.patients.find((p) => p.name === "Clara Miller");
    assert.ok(clara);
    assert.equal(clara.severity, "sick");
    assert.match(clara.assignment, /medicine dose/i);

    const nodes = renderHealthSheet(makeEl(), data, { onGoTo: () => {}, onOpenCensus: () => {}, onRefresh: () => {} });
    const txt = textOf(nodes);
    assert.match(txt, /Alden Ward/);
    assert.match(txt, /Bram Stone/);
    assert.match(txt, /Clara Miller/);
    assert.match(txt, /Apothecary Lv 1/);
    assert.match(txt, /Warm and clean/);
  });

  it("flags hunger health drain as bad status", () => {
    const R = {
      w: { town: () => [] },
      works: {},
      res: { medicine: 0 },
      cap: { medicine: 40 },
      hungry: true,
      men: [],
      people: {
        L: [{ id: 1, m: null, hp: 58 }],
        name: () => "Hana Reed",
        age: () => 28,
        trade: () => "Farmer",
      },
    };
    const data = computeHealthView(R);
    assert.equal(data.statusTone, "bad");
    assert.match(data.status, /Hunger/i);
    assert.equal(data.patients[0].etaText, "-7 HP/min");
  });
});

describe("fort180 D2 — Faith & morale legibility", () => {
  it("groups morale by household lowest-first and surfaces buildings, needs, and court events", () => {
    const chapel = { id: "c1", type: "chapel", x: 10, y: 10 };
    const theater = { id: "t1", type: "theater", x: 12, y: 10 };
    const bath = { id: "b1", type: "bathhouse", x: 14, y: 10 };
    const h1 = { id: "house1", type: "house", x: 11, y: 11 };
    const h2 = { id: "house2", type: "cottage", x: 45, y: 45 };
    const now = 1_700_000_000_000;

    const R = {
      w: { town: () => [chapel, theater, bath, h1, h2] },
      works: {},
      joy: 1.14,
      hungry: false,
      kinds: () => 3,
      baths: { joy: () => 4, say: () => "Warm baths raise spirits." },
      comforts: { joy: () => 3, drink: 2, smoke: 0, dice: 0, night: 0 },
      court: {
        now,
        feel: new Map([
          ["hhouse1", { v: 0.12, till: now + 3 * 864e5, t: "Still talks about the wedding feast." }],
          ["hhouse2", { v: -0.06, till: now + 2 * 864e5, t: "Asked for a chapel, told not this year." }],
        ]),
        owed: [{ k: "Faith", h: "house2", by: now + 5 * 864e5, name: "Marsh" }],
        memory: (p) => (p.h === "house1" ? "Still talks about the wedding feast." : "Asked for a chapel, told not this year."),
        glad: (p) => (p.h === "house1" ? 0.12 : -0.06),
      },
      people: {
        mood: 0.72,
        lift: 0.074,
        L: [
          { id: 1, h: "house1" },
          { id: 2, h: "house1" },
          { id: 3, h: "house2" },
        ],
        name: (p) => ({ 1: "Owen Vale", 2: "Mina Vale", 3: "Tomas Marsh" }[p.id]),
        block: (id) => ({ house1: h1, house2: h2 }[id] || null),
        happy: (p) => (p.h === "house1" ? 0.88 : 0.48),
        needs: (p) =>
          p.h === "house1"
            ? [{ k: "Food", v: 1 }, { k: "Faith", v: 1 }, { k: "Company", v: 1 }]
            : [{ k: "Food", v: 1 }, { k: "Faith", v: 0 }, { k: "Company", v: 0 }],
      },
    };

    const data = computeMoraleView(R);
    assert.equal(data.summary.moodPct, 72);
    assert.equal(data.summary.joyPctDelta, 14);
    assert.equal(data.households.length, 2);
    // Lowest morale household first
    assert.equal(data.households[0].id, "house2");
    assert.equal(data.households[0].pct, 48);
    assert.ok(data.households[0].missingNeeds.includes("Faith"));
    assert.equal(data.households[1].id, "house1");
    assert.equal(data.households[1].pct, 88);

    // Buildings and events surfaced
    assert.ok(data.buildings.some((b) => b.type === "chapel"));
    assert.ok(data.buildings.some((b) => b.type === "theater"));
    assert.ok(data.buildings.some((b) => b.type === "bathhouse"));
    assert.ok(data.events.some((e) => /wedding feast/i.test(e.detail)));
    assert.ok(data.lowers.some((l) => /Slow mornings/i.test(l.label)));

    const nodes = renderMoraleSheet(makeEl(), data, { onGoTo: () => {}, onOpenCensus: () => {}, onRefresh: () => {} });
    const txt = textOf(nodes);
    assert.match(txt, /Cottage \(1\)/);
    assert.match(txt, /wedding feast/i);
    assert.match(txt, /Chapel/);
    assert.match(txt, /Theater/);
  });
});

describe("fort180 D3 — Road & path legibility", () => {
  it("computes road coverage, slowest routes, and top upgrade savings from live haulSpeed", () => {
    const wh = { id: "wh1", type: "warehouse", x: 10, y: 10 };
    const quarry = { id: "q1", type: "quarry", x: 30, y: 10 }; // 20 tiles east, completely unpaved
    const bakery = { id: "bk1", type: "bakery", x: 10, y: 16 }; // 6 tiles south, mostly paved
    const roads = [];
    for (let y = 11; y <= 15; y++) roads.push({ id: `r${y}`, type: "road", x: 10, y });

    const R = {
      mud: 0.4, // wet mud amplifies cart road advantage
      w: {
        town: () => [wh, quarry, bakery, ...roads],
        paved: (x, y) => Math.floor(x) === 10 && Math.floor(y) >= 11 && Math.floor(y) <= 15,
      },
      works: {},
      haul: {
        hands: [
          {
            id: "c1",
            cart: true,
            st: "carry",
            of: "q1",
            path: { P: [[10.5, 10.5], [30.5, 10.5]] },
          },
        ],
        depot: () => [10.5, 10.5, "wh1"],
        way: (a, b) => ({ P: [a, b] }),
      },
      about: (id) => ({ q1: quarry, bk1: bakery, wh1: wh }[id] || null),
    };

    const data = computeRoadsView(R);
    assert.equal(data.summary.roadTiles, 5);
    assert.equal(data.summary.mudPct, 40);
    // Cart road boost in 40% mud: 1.7 / (1 - 0.12) - 1 = 93%
    assert.equal(data.summary.cartRoadBoostPct, 93);
    assert.ok(data.slowestRoutes.length >= 2);
    assert.ok(data.recommendations.length >= 1);
    // Quarry corridor should rank #1 for road upgrade savings
    assert.match(data.recommendations[0].corridor, /Quarry/i);
    assert.ok(data.recommendations[0].savedSec >= 8);
    assert.ok(data.recommendations[0].tilesNeeded >= 18);

    const nodes = renderRoadsSheet(makeEl(), data, { onGoTo: () => {}, onOpenCarriers: () => {}, onRefresh: () => {} });
    const txt = textOf(nodes);
    assert.match(txt, /Quarry/i);
    assert.match(txt, /Best road upgrades/);
    assert.match(txt, /Slowest routes/);
  });
});

describe("fort180 wiring, stamp, precache & CSS 12px floor", () => {
  const root = process.cwd();

  it("wires all entry points in main.js, army.js, census-view.js, and carrier-view.js", () => {
    const main = fs.readFileSync(path.join(root, "pillars/mythos/fort/js/main.js"), "utf8");
    const army = fs.readFileSync(path.join(root, "pillars/mythos/fort/js/army.js"), "utf8");
    const census = fs.readFileSync(path.join(root, "pillars/mythos/fort/js/census-view.js"), "utf8");
    const carrier = fs.readFileSync(path.join(root, "pillars/mythos/fort/js/carrier-view.js"), "utf8");

    assert.match(main, /from "\.\/health-view\.js"/);
    assert.match(main, /from "\.\/morale-view\.js"/);
    assert.match(main, /from "\.\/roads-view\.js"/);
    assert.match(main, /C\.healthView = healthViewSheet/);
    assert.match(main, /C\.moraleView = moraleViewSheet/);
    assert.match(main, /C\.roadsView = roadsViewSheet/);
    assert.match(main, /openHealthView: healthViewSheet/);
    assert.match(main, /openMoraleView: moraleViewSheet/);
    assert.match(main, /openRoadsView: roadsViewSheet/);

    assert.match(army, /this\.healthView/);
    assert.match(army, /this\.moraleView/);
    assert.match(army, /this\.roadsView/);
    assert.match(census, /onOpenHealth/);
    assert.match(census, /onOpenMorale/);
    assert.match(carrier, /onOpenRoads/);
  });

  it("bumps DEPLOY_STAMP.txt and sw.js to fort180+ in lockstep and precaches all three new modules", () => {
    const stamp = fs.readFileSync(path.join(root, "DEPLOY_STAMP.txt"), "utf8").trim();
    const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
    const m = stamp.match(/fort(\d+)/);
    assert.ok(m && Number(m[1]) >= 180, `Expected fort180+, got ${stamp}`);
    assert.ok(sw.includes(`fort${m[1]}-`), `sw.js CACHE must match fort${m[1]}`);
    assert.match(sw, /pillars\/mythos\/fort\/js\/health-view\.js/);
    assert.match(sw, /pillars\/mythos\/fort\/js\/morale-view\.js/);
    assert.match(sw, /pillars\/mythos\/fort\/js\/roads-view\.js/);
  });

  it("keeps every font-size >= 12px in fort.css after FD-23", () => {
    const css = fs.readFileSync(path.join(root, "pillars/mythos/fort/fort.css"), "utf8");
    const idx = css.indexOf("/* FD-23");
    assert.ok(idx !== -1, "FD-23 marker missing");
    const tail = css.slice(idx);
    for (const m of tail.matchAll(/font-size:\s*([0-9.]+)px/g)) {
      const px = Number(m[1]);
      assert.ok(px >= 12, `Found font-size ${px}px < 12px in fort.css after FD-23`);
    }
  });
});
