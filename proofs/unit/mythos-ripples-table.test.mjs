/* Mythos R21: R19's ripples on the table. The world sheet writes a standing's deeds one to a line ("taking from the
   Shrine: -2", with what the story says after a dash), and reads them back the same way, so redefining a standing keeps
   every deed and its words. The table labels every beat kind the engine tells. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const TABLE = readFileSync(new URL("../../pillars/mythos/table.js", import.meta.url), "utf8");
const T0 = "2026-12-15T11:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function shore() {
  tick = 0;
  let w = M.createWorld({ id: "w-shore", name: "Reedshore", seed: 7, now: T0, characters: [{ id: "c-oda", name: "Oda" }] }).world;
  for (const c of [
    { op: "addPlace", item: { id: "p-mill", name: "Old Mill" } },
    { op: "addPlace", item: { id: "p-ford", name: "Grey Ford", links: ["Old Mill"] } },
    { op: "addItem", item: { id: "it-key", name: "Mill Key", holder: "Old Mill", qty: 1 } },
    { op: "addKnowledge", item: { id: "kn-weir", name: "The Weir Song" } },
    { op: "addEvent", item: { id: "ev-miller", title: "The Miller asks", chance: 100, when: "at Grey Ford", once: true,
      choices: [{ label: "Answer kindly", then: "learn The Weir Song" }, { label: "Turn away", then: "fact: The miller was turned away" }] } },
  ]) { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; }
  return w;
}

test("deed lines read and write the same deeds, words included", () => {
  const text = "taking from Old Mill: -2\n\nchoosing Turn away: −3 — Word travels along the river.\nOld Mill remembers: sang: +1";
  const r = M.readDeedLines(text);
  assert.deepEqual(r, { deeds: [
    { on: "taking from Old Mill", by: -2 },
    { on: "choosing Turn away", by: -3, text: "Word travels along the river." },
    { on: "Old Mill remembers: sang", by: 1 },
  ] });
  assert.equal(M.deedLines(r.deeds), "taking from Old Mill: -2\nchoosing Turn away: -3 — Word travels along the river.\nOld Mill remembers: sang: +1");
  assert.deepEqual(M.readDeedLines(M.deedLines(r.deeds)), r, "a standing opened in the sheet and saved unchanged keeps its deeds");
  assert.deepEqual(M.readDeedLines(""), { deeds: [] }, "no lines, no deeds");
  assert.deepEqual(M.deedLines(undefined), "");
  assert.match(M.readDeedLines("taking from Old Mill").error, /Write a deed as/);
});

test("a standing defined from the sheet's lines plays, and redefining it keeps the deeds' words", () => {
  let w = shore();
  const lines = "taking from Old Mill: -2\nchoosing Turn away: -1 — The miller tells the ford.";
  let r = M.define(w, w.rev, { op: "addStanding", item: { who: "Old Mill", label: "", value: "", min: "-3", max: "3", deeds: M.readDeedLines(lines).deeds } }, { now: now() });
  assert.ok(r.ok, r.error);
  w = r.world;
  const sd = w.standings[0];
  assert.equal(M.deedLines(sd.deeds), lines);
  r = M.define(w, w.rev, { op: "updateStanding", id: sd.id, item: { label: "", value: "1", min: "-3", max: "3", deeds: M.readDeedLines(M.deedLines(sd.deeds)).deeds } }, { now: now() });
  assert.ok(r.ok, r.error);
  w = r.world;
  assert.deepEqual(w.standings[0].deeds, sd.deeds);
  assert.equal(w.standings[0].value, 1);
  r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Old Mill"), { now: now() });
  w = r.world;
  const p = M.step(w, "get the Mill Key");
  assert.ok(p.ok, (p.errors || []).join());
  const beat = p.story.find((b) => b.kind === "standing");
  assert.ok(beat && /^Old Mill standing −2: /.test(beat.text), "the beat the table reads as a fall names the cause");
  assert.ok(p.changes.some((c) => c.field === "stand." + sd.id && c.from === 1 && c.to === -1));
});

test("the table names every beat kind the engine tells, and shows learning and time as words", () => {
  const map = /const BEAT = \{([\s\S]*?)\};/.exec(TABLE);
  assert.ok(map, "the beat labels are where the table keeps them");
  for (const kind of M.BEATS) assert.match(map[1], new RegExp(`\\b${kind}: "`), `a label for ${kind} beats`);
  assert.match(TABLE, /\/\^known\\\.\/\.test\(path\)\) return v \? "known" : "not yet"/);
  assert.match(TABLE, /\/\^time\\\.\/\.test\(path\)\)/);
});

test("a world without ripples offers none: no knowledge, standings or time in what the table reads", () => {
  const w = M.createWorld({ id: "w-blank", name: "Blank", seed: 1, now: T0 }).world;
  assert.equal(w.knowledge, undefined);
  assert.equal(w.standings, undefined);
  assert.equal((w.marks || {}).time, undefined);
  const brief = M.modelBrief(w, null);
  for (const k of ["knows", "standings", "since"]) assert.equal(k in brief, false, k);
});

test("the table offers Rest only where the world gives it, and shows a hand edit's kept time", () => {
  assert.match(TABLE, /function restBtn\(sug\) \{\n\s+const r = \(sug \|\| \[\]\)\.find\(\(s\) => s\.kind === "rest"\);\n\s+if \(!r\) return null;/, "no rest suggestion, no Rest button");
  assert.match(TABLE, /"data-go": r\.action/, "a Rest tap goes through the same preview as any told action");
  assert.match(TABLE, /el\("span", \{ text: "Set by hand" \}\)[\s\S]{0,200}\(e\.story \|\| \[\]\)\.map\(beatView\)/, "a hand edit shows the beats it records");
  const w = M.createWorld({ id: "w-blank-rest", name: "Blank", seed: 1, now: T0 }).world;
  assert.ok(!M.suggestActions(w, 60).some((s) => s.kind === "rest"), "a blank world is offered no rest");
});
