// Hearth's room (22 Dec 2026): a project's progress is only ever measured (a project marked "in progress" with no steps used to
// claim 40% that nobody had measured), every painted window and rail stands for a real room of the house, and the page is a place
// that keeps every tool.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const w = {}; new Function("window", "globalThis", "module", read("pillars/hearth/progress.js"))(w, w, undefined);
const { progress } = w.HEARTH_PROGRESS;

test("a renovation's progress is measured, never assumed", () => {
  assert.deepEqual(progress({ status: "in-progress" }, null), { pct: 0, measured: false, underway: true });
  assert.equal(progress({ status: "in-progress", tasks: [{ done: true }, { done: false }, { done: false }, { done: false }] }, null).pct, 25);
  assert.equal(progress({ status: "completed" }, null).pct, 100);
  assert.equal(progress({ status: "not-started" }, null).pct, 0);
  assert.equal(progress({ id: 1, status: "in-progress" }, { done: 3, total: 8 }).pct, 38, "the deck counts its stages");
  const app = read("pillars/hearth/app.js");
  assert.doesNotMatch(app, /"in-progress" \? 40/);
  assert.match(app, /underway \? "under way"/);
});

test("every painted window and rail is one of the house's rooms, traced inside the painting", () => {
  const room = read("pillars/hearth/room.js"), app = read("pillars/hearth/app.js");
  const ids = new Set([...app.matchAll(/\["([a-z0-9-]+)", "[^"]+", \d, "/g)].map((m) => m[1]));
  assert.equal(ids.size, 19);
  const places = [...room.matchAll(/\{ room: "([a-z0-9-]+)", q: R\((\d+), (\d+), (\d+), (\d+)\)/g)];
  assert.equal(places.length, 14);
  for (const [, id, x0, y0, x1, y1] of places) {
    assert.ok(ids.has(id), id);
    assert.ok(+x0 < +x1 && +y0 < +y1 && +x1 <= 1080 && +y1 <= 1935, id);
  }
  const order = JSON.parse(/const ORDER = (\[.*?\]);/.exec(room)[1]);
  assert.deepEqual([...order].sort(), places.map((p) => p[1]).sort(), "a swipe walks every room once");
});

test("the page is a place that keeps every tool", () => {
  const html = read("pillars/hearth/index.html"), app = read("pillars/hearth/app.js");
  assert.match(html, /<body data-pillar="hearth" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'), "the room takes the scene before the section drawing looks for one");
  assert.match(read("pillars/hearth/stage.js"), /\(window\.HEARTH_SECTION_MOUNT \|\| PK\.stage\)\(\{/);
  for (const id of ["t-house", "t-phases", "t-inv", "t-upkeep", "h-jobbook", "h-3d-host", "h-section", "h-proj", "h-asset", "h-maint", "export", "import"]) assert.ok((app + html).includes(`id="${id}"`), id);
  assert.match(app, /"hearth\.deck\.stages\.v1"/);
  assert.match(app, /"prometheus\.hearth\.summary"/);
});
