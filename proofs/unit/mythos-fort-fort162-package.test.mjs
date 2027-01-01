import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Realm, GOALS } from "../../pillars/mythos/fort/js/realm.js";
import { storeBreakdown, renderStorePop, SUB_ICONS, LOC_ICONS } from "../../pillars/mythos/fort/js/ledger.js";
import { roost } from "../../pillars/mythos/fort/js/warn.js";
import { Court } from "../../pillars/mythos/fort/js/court.js";
import { Traders, PEOPLES } from "../../pillars/mythos/fort/js/traders.js";
import { squareTiles } from "../../pillars/mythos/fort/js/walls.js";

function makeWorld(blocks = []) {
  const byCoord = new Map();
  for (const b of blocks) {
    const k = `${b.x},${b.y}`;
    const arr = byCoord.get(k) || [];
    arr.push(b);
    byCoord.set(k, arr);
  }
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
    get: (x, y) => byCoord.get(`${x},${y}`) || [],
    grade: () => 1,
    loft: () => 0,
  };
}

function makeFakeEl() {
  return function el(tag, attrs = {}, ...kids) {
    const node = {
      tag: String(tag).toLowerCase(),
      attrs: { ...attrs },
      className: attrs.class || "",
      children: [],
      textContent: "",
      innerHTML: "",
      style: {},
    };
    for (const it of kids) {
      if (it == null || it === false) continue;
      if (typeof it === "string" || typeof it === "number") {
        node.textContent += String(it);
        node.children.push({ text: String(it) });
      } else {
        node.children.push(it);
      }
    }
    return node;
  };
}

function collectNodes(root, pred, out = []) {
  if (!root || typeof root !== "object") return out;
  if (Array.isArray(root)) {
    for (const item of root) collectNodes(item, pred, out);
    return out;
  }
  if (pred(root)) out.push(root);
  for (const ch of root.children || []) collectNodes(ch, pred, out);
  return out;
}

/* ================= DELIVERABLE 1: RESOURCE DROPDOWNS ================= */

test("D1: storeBreakdown and renderStorePop render icon-backed sub-resources, cap bar, rate, and physical locations across all 5 resources", () => {
  const blocks = [
    { id: "h1", type: "house", x: 2500, y: 2500 },
    { id: "w1", type: "warehouse", x: 2504, y: 2500 },
    { id: "g1", type: "granary", x: 2508, y: 2500 },
    { id: "s1", type: "sawmill", x: 2496, y: 2500 },
  ];
  const R = new Realm(makeWorld(blocks));
  R.res.wood = 420;
  R.res.stone = 260;
  R.res.food = 310;
  R.res.iron = 95;
  R.res.gold = 180;
  R.res.firewood = 65;
  R.res.planks = 80;
  R.res.beams = 25;
  R.res.ashlar = 40;
  R.res.iron_bar = 18;
  R.res.iron_ore = 30;
  R.res.tools = 12;
  R.res.weapons = 7;
  R.res.flour = 24;
  R.res.bread = 32;
  R.res.apples = 16;
  R.res.fish = 14;
  R.res.honey = 9;
  R.res.eggs = 11;
  R.res.ale = 15;
  R.res.herbs = 8;
  R.res.cloth = 10;
  R.res.pottery = 6;
  R.res.charcoal = 22;

  R.haul = { hands: [{ load: { wood: 14, planks: 6, food: 9 }, cart: true }] };
  R.works = { site1: { b: { type: "house" }, at: { wood: 12, stone: 5 } } };
  R.census();

  const el = makeFakeEl();
  const fakeFaces = {
    good(kind, cls) {
      return el("span", { class: cls, "data-sprite": kind });
    },
  };

  for (const res of ["wood", "stone", "food", "iron", "gold"]) {
    const info = storeBreakdown(R, res);
    assert.ok(info, `storeBreakdown returned info for ${res}`);
    assert.ok(typeof info.pct === "number" && info.pct >= 0 && info.pct <= 100);
    assert.ok(Array.isArray(info.items) && info.items.length > 0, `${res} has sub-resource items`);
    assert.ok(Array.isArray(info.locations) && info.locations.length > 0, `${res} has physical locations`);
    for (const it of info.items) {
      assert.ok(SUB_ICONS[it.key], `SUB_ICONS has icon mapping for ${res} -> ${it.key}`);
    }
    for (const loc of info.locations) {
      assert.ok(LOC_ICONS[loc.kind], `LOC_ICONS has icon mapping for location ${loc.label} (${loc.kind})`);
    }

    const nodes = renderStorePop(el, fakeFaces, info);
    assert.ok(Array.isArray(nodes) && nodes.length >= 2, `${res} renderStorePop returns structured DOM nodes`);
    const kindCards = collectNodes(nodes, (n) => (n.className || "").includes("sp-item"));
    assert.equal(kindCards.length, info.items.length, `${res} renders one card per sub-resource`);
    for (const card of kindCards) {
      const icons = collectNodes(card, (n) => (n.className || "").includes("sp-ic"));
      assert.equal(icons.length, 1, `Every ${res} sub-resource card has an icon`);
    }
    const locRows = collectNodes(nodes, (n) => (n.className || "").split(/\s+/).includes("sp-loc"));
    assert.equal(locRows.length, info.locations.length, `${res} renders physical location rows`);
  }

  const woodInfo = storeBreakdown(R, "wood");
  assert.ok(woodInfo.locations.some((l) => l.kind === "transit"), "wood reports goods in transit");
  assert.ok(woodInfo.locations.some((l) => l.kind === "site"), "wood reports goods at build sites");
});

