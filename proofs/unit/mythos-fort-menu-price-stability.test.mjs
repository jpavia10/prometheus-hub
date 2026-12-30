import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { priceOf, basePriceSay } from "../../pillars/mythos/fort/js/menu.js";
import { costOf } from "../../pillars/mythos/fort/js/realm.js";

const mainSrc = fs.readFileSync(
  path.resolve("pillars/mythos/fort/js/main.js"),
  "utf8"
);

test("basePriceSay always reflects plain 1x costOf(t, 1)", () => {
  assert.equal(basePriceSay("bakery"), "Base: 160 wood · 80 stone");
  assert.equal(basePriceSay("granary"), "Base: 335 wood · 35 stone");
  assert.equal(basePriceSay("windmill"), "Base: 360 wood · 240 stone");
  assert.equal(basePriceSay("watermill"), "Base: 320 wood · 240 stone");
  const bakeryCost = costOf("bakery", 1);
  assert.deepEqual(
    priceOf("bakery", 1).map((p) => [p.r, p.n]),
    Object.entries(bakeryCost).filter(([, n]) => n > 0)
  );
  // Free decorative/surface items without cost render "Base: Free"
  assert.equal(basePriceSay("road"), "Base: Free");
});

test("unplan and pickPiece always clear ghost form state before switching pieces", () => {
  assert.match(
    mainSrc,
    /function unplan\(\)\s*\{\s*form = lastGood = null;\s*brush1 = 0;\s*if \(!plan\) return;/,
    "unplan() must clear form/lastGood/brush1 even when !plan"
  );
  assert.match(
    mainSrc,
    /function pickPiece\(n\)\s*\{\s*unplan\(\);\s*form = lastGood = null;\s*brush1 = 0;/,
    "pickPiece() must reset ghost form state on piece change"
  );
});

test("planAt guards stale form from a different piece and planForm shows base price when enlarged", () => {
  assert.match(
    mainSrc,
    /function planAt\(x, y\)\s*\{\s*if \(form && form\.piece && form\.piece !== piece\)\s*\{\s*form = lastGood = null;\s*brush1 = 0;\s*\}/,
    "planAt() must drop stale form when switching building type"
  );
  const baseMentions = mainSrc.match(/\$\{basePriceSay\(piece\)\}/g) || [];
  assert.equal(
    baseMentions.length,
    2,
    "planForm() must show basePriceSay(piece) for both non-home and home enlarged previews"
  );
});
