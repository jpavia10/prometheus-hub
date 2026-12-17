// Artemis · Sanctuary (V4.2): the records behind "choose a companion, record a care event and revisit its private timeline".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const A = createRequire(import.meta.url)("../../pillars/artemis/companions.js");
const fern = () => A.companion({ id: "a1", name: "Fern", kind: "dog", breed: "Spaniel", born: "2021-04-12", chip: "985112003456789" }).companion;

test("a companion needs a name; born may be a date, a month or a year; a microchip is letters and digits", () => {
  assert.match(A.companion({ name: "" }).error, /name/);
  assert.equal(A.companion({ name: "x", born: "2019" }).companion.born, "2019");
  assert.equal(A.companion({ name: "x", born: "2019-04" }).companion.born, "2019-04");
  assert.equal(A.companion({ name: "x", born: "April 2019" }).companion.born, "");
  assert.match(A.companion({ name: "x", chip: "<script>" }).error, /microchip/);
  assert.equal(A.companion({ name: "x", kind: "dragon" }).companion.kind, "other");
});

test("care needs who, when and what; a weighing needs its weight; only vet, vaccine and medicine carry a due date", () => {
  assert.match(A.care({ date: "2026-12-01", type: "walk" }).error, /who/);
  assert.match(A.care({ companion: "a1", type: "walk" }).error, /date/);
  assert.match(A.care({ companion: "a1", date: "2026-12-01", type: "weight" }).error, /weight/);
  assert.equal(A.care({ companion: "a1", date: "2026-12-01", type: "weight", weight: "18,4" }).care.weight, 18.4);
  assert.equal(A.care({ companion: "a1", date: "2026-12-01", type: "walk", due: "2027-01-01" }).care.due, null);
  assert.match(A.care({ companion: "a1", date: "2026-12-01", type: "vaccine", due: "2026-11-01" }).error, /due before/);
});

test("the timeline: newest first by month, age, weight change, and what is due or overdue", () => {
  const c = fern(), e = (o) => A.care({ companion: "a1", ...o }).care;
  const cs = [
    e({ id: "1", date: "2026-10-03", type: "weight", weight: 17.2 }), e({ id: "2", date: "2026-11-20", type: "vaccine", detail: "Rabies", due: "2027-11-20" }),
    e({ id: "3", date: "2026-12-01", type: "weight", weight: 18.4 }), e({ id: "4", date: "2026-12-05", type: "walk", detail: "River path" }),
    e({ id: "5", date: "2026-06-01", type: "medicine", detail: "Worming", due: "2026-09-01" }), e({ id: "x", companion: "a2", date: "2026-12-06", type: "walk" }),
  ];
  const T = A.timeline(c, cs, "2026-12-17");
  assert.deepEqual(T.months.map((m) => [m.key, m.events.map((x) => x.id)]), [["2026-12", ["4", "3"]], ["2026-11", ["2"]], ["2026-10", ["1"]], ["2026-06", ["5"]]]);
  assert.equal(T.age, "5 years");
  assert.deepEqual(T.weight, { now: 18.4, on: "2026-12-01", change: 1.2, since: "2026-10-03" });
  assert.deepEqual(T.due.map((d) => [d.type, d.due]), [["vaccine", "2027-11-20"]]);
  assert.deepEqual(T.overdue.map((d) => [d.type, d.due]), [["medicine", "2026-09-01"]]);
  // giving the medicine again clears what was overdue
  const T2 = A.timeline(c, cs.concat(e({ id: "6", date: "2026-12-10", type: "medicine", detail: "Worming" })), "2026-12-17");
  assert.deepEqual(T2.overdue, []);
  assert.equal(A.ageOf("2026", "2026-12-17"), "about 5 months");
});

test("private: the manifest declares no search and no events", () => {
  const m = JSON.parse(fs.readFileSync("pillars/artemis/pillar.json", "utf8"));
  assert.deepEqual([m.search, m.events, m.publishes], [[], [], []]);
});

test("import adds by id, never replaces, and refuses care for a companion the file doesn't have", () => {
  const c = fern(), e = A.care({ id: "e1", companion: "a1", date: "2026-12-01", type: "walk" }).care, env = A.envelope([c], [e]);
  assert.deepEqual(A.plan({ companions: [], care: [] }, env).care.map((x) => x.id), ["e1"]);
  assert.deepEqual(A.plan({ companions: [c], care: [e] }, env), { companions: [], care: [] });
  assert.match(A.plan({ companions: [], care: [] }, { ...env, companions: [] }).error, /doesn't have/);
  assert.match(A.plan({ companions: [], care: [] }, { schema: "x" }).error, /isn't/);
});