/* ================= DELIVERABLE 2: EVENT TOASTS & AUTO-SETTLE GUARD ================= */

test("D2: roost clamps toast strictly inside 390x844 phone viewport even with open panels and dropdowns", () => {
  const W = 390, H = 844;
  const low = [{ left: 10, right: 380, top: 440, bottom: 830 }];
  const high = [
    { left: 0, right: 390, top: 0, bottom: 48 },
    { left: 8, right: 382, top: 52, bottom: 380 },
  ];
  const r1 = roost(340, 88, W, H, low, high, false);
  assert.equal(r1.at, "top", "falls back to top when middle gap is smaller than toast height");

  const r2 = roost(340, 64, W, H, [{ left: 0, right: 390, top: 770, bottom: 844 }], [{ left: 0, right: 390, top: 0, bottom: 48 }], false);
  assert.equal(r2.at, "above");
  const topY = H - r2.up - 64;
  const botY = H - r2.up;
  assert.ok(topY >= 10 && botY <= 765, `toast stays inside viewport above dock (top=${topY}, bot=${botY})`);

  const r3 = roost(340, 90, W, H, [{ left: 0, right: 390, top: 50, bottom: 840 }], [], false);
  assert.equal(r3.at, "top");
});

test("D2: Court event cannot auto-settle while Hear button is unreachable or court card is open", () => {
  const R = new Realm(makeWorld([
    { id: "h1", type: "house", x: 2500, y: 2500 },
    { id: "h2", type: "house", x: 2503, y: 2500 },
    { id: "h3", type: "house", x: 2506, y: 2500 },
  ]));
  const person = { id: 1, h: 1, name: "Alden", s: 0 };
  const P = { L: [person], by: (id) => (id === 1 ? person : null), name: (p) => p.name, feel: () => {}, now: 1000, near: () => 0, stamp: 0 };
  R.people = P;

  let reachable = false;
  R.eventActionReachable = () => reachable;

  const C = new Court(R, P);
  C.on = {
    k: "wish",
    who: [person.id],
    t: "A family asks for a well",
    say: "We walk far for water.",
    t0: 0,
    mild: "wait",
    opts: [{ k: "wait", t: "Not now" }],
  };
  R.t = 900; // past WAITS

  C.second();
  assert.ok(C.on, "court event stays open while Hear button is unreachable");
  assert.ok(C.on.t0 > 0, "court timer extended when unreachable");

  reachable = "open";
  R.t = C.on.t0 + 900;
  C.second();
  assert.ok(C.on, "court event does not auto-settle while player is reading the court card");

  reachable = true;
  R.t = C.on.t0 + 900;
  C.second();
  assert.equal(C.on, null, "court event settles normally once button was reachable and timer expired");
});

