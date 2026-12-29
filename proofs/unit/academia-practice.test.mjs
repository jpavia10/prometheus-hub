// Academia · Practice (V4.2): the pure model behind "turn a cited passage into a practice exercise, attempt it and resume missed items".
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../../pillars/academia/practice.js");
const TEXT = "In December 1903 the Wright brothers flew at Kitty Hawk; what mattered was the learning between the flights.";
const idx = (w) => P.tokens(TEXT).find((x) => x.w && x.t === w).i;

test("tokens join back to the passage exactly and mark words", () => {
  const tk = P.tokens(TEXT);
  assert.equal(tk.map((x) => x.t).join(""), TEXT);
  assert.ok(tk.filter((x) => x.w).every((x) => /^[\p{L}\p{N}]/u.test(x.t)));
  assert.deepEqual(tk.map((x) => x.i), tk.map((_, i) => i));
});

test("suggest picks numbers and names first, never stop words or neighbours, in reading order", () => {
  const s = P.suggest(TEXT, 5), tk = P.tokens(TEXT);
  assert.ok(s.includes(idx("1903")));
  assert.ok(s.every((i) => !["the", "at", "was", "In"].includes(tk[i].t)));
  for (let k = 1; k < s.length; k++) assert.ok(s[k] - s[k - 1] > 2);
  assert.deepEqual(s, s.slice().sort((a, b) => a - b));
});

test("make keeps the citation, refuses an uncited or empty exercise, and drops blanks that are not words", () => {
  assert.match(P.make({ text: TEXT, cite: { from: "typed" }, blanks: [idx("1903")] }).error, /title/);
  assert.match(P.make({ text: "", cite: { from: "typed", title: "x" }, blanks: [0] }).error, /passage/);
  assert.match(P.make({ text: TEXT, cite: { from: "elsewhere", title: "x" }, blanks: [0] }).error, /where/);
  assert.match(P.make({ text: TEXT, cite: { from: "typed", title: "x" }, blanks: [1] }).error, /at least one/);   // index 1 is a space
  const r = P.make({ text: TEXT, cite: { from: "calliope", id: "m1", title: "First Flight", locator: "Chapter 2 · paragraph 4" }, blanks: [idx("Wright"), idx("1903"), 1, idx("1903")] });
  assert.deepEqual(r.exercise.blanks, [idx("1903"), idx("Wright")]);
  assert.deepEqual(r.exercise.cite, { from: "calliope", id: "m1", title: "First Flight", locator: "Chapter 2 · paragraph 4" });
  assert.equal(r.exercise.title, "First Flight");
  assert.ok(P.valid(r.exercise));
});

test("grading ignores case, accents and punctuation but not a different word", () => {
  assert.ok(P.right("Kitty", " kitty. "));
  assert.ok(P.right("café", "Cafe"));
  assert.ok(P.right("brothers’", "brothers'"));
  assert.equal(P.right("Wright", "Right"), false);
  assert.equal(P.right("Wright", ""), false);
  const ex = P.make({ id: "x1", text: TEXT, cite: { from: "typed", title: "Notes" }, blanks: [idx("1903"), idx("Kitty"), idx("learning")] }).exercise;
  const a = P.grade(ex, { [idx("1903")]: "1903", [idx("Kitty")]: "kitty", [idx("learning")]: "flying" }, "2026-12-17T10:00:00Z");
  assert.deepEqual(a.right, [idx("1903"), idx("Kitty")]);
  assert.deepEqual(a.missed, [idx("learning")]);
  assert.equal(a.answers[idx("learning")], "flying");
});

test("a missed word stays missed until a later attempt gets it right; missed() lists what waits, oldest first", () => {
  const e1 = P.make({ id: "e1", at: "2026-12-01T00:00:00Z", text: TEXT, cite: { from: "typed", title: "A" }, blanks: [idx("1903"), idx("Kitty")] }).exercise;
  const e2 = P.make({ id: "e2", at: "2026-12-02T00:00:00Z", text: TEXT, cite: { from: "typed", title: "B" }, blanks: [idx("Wright")] }).exercise;
  const exs = [e2, e1];
  let at = [P.grade(e1, { [idx("1903")]: "1903", [idx("Kitty")]: "x" }, "2026-12-03T00:00:00Z"), P.grade(e2, { [idx("Wright")]: "no" }, "2026-12-03T00:01:00Z")];
  assert.deepEqual(P.missed(exs, at).map((x) => [x.ex.id, x.blanks]), [["e1", [idx("Kitty")]], ["e2", [idx("Wright")]]]);
  const st = P.state(exs, at);
  assert.equal(st.get("e1").get(idx("1903")), "known");
  assert.equal(st.get("e1").get(idx("Kitty")), "missed");
  // a session over the missed blanks only; answering Kitty right clears it, Wright stays
  at = at.concat(P.grade({ ...e1, blanks: [idx("Kitty")] }, { [idx("Kitty")]: "Kitty" }, "2026-12-04T00:00:00Z"));
  assert.deepEqual(P.missed(exs, at).map((x) => x.ex.id), ["e2"]);
  // attempts are applied in time order whatever order they are stored in
  assert.deepEqual(P.missed(exs, at.slice().reverse()).map((x) => x.ex.id), ["e2"]);
  // a never-tried exercise is "new", not missed
  assert.equal(P.state([e1], []).get("e1").get(idx("1903")), "new");
});

test("import plan adds by id, never replaces, and refuses a damaged file whole", () => {
  const e1 = P.make({ id: "e1", text: TEXT, cite: { from: "typed", title: "A" }, blanks: [idx("1903")] }).exercise;
  const e2 = { ...e1, id: "e2", title: "B" };
  const a1 = P.grade(e1, {}, "2026-12-03T00:00:00Z");
  const here = { exercises: [{ ...e1, title: "Kept title" }], attempts: [a1] };
  const p = P.plan(here, { schema: "academia-practice/1", exercises: [e1, e2], attempts: [a1, { ...a1, exId: "e2" }] });
  assert.deepEqual(p.addEx.map((x) => x.id), ["e2"]);
  assert.equal(p.addAt.length, 1);
  assert.equal(p.kept, 1);
  assert.match(P.plan(here, { schema: "other", exercises: [], attempts: [] }).error, /isn't/);
  assert.match(P.plan(here, { schema: "academia-practice/1", exercises: [{ ...e2, blanks: ["x"] }], attempts: [] }).error, /complete/);
  assert.match(P.plan(here, { schema: "academia-practice/1", exercises: [e2, e2], attempts: [] }).error, /share an id/);
  assert.match(P.plan(here, { schema: "academia-practice/1", exercises: [{ ...e2, cite: { from: "unknown", title: "B" } }], attempts: [] }).error, /complete/);
  assert.match(P.plan(here, { schema: "academia-practice/1", exercises: [{ ...e2, blanks: [] }], attempts: [] }).error, /complete/);
  assert.match(P.plan(here, { schema: "academia-practice/1", exercises: [{ ...e2, blanks: [-1] }], attempts: [] }).error, /complete/);
});
