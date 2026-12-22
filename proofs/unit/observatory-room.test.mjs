// Observatory's room (22 Dec 2026): the page is a place that keeps every tool, and a headline can be noted in one tap.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("the observatory opens on its painted dome and keeps every tool", () => {
  const html = read("pillars/observatory/index.html"), room = read("pillars/observatory/room.js"), app = read("pillars/observatory/app.js");
  assert.match(html, /<body data-pillar="observatory" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.match(read("pillars/observatory/stage.js"), /\(window\.OBSERVATORY_STAGE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const c of ["o-chart", "o-subjects", "o-add", "o-scan", "o-filter", "o-signals", "o-note", "o-notes", "ob-brier-v2"]) assert.ok(app.includes(c), c);
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  assert.doesNotMatch(room, /S\.set\(|S\.add\(|localStorage|fetch\(/);
  for (const [x, y] of [...room.matchAll(/uv\((\d+), (\d+)\)/g)].map((m) => [+m[1], +m[2]])) assert.ok(x <= 1080 && y >= 380 && y <= 1060, `${x},${y}`);
});

test("a headline can be noted from the live sky, as an opinion until you say otherwise", () => {
  const app = read("pillars/observatory/app.js");
  assert.match(app, /"Note it"\)\)\);/);
  assert.match(app, /function noteFrom\(x\)/);
  assert.match(app, /f\.kind\.value = "opinion"; f\.text\.value = String\(x\.title/);
  assert.match(app, /API_OBJ\.noteFrom = noteFrom/);
  // filling the form keeps nothing: only Keep it does
  const body = app.slice(app.indexOf("function noteFrom"), app.indexOf("API_OBJ.noteFrom"));
  assert.doesNotMatch(body, /S\.add|S\.set/);
});
