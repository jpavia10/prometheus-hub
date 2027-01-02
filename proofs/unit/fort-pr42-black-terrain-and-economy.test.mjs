import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { GROUND_FRAG } from "../../pillars/mythos/fort/js/glsl.js";
import { DeepEconomyLedger } from "../../pillars/mythos/fort/js/deep-economy-research.js";
import { computeTreasuryView, renderTreasurySheet, DAY_MIN } from "../../pillars/mythos/fort/js/treasury-view.js";
import { getProvisional } from "../../pillars/mythos/fort/js/provisional-config.js";

const FORT_JS = path.resolve("pillars/mythos/fort/js");

/* Minimal DOM stub for renderTreasurySheet */
function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tag,
    attrs,
    style: {},
    children: children.flat().filter((c) => c != null && c !== false),
  };
  return node;
}

function findAll(nodes, pred, out = []) {
  for (const n of Array.isArray(nodes) ? nodes : [nodes]) {
    if (!n || typeof n !== "object") continue;
    if (pred(n)) out.push(n);
    if (Array.isArray(n.children)) findAll(n.children, pred, out);
  }
  return out;
}

function textOf(node) {
  if (typeof node === "string") return node;
  if (!node || typeof node !== "object") return "";
  return (node.children || []).map(textOf).join(" ");
}

/* ── ITEM 3: Black Terrain Galaxy (412×915) Root-Cause Guards ────────────────── */

test("PR42 Item 3: still.js uses dedicated non-MSAA soil RT for turf and clears turf on drop()", () => {
  const src = fs.readFileSync(path.join(FORT_JS, "still.js"), "utf8");
  assert.match(src, /this\.soil\s*=\s*make\(w,\s*sh,\s*0\)/, "Still must allocate non-MSAA soil RT (samples=0)");
  assert.match(src, /this\.turf\.drop\(\)/, "Still.drop() must invalidate turf cache");
  assert.match(src, /\[this\.slab,\s*this\.soil,\s*this\.post\]/, "Still.free() must dispose soil RT");
  assert.match(src, /this\.turf\.ready\([^)]*soilRt/, "Still must pass non-MSAA soilRt to turf.ready()");
});

test("PR42 Item 3: turf.js cache key includes 5-minute sun-hour bucket", () => {
  const src = fs.readFileSync(path.join(FORT_JS, "turf.js"), "utf8");
  assert.match(src, /sunBucket\s*=\s*Math\.floor\(\(Number\(S\.hour\)\s*\|\|\s*0\)\s*\*\s*12\)/, "Turf cache key must quantize S.hour into 5-min sunBucket");
  assert.match(src, /sunBucket/, "sunBucket must be part of Turf.begin cache key");
});

