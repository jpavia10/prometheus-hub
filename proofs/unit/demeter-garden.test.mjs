// Demeter · Garden (V4.2): the ledger behind "open a bed, record a planting and view its dated care history".
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const G = createRequire(import.meta.url)("../../pillars/demeter/garden.js");
const herb = () => G.bed({ id: "b1", name: "Herb bed", place: "Kitchen door", light: "full" }).bed;

test("a bed needs a name; a planting needs its bed, plant and date and can't end before it began", () => {
  assert.match(G.bed({ name: "" }).error, /name/);
  assert.equal(G.bed({ name: "x", light: "moonlight" }).bed.light, "");
  assert.match(G.planting({ plant: "Basil", date: "2026-05-01" }).error, /bed/);
  assert.match(G.planting({ bed: "b1", date: "2026-05-01" }).error, /planted/);
  assert.match(G.planting({ bed: "b1", plant: "Basil" }).error, /date/);
  assert.match(G.planting({ bed: "b1", plant: "Basil", date: "2026-05-01", ended: "2026-04-01" }).error, /end before/);
  assert.match(G.care({ bed: "b1", date: "2026-05-01" }).error, /what was done/);
});

test("a bed's history is in date order and adds up: growing, last watered and fed, ready dates", () => {
  const b = herb();
  const basil = G.planting({ id: "p1", bed: "b1", plant: "Basil", variety: "Genovese", date: "2026-05-01", method: "seedling", count: 6, days: 60 }).planting;
  const chives = G.planting({ id: "p2", bed: "b1", plant: "Chives", date: "2026-04-10", method: "division" }).planting;
  const elsewhere = G.planting({ id: "p3", bed: "b2", plant: "Tomato", date: "2026-05-01" }).planting;
  const later = G.planting({ id: "p4", bed: "b1", plant: "Parsley", date: "2026-08-01", days: 70 }).planting;
  const cs = [G.care({ id: "c1", bed: "b1", date: "2026-05-02", type: "water" }).care, G.care({ id: "c2", bed: "b1", planting: "p1", date: "2026-05-20", type: "feed", amount: "1 can" }).care,
    G.care({ id: "c3", bed: "b1", date: "2026-06-01", type: "water" }).care, G.care({ id: "c4", bed: "b2", date: "2026-06-02", type: "water" }).care];
  const H = G.history(b, [basil, chives, elsewhere, later], cs, "2026-06-05");
  assert.deepEqual(H.entries.map((e) => (e.kind === "care" ? e.care.id : e.planting.id + ":" + e.kind)), ["p4:planted", "c3", "c2", "c1", "p1:planted", "p2:planted"]);
  assert.deepEqual(H.growing.map((p) => p.plant), ["Chives", "Basil"]);          // parsley is not in the ground yet
  assert.equal(H.lastWater.id, "c3");
  assert.equal(H.sinceWater, 4);
  assert.equal(H.lastFeed.id, "c2");
  assert.equal(H.entries.find((e) => e.care && e.care.id === "c2").planting.plant, "Basil");
  assert.deepEqual([H.next.planting.plant, H.next.ready, H.next.inDays], ["Basil", "2026-06-30", 25]);
});

test("a harvested planting leaves the growing list and its end joins the history", () => {
  const b = herb(), p = G.planting({ id: "p1", bed: "b1", plant: "Radish", date: "2026-05-01", days: 28 }).planting;
  const done = G.end(p, "2026-06-01", "harvested");
  const H = G.history(b, [done], [], "2026-06-05");
  assert.deepEqual(H.growing, []);
  assert.deepEqual(H.entries.map((e) => e.kind), ["ended", "planted"]);
  assert.equal(done.outcome, "harvested");
  assert.equal(G.end(p, "2026-06-01", "anything").outcome, "cleared");
});

test("import adds by id, never replaces, and refuses entries for a bed the file doesn't have", () => {
  const b = herb(), p = G.planting({ id: "p1", bed: "b1", plant: "Basil", date: "2026-05-01" }).planting, c = G.care({ id: "c1", bed: "b1", date: "2026-05-02", type: "water" }).care;
  const env = G.envelope([b], [p], [c]);
  assert.deepEqual(G.plan({ beds: [], plantings: [], care: [] }, env).care.map((x) => x.id), ["c1"]);
  assert.deepEqual(G.plan({ beds: [b], plantings: [p], care: [c] }, env), { beds: [], plantings: [], care: [] });
  assert.match(G.plan({ beds: [], plantings: [], care: [] }, { ...env, beds: [] }).error, /doesn't have/);
  assert.match(G.plan({ beds: [], plantings: [], care: [] }, { schema: "x" }).error, /isn't/);
});
