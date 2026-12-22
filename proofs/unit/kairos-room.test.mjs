// Kairos's room (22 Dec 2026): the page is a place that keeps every tool; a focus block counts for the day it ended; Done works on an
// event of his that never reached the shared list.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("the clock opens as the year and keeps every tool", () => {
  const html = read("pillars/kairos/index.html"), room = read("pillars/kairos/room.js"), app = read("pillars/kairos/app.js");
  assert.match(html, /<body data-pillar="kairos" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.match(read("pillars/kairos/stage.js"), /\(window\.KAIROS_STAGE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const c of ["k-nl-form", "k-draft", "k-focus-panel", "k-method", "k-start-method", "f-stop", "k-risk-out", "k-week", "k-all", "k-form", "t-now", "t-risk", "t-week", "t-due", "t-add"]) assert.ok(app.includes(c), c);
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  assert.doesNotMatch(room, /S\.set\(|S\.add\(|localStorage|PB\.deadlines/);
});

test("a focus block counts for the day it ended, not the day the page was next opened", () => {
  const src = read("pillars/kairos/app.js").split("/* DAYBOOK_CONTRACT_START */")[1].split("/* DAYBOOK_CONTRACT_END */")[0];
  const C = vm.runInNewContext(src + "\n;({ focusDay })");
  assert.equal(C.focusDay(new Date(2026, 11, 21, 23, 50).getTime()), "2026-12-21");
  assert.equal(C.focusDay(new Date(2026, 11, 22, 0, 10).getTime()), "2026-12-22");
  assert.equal(C.focusDay(NaN), "");
  assert.match(read("pillars/kairos/app.js"), /date: focusDay\(ended\) \|\| day\(\)/);
});

test("Done on an event that never reached the shared list publishes it as done", () => {
  const app = read("pillars/kairos/app.js"), body = app.slice(app.indexOf("function markDone"), app.indexOf("let selectedDay"));
  const calls = []; const PB = { deadlines: { publish: (r) => calls.push(["publish", r]), setDone: (id, d) => calls.push(["setDone", id, d]) } };
  const markDone = vm.runInNewContext(`(function(){ const window = { PB }; ${body.replace("function markDone", "return function markDone")} })()`, { PB });
  markDone({ localOnly: true, source: "kairos", id: "e1", ref: "e1", date: "2026-12-30", time: "" });
  assert.equal(calls[0][0], "publish"); assert.equal(calls[0][1].done, true); assert.equal(calls[0][1].ref, "e1"); assert.equal(calls[0][1].title, "Calendar event");
  markDone({ source: "garage", id: "d9" });
  assert.deepEqual(calls[1], ["setDone", "d9", true]);
});

test("a second tap on a deadline opens it and never marks it done", async () => {
  const { readFileSync } = await import("node:fs");
  const room = readFileSync(new URL("../../pillars/kairos/room.js", import.meta.url), "utf8");
  assert.doesNotMatch(room, /selRow\.id === h\.row\.id\) return go\(h\.row\)/);
});