test("D2: Traders cannot silently depart before Meet them button was reachable or while Bazaar is open", () => {
  const R = new Realm(makeWorld([{ id: "h1", type: "house", x: 2500, y: 2500 }]));
  let reachable = false;
  R.eventActionReachable = () => reachable;

  const T = new Traders(R);
  const w = PEOPLES[0];
  const now = Date.now();
  T.last = now - 1000;
  T.runs[w].st = "here";
  T.runs[w].until = now - 5000; // already past departure time
  T.runs[w].seenReachable = false;

  // Unreachable and never seen reachable -> trader stays and deadline extends
  T.tick(now);
  assert.equal(T.runs[w].st, "here", "traders do not depart while Meet them button was never reachable");
  assert.ok(T.runs[w].until > now, "trader departure deadline extended");

  // Bazaar open -> trader stays
  reachable = "open";
  T.tick(T.runs[w].until + 5000);
  assert.equal(T.runs[w].st, "here", "traders do not depart while Bazaar dialog is open");

  // Reachable -> marked seenReachable, then once time expires they can depart
  reachable = true;
  T.tick(T.runs[w].until - 1000);
  assert.equal(T.runs[w].seenReachable, true);
  T.tick(T.runs[w].until + 5000);
  assert.equal(T.runs[w].st, "gone", "traders depart normally after Meet them was reachable and timer expired");
});

test("D2: visit.js and bazaar.js mark all event action toasts with keep=true and fort.css layers #toast above panels", () => {
  const visitSrc = fs.readFileSync("pillars/mythos/fort/js/visit.js", "utf8");
  const bazaarSrc = fs.readFileSync("pillars/mythos/fort/js/bazaar.js", "utf8");
  const css = fs.readFileSync("pillars/mythos/fort/fort.css", "utf8");
  assert.match(visitSrc, /"Hear them"[\s\S]*?this\.court\(\),\s*true\)/);
  assert.match(visitSrc, /"Meet him",[\s\S]*?,\s*true\)/);
  assert.match(visitSrc, /"Hear him out",[\s\S]*?this\.offer\(\),\s*true\)/);
  assert.match(bazaarSrc, /"Meet them",[\s\S]*?,\s*true\)/);
  assert.match(css, /#toast\{z-index:35;/);
  assert.match(css, /body\[data-plan\] #toast\.keep\.on\{display:flex/);
});

/* ================= DELIVERABLE 3: ENCLOSURE GOAL & SQUARE WALL MODE ================= */

test("D3: squareTiles emits a contiguous clockwise perimeter so lay() does not fragment into 1-tile corner jobs", () => {
  const tiles = squareTiles(0, 0, 4, 4);
  assert.equal(tiles.length, 16, "5x5 square perimeter has 16 unique tiles");

  for (let i = 0; i < tiles.length; i++) {
    const [x1, y1] = tiles[i];
    const [x2, y2] = tiles[(i + 1) % tiles.length];
    const dist = Math.abs(x1 - x2) + Math.abs(y1 - y2);
    assert.equal(dist, 1, `tile ${i} (${x1},${y1}) -> (${x2},${y2}) must be adjacent`);
  }

  const uniq = new Set(tiles.map(([x, y]) => `${x},${y}`));
  assert.equal(uniq.size, 16);

  let breaks = 0;
  for (let i = 1; i < tiles.length; i++) {
    if (Math.abs(tiles[i][0] - tiles[i - 1][0]) + Math.abs(tiles[i][1] - tiles[i - 1][1]) !== 1) breaks++;
  }
  assert.equal(breaks, 0, "contiguous square perimeter has zero adjacency breaks");
});

