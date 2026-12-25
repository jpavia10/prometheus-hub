// Quartermaster (22 Dec 2026): a run that happened closes its stops and comes off the calendar; the supply office room.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../../pillars/quartermaster/app.js", import.meta.url), "utf8");
const room = readFileSync(new URL("../../pillars/quartermaster/room.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../pillars/quartermaster/index.html", import.meta.url), "utf8");

test("Ran it closes the corridor's open stops, marks the run and takes it off the calendar, with an undo", () => {
  const src = app.match(/function ranIt\(id, quiet\) \{[\s\S]*?\n  \}\n/)[0];
  const rows = { runs: [{ id: "r1", corridor: "bakersfield", date: "2026-12-20" }], stops: [
    { id: "a", corridor: "bakersfield", done: false }, { id: "b", corridor: "bakersfield", done: false }, { id: "c", corridor: "valencia", done: false }, { id: "d", corridor: "bakersfield", done: true },
  ] };
  const S = { list: (k) => rows[k].map((x) => ({ ...x })), update: (k, id, p) => { rows[k] = rows[k].map((x) => (x.id === id ? { ...x, ...p } : x)); } };
  const dl = [{ id: "D1", source: "quartermaster", ref: "r1", done: false }];
  const PB = { deadlines: { list: () => dl, setDone: (id, v) => { dl.find((d) => d.id === id).done = v; } } };
  let undo = null;
  const ranIt = new Function("S", "window", "PB", "paint", "notify", "toast", src + "; return ranIt;")(S, { PB }, PB, () => {}, () => {}, (m, ms, u) => { undo = u; });
  ranIt("r1");
  assert.deepEqual(rows.stops.filter((x) => x.done).map((x) => x.id).sort(), ["a", "b", "d"]);
  assert.equal(rows.stops.find((x) => x.id === "a").doneAt, "2026-12-20");
  assert.equal(rows.runs[0].ranAt, "2026-12-20");
  assert.equal(rows.runs[0].closed, 2);
  assert.equal(dl[0].done, true);
  undo();
  assert.deepEqual(rows.stops.filter((x) => x.done).map((x) => x.id), ["d"]);
  assert.equal(rows.runs[0].ranAt, null);
  assert.equal(dl[0].done, false);
});

test("a run whose day has come offers Ran it", () => {
  assert.match(app, /!r\.ranAt && r\.date <= today \? `<button class="btn small" type="button" data-rran=/);
});

test("the room reads the page's own queue and is wired as a place", () => {
  assert.match(room, /Q\.stops\(\)/);
  assert.match(room, /Q\.ranIt\(r\.id, true\)/);
  assert.match(html, /data-place\b/);
  assert.ok(html.indexOf("kit/place.js") < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
});

test("when shipping is cheaper the gold button says so instead of planning a drive", async () => {
  const { readFileSync } = await import("node:fs");
  const room = readFileSync(new URL("../../pillars/quartermaster/room.js", import.meta.url), "utf8");
  assert.match(room, /action: ship \? "Compare shipping" : "Plan the run"/);
});

test("a fresh device shows the routes: named on the map and a shelf of them", async () => {
  const { readFileSync } = await import("node:fs");
  const room = readFileSync(new URL("../../pillars/quartermaster/room.js", import.meta.url), "utf8");
  assert.match(room, /id: "corridors", title: "The routes"/);
  assert.match(room, /an empty corridor still names where it goes/);
});
