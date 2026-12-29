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

test("addMonths clamps month-end dates without overflow and fuelStats returns null MPG on zero-mile span", async () => {
  const vm = await import("node:vm"), ctx = {}; ctx.globalThis = ctx; vm.runInNewContext(read("pillars/garage/calc.js"), ctx);
  const G = ctx.GARAGE;
  assert.equal(G.addMonths("2026-08-31", 6), "2027-02-28");
  assert.equal(G.addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(G.addMonths("2027-08-31", 6), "2028-02-29");
  assert.equal(G.addMonths("2026-12-15", 6), "2027-06-15");
  const zero = G.fuelStats([{ date: "2026-12-01", odometer: 5000, gallons: 10, cost: 45 }, { date: "2026-12-02", odometer: 5000, gallons: 5, cost: 22.5 }]);
  assert.equal(zero.mpg, null);
  assert.equal(zero.costPerMile, null);
});

test("California fee rows marked 'both' group and label under 'Both vehicles', not MT-07", async () => {
  const vm = await import("node:vm");
  let captured = null;
  const ctx = {
    window: { PK: { refPanel: () => ({}), ref: (_p, opts) => { captured = opts; } } },
    document: { readyState: "complete", querySelector: () => ({}) },
  };
  ctx.globalThis = ctx;
  vm.runInNewContext(read("pillars/garage/fees.js"), ctx);
  assert.ok(captured && Array.isArray(captured.rows) && captured.rows.length === 15);
  const bothRows = captured.rows.filter((r) => r.vehicle === "both");
  assert.equal(bothRows.length, 6);
  for (const r of bothRows) {
    assert.equal(captured.group(r), "Both vehicles");
    assert.equal(captured.meta(r)[0], "Both vehicles");
  }
  const kiaRow = captured.rows.find((r) => /Kia/.test(r.vehicle));
  const mtRow = captured.rows.find((r) => /MT-07/.test(r.vehicle));
  assert.equal(captured.group(kiaRow), "Sorento Hybrid");
  assert.equal(captured.group(mtRow), "MT-07");
});
