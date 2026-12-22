// Aegis (22 Dec 2026): a policy can be renewed in place; the bridge room.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

globalThis.window = globalThis;
await import("../../pillars/aegis/cover.js");
const C = globalThis.AEGIS_COVER;
const app = readFileSync(new URL("../../pillars/aegis/app.js", import.meta.url), "utf8");
const room = readFileSync(new URL("../../pillars/aegis/room.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../pillars/aegis/index.html", import.meta.url), "utf8");

test("after a renewal the next renewal is the date entered, and the old one stays in the past", () => {
  const p = { kind: "home", premium: 1800, every: "year", renews: "2026-01-10", term: 12 };
  assert.equal(C.nextRenewal(p, "2026-12-22").date, "2027-01-10");
  const after = { ...p, premium: 1990, renews: "2028-01-10" };
  assert.equal(C.nextRenewal(after, "2026-12-22").date, "2028-01-10");
  assert.equal(C.review([after], { today: "2026-12-22" }).year, 1990);
});

test("Renewed saves in place, keeps the old premium in history, refuses a past date and can be undone", () => {
  assert.match(app, /S\.update\("policies", p\.id, \{ premium: np, deductible: num\(ded\.value\), renews: ren\.value, history: \[/);
  assert.match(app, /ren\.value <= t\) \{ status\.textContent = "The next renewal is a date after today\."/);
  assert.match(app, /S\.update\("policies", p\.id, prev\); paint\(\);/);
  assert.match(app, /onclick: \(\) => renewed\(p\) \}, "Renewed"\)/);
});

test("the bridge room reads Aegis's own records and is wired as a place", () => {
  assert.match(room, /A\.data\(\)/);
  assert.match(room, /A\.renewed\(/);
  assert.match(html, /data-place\b/);
  assert.ok(html.indexOf("kit/place.js") < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.ok(!html.includes('id="field"'));
});
