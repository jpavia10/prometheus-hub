import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { Realm, producesGoods } from "../../pillars/mythos/fort/js/realm.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { Trades, RECIPE } from "../../pillars/mythos/fort/js/trades.js";
import { Fields } from "../../pillars/mythos/fort/js/fields.js";
import { Hearths } from "../../pillars/mythos/fort/js/winter.js";
import { TYPES, footFor, tilesOf } from "../../pillars/mythos/fort/js/pieces.js";
import { PILE, FULL, outputYard } from "../../pillars/mythos/fort/js/production.js";
import { FIRST_RATING, MUSTER, RECOVERY, EASE } from "../../pillars/mythos/fort/js/raid-trial.js";
import { buildingInventoryData, renderBuildingInventory } from "../../pillars/mythos/fort/js/building-inventory.js";
import { storeBreakdown, winterFoodForecast, renderStorePop } from "../../pillars/mythos/fort/js/ledger.js";
import { foodOf, Voice } from "../../pillars/mythos/fort/js/warn.js";
import { computeDefenseRating, renderDefenseRatingSheet } from "../../pillars/mythos/fort/js/defense-rating.js";
import { townNews, newsCount, newsBadge } from "../../pillars/mythos/fort/js/townnews.js";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");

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
      click() { if (typeof this.attrs.onclick === "function") this.attrs.onclick(); },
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

