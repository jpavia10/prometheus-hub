import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const CM = require("../../kit/creative-mind-v2.js");

test("resurfaceDormantGems prioritizes ideas older than 60 days", () => {
  const res = CM.resurfaceDormantGems([
    { id: "new", title: "Recent idea", createdAt: "2026-11-20" },
    { id: "old", title: "Summer gem", createdAt: "2026-07-01" },
  ], "2026-11-29", 60);
  assert.equal(res[0].item.id, "old");
  assert.ok(res[0].ageDays > 120);
});

test("brierCalibrationScore computes exact mean squared forecast error", () => {
  const b = CM.brierCalibrationScore([
    { probPct: 80, outcome: 1 },
    { probPct: 20, outcome: 0 },
  ]);
  assert.equal(b.resolvedCount, 2);
  assert.equal(b.brier, 0.04);
  assert.equal(b.tier, "superforecaster");
});

test("extractWikiBacklinks and guitarVoicingFor parse canon links and 6-string voicings", () => {
  const links = CM.extractWikiBacklinks([
    { title: "Chapter 1", text: "Met [[Aria]] at [[Iron Spire]]." },
    { title: "Chapter 2", text: "Returned to [[Iron Spire]]." },
  ]);
  assert.deepEqual(links["Iron Spire"], ["Chapter 1", "Chapter 2"]);

  const v = CM.guitarVoicingFor("Cmaj7");
  assert.equal(v.frets.length, 6);
  assert.equal(v.midi.length, 5);
  assert.ok(v.freqs[0] > 125 && v.freqs[0] < 135);
});

test("bpmStepLadder, validateDeliveryPayload, and mountainHydrationTarget work deterministically", () => {
  assert.deepEqual(CM.bpmStepLadder(80, 92, 4), [80, 84, 88, 92]);

  const good = CM.validateDeliveryPayload('[{"url":"https://kernpublicworks.com","quote":"42 in minimum height"}]');
  assert.equal(good.ok, true);
  assert.equal(good.citedCount, 1);

  const bad = CM.validateDeliveryPayload('[{"url":"https://example.com","quote":"TODO fill later"}]');
  assert.equal(bad.ok, false);

  const hyd = CM.mountainHydrationTarget({ weightLb: 180, workoutMin: 60, elevationFt: 4632 });
  assert.equal(hyd.totalOz, 130);
});
