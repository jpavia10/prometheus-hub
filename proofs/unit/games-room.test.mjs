// Ludus's room (22 Dec 2026): the page is a place that keeps every tool, and the cabinet screens are traced inside the painting.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("the arcade opens on its painted cabinets and keeps every tool", () => {
  const html = read("pillars/games/index.html"), room = read("pillars/games/room.js"), app = read("pillars/games/app.js");
  assert.match(html, /<body data-pillar="games" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.match(read("pillars/games/stage.js"), /\(window\.LUDUS_STAGE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const c of ["g-grid", "g-backlog", "g-add", "g-coop", "g-takes", "g-count"]) assert.ok(app.includes(c), c);
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  const pts = [...room.matchAll(/uv\((\d+), (\d+)\)/g)].map((m) => [+m[1], +m[2]]);
  assert.ok(pts.length >= 20);
  for (const [x, y] of pts) assert.ok(x <= 1080 && y > 480 && y < 780, `${x},${y}`);
});
