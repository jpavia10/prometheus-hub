// Garage's room (22 Dec 2026): the page is a place that keeps every tool, the vehicles are traced inside the painting, and the
// painting only switches which vehicle the page shows.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("the garage opens on its painted bay and keeps every tool", () => {
  const html = read("pillars/garage/index.html"), room = read("pillars/garage/room.js"), app = read("pillars/garage/app.js");
  assert.match(html, /<body data-pillar="garage" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.match(read("pillars/garage/stage.js"), /\(window\.GARAGE_STAGE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const c of ["g-3d", "g-odo", "g-trip", "g-recalls", "g-services", "g-log", "g-fuel", "g-paper-form", "g-dossier-btn", "g-vehicles"]) assert.ok(app.includes(`id="${c}"`), c);
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  for (const sel of ["#g-services", "#g-log", "#g-odo", "#g-trip", "#g-fuel", "#g-paper-form", "#g-recalls", ".showroom"]) assert.ok(room.includes(`"${sel}"`), sel);
  const pts = [...room.matchAll(/\[(\d+), (\d+)\]/g)].map((m) => [+m[1], +m[2]]);
  assert.ok(pts.length >= 20);
  for (const [x, y] of pts) assert.ok(x <= 1080 && y > 420 && y < 1000, `${x},${y}`);
  assert.doesNotMatch(room, /S\.set\(|S\.add\(|localStorage/);
});

test("a one-time service is done once logged and never falls due again", async () => {
  const vm = await import("node:vm"), ctx = {}; ctx.globalThis = ctx; vm.runInNewContext(read("pillars/garage/calc.js"), ctx);
  const G = ctx.GARAGE, now = { date: "2026-12-22", odometer: 6200 }, last = { date: "2026-12-22", odometer: 6200 };
  assert.equal(G.dueStatus({ name: "Break-in (initial) service", miles: 600, months: 1 }, last, now).state, "done");
  assert.equal(G.dueStatus({ name: "Engine oil - change", miles: 4000, months: 6 }, last, now).state, "ok");
  assert.equal(G.dueStatus({ name: "Break-in (initial) service", miles: 600, months: 1 }, null, now).state, "unknown");
});
