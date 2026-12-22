// Odyssey's room (22 Dec 2026): a trip has to come home after it leaves (a return before the departure was filed as a 0-night trip),
// the window is traced inside the painting, and the page is a place that keeps every tool.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const w = {}; new Function("window", "globalThis", read("pillars/odyssey/trip.js"))(w, w);

test("a trip's dates are checked before it is filed", () => {
  const c = w.TRIP.checkDates;
  assert.equal(c("2027-03-12", "2027-03-14"), "");
  assert.equal(c("2027-03-12", "2027-03-12"), "", "a day trip is a trip");
  assert.equal(c("2027-03-12", "2027-03-10"), "The return is before the departure");
  assert.equal(c("", "2027-03-10"), "Pick the day you leave");
  assert.equal(c("2027-03-12", "soon"), "Pick the day you come back");
  assert.match(read("pillars/odyssey/app.js"), /const bad = TRIP\.checkDates\(f\.start\.value, f\.end\.value\); if \(bad\) return/);
});

test("the room opens on the painted window and keeps every tool, the globe among them", () => {
  const html = read("pillars/odyssey/index.html"), room = read("pillars/odyssey/room.js"), app = read("pillars/odyssey/app.js");
  assert.match(html, /<body data-pillar="odyssey" data-place/);
  assert.ok(html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'), "the room takes the scene before the globe looks for one");
  assert.match(read("pillars/odyssey/stage.js"), /\(window\.ODYSSEY_GLOBE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const id of ["o-form", "o-home", "o-list", "o-routes", "o-atlas", "export", "import"]) assert.ok((app + html).includes(`"${id}"`) || (app + html).includes(`#${id}`), id);
  const glass = /const GLASS = \[(.*?)\];/.exec(room)[1].match(/uv\((-?\d+), (\d+)\)/g).map((s) => s.match(/-?\d+/g).map(Number));
  for (const [x, y] of glass) { assert.ok(x >= -10 && x <= 1080); assert.ok(y > 450 && y < 1120); }
  assert.doesNotMatch(app, /4,632 ft/);
});

test("the globe sizes itself when its section opens (it was 1 x 1 when mounted in a hidden section)", async () => {
  const { readFileSync } = await import("node:fs");
  const room = readFileSync(new URL("../../pillars/odyssey/room.js", import.meta.url), "utf8");
  const kit = readFileSync(new URL("../../kit/place.js", import.meta.url), "utf8");
  assert.match(room, /ODYSSEY_GLOBE_MOUNT = function \(o\) \{ const a = PK\.inset\(/, "the globe has a frame of its own again");
  assert.match(kit, /new ResizeObserver\(\(\) => \{ size\(\); frameOnce\(\); \}\)\.observe\(cv\)/);
});
