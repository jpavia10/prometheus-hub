import test from "node:test";
import assert from "node:assert/strict";
import { seasonTint } from "../../pillars/mythos/fort/js/map.js";

test("seasonTint leaves summer land and water unchanged", () => {
  assert.deepEqual(seasonTint(112, 118, 68, 5, 0, "summer"), [112, 118, 68]);
  assert.deepEqual(seasonTint(50, 80, 95, -3, 0, "summer"), [50, 80, 95]);
});

test("seasonTint turns open land snowy white-blue in winter while keeping forests distinct", () => {
  const [rOpen, gOpen, bOpen] = seasonTint(112, 118, 68, 5, 0, "winter");
  assert.ok(rOpen > 195 && gOpen > 200 && bOpen > 200, "open winter land should be bright snow");
  assert.ok(bOpen >= gOpen && gOpen >= rOpen, "winter snow should lean cool");

  const [rForest, gForest, bForest] = seasonTint(50, 68, 40, 5, 1, "winter");
  assert.ok(rForest < rOpen && gForest < gOpen, "forested winter land stays darker than open snow");
  assert.ok(rForest > 110, "forested winter land still picks up snow cover");
});

test("seasonTint shifts autumn warmer and spring greener without affecting water", () => {
  const [rAut, gAut, bAut] = seasonTint(112, 118, 68, 5, 0.8, "autumn");
  assert.ok(rAut > 135 && rAut > gAut && gAut > bAut, "autumn foliage should shift warm amber/russet");

  const [rSpr, gSpr, bSpr] = seasonTint(112, 118, 68, 5, 0, "spring");
  assert.ok(gSpr > 118 && gSpr > rSpr, "spring grass should lift green");

  assert.deepEqual(seasonTint(50, 80, 95, -3, 0, "autumn"), [50, 80, 95]);
  assert.deepEqual(seasonTint(50, 80, 95, -3, 0, "spring"), [50, 80, 95]);
});