test("D3: wallDefense is deterministic with 67+ wall rings, distant outlier buildings, and honest raid gate breach + auto-mend", () => {
  const blocks = [
    { id: "h1", type: "house", x: 2500, y: 2500 },
    { id: "f_far", type: "farm", x: 2750, y: 2750 }, // distant outlier that previously blew up bbox
  ];
  const ring = squareTiles(2491, 2491, 2509, 2509); // 72 perimeter tiles (71 walls + 1 gate)
  assert.ok(ring.length >= 67);
  let gateId = "g_main";
  for (let i = 0; i < ring.length; i++) {
    const [x, y] = ring[i];
    if (x === 2500 && y === 2509) {
      blocks.push({ id: gateId, type: "gate", x, y });
    } else {
      blocks.push({ id: `w_${i}`, type: "wall", x, y });
    }
  }

  const R = new Realm(makeWorld(blocks));
  const d1 = R.wallDefense();
  assert.equal(d1.enclosed, true, "complete 71-wall + 1-gate ring encloses the town even with distant farm at (2750,2750)");
  assert.equal(d1.gateCount, 1);
  assert.equal(d1.breachedGates, 0);
  assert.ok(d1.wallCount >= 67);

  const wallGoal = GOALS.find((g) => g.id === "wall");
  assert.ok(wallGoal, "wall goal exists");
  assert.ok(wallGoal.count(R.has, R) >= 30, "wall goal reaches >=30/30 deterministically on closed ring (never stuck at 29/30)");

  // Raid forces gate open -> enclosure honestly drops and reports breachedGates=1
  const gq = R.q(2500, 2509);
  R.forced[gq] = R.t + 120;
  const d2 = R.wallDefense();
  assert.equal(d2.enclosed, false, "forced gate honestly breaks enclosure during/after raid");
  assert.equal(d2.breachedGates, 1);
  assert.ok(d2.mendingIn > 0, "reports remaining auto-mend time");
  assert.match(d2.feedback, /forced|breach|mend/i);
  assert.equal(wallGoal.count(R.has, R), d1.wallCount, "a gate breach cannot subtract completed walls");
  const breach = R.goalNow(wallGoal);
  assert.equal(breach.done, false);
  assert.equal(breach.mending, true);
  assert.equal(breach.wallTarget, undefined, "never suggest building on a gate under repair");

  // Auto-repair path: mendGates(dt) repairs forced gate after raid clears
  R.men = R.men.filter((m) => m.side !== 1);
  R.t += 65;
  R.mendGates(65); // 2x repair rate post-raid clears 120s timer
  assert.equal(R.forced[gq], undefined, "mendGates clears forced gate state once repaired");
  const d3 = R.wallDefense();
  assert.equal(d3.enclosed, true, "enclosure deterministically restores after auto-repair");
  assert.equal(d3.breachedGates, 0);
  assert.ok(wallGoal.count(R.has, R) >= 30);
});

test("Stamp and service worker cache are bumped to fort162 or newer", () => {
  const stamp = fs.readFileSync("DEPLOY_STAMP.txt", "utf8");
  const sw = fs.readFileSync("sw.js", "utf8");
  const sm = stamp.match(/fort(\d+)/);
  const wm = sw.match(/fort(\d+)-places9/);
  assert.ok(sm && Number(sm[1]) >= 162, `expected DEPLOY_STAMP >= fort162, got: ${stamp.trim()}`);
  assert.ok(wm && Number(wm[1]) >= 162, `expected sw.js cache >= fort162-places9`);
});
