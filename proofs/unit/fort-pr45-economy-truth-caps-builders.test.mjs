import test from "node:test";
import assert from "node:assert/strict";
import { DeepEconomyLedger } from "../../pillars/mythos/fort/js/deep-economy-research.js";
import { capHaltOf, builderBottleneckOf, Watch } from "../../pillars/mythos/fort/js/warn.js";
import { storeBreakdown, supplyAdvice } from "../../pillars/mythos/fort/js/ledger.js";
import { describeProvisional, getProvisional } from "../../pillars/mythos/fort/js/provisional-config.js";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";

test("#13 DeepEconomyLedger payday distributes partial treasury pro-rata across workers with strict gold conservation", () => {
  const de = new DeepEconomyLedger({ treasuryGold: 10 });
  for (let i = 0; i < 5; i++) {
    de.registerHousehold(`h${i}`, { initialGold: 0 });
    de.registerWorker(`w${i}`, { householdId: `h${i}`, workplaceId: `wp${i}`, wagePerCycle: 4 });
  }
  const beforeTotal = de.treasuryGold + [...de.households.values()].reduce((s, h) => s + h.gold, 0);
  const res = de.runBatchedPayday(7);
  assert.equal(res.executed, true);
  assert.equal(res.cyclePaid, 10);
  /* Every worker gets 2g (10 / 5) instead of worker 0 taking 4, worker 1 taking 4, worker 2 taking 2, and workers 3-4 getting 0 */
  for (let i = 0; i < 5; i++) {
    const w = de.workers.get(`w${i}`);
    assert.equal(w.arrears, 2, `worker w${i} should owe 2g arrears after pro-rata 2g share`);
  }
  assert.equal(res.paymasterStops.length, 5, "all 5 workers receive a paymaster stop");
  const afterTotal = de.treasuryGold + [...de.households.values()].reduce((s, h) => s + h.gold, 0);
  assert.equal(afterTotal, beforeTotal, "strict gold conservation preserved");
});

test("#14 & #16 provisional balance constants flagged in provisional-config.js", () => {
  assert.ok(describeProvisional("economy.early_stall_gold_per_min"));
  assert.equal(getProvisional("economy.early_stall_gold_per_min"), 0.75);
  assert.match(describeProvisional("economy.early_stall_gold_per_min").status, /PROVISIONAL/);
  assert.ok(describeProvisional("economy.quarry_stone_per_tile_min"));
  assert.equal(getProvisional("economy.quarry_stone_per_tile_min"), 2.4);
  assert.match(describeProvisional("economy.quarry_stone_per_tile_min").status, /PROVISIONAL/);
});

test("#15 Realm.urgentGoal directs player to open a market or stall when gold drains or arrears exist", () => {
  const fakeRealm = {
    free: false,
    folk: 10,
    army: 0,
    beds: 20,
    any: true,
    res: { wood: 100, stone: 100, food: 300, gold: 12 },
    rate: { wood: 2, stone: 2, food: 2, gold: -0.4 },
    has: { lumber: 1, quarry: 16, farm: 8 },
    deepEconomy: { totals: { wagesArrears: 12 } },
  };
  const urg = Realm.prototype.urgentGoal.call(fakeRealm);
  assert.ok(urg, "should return an urgent goal");
  assert.equal(urg.id, "urgent_market");
  assert.match(urg.say, /market or stall/i);
  assert.match(urg.reason, /12g owed/);
});

test("#17, #18, #19 capHaltOf alerts when stone, wood, or food hits cap while producing", () => {
  for (const [r, expectAct] of [["stone", "warehouse"], ["wood", "warehouse"], ["food", "granary"]]) {
    const R = {
      free: false,
      res: { stone: 0, wood: 0, food: 0, [r]: 1000 },
      cap: { stone: 1000, wood: 1000, food: 1000 },
      rate: { stone: 0, wood: 0, food: 0, [r]: 5 },
      made: { [r]: 5 },
      eaten: 0,
    };
    const w = capHaltOf(R);
    assert.ok(w, `expected cap halt warning for ${r}`);
    assert.equal(w.k, `cap_${r}`);
    assert.equal(w.act[1], expectAct);
    assert.match(w.text, /storage is full/i);
  }
});

test("#23 builderBottleneckOf alerts when 4+ sites are queued with <= 2 builders", () => {
  const R = {
    free: false,
    crew: 2,
    works: { a: {}, b: {}, c: {}, d: {} },
  };
  const w = builderBottleneckOf(R);
  assert.ok(w, "expected builder bottleneck warning");
  assert.equal(w.k, "builders");
  assert.equal(w.act[1], "workshop");
  assert.match(w.text, /4 build sites.*2 builders.*Workshop/i);

  const watch = new Watch();
  const list = watch.list({ ...R, men: [], fires: [], res: {}, cap: {}, rate: {}, made: {}, eaten: 0 }, 1000);
  assert.ok(list.some((item) => item.k === "builders"), "Watch.list includes builderBottleneckOf");
});

test("#20, #21, #22, #24 ledger storeBreakdown explains food/gold decline, iron path, and loose-stone clarity", () => {
  const base = {
    free: false,
    folk: 16,
    res: { food: 120, gold: 45, iron: 10, stone: 80, wood: 90 },
    cap: { food: 700, gold: 500, iron: 200, stone: 500, wood: 500 },
    rate: { food: -1.6, gold: -0.8, iron: 0, stone: 13.2, wood: 4 },
    made: { food: 2.0, gold: 0 },
    eaten: 3.6,
    has: { lumber: 1, quarry: 4 },
    deepEconomy: { totals: { wagesArrears: 16 } },
    looseStone: { people: 2, perMin: 1.8 },
  };

  const foodInfo = storeBreakdown(base, "food");
  assert.match(foodInfo.advice, /Food is falling.*16 townsfolk eat ~3\.6\/min vs ~2\.0\/min/);

  const goldInfo = storeBreakdown(base, "gold");
  assert.match(goldInfo.advice, /Gold is draining.*Payday arrears: 16g owed/);
  assert.match(goldInfo.advice, /Build a market/i);

  const ironInfo = storeBreakdown(base, "iron");
  assert.match(ironInfo.advice, /mine for iron ore and a forge/i);
  assert.match(supplyAdvice(base, "iron"), /trade for iron at a market/i);

  const stoneInfo = storeBreakdown(base, "stone");
  assert.match(stoneInfo.kinds, /gathering loose stone only \(\+1\.8\/min; total stone rate incl\. quarries below\)/);
});
