// Forge (22 Dec 2026): clearing a scored hand-out keeps its score; no stale minimums; the forge room draws only and calls no AI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../../pillars/forge/app.js", import.meta.url), "utf8");
const room = readFileSync(new URL("../../pillars/forge/room.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../pillars/forge/index.html", import.meta.url), "utf8");

test("Clear on a scored hand-out keeps the record and its score, and can be undone", () => {
  const src = app.match(/  function advance\(a\) \{[\s\S]*?\n  \}\n/)[0];
  const rows = [{ id: "a1", ai: "Gemini", title: "Kern rules", state: "reviewed", score: 8 }];
  const S = { update: (k, id, p) => { rows[0] = { ...rows[0], ...p }; }, remove: () => { rows.length = 0; } };
  let undo = null;
  const advance = new Function("S", "window", "PB", "paintAll", "toast", "day", "STEP", "prompt", src + "; return advance;")(
    S, {}, null, () => {}, (m, ms, u) => { undo = u; }, () => "2026-12-22", { out: "back", back: "reviewed" }, () => null);
  advance(rows[0]);
  assert.equal(rows.length, 1, "the record stays");
  assert.equal(rows[0].score, 8);
  assert.equal(rows[0].cleared, "2026-12-22");
  undo(); assert.equal(rows[0].cleared, null);
  assert.match(app, /S\.list\("assignments"\)\.filter\(\(a\) => !a\.cleared\)/);
});

test("the page no longer claims minimums that were lifted on 12 Dec", () => {
  assert.doesNotMatch(app, /Gemini 3, Muse 2, Grok 2/);
});

test("the room only draws: no network call, no AI contact", () => {
  assert.doesNotMatch(room, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  assert.match(html, /data-place\b/);
  assert.ok(html.indexOf("kit/place.js") < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
});
