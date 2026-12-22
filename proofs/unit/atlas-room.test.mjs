// Atlas (22 Dec 2026): the cap forecast starts from today's balance; the mill room.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

globalThis.window = globalThis;
await import("../../pillars/atlas/pay.js");
const P = globalThis.ATLAS_PAY;
const app = readFileSync(new URL("../../pillars/atlas/app.js", import.meta.url), "utf8");
const room = readFileSync(new URL("../../pillars/atlas/room.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../pillars/atlas/index.html", import.meta.url), "utf8");

test("time off builds up with every payday after the day it was entered", () => {
  const pay = { every: "biweekly", anchor: "2026-10-02" };
  const pto = { hours: 40, asof: "2026-10-02", accrue: 4, cap: 60 };
  const n = P.paydays(pay, "2026-10-03", P.diffDays("2026-10-02", "2026-12-22") - 1).length;
  assert.equal(n, 5, "Oct 16, Oct 30, Nov 13, Nov 27, Dec 11");
  assert.equal(P.ptoOn(pto, pay, "2026-12-22"), 60);
  assert.equal(P.ptoOn({ ...pto, cap: null }, pay, "2026-12-22"), 60);
});

test("the cap forecast is prefilled with today's projected balance, not the one typed in months ago", () => {
  assert.match(app, /const nowH = P\.ptoOn\(pto0, S\.get\("pay", null\), today\(\)\);/);
});

test("removing a stub can be undone", () => {
  assert.match(app, /toast\("Stub removed", 6000, \(\) => \{/);
});

test("the mill room reads Atlas's own records and is wired as a place", () => {
  assert.match(room, /A\.data\(\)/);
  assert.match(html, /data-place\b/);
  assert.ok(html.indexOf("kit/place.js") < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
});
