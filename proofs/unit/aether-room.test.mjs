// Aether's room (22 Dec 2026): the page is a place that keeps every tool, and no pass reads as checked until someone checks it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

/* the corridor code from app.js, run against a store holding whatever we give it */
function corridors(stored) {
  const app = read("pillars/aether/app.js"), a = app.indexOf("  const DEFAULT_CORRIDORS"), b = app.indexOf("  /* AET-GEM-04 feed table");
  const box = { stored, day: () => "2026-12-22" };
  vm.runInNewContext(`const S = { get: (k, d) => (k === "alerts" ? stored : d), set: (k, v) => { stored = v; out.saved = v; } }; const day = box.day; const out = box; ${app.slice(a, b)}; out.getAlerts = getAlerts; out.logged = logged;`, { box, stored });
  return box;
}

test("the aether page opens on its painted station and keeps every tool", () => {
  const html = read("pillars/aether/index.html"), room = read("pillars/aether/room.js"), app = read("pillars/aether/app.js");
  assert.match(html, /<body data-pillar="aether" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.ok(html.indexOf('id="ae-world-status"') > html.indexOf("data-place-shelves") && html.indexOf('id="ae-world-status"') < html.indexOf('id="app"'));
  assert.match(read("pillars/aether/stage.js"), /\(window\.AETHER_STAGE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const c of ["ae-cfg", "ae-curve", "ae-loads", "ae-holdover", "ae-fetch", "ae-sched", "ae-alerts", "ae-ice-inputs", "ae-feeds", "ae-alert-form", "ae-outage-form", "ae-outages"]) assert.ok(app.includes(c), c);
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  assert.doesNotMatch(room, /S\.set\(|S\.add\(|localStorage|fetch\(/);
});

test("a corridor starts not logged, with no made-up wind, air or date", () => {
  const C = corridors(null), list = C.getAlerts();
  assert.equal(list.length, 3);
  for (const a of list) { assert.equal(a.status, "unlogged"); assert.equal(a.aqi, null); assert.equal(a.windMph, null); assert.equal(a.updated, null); assert.equal(C.logged(a), false); }
});

test("the old made-up readings are put back to not logged, and his own logs are kept", () => {
  const mine = { id: "tejon", corridor: "I-5 Tejon / Grapevine (4,144 ft)", status: "closed", aqi: 34, windMph: 40, note: "Snow at the summit", updated: "2026-12-20" };
  const seeded = { id: "pmc", corridor: "Mil Potrero Hwy · Pine Mountain Club (5,550 ft)", status: "advisory", aqi: 28, windMph: 18, note: "Gusts above 5,000 ft · shaded ice patches after storms", updated: "2026-12-01" };
  const C = corridors([mine, seeded]), list = C.getAlerts();
  assert.deepEqual(list[0], mine);
  assert.equal(list[1].status, "unlogged"); assert.equal(list[1].windMph, null); assert.equal(list[1].updated, null);
  assert.ok(C.saved, "the fix is saved so Bastion reads it too");
});