function makeLiveRealm(townBlocks = []) {
  const list = townBlocks.map((b) => ({ rotation: 0, level: 1, foot: footFor(b.type, b.rotation || 0), ...b }));
  const at = (x, y) => list.filter((b) => tilesOf(b).some(([a, c]) => a === Math.floor(x) && c === Math.floor(y)));
  const w = {
    plot: { x0: 2125, y0: 2125 },
    camp: [2504, 2502],
    town: () => list,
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
  const R = new Realm(w, null, 1e12);
  new Haul(R);
  new Trades(R);
  new Fields(R, []);
  new Hearths(R);
  R.census();
  return R;
}

test("D1: All 47 physical producers read Astra live storage with zero Contract cap stubs (built & under construction)", () => {
  const producerTypes = Object.keys(TYPES).filter((t) => producesGoods(t));
  assert.equal(producerTypes.length, 47, `Expected 47 physical producers, got ${producerTypes.length}`);

  const blocks = producerTypes.map((type, i) => ({
    id: `p_${type}`,
    type,
    x: 2460 + (i % 8) * 8,
    y: 2460 + Math.floor(i / 8) * 8,
    level: 1,
  }));
  const R = makeLiveRealm(blocks);

  for (const b of blocks) {
    const data = buildingInventoryData(R, b);
    assert.ok(data, `Inventory data missing for ${b.type}`);
    assert.equal(data.sourceKind, "astra-live", `Expected astra-live for built ${b.type}, got ${data.sourceKind}`);
    assert.equal(data.contractStub, false, `Unexpected Contract cap stub on built ${b.type}`);
  }

  // Under construction: must NEVER fall back to Contract cap stub
  for (const b of blocks) {
    R.works[b.id] = { type: b.type, x: b.x, y: b.y, need: { wood: 20 }, got: { wood: 5 }, done: 0.25 };
    const data = buildingInventoryData(R, b);
    assert.ok(data.sourceKind === "astra-pending" || data.sourceKind === "astra-live", `Unexpected sourceKind ${data.sourceKind} for ${b.type}`);
    assert.equal(data.contractStub, false, `Under-construction ${b.type} must not show Contract cap stub`);
    assert.equal(data.capacity, RECIPE[b.type] ? FULL : PILE, `Under-construction cap mismatch for ${b.type}`);
    delete R.works[b.id];
  }
});

test("D1: Full lumber camp, halted sawmill, and connected quarry report exact live states without stub badges", () => {
  const warehouse = { id: "wh_1", type: "warehouse", x: 2470, y: 2480, level: 1 };
  const lumber = { id: "lc_1", type: "lumber", x: 2480, y: 2480, level: 1 };
  const sawmill = { id: "sm_1", type: "sawmill", x: 2490, y: 2480, level: 1 };
  const quarry = { id: "q_1", type: "quarry", x: 2500, y: 2480, level: 1 };
  const R = makeLiveRealm([warehouse, lumber, sawmill, quarry]);

  // Fill lumber camp to PILE (420)
  const lYard = outputYard(R, lumber);
  assert.ok(lYard, "Lumber yard should exist");
  lYard.goods.logs = PILE;
  const lData = buildingInventoryData(R, lumber);
  assert.equal(lData.sourceKind, "astra-live");
  assert.equal(lData.contractStub, false);
  assert.equal(lData.used, PILE);
  assert.equal(lData.capacity, PILE);
  assert.equal(lData.isFull, true);
  assert.equal(lData.halted, true);
  assert.match(lData.status, /Full|paused|halted/i);

  // Halted sawmill: 240/260 (next batch of 40 beams won't fit -> Astra halts production)
  const sYard = outputYard(R, sawmill);
  assert.ok(sYard, "Sawmill yard should exist");
  sYard.goods.beams = 240;
  sYard.nextLoad = 40;
  const sData = buildingInventoryData(R, sawmill);
  assert.equal(sData.sourceKind, "astra-live");
  assert.equal(sData.contractStub, false);
  assert.equal(sData.used, 240);
  assert.equal(sData.capacity, FULL);
  assert.equal(sData.halted, true);
  assert.match(sData.status, /paused|Full|waiting for pickup/i);

  // Connected quarry with stored stone + outbound cart ETA
  const qYard = outputYard(R, quarry);
  assert.ok(qYard, "Quarry yard should exist");
  qYard.goods.stone = 280;
  R.haul.hands.push({
    st: "carry", x: quarry.x, y: quarry.y, from: [quarry.x, quarry.y], to: [warehouse.x, warehouse.y],
    pick: quarry.id, load: { stone: 120 }, cart: true, v: 1.5, name: "Ox cart #1",
  });
  const qData = buildingInventoryData(R, quarry);
  assert.equal(qData.sourceKind, "astra-live");
  assert.equal(qData.contractStub, false);
  assert.equal(qData.used, 280);
  assert.equal(qData.capacity, PILE);
  assert.equal(qData.halted, false);
  assert.ok(qData.outbound.length >= 1, "Expected outbound carrier on quarry");

  // Render check: no .bi-stub-badge rendered on live panels
  const el = makeEl();
  const node = renderBuildingInventory(el, null, lData);
  assert.equal(findAll(node, (n) => (n.className || "").includes("bi-stub-badge")).length, 0);
});

test("D2: Cap waste readout in resource dropdown surfaces waste rate and Joseph's both-ends suggestion", () => {
  const lumber = { id: "lc_w1", type: "lumber", x: 2480, y: 2480, level: 1 };
  const sawmill = { id: "sm_w1", type: "sawmill", x: 2490, y: 2480, level: 1 };
  const R = makeLiveRealm([lumber, sawmill]);
  R.res.wood = R.cap.wood;
  const ly = outputYard(R, lumber);
  ly.goods.logs = PILE;
  const sy = outputYard(R, sawmill);
  sy.goods.beams = FULL;

  const info = storeBreakdown(R, "wood");
  assert.ok(info.capWaste, "capWaste should be present on storeBreakdown");
  assert.equal(info.capWaste.active, true);
  assert.equal(info.capWaste.storageFull, true);
  assert.equal(info.capWaste.producersFull, true);
  assert.ok(info.capWaste.fullProducers.length >= 2, "Should list halted wood producers");
  assert.ok(info.capWaste.wasteRate > 0, "Should compute positive halted/waste rate per min");
  assert.match(info.capWaste.suggestion, /both ends|internal capacity|warehouse|pickup/i);

  const el = makeEl();
  const pop = renderStorePop(el, null, info);
  const wasteCard = findAll(pop, (n) => n.attrs?.["data-alert"] === "cap-waste");
  assert.equal(wasteCard.length, 1, "Dropdown should render cap-waste alert card");
  assert.match(textOf(wasteCard[0]), /\/min|halted|both ends/i);
});

test("D3: Winter food warning computes projected days and honest caravan ETA before ordering", () => {
  const R = makeLiveRealm([{ id: "h_1", type: "cottage", x: 2500, y: 2500, level: 1 }]);
  R.any = true;
  R.folk = 24;
  R.res.food = 180;
  R.rate.food = -3.0; // 60 minutes = 2.4 game days (DAY = 1500s = 25m)
  R.chill = 1.0; // winter
  const mockV = {
    J: { towns: [{ owner: "alder", name: "Alderford" }] },
    asks: (owner, g) => g === "food" ? 1 : 0,
    busy: () => false,
    offer: (owner, kind) => kind === "buy" ? { ms: 24 * 60 * 1000, cost: 120, n: 1 } : null,
  };
  R.ventures = mockV;

  const wf = winterFoodForecast(R, { V: mockV });
  assert.equal(wf.isWinter, true);
  assert.equal(wf.warn, true);
  assert.ok(Math.abs(wf.projectedDays - 2.4) < 0.05, `Expected ~2.4 days, got ${wf.projectedDays}`);
  assert.ok(wf.caravan, "Expected honest caravan ETA");
  assert.equal(wf.caravan.town, "Alderford");
  assert.equal(wf.caravan.roundTripMin, 24);
  assert.equal(wf.caravan.arrivesBeforeEmpty, true);

  // foodOf warns in winter while there is still >45m to act (60m left, 2.4 days)
  const w = foodOf(R, false);
  assert.ok(w, "foodOf should warn in winter before 45m threshold");
  assert.equal(w.at, "winter");
  assert.match(w.text, /day|Alderford|24 min/i);

  // Food dropdown renders .sp-winter card
  const info = storeBreakdown(R, "food", { V: mockV });
  assert.ok(info.winterFood?.showInDropdown);
  const el = makeEl();
  const pop = renderStorePop(el, null, info);
  const winterCard = findAll(pop, (n) => n.attrs?.["data-alert"] === "winter-food");
  assert.equal(winterCard.length, 1, "Food dropdown should render winter-food alert card");
  assert.match(textOf(winterCard[0]), /Alderford|24 min|day/i);

  // Dispatch pre-order UI includes honest food caravan ETA check
  const dispatchSrc = fs.readFileSync(path.join(REPO, "pillars/mythos/fort/js/dispatch.js"), "utf8");
  assert.match(dispatchSrc, /winterFoodForecast/);
});

test("D4: Dev defense-rating readout calibrates side-by-side against Astra fort167 raid trial with zero live constants changed", () => {
  // Verify Astra raid-trial constants untouched
  assert.equal(FIRST_RATING, 45);
  assert.equal(MUSTER, 90);
  assert.equal(RECOVERY, 900);
  assert.equal(EASE, 600);

  const blocks = [
    { id: "w1", type: "wall", x: 2490, y: 2490, level: 2 },
    { id: "w2", type: "wall", x: 2491, y: 2490, level: 2 },
    { id: "t1", type: "tower", x: 2492, y: 2490, level: 2 },
    { id: "th1", type: "townhall", x: 2500, y: 2500, level: 2 },
    { id: "kp1", type: "keep", x: 2504, y: 2500, level: 1 },
    { id: "mt1", type: "magetower", x: 2508, y: 2500, level: 1 },
  ];
  const R = makeLiveRealm(blocks);
  R.res.gold = 900;
  R.res.food = 400;
  R.res.iron = 150;
  R.men.push(
    { side: 0, u: "archer", hp: 40, x: 2500, y: 2500 },
    { side: 0, u: "warrior", hp: 60, x: 2501, y: 2500 },
    { side: 0, u: "knight", hp: 90, x: 2502, y: 2500 },
  );

  const data = computeDefenseRating(R);
  assert.match(data.proposalNotice, /ASTRA RAID NUMBERS LIVE.*PROVISIONAL/i);
  assert.ok(data.neonProposal, "neonProposal should be present");
  assert.ok(data.calibration, "calibration side-by-side should be present");
  assert.equal(data.calibration.anchors.length, 4, "Should have 4 anchor rows (50, 120, 500, This town)");
  assert.equal(typeof data.calibration.deltaCeiling, "number");
  assert.equal(typeof data.calibration.deltaCadenceMin, "number");
  assert.equal(typeof data.calibration.retrainUnitsPerWave, "number");

  const el = makeEl();
  const nodes = renderDefenseRatingSheet(el, data, { onRefresh: () => {}, onClose: () => {} });
  const text = nodes.map(textOf).join(" ");
  assert.match(text, /ASTRA LIVE/i);
  assert.match(text, /NEON.*PROPOSAL|CALIBRATED/i);
  assert.match(text, /NEXT RAID/i);
  assert.match(text, /Anchor.*Astra live.*Neon prop/i);
});

test("D5: Town news phone legibility (count, reopened hearings, Event history) and anti-auto-settle guard", () => {
  const hearing = { id: "c1", t: "The millers' dispute over the sluice" };
  const guest = { id: "g1" };
  const party = { st: "here", k: 7 };
  const R = {
    court: { on: hearing, history: [{ at: Date.now() - 60000, by: "joseph", title: "Timber tithe", choice: "Halve the levy", outcome: "Woodcutters cheered." }] },
    foe: { st: "offer", guest, name: "Haldor" },
    traders: { runs: { east: party }, here: () => [{ who: "east", k: 7 }] },
    annals: { L: [{ t: Date.now() - 120000, s: "First sawmill raised by the river." }] },
  };
  assert.equal(newsCount(R), 3);

  const btn = { dataset: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
  newsBadge(btn, R);
  assert.equal(btn.dataset.waiting, "3");

  let openedCourt = 0, openedEvents = 0, sheetNodes = [], sheetKey = "";
  const el = makeEl();
  const C = {
    R,
    visit: { court: () => { openedCourt++; }, offer: () => {} },
    bazaar: { open: () => {} },
    eventHistory: () => { openedEvents++; },
  };
  const entryBtn = townNews({
    el, C,
    sheet: (k, title, ...kids) => { sheetKey = k; sheetNodes = kids; },
    clock: () => "10:15",
    back: () => {},
    backLabel: "Towns",
    close: () => {},
    book: () => {},
    eventHistory: () => { openedEvents++; },
  });
  assert.equal(entryBtn.dataset.waiting, "3");
  assert.match(textOf(entryBtn), /3 waiting/);

  // Open Town news sheet
  entryBtn.click();
  assert.equal(sheetKey, "town-news");
  const countBadge = findAll(sheetNodes, (n) => n.dataset?.waitingCount === "3");
  assert.equal(countBadge.length, 1, "Waiting count pill should show 3 waiting");
  const visits = findAll(sheetNodes, (n) => n.tag === "button" && n.className === "news-visit");
  assert.equal(visits.length, 3, "All 3 pending requests should be actionable buttons");
  // Reopen court hearing
  visits[0].click();
  assert.equal(openedCourt, 1, "Reopening hearing from Town news must invoke C.visit.court()");
  // Event history reachable from Town news
  const evBtns = findAll(sheetNodes, (n) => textOf(n) === "Event history");
  assert.ok(evBtns.length >= 1, "Event history button must be reachable from Town news");
  evBtns[0].click();
  assert.equal(openedEvents, 1);

  // Anti-auto-settle guard: while town-news sheet is open, isActionReachable("court") returns "open"
  const fakeDoc = {
    querySelector(sel) {
      if (sel === "#sheet") return { open: true, dataset: { k: "town-news" } };
      return null;
    },
    querySelectorAll(sel) { return sel === "dialog[open]" ? [{ open: true, dataset: { k: "town-news" } }] : []; },
  };
  const origDoc = globalThis.document, origAdd = globalThis.addEventListener;
  globalThis.document = fakeDoc; globalThis.addEventListener = () => {};
  try {
    const v = new Voice({ $: fakeDoc.querySelector.bind(fakeDoc), el, host: null });
    assert.equal(v.isActionReachable("court"), "open");
    assert.equal(v.isActionReachable("traders"), "open");
  } finally {
    globalThis.document = origDoc; globalThis.addEventListener = origAdd;
  }
});

test("Release hygiene: DEPLOY_STAMP.txt and sw.js bumped to fort169+ in lockstep and 512 Argus plates preserved", () => {
  const stamp = fs.readFileSync(path.join(REPO, "DEPLOY_STAMP.txt"), "utf8");
  const sw = fs.readFileSync(path.join(REPO, "sw.js"), "utf8");
  const mStamp = stamp.match(/fort(\d+)-places9-highwater3-arguscatalog1-argustitan1/);
  const mSw = sw.match(/fort(\d+)-places9-highwater3-arguscatalog1-argustitan1/);
  assert.ok(mStamp && Number(mStamp[1]) >= 169, "DEPLOY_STAMP.txt must contain fort>=169 stamp");
  assert.ok(mSw && mSw[1] === mStamp[1], "sw.js fort stamp must match DEPLOY_STAMP.txt");
  assert.ok(!sw.includes("fort167-places9-highwater3-arguscatalog1-argustitan1"));

  const platesDir = path.join(REPO, "pillars/argus/catalog/plates");
  if (fs.existsSync(platesDir)) {
    const plates = fs.readdirSync(platesDir).filter((f) => /\.(webp|png|jpg|jpeg)$/i.test(f));
    assert.ok(plates.length >= 512, `Expected >= 512 Argus plates, found ${plates.length}`);
  }
});
