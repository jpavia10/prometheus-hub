import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const QM = require("../../pillars/quartermaster/calc.js");

test("Sorento Hybrid lumber cabin-fit & payload check distinguishes 8ft, 10ft, 12ft, and 16ft loads", () => {
  const f8 = QM.lumberFitCheck({ lengthFt: 8, qty: 10, lbsEach: 20, occupantLbs: 200 });
  assert.equal(f8.fitMode, "cabin-flat");
  assert.equal(f8.overPayload, false);

  const f10 = QM.lumberFitCheck({ lengthFt: 10, qty: 8, lbsEach: 22, occupantLbs: 200 });
  assert.equal(f10.fitMode, "console-passthrough");

  const f12 = QM.lumberFitCheck({ lengthFt: 12, qty: 42, lbsEach: 28, occupantLbs: 220 });
  assert.equal(f12.fitMode, "roof-rack-or-delivery");
  assert.equal(f12.overPayload, true);
  assert.ok(f12.tripsNeeded >= 2);

  const f16 = QM.lumberFitCheck({ lengthFt: 16, qty: 4, lbsEach: 36, occupantLbs: 180 });
  assert.equal(f16.redFlagRequired, true);
});

test("Cold-weather mountain tire PSI drop computes -0.1 PSI/°F accurately", () => {
  const p = QM.coldTirePsiAdjust({ specPsi: 35, valleyTempF: 70, mountainTempF: 20 });
  assert.equal(p.dropF, 50);
  assert.equal(p.expectedColdPsi, 30.0);
  assert.equal(p.setAtWarmPsi, 40.0);
});

test("Household + pet water & LiFePO4 battery autonomy accounts for people, Wolfgang, and 4 cats", () => {
  const a = QM.waterAndPowerAutonomy({ gallons: 41, people: 3, dogs: 1, cats: 4, bankWh: 2048, dailyLoadWh: 1740 });
  assert.equal(a.dailyGal, 4.1);
  assert.equal(a.waterDays, 10.0);
  assert.equal(a.usableWh, 1741);
  assert.ok(a.powerHours >= 23.5 && a.powerHours <= 24.5);
});

test("Mountain black-ice risk flags sub-33°F moisture convergence and 4,500+ ft radiative frost", () => {
  assert.equal(QM.blackIceRisk({ tempF: 31, dewPointF: 30, precipRecent: true, elevationFt: 4632 }).level, "high");
  assert.equal(QM.blackIceRisk({ tempF: 36, dewPointF: 22, precipRecent: false, elevationFt: 4632 }).level, "watch");
  assert.equal(QM.blackIceRisk({ tempF: 52, dewPointF: 28, precipRecent: false, elevationFt: 4632 }).level, "low");
});

test("formatAisleRunSheet sorts mixed homestead stops by store aisle", () => {
  const sheet = QM.formatAisleRunSheet([
    { item: "Padded poly mailers", store: "USPS", qty: 20, done: false },
    { item: "2x8x12 PT ledger lumber", store: "Home Depot", qty: 3, done: false },
    { item: "Simpson Strong-Tie ZMAX hangers", store: "Home Depot", qty: 18, done: false },
  ], "Bakersfield");
  assert.equal(sheet.groups.length, 3);
  assert.match(sheet.groups[0].aisle, /^1 · Lumber/);
  assert.match(sheet.groups[1].aisle, /^2 · Hardware/);
  assert.match(sheet.groups[2].aisle, /^5 · Shipping/);
  assert.ok(sheet.text.includes("2x8x12 PT ledger lumber x3"));
});
