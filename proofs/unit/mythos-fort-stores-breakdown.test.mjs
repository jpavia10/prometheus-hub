import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { storeBreakdown } from "../../pillars/mythos/fort/js/ledger.js";

const mockRealm = () => ({
  res: { wood: 1420, logs: 800, beams: 320, planks: 300, firewood: 95, food: 680, stone: 410, iron: 75, gold: 190 },
  cap: { wood: 1680, firewood: 200, food: 700, stone: 1040, iron: 120, gold: 160 },
  rate: { wood: 18.4, food: -3.2, stone: 6.5, iron: 0, gold: 4.1 },
  larder: { grain: 310, fruit: 190, fish: 180 },
  pantry() {},
  books: {
    minutes: () => 5,
    told: (r) => ({
      wood: [["Lumber camp", 92], ["Builders", -24]],
      food: [["Fields", 45], ["Your people", -61]],
      stone: [["Quarry", 33]],
      iron: [],
      gold: [["Market", 21]],
    }[r] || []),
  },
});

test("fort108: storeBreakdown covers wood (timber/beams/planks/firewood), food kinds, stone/iron/gold with cap, rate/min, and last-5m", () => {
  const R = mockRealm();

  const w = storeBreakdown(R, "wood");
  assert.match(w.summary, /1,420 of 1,680 wood \(near cap\)/);
  assert.match(w.kinds, /800 timber \+ 320 beams \+ 300 planks = the 1,420 wood above\. Firewood 95\/200 is kept apart and not counted in wood\./);
  assert.match(w.rate, /\+18 a minute/);
  assert.match(w.recent, /Last 5m: \+92 Lumber camp, −24 Builders/);
  assert.equal(w.lines.length, 4);

  const f = storeBreakdown(R, "food");
  assert.match(f.summary, /680 of 700 food \(near cap\)/);
  assert.match(f.kinds, /310 grain, 190 apples, 180 fish/);
  assert.match(f.rate, /−3\.2 a minute/);
  assert.match(f.recent, /Last 5m: \+45 Fields, −61 Your people/);

  const st = storeBreakdown(R, "stone");
  assert.match(st.summary, /410 of 1,040 stone/);
  assert.match(st.rate, /\+6\.5 a minute/);
  assert.match(st.recent, /Last 5m: \+33 Quarry/);

  const ir = storeBreakdown(R, "iron");
  assert.match(ir.summary, /75 of 120 iron/);
  assert.equal(ir.rate, "Nothing coming in");
  assert.equal(ir.recent, "Last 5m: no change yet");

  const go = storeBreakdown(R, "gold");
  assert.match(go.summary, /190 of 160 gold \(full\)/);
  assert.match(go.rate, /\+4\.1 a minute/);
  assert.match(go.recent, /Last 5m: \+21 Market/);
});

test("fort108: storeBreakdown handles empty/first-click realm state without undefined", () => {
  const empty = { res: {}, cap: {}, rate: {} };
  for (const r of ["wood", "food", "stone", "iron", "gold"]) {
    const out = storeBreakdown(empty, r);
    assert.ok(!out.text.includes("undefined"), `unexpected undefined in ${r}: ${out.text}`);
    assert.ok(out.lines.length >= 3);
  }
});

test("fort108: CSS and army.js wire multi-line hover tooltip and phone tap popover (#store-pop) cleanly", () => {
  const css = fs.readFileSync("pillars/mythos/fort/fort.css", "utf8");
  const army = fs.readFileSync("pillars/mythos/fort/js/army.js", "utf8");
  assert.match(css, /#stores \[data-r\]\[data-tip\]:hover::after\{[^}]*white-space:pre-line/);
  assert.match(css, /#store-pop\{[^}]*z-index:9/);
  assert.match(css, /#store-pop \.x\{[^}]*width:44px;height:44px/);
  assert.match(army, /toggleStore\(r\)/);
  assert.match(army, /paintStorePop\(\)/);
  assert.match(army, /storeBreakdown\(R, r\)\.text/);
});

test("wood math reads plainly: firewood is separate and never added into the wood total (Joseph, 1 Jan 2027)", () => {
  const R = mockRealm();
  Object.assign(R.res, { wood: 273, logs: 249.4, beams: 12.3, planks: 11.3, firewood: 43 });
  Object.assign(R.cap, { wood: 3600, firewood: 960 });
  const w = storeBreakdown(R, "wood");
  assert.equal(w.amount, 273);
  assert.match(w.mathNote, /249 timber \+ 12 beams \+ 11 planks = the 273 wood above/);
  assert.match(w.mathNote, /Firewood 43\/960 is kept apart and not counted in wood/);
  const byKey = Object.fromEntries(w.items.map((i) => [i.key, i]));
  assert.equal(byKey.logs.counts, true);
  assert.equal(byKey.beams.counts, true);
  assert.equal(byKey.planks.counts, true);
  assert.equal(byKey.firewood.counts, false);
  assert.match(byKey.firewood.label, /separate/);
});
