import test from "node:test";
import assert from "node:assert/strict";
import { GOALS, MAKES, costOf } from "../../pillars/mythos/fort/js/realm.js";
import { getProvisional } from "../../pillars/mythos/fort/js/provisional-config.js";
import { storeBreakdown, supplyAdvice } from "../../pillars/mythos/fort/js/ledger.js";

/* Joseph, 1 Jan 2027 (fort218): struggle for stone, starting stone NOT raised.
   Camp+lumber+sawmill exactly consume the wagon stone; three homes need 180
   more. The quarry goal must come before homes, loose gathering is exposed. */

test("fort218: quarry4 goal sits between lumber camp and homes, gift 80 stone", () => {
  const ids = GOALS.map((g) => g.id);
  assert.ok(ids.indexOf("wood") < ids.indexOf("quarry4"), "lumber first");
  assert.ok(ids.indexOf("quarry4") < ids.indexOf("homes"), "quarry before homes");
  const q = GOALS.find((g) => g.id === "quarry4");
  assert.equal(q.n, 16) /* Joseph 1 Jan 2027: 4x4 quarry at least */;
  assert.equal(q.count({ quarry: 16 }), 16);
  assert.equal(q.gift.stone, 80);
  const later = GOALS.find((g) => g.id === "stone");
  assert.equal(later.gift.stone, 80, "later 8-tile gift reduced from 280");
  assert.equal(new Set(ids).size, ids.length, "goal ids unique");
});

test("fort218: 180 stone for three homes reachable in <=10 sim-minutes, no starting-stone raise", () => {
  assert.equal(costOf("quarry", 1).stone || 0, 0, "quarry tiles cost no stone");
  assert.equal(costOf("quarry", 1).wood, 24, "24 wood a tile");
  const perTile = MAKES.quarry.stone; /* 9.6/min nominal */
  const gift = GOALS.find((g) => g.id === "quarry4").gift.stone;
  /* even at half nominal crew efficiency, 4 tiles + gift cover 180 fast */
  const minutesHalf = (180 - gift) / (16 * perTile * 0.5);
  assert.ok(minutesHalf <= 10, `180 stone in ${minutesHalf.toFixed(1)} min at half efficiency`);
  /* loose gathering alone stays a struggle: 2 spare folk after sawmill */
  const loosePerMin = 2 * getProvisional("opening.loose_stone_rate") * 4;
  assert.equal(getProvisional("opening.loose_stone_rate"), 0.30);
  assert.ok(180 / loosePerMin >= 30, "loose-only still pushes to quarry");
});

test("fort218: loose-stone rate and quarry hint are exposed, not invisible", () => {
  const R = { res: { stone: 50 }, cap: { stone: 960 }, rate: { stone: 2.4 }, looseStone: { people: 2, perMin: 2.4 }, has: {} };
  const st = storeBreakdown(R, "stone");
  assert.match(st.kinds, /2 people gathering loose stone, \+2\.4\/min/);
  assert.match(supplyAdvice(R, "stone"), /tiles cost only wood/);
  assert.match(supplyAdvice(R, "stone"), /loose stone your spare people gather/);
});
