// Demeter's almanac (21 Dec 2026): the frost arithmetic, the planting windows built on it, fifty-two whole plants, twelve months of work.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const A = createRequire(import.meta.url)("../../pillars/demeter/almanac.js"), art = fs.readFileSync(new URL("../../pillars/demeter/botany.js", import.meta.url), "utf8"), shelf = fs.readFileSync(new URL("../../pillars/demeter/shelf.js", import.meta.url), "utf8");
const w = {}; new Function("window", fs.readFileSync(new URL("../../pillars/aether/climate-data.js", import.meta.url), "utf8"))(w);

test("the freezing nights are NOAA's, as Aether holds them", () => {
  assert.deepEqual([...A.NIGHTS], w.AETHER_NORMALS.months.map((m) => m.days_min_le_32)); assert.equal(A.STATION.id, w.AETHER_NORMALS.station.id); assert.equal(A.STATION.feet, w.AETHER_NORMALS.station.elev_ft); assert.equal(A.STATION.miles, w.AETHER_NORMALS.station.dist_mi);
});
test("frost dates come out of those nights: half the years, one year in ten", () => {
  const F = A.frost(2027, { ground: "slope" }); assert.deepEqual([F.usual, F.safe, F.early, F.first], ["2027-04-27", "2027-05-21", "2027-10-11", "2027-11-05"]);
  assert.ok(Math.abs(A.expected(2027, "04-30", true) - 0.3) < 1e-9); assert.ok(Math.abs(A.expected(2027, "10-31", false) - 0.3) < 1e-9); assert.ok(Math.abs(A.expected(2027, "04-15", true) - (1.7 + 0.3)) < 1e-9);
  assert.ok(A.chance(2027, "04-27", true) <= 0.5 && A.chance(2027, "04-26", true) > 0.5); assert.ok(A.chance(2027, "05-21", true) <= 0.1 && A.chance(2027, "05-20", true) > 0.1);
  const L = A.frost(2027); assert.equal(A.gap(F.usual, L.usual), 14); assert.equal(A.gap(L.first, F.first), 14); assert.equal(L.season, F.season - 28);
  const O = A.frost(2027, { last: "05-20", first: "10-05" }); assert.equal(O.usual, "2027-05-20"); assert.equal(A.gap(O.usual, O.safe), 24); assert.equal(O.first, "2027-10-05"); assert.equal(O.yours, true); assert.equal(A.frost(2028, {}).usual.slice(0, 4), "2028");
});
test("fifty-two whole plants, each drawn, with sensible figures", () => {
  assert.equal(A.PLANTS.length, 52); assert.equal(new Set(A.PLANTS.map((p) => p.id)).size, 52); const n = (k) => A.PLANTS.filter((p) => p.kind === k).length; assert.ok(n("veg") >= 20 && n("herb") >= 10 && n("flower") >= 12 && n("fruit") >= 4);
  for (const p of A.PLANTS) { assert.ok(art.includes(`\n    ${p.art}(K)`), p.id + " has no drawing"); assert.ok(["h", "f", "t"].includes(p.hard) && ["full", "part"].includes(p.sun) && ["light", "steady", "deep"].includes(p.water), p.id); assert.ok(p.apart > 0 && p.apart <= 180 && p.deep >= 0 && p.deep <= 6 && p.days[0] <= p.days[1] && p.days[0] >= 20, p.id); assert.ok(p.how.length > 60 && Object.keys(p.win).length, p.id); for (const [a, b] of Object.values(p.win)) assert.ok(a <= b && a >= -14 && b <= 10, p.id); }
  for (const id of ["onions", "garlic", "chives", "tulips", "daffodils", "grapes", "milkweed", "rhubarb"]) assert.match(A.byId(id).note, /poison/, id + " should say it is poisonous");
});
test("windows count from the right frost, and nothing tender goes out before it is safe or too late to ripen", () => {
  for (const o of [{}, { ground: "slope" }, { last: "05-20", first: "10-05" }]) { const F = A.frost(2027, o); for (const p of A.PLANTS) for (const x of A.windows(p, F)) { assert.ok(x.from <= x.to, p.id); if (p.hard === "t" && x.do === "set") assert.ok(x.from >= F.safe, `${p.id} set out ${x.from} before ${F.safe}`); if (p.hard === "t" && x.do === "sow") assert.ok(A.gap(x.from, F.safe) <= 7, p.id); } }
  const F = A.frost(2027), t = A.windows(A.byId("tomatoes"), F); assert.deepEqual(t.map((x) => [x.do, x.from]), [["in", "2027-04-09"], ["set", "2027-06-11"]]); const c = A.windows(A.byId("corn"), F).find((x) => x.do === "sow"); assert.ok(A.gap(c.to, F.early) >= 65 + 7); assert.equal(A.windows(A.byId("garlic"), F)[0].from, A.add(F.first, -14));
});
test("every day of a year has something to plant or something coming, and a job", () => {
  for (let i = 0; i < 365; i += 3) { const d = A.add("2027-01-01", i); assert.ok(A.coming(d).length > 20, d); assert.ok(A.job(d, {}), d); for (const x of A.plantable(d)) for (const n of x.now) assert.ok(n.from <= d && n.to >= d); }
  assert.ok(A.plantable("2026-12-21").some((x) => x.p.id === "poppy")); assert.ok(A.plantable("2027-06-10").length > 15); assert.equal(A.look(A.byId("tomatoes"), "2026-12-21").next.from, "2027-04-09");
});
test("twelve months of work, each job with its steps and drawing, and the plants it names exist", () => {
  assert.equal(A.JOBS.length, 12); const ids = A.JOBS.flat().map((j) => j.id); assert.equal(new Set(ids).size, ids.length); for (const m of A.JOBS) assert.ok(m.length >= 5); for (const j of A.JOBS.flat()) { assert.ok(j.title && j.why && j.how.length >= 2, j.id); assert.ok(art.includes(`\n    j_${j.art}(K)`), j.id); }
  const map = eval("(" + /const WITH = (\{.*?\});/s.exec(shelf)[1] + ")"); for (const [j, l] of Object.entries(map)) { assert.ok(ids.includes(j), j); for (const p of l) assert.ok(A.byId(p), p); }
  const all = Object.fromEntries(A.JOBS[11].map((j) => ["2026-12:" + j.id, "2026-12-02"])); assert.equal(A.job("2026-12-21", all), null); assert.notEqual(A.job("2026-12-02", {}).id, A.job("2026-12-21", {}).id);
});
