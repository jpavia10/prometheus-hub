// Hermes's room (22 Dec 2026): the page is a place that keeps every tool, and a bill is measured against that sender's other bills.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("the post room opens on its painted wall and keeps every tool", () => {
  const html = read("pillars/hermes/index.html"), room = read("pillars/hermes/room.js"), app = read("pillars/hermes/app.js");
  assert.match(html, /<body data-pillar="hermes" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.match(read("pillars/hermes/stage.js"), /\(window\.HERMES_STAGE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const c of ["t-board", "t-add", "t-search", "t-lures", "t-sylade", "m-form", "hc-form", "hc-bench", "m-dispatch", "l-done", "hermes-lanes", "hermes-lures"]) assert.ok(app.includes(c), c);
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  assert.doesNotMatch(room, /S\.set\(|S\.add\(|S\.update\(|localStorage|PB\./);
});

test("a bill is measured against the sender's other bills, so a 20% rise is flagged", () => {
  const app = read("pillars/hermes/app.js"), a = app.indexOf("  function billBaseline"), b = app.indexOf("  function itemEl");
  const { billBaseline, jumpOf } = new Function(app.slice(a, b) + "\nreturn { billBaseline, jumpOf };")();
  const old = { id: "a", kind: "pay", from: "PG&E", amount: 100 }, now = { id: "b", kind: "pay", from: "pg&e ", amount: 120 };
  assert.equal(billBaseline(now, [old, now]), 100);
  assert.deepEqual(jumpOf(now, [old, now]), { avg: 100, pct: 20 });       // the old average of both, 110, missed it
  assert.equal(jumpOf(old, [old, now]), null);                               // the earlier, lower bill is no jump
  assert.equal(jumpOf({ id: "c", kind: "pay", from: "Chase", amount: 500 }, [old, now]), null);   // nothing to compare with
  assert.equal(jumpOf({ id: "d", kind: "reply", from: "PG&E", amount: 500 }, [old, now]), null);
});

test("a box is always on the wall, and one tap never pays a bill", async () => {
  const { readFileSync } = await import("node:fs");
  const room = readFileSync(new URL("../../pillars/hermes/room.js", import.meta.url), "utf8");
  assert.match(room, /r = 1 \+ \(\(k >>> 8\) % 9\)/);            // a signed shift gave negative rows, a box drawn above the wall
  assert.doesNotMatch(room, /if \(sel === h\.item\.id\) return step\(h\.item\)\.go\(\)/);   // a new item is preselected, so a tap paid it
  // every row a hash can give lands on the wall
  for (let k of [0, 1, 0x80000000, 0xffffffff, 0xdeadbeef]) { const r = 1 + ((k >>> 8) % 9); assert.ok(r >= 1 && r <= 9); }
});

test("a fresh device still has real things on the shelves: the dated scam advisories Hermes ships", async () => {
  const { readFileSync } = await import("node:fs");
  const room = readFileSync(new URL("../../pillars/hermes/room.js", import.meta.url), "utf8");
  assert.match(room, /id: "lures", title: "Scams going round"/);
  assert.match(room, /String\(b\.published \|\| ""\)\.localeCompare/);
});

test("ready-made Gmail lanes use valid unread operator and grouped age filter, and reopened paid bills never double-post to PB.money", () => {
  const lanes = read("pillars/hermes/lanes.js"), app = read("pillars/hermes/app.js");
  assert.doesNotMatch(lanes, /-label:read/);
  assert.match(lanes, /is:unread/);
  assert.match(lanes, /\(label:promotions OR category:promotions\) older_than:90d/);
  assert.match(app, /if \(paid && !cur\.paidLogged && window\.PB && m\.amount\)/);
  assert.match(app, /m\.kind === "pay" && m\.amount > 0 && !m\.paidLogged/);
});