test("PR42 Item 3: GROUND_FRAG guards gW > 0 against log2(0) NaN and clamps outC non-negative", () => {
  assert.match(GROUND_FRAG, /gW=max\(1e-5,/, "GROUND_FRAG must floor gW to 1e-5 before division/log2");
  assert.match(GROUND_FRAG, /outC=vec4\(max\(r,vec3\(0\.\)\),1\.\)/, "GROUND_FRAG must clamp output radiance non-negative");
});

/* ── ITEM 5: Economy — Early Income, Decline Path, Arrears Circulation & Ledger ── */

test("PR42 Item 5: earlyIncome explains founding coin path when zero gold buildings exist", () => {
  const R = {
    res: { gold: 40, food: 120, wood: 80, stone: 30, iron: 0 },
    cap: { gold: 500, food: 700 },
    rate: { gold: 0, food: 0.4 },
    blocks: () => new Map(),
    works: {},
    stopped: {},
    t: 60,
  };
  const view = computeTreasuryView(R);
  assert.equal(view.earlyIncome.isEarlyPhase, true);
  assert.match(view.earlyIncome.explanation, /Market/i);
  assert.match(view.earlyIncome.explanation, /merchants|traders/i);
  assert.ok(view.earlyIncome.nextSteps.length >= 2);

  const dom = renderTreasurySheet(makeEl, view);
  const earlyNodes = findAll(dom, (n) => n.attrs?.["data-early-income"] === "1");
  assert.equal(earlyNodes.length, 1);
  assert.match(textOf(earlyNodes[0]), /Founding camp/i);
});

test("PR42 Item 5: declinePath reports food and gold drain runways and recovery steps", () => {
  const R = {
    res: { gold: 30, food: 25, wood: 20, stone: 10, iron: 0 },
    cap: { gold: 500, food: 700 },
    rate: { gold: -1.2, food: -1.0 },
    blocks: () => new Map(),
    works: {},
    stopped: {},
    t: 180,
  };
  const view = computeTreasuryView(R);
  assert.equal(view.declinePath.foodDeclining, true);
  assert.equal(view.declinePath.goldDeclining, true);
  assert.equal(view.declinePath.foodNetPerDay, Math.round(-1.0 * DAY_MIN));
  assert.ok(Number.isFinite(view.declinePath.foodDaysToEmpty) && view.declinePath.foodDaysToEmpty > 0);
  assert.ok(Number.isFinite(view.declinePath.goldDaysToEmpty) && view.declinePath.goldDaysToEmpty > 0);
  assert.equal(view.declinePath.severity, "bad");
  assert.ok(view.declinePath.steps.some((s) => /Food draining/i.test(s)));
  assert.ok(view.declinePath.steps.some((s) => /Gold draining/i.test(s)));

  const dom = renderTreasurySheet(makeEl, view);
  const declineSections = findAll(dom, (n) => n.attrs?.["data-section"] === "decline-path");
  assert.equal(declineSections.length, 1);
});

test("PR42 Item 5: DeepEconomyLedger arrears circulation clears arrears, returns rent/tax, and reconciles on reload", () => {
  const eco = new DeepEconomyLedger({ treasuryGold: 0 });
  eco.registerHousehold("hh_1", { gold: 0, rentPerCycle: 2, taxRate: 0.1 });
  eco.registerWorker("w_1", { householdId: "hh_1", workplaceId: "quarry_1", wagePerCycle: 10 });

  const step = getProvisional("economy.payday_interval_days");
  /* Payday 1 with 0 gold -> accrues arrears */
  const p1 = eco.runBatchedPayday(step);
  assert.equal(p1.executed, true);
  assert.equal(p1.cyclePaid, 0);
  assert.equal(p1.cycleUnpaid, 10);
  assert.equal(p1.arrearsCleared, 0);
  assert.equal(eco.totals.wagesArrears, 10);
  assert.ok(eco.moralePenalty > 0);

  /* Refill treasury and run Payday 2 -> pays 10 wage + 10 arrears, clears arrears, returns rent/tax */
  eco.treasuryGold = 50;
  const p2 = eco.runBatchedPayday(step * 2);
  assert.equal(p2.executed, true);
  assert.equal(p2.cyclePaid, 20);
  assert.equal(p2.cycleUnpaid, 0);
  assert.equal(p2.arrearsCleared, 10);
  assert.equal(eco.totals.wagesArrears, 0);
  assert.equal(eco.moralePenalty, 0);
  assert.ok(p2.cycleRents + p2.cycleTaxes > 0, "Wages must circulate back via household rent/tax");

  /* Reload reconciliation: corrupt totals.wagesArrears in saved JSON while worker arrears are 0 */
  const saved = eco.toJSON();
  saved.totals.wagesArrears = 999;
  saved.moralePenalty = 0.25;
  saved.researchSpeedMultiplier = 0.5;
  saved.specialistDepartureRisk = true;

  const restored = DeepEconomyLedger.fromJSON(saved);
  assert.equal(restored.totals.wagesArrears, 0, "fromJSON must recompute totals.wagesArrears from worker arrears");
  assert.equal(restored.moralePenalty, 0, "fromJSON must clear moralePenalty when arrears are 0");
  assert.equal(restored.researchSpeedMultiplier, 1.0, "fromJSON must restore researchSpeedMultiplier when arrears are 0");
  assert.equal(restored.specialistDepartureRisk, false, "fromJSON must clear specialistDepartureRisk when arrears are 0");

  /* Payday ledger projection in computeTreasuryView + renderTreasurySheet */
  const R = {
    res: { gold: restored.treasuryGold, food: 200 },
    cap: { gold: 500, food: 700 },
    rate: { gold: 0.5, food: 0.5 },
    blocks: () => new Map(),
    works: {},
    stopped: {},
    deepEconomy: restored,
    t: 360,
  };
  const view = computeTreasuryView(R);
  assert.equal(view.paydayLedger.entries.length, 2);
  /* Most recent first */
  assert.equal(view.paydayLedger.entries[0].day, step * 2);
  assert.equal(view.paydayLedger.entries[0].arrearsCleared, 10);
  assert.equal(view.paydayLedger.entries[1].day, step);
  assert.equal(view.paydayLedger.entries[1].unpaid, 10);

  const dom = renderTreasurySheet(makeEl, view);
  const ledgerSections = findAll(dom, (n) => n.attrs?.["data-section"] === "payday-ledger");
  assert.equal(ledgerSections.length, 1);
  const rows = findAll(ledgerSections, (n) => n.attrs?.["data-payday"] != null);
  assert.equal(rows.length, 2);
  assert.match(textOf(rows[0]), /Cleared 10g arrears/i);
});
