// Apollo's room (22 Dec 2026): the page is a place that keeps every tool, the arches are traced inside the painting, and the rings
// picture lives with the tools.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("the temple opens on its painted arches and keeps every tool", () => {
  const html = read("pillars/apollo/index.html"), app = read("pillars/apollo/app.js"), room = read("pillars/apollo/room.js");
  assert.match(html, /<body data-pillar="apollo" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.match(read("pillars/apollo/stage.js"), /\(window\.APOLLO_RINGS_MOUNT \|\| PK\.stage\)\(\{/);
  for (const id of ["t-today", "t-trend", "t-data", "t-hist", "a-form", "aq-copy", "aq-water", "aq-steps", "a-hc-form", "a-goals", "a-rows"]) assert.ok(app.includes(`id="${id}"`), id);
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  const arches = [...room.matchAll(/x0: (\d+), x1: (\d+) \}/g)].map((m) => [+m[1], +m[2]]);
  assert.equal(arches.length, 3);
  for (const [a, b] of arches) assert.ok(a > 100 && b < 960 && a < b);
  assert.match(read("kit/place.js"), /PK\.inset = function \(frame, o\)/);
});
