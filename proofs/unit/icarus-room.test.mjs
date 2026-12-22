// Icarus (22 Dec 2026): checks that can judge a trade, no invented bankroll, the cost of broken rules read from real fields, the room.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../../pillars/icarus/app.js", import.meta.url), "utf8");
const room = readFileSync(new URL("../../pillars/icarus/room.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../pillars/icarus/index.html", import.meta.url), "utf8");
globalThis.window = globalThis;
await import("../../pillars/icarus/rules.js");
const R = globalThis.RULE_CHECKS;

const OPEN = (t) => t.exit === "" || t.exit == null;
const usesExit = (r) => /\bexit\b/.test(r.formula);
const usesBank = (r) => /(2500|600|200|100)\.00/.test(r.formula);
const checksFor = (t, bk) => R.filter((r) => !(OPEN(t) && usesExit(r)) && !(!(bk > 0) && usesBank(r)));

test("the page's filter is the one tested here", () => {
  assert.match(app, /const usesExit = \(r\) => \/\\bexit\\b\/\.test\(r\.formula\);/);
  assert.match(app, /const usesBank = \(r\) => \/\(2500\|600\|200\|100\)\\\.00\/\.test\(r\.formula\);/);
});

test("an open trade is not judged by checks that read its exit (no more 'scratch trade eaten by fees' on every new entry)", () => {
  const open = { exit: "" }, closed = { exit: 101 };
  const names = checksFor(open, 10000).map((r) => r.n);
  assert.ok(!names.includes(20), "#20 scratch trade reads the exit");
  assert.ok(!names.includes(3));
  assert.ok(names.includes(1), "#1 missing stop still applies to an open trade");
  assert.equal(checksFor(closed, 10000).length, 30);
});

test("with no bankroll set, the bankroll checks wait instead of using an invented 10,000", () => {
  const n = checksFor({ exit: 101 }, 0).map((r) => r.n);
  for (const k of [11, 12, 13, 14]) assert.ok(!n.includes(k), "#" + k);
  assert.equal(n.length, 26);
  assert.doesNotMatch(app, /if \(S\.get\("bankroll"\) == null\) S\.set\("bankroll", 10000\);/);
  assert.doesNotMatch(app, /\|\| 10000,/);
  assert.doesNotMatch(app, /bank \|\| 10000/);
});

test("the 6% stop adds up this calendar month, not every trade ever", () => {
  assert.match(app, /String\(x\.date \|\| ""\)\.slice\(0, 7\) === month/);
});

test("the discipline audit reads the ledger's own fields", () => {
  assert.doesNotMatch(app, /\+t\.risk \|\| 100/);
  assert.match(app, /if \(t\.kept === "no"\) \{ brokenCnt\+\+; brokenPnl \+= pnl; \}/);
});

test("the room never trades and is wired as a place", () => {
  assert.match(room, /never places a trade/);
  assert.doesNotMatch(room, /fetch\(|broker\.|order\(/);
  assert.match(html, /data-place\b/);
  assert.ok(html.indexOf("kit/place.js") < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
});
