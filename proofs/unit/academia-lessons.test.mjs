// Academia's ready lessons and the schedule behind them: every lesson listed is here with the number of questions it says, every question
// can be answered, has one right answer and a reason; what is generated is right; and the review schedule is SM-2 as published.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const D = new URL("../../pillars/academia/", import.meta.url), R = createRequire(import.meta.url)("../../pillars/academia/review.js"), rd = (f) => fs.readFileSync(new URL(f, D), "utf8");
const w = {}; new Function("window", rd("lessons/index.js"))(w); const LIST = w.ACADEMIA_LESSONS, LESSONS = {};
const build = (id, L) => ({ ...L, cards: L.cards.map((c) => R.card ? R.card(id, c) : c) });
for (const l of LIST) new Function("ACADEMIA_LESSON", rd(`lessons/${l.id}.js`))((id, L) => { LESSONS[id] = build(id, L); });
const all = Object.values(LESSONS).flatMap((l) => l.cards);

test("at least ten lessons of twelve questions, three of them for children, each with its lines of teaching", () => {
  assert.ok(LIST.length >= 14); assert.ok(LIST.filter((l) => l.kids).length >= 3); assert.deepEqual(fs.readdirSync(new URL("lessons/", D)).filter((f) => f !== "index.js").sort(), LIST.map((l) => l.id + ".js").sort());
  for (const l of LIST) { const L = LESSONS[l.id]; assert.equal(L.cards.length, l.n, l.id); assert.ok(l.n >= 12, l.id); assert.ok(L.intro.length && L.intro.every((s) => s.h && s.p.length > 60), l.id); }
});
test("every question is whole: one right answer, no two alike, a reason, and its picture exists", () => {
  assert.equal(new Set(all.map((c) => c.id)).size, all.length); const pics = rd("pictures.js");
  for (const c of all) { assert.deepEqual(R.check(c), [], c.id); assert.ok(R.right(c, c.t === "type" || c.t === "tap" ? c.a[0] : c.a), c.id + " refuses its own answer"); if (c.t === "choose") for (const x of c.x) assert.ok(!R.right(c, x), c.id); if (c.pic) assert.ok(pics.includes(`PIC.${c.pic.split(":")[0]} =`), `${c.id}: ${c.pic}`); if (c.t === "tap") for (const p of c.a) assert.ok(pics.includes(`"${p}"`), `${c.id}: no ${p} to tap`); assert.ok(!/—|undefined|NaN/.test(JSON.stringify(c)), c.id); }
  for (const l of LIST) { const kinds = new Set(LESSONS[l.id].cards.map((c) => c.t)); assert.ok(kinds.size >= 2 || l.id === "capitals", `${l.id} asks only one way`); }
});
test("what is worked out is right: tables, clocks, elements, capitals", () => {
  for (const c of LESSONS.times.cards) { const [a, b] = c.q.split(" × ").map(Number); assert.equal(+(c.t === "type" ? c.a[0] : c.a), a * b); }
  for (const c of LESSONS.clock.cards) if (c.pic) { const [, h, m] = c.pic.split(":"); assert.equal(c.t === "type" ? c.a[0] : c.a, `${h}:${m.padStart(2, "0")}`); if (c.t === "choose") assert.ok(c.x.every((x) => /^([1-9]|1[0-2]):[0-5]\d$/.test(x)), c.id + c.x); }
  const el = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca".split(" "); LESSONS.elements.cards.slice(0, 20).forEach((c, i) => { assert.ok(c.q.includes(el[i]) && c.q.includes(`number ${i + 1}`), c.q); });
  assert.equal(new Set(LESSONS.capitals.cards.map((c) => c.q)).size, 50); assert.equal(new Set(LESSONS.capitals.cards.map((c) => c.a)).size, 50, "no two states share a capital");
});
test("the schedule is SM-2: 1 day, 6 days, then the gap times the ease; a miss starts again tomorrow", () => {
  let s = null; const gaps = []; let day = "2026-12-21"; for (let k = 0; k < 6; k++) { s = R.next(s, 4, day); gaps.push(s.i); day = s.due; } assert.deepEqual(gaps, [1, 6, 15, 38, 95, 238]); assert.equal(s.e, 2.5);
  let h = null; for (let k = 0; k < 4; k++) h = R.next(h, 3, "2026-12-21"); assert.equal(h.e, 1.94); const f = R.next(s, 1, "2027-02-28"); assert.deepEqual([f.n, f.i, f.due, f.l], [0, 1, "2027-03-01", 1]); assert.equal(R.next({ n: 3, i: 10, e: 1.3 }, 0, "2027-01-01").e, 1.3, "the ease never falls under 1.3"); assert.equal(R.next(null, 5, "2026-12-31").due, "2027-01-01");
});
test("today: what has waited longest first, then something new, and never a pile", () => {
  const S = {}; for (let i = 0; i < 40; i++) S["a:" + i] = { n: 1, i: 1, e: 2.5, due: R.addDays("2026-12-21", i - 30) }; const p = R.plan({ states: S, fresh: ["b:1"], day: "2026-12-21" }); assert.equal(p.due.length, 14); assert.equal(p.due[0], "a:0"); assert.deepEqual(p.fresh, []);
  const q = R.plan({ states: { "a:0": { n: 1, i: 1, e: 2.5, due: "2026-12-20" } }, fresh: ["a:0", "b:1", "b:2", "b:3"], day: "2026-12-21", size: 3 }); assert.deepEqual([q.due, q.fresh], [["a:0"], ["b:1", "b:2", "b:3"]]);
});
test("typed answers forgive case, accents and a leading article, not a wrong word", () => {
  const c = { t: "type", a: ["a la izquierda"] }; assert.ok(R.right(c, " A la Izquierda. ".replace(".", ""))); assert.ok(!R.right(c, "a la derecha")); assert.ok(R.right({ t: "type", a: ["bowline"] }, "The Bowline")); assert.ok(!R.right({ t: "type", a: ["5"] }, "")); assert.deepEqual(R.shuffle([1, 2, 3, 4], "x"), R.shuffle([1, 2, 3, 4], "x"));
});
test("review merge validates imported records and never lets an undated entry overwrite a newer one", () => {
  const here = { "sky:polaris": { n: 2, i: 6, e: 2.5, due: "2027-01-03", at: "2026-12-28", l: 0 } };
  const merged = R.merge(here, {
    "sky:polaris": { n: 1, i: 1, e: 2.5, due: "2026-12-20" }, // missing at: must NOT overwrite
    "sky:vega": { n: 1, i: 1, e: 2.5, due: "2026-12-29", at: "2026-12-28" },
    "sky:bad-ease": { n: 1, i: 1, e: 1.0, due: "2026-12-29", at: "2026-12-28" },
    "sky:neg": { n: -1, i: 1, e: 2.5, due: "2026-12-29", at: "2026-12-28" },
    "not-a-key": { n: 1, i: 1, e: 2.5, due: "2026-12-29", at: "2026-12-28" },
  });
  assert.deepEqual(merged.map(([k]) => k), ["sky:vega"]);
  assert.deepEqual(R.merge(here, ["bad"]), []);
  const newer = R.merge(here, { "sky:polaris": { n: 3, i: 15, e: 2.5, due: "2027-01-13", at: "2026-12-29", l: 0 } });
  assert.deepEqual(newer.map(([k, v]) => [k, v.n]), [["sky:polaris", 3]]);
});
test("the lesson player never keeps the pictures from the moment it loads: they may arrive after it", () => {
  const js = rd("learn.js"), top = js.slice(0, js.indexOf("const figure")); assert.ok(!/ACADEMIA_PICTURES\s*[,;]/.test(js) && !/=\s*window\.ACADEMIA_PICTURES/.test(js) && !/ACADEMIA_PICTURES\b(?!\.make)/.test(top), "looked up when drawn"); assert.match(js, /window\.ACADEMIA_PICTURES\.make\(pic\)/);
});
