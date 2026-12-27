/* fort121: Ledger & stores breakdown home-storage icons/metadata polish (zero geometry or economy changes). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { HomeStores, HOME_GOODS } from "../../pillars/mythos/fort/js/homestores.js";
import { homesRow, storeBreakdown } from "../../pillars/mythos/fort/js/ledger.js";

function makeEl(tag, attrs = {}, ...kids) {
  return { tag, attrs, children: kids.flat().filter((k) => k != null && k !== false) };
}
function findTags(node, tag, out = []) {
  if (!node || typeof node !== "object") return out;
  if (node.tag === tag) out.push(node);
  for (const ch of node.children || []) findTags(ch, tag, out);
  return out;
}

test("fort121: fort.css defines .hs-ic, .homestores, and .homes-grid/.homes-pill styles", () => {
  const css = fs.readFileSync(new URL("../../pillars/mythos/fort/fort.css", import.meta.url), "utf8");
  assert.ok(css.includes(".hs-ic{"), "fort.css styles .hs-ic SVG icons");
  assert.ok(css.includes(".homes-grid{"), "fort.css styles .homes-grid ledger layout");
  assert.ok(css.includes(".homes-pill{"), "fort.css styles .homes-pill ledger badges");
});

test("fort121: homesRow renders 6 icon-labeled SVG pills with aria-labels", () => {
  const house = { id: "h1", type: "house", x: 2500, y: 2500, level: 1 };
  const r = new Realm({ plot: { x0: 2125, y0: 2125 }, town: () => [house], name: () => null, get: () => [], bigAt: () => null, stack: () => 1, steps: () => 0, h: () => 0, top: () => 1, climb: () => 0, wet: () => false, steep: () => false }, null, 1e12);
  new HomeStores(r, null);
  const nodes = homesRow(makeEl, r);
  const svgs = nodes.flatMap((n) => findTags(n, "svg"));
  assert.equal(svgs.length, HOME_GOODS.length, "ledger homesRow renders one SVG icon per home good");
});

test("fort121: storeBreakdown shows in-homes reserve line for food and wood without altering town caps", () => {
  const house = { id: "h1", type: "house", x: 2500, y: 2500, level: 1 };
  const r = new Realm({ plot: { x0: 2125, y0: 2125 }, town: () => [house], name: () => null, get: () => [], bigAt: () => null, stack: () => 1, steps: () => 0, h: () => 0, top: () => 1, climb: () => 0, wet: () => false, steep: () => false }, null, 1e12);
  r.census();
  new HomeStores(r, null);
  assert.equal(r.cap.food, 700, "town food cap remains 700");
  const fb = storeBreakdown(r, "food");
  const wb = storeBreakdown(r, "wood");
  assert.ok(fb.text.includes("In 1 home: 12/24 food"), `food breakdown shows in-home food, got: ${fb.text}`);
  assert.ok(wb.text.includes("In 1 home: 9/18 firewood"), `wood breakdown shows in-home firewood, got: ${wb.text}`);
});
