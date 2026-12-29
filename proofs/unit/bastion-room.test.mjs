// Bastion (22 Dec 2026): a restocked item takes its new date in place; a pasted "10 MRE" keeps its count; the gear room.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

globalThis.window = globalThis;
await import("../../pillars/bastion/calc.js");
const B = globalThis.BASTION;
const app = readFileSync(new URL("../../pillars/bastion/app.js", import.meta.url), "utf8");
const room = readFileSync(new URL("../../pillars/bastion/room.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../pillars/bastion/index.html", import.meta.url), "utf8");

test("a pasted count before the name is kept", () => {
  const r = B.parseImport("10 MRE\n1. Headlamp\n2x Water filter\nMRE — 4\n- Tarp\n5) Rope");
  assert.deepEqual(r.map((x) => [x.name, x.qty]), [["MRE", 10], ["Headlamp", 1], ["Water filter", 2], ["MRE", 4], ["Tarp", 1], ["Rope", 1]]);
});

test("Restocked moves an item's date and count in place, refuses a past date, and can be undone", () => {
  assert.match(app, /S\.update\("items", it\.id, \{ expiry: exp\.value, qty: Math\.max\(1, \+qty\.value \|\| 1\)/);
  assert.match(app, /if \(exp\.value <= day\(\)\) \{ status\.textContent = "That date has already passed: check the year\."; return; \}/);
  assert.match(app, /toast\(`Restocked: \$\{it\.name\} to \$\{exp\.value\}`, 6000, \(\) => \{ S\.update\("items", it\.id, prev\);/);
  assert.match(app, /it\.expiry \? h\("button\.btn\.quiet\.small", \{ type: "button", onclick: \(\) => restock\(it\) \}, "Replaced"\)/);
});

test("the gear room reads the page's own items and is wired as a place", () => {
  assert.match(room, /A\.items\(\)/);
  assert.match(html, /data-place\b/);
  assert.ok(html.indexOf("kit/place.js") < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
});

test("totalWeight honors qty: 0 without counting depleted items as 1, and guards invalid inputs", () => {
  const w = B.totalWeight([
    { name: "Water bottle", weightOz: 32, qty: 0, location: "bag" },
    { name: "Headlamp", weightOz: 4.5, qty: 2, location: "bag" },
    { name: "Bad weight", weightOz: -10, qty: 3, location: "car" },
    null,
  ]);
  assert.equal(w.totalOz, 9);
  assert.equal(w.byLoc.bag, 9);
  assert.equal(w.byLoc.car, 0);
});

test("fmtWeight rolls over tenths cleanly without producing 1 lb 16 oz or 16 oz", () => {
  assert.equal(B.fmtWeight(31.96), "2 lb 0 oz");
  assert.equal(B.fmtWeight(15.96), "1 lb 0 oz");
  assert.equal(B.fmtWeight(16), "1 lb 0 oz");
  assert.equal(B.fmtWeight(8.5), "8.5 oz");
  assert.equal(B.fmtWeight(NaN), "0 oz");
});

test("parseImport preserves hyphenated model codes like WD-40, N-95, and CR-2032 while parsing spaced dashes", () => {
  const r = B.parseImport("WD-40\nN-95\nCR-2032\nWater - 3\nMRE — 4");
  assert.deepEqual(
    r.map((x) => [x.name, x.qty]),
    [["WD-40", 1], ["N-95", 1], ["CR-2032", 1], ["Water", 3], ["MRE", 4]]
  );
});
