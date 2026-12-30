import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rateLine } from "../../pillars/mythos/fort/js/menu.js";
import { MAKES } from "../../pillars/mythos/fort/js/realm.js";
import { RECIPE } from "../../pillars/mythos/fort/js/trades.js";

test("fort109: rateLine derives L1 output/min, inputs, and workers strictly from MAKES and RECIPE", () => {
  const lumber = rateLine("lumber");
  assert.ok(lumber.includes(`${MAKES.lumber.wood} wood/min`), lumber);
  assert.ok(lumber.includes(`${MAKES.lumber.hands} workers`), lumber);

  const sawmill = rateLine("sawmill");
  const sawOut = Math.round((60 / RECIPE.sawmill.secs) * RECIPE.sawmill.tells[1] * 10) / 10;
  assert.ok(sawmill.includes(`${sawOut}/min`), sawmill);
  assert.ok(sawmill.includes("takes 40 timber / 24s"), sawmill);
  assert.ok(sawmill.includes(`${MAKES.sawmill.hands} workers`), sawmill);

  const bakery = rateLine("bakery");
  const bakOut = Math.round((60 / RECIPE.bakery.secs) * RECIPE.bakery.tells[1] * 10) / 10;
  assert.ok(bakery.includes(`${bakOut}/min`), bakery);
  assert.ok(bakery.includes("takes flour"), bakery);
  assert.ok(bakery.includes("1 worker"), bakery);

  const market = rateLine("market");
  assert.ok(market.includes(`${MAKES.market.gold} gold/min`), market);
  assert.ok(market.includes(`${MAKES.market.hands} workers`), market);

  assert.equal(rateLine("bench"), "");
  assert.equal(rateLine("wall"), "");
});

test("fort109: menu.js tell() and main.js planAt() render rateLine without undefined", () => {
  const menuSrc = fs.readFileSync("pillars/mythos/fort/js/menu.js", "utf8");
  const mainSrc = fs.readFileSync("pillars/mythos/fort/js/main.js", "utf8");
  assert.match(menuSrc, /const rl = rateLine\(t\)/);
  assert.match(mainSrc, /!moving && rateLine\(piece\)/);
  for (const k of Object.keys(MAKES)) {
    const out = rateLine(k);
    assert.ok(out.length > 0 && !out.includes("undefined") && !out.includes("NaN"), `${k}: ${out}`);
  }
});
