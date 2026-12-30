import test from "node:test";
import assert from "node:assert/strict";
const { inTime } = await import("../../pillars/mythos/fort/js/journeys.js");
const { about } = await import("../../pillars/mythos/fort/js/dispatch.js");

test("fort102: inTime formats sub-minute, hour+minute, and multi-day caravan timers cleanly", () => {
  assert.equal(inTime(10e3), "in 1 minute");
  assert.equal(inTime(15 * 60e3), "in 15 minutes");
  assert.equal(inTime(95 * 60e3), "in 1 hour 35 min");
  assert.equal(inTime(21 * 3600e3), "in 21 hours");
  assert.equal(inTime(27 * 3600e3), "in 1 day 3 hours");
});

test("fort102: about() includes return ETA while trading at partner town gates", () => {
  const s = about({ name: "Twin-Star Haven", st: "there", left: 12 * 60e3 });
  assert.equal(s, "At the gates of Twin-Star Haven's town; back in 12 minutes.");
});
