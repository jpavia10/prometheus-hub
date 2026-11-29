import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const CW = require("../../kit/civic-wealth-v2.js");

test("dailyInterestBurn computes daily USD, cents/day, and 45-day promo cliff warnings", () => {
  const r = CW.dailyInterestBurn([
    { name: "Card A", balance: 3650, apr: 20 },
    { name: "Promo B", balance: 2000, apr: 0, promoEnds: "2026-12-20" },
  ], "2026-11-29");
  assert.equal(r.dailyUsd, 2.00);
  assert.equal(r.centsPerDay, 200);
  assert.equal(r.cliffs.length, 1);
  assert.equal(r.cliffs[0].daysLeft, 21);
});

test("compareMarketplaceFees ranks net proceeds and triggers 166-divisor dimensional weight", () => {
  const c = CW.compareMarketplaceFees({ salePrice: 100, actualShip: 10, lenIn: 18, widIn: 14, hgtIn: 10, actualLb: 3 });
  assert.equal(c.dimLb, 16);
  assert.equal(c.billableLb, 16);
  assert.equal(c.dimTriggered, true);
  assert.equal(c.best.id, "local");
});

test("ptoCapForecast, splitWildfireModel, and passportBufferCheck compute accurate thresholds", () => {
  const pto = CW.ptoCapForecast({ currentHours: 148, accrualPerPeriod: 6, capHours: 160 });
  assert.equal(pto.periodsToCap, 2);
  assert.equal(pto.nearCap, true);

  const wf = CW.splitWildfireModel({ replacementNeed: 600000, fairDwelling: 500000, dicLiability: 300000, wildfireDedPct: 2 });
  assert.equal(wf.gap, 100000);
  assert.equal(wf.outOfPocketDed, 10000);

  assert.equal(CW.passportBufferCheck("2027-03-01", "2026-11-29").status, "blocked-6mo-rule");
  assert.equal(CW.passportBufferCheck("2027-07-15", "2026-11-29").status, "renew-soon-9mo");
  assert.equal(CW.passportBufferCheck("2030-01-01", "2026-11-29").status, "clear");
});

test("icarusDisciplineMetrics and verifyBillerSender separate broken rules and catch spoof domains", () => {
  const ic = CW.icarusDisciplineMetrics([
    { pnl: 300, risk: 100, followed: true },
    { pnl: -250, risk: 100, followed: false },
  ]);
  assert.equal(ic.followedNetPnl, 300);
  assert.equal(ic.brokenCount, 1);
  assert.equal(ic.brokenNetPnl, -250);

  const billers = [{ b: "Chase", d: ["chase.com", "e.chase.com"], fp: "1-888-745-0091" }];
  assert.equal(CW.verifyBillerSender("alerts@e.chase.com", billers).status, "verified_domain");
  assert.equal(CW.verifyBillerSender("security@chase-verify-login.com", billers).status, "lookalike_spoof");
});

test("privacyHardeningSummary and wuiDefensibleSpaceScore score readiness accurately", () => {
  const pr = CW.privacyHardeningSummary({ 1: true, 2: true, 3: false }, 4, { Equifax: { state: "thawed" } });
  assert.equal(pr.scorePct, 50);
  assert.equal(pr.openThaws.length, 1);

  const wui = CW.wuiDefensibleSpaceScore({ z0_ember_free_5ft: true, z0_gutter_roof_screens: true });
  assert.equal(wui.done, 2);
  assert.equal(wui.pct, 25);
});
