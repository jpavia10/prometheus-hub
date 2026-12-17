// Chronicle · Life story (V4.2): the records behind "draft a private dated memory, attach an existing source and find it by period".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const C = createRequire(import.meta.url)("../../pillars/chronicle/memories.js");
const kept = (o) => C.keep({ title: "A memory", when: "1998", text: "What I remember.", ...o }).memory;

test("when: a day, a month, a named month, about a year, a year, a decade or a span becomes a range of days", () => {
  assert.deepEqual(C.when("1998-06-14"), { label: "1998-06-14", from: "1998-06-14", to: "1998-06-14", precision: "day" });
  assert.equal(C.when("1998-02-30"), null);                                   // no such day
  assert.deepEqual(C.when("2000-02"), { label: "2000-02", from: "2000-02-01", to: "2000-02-29", precision: "month" });   // a leap year
  assert.deepEqual(C.when("june 1998"), { label: "June 1998", from: "1998-06-01", to: "1998-06-30", precision: "month" });
  assert.equal(C.when("Jume 1998"), null);
  for (const s of ["about 1998", "c. 1998", "c1998", "circa 1998", "~1998", "around 1998"]) assert.deepEqual(C.when(s), { label: "about 1998", from: "1996-01-01", to: "2000-12-31", precision: "about" }, s);
  assert.deepEqual(C.when("1998"), { label: "1998", from: "1998-01-01", to: "1998-12-31", precision: "year" });
  assert.deepEqual(C.when("the 1990s"), { label: "the 1990s", from: "1990-01-01", to: "1999-12-31", precision: "decade" });
  assert.deepEqual(C.when("1990s").label, "the 1990s");
  assert.deepEqual(C.when("1996-1999"), { label: "1996–1999", from: "1996-01-01", to: "1999-12-31", precision: "span" });
  assert.equal(C.when("1996 to 1999").precision, "span");
  assert.equal(C.when("1999-1996"), null);                                    // backwards
  assert.equal(C.when(""), null);
  assert.equal(C.when("last summer"), null);
});

test("a draft keeps whatever is written; keeping needs a title, a when the page understands and the memory itself", () => {
  const d = C.draft({ title: "  First bike \u0007 ", when: "" });
  assert.equal(d.title, "First bike");
  assert.equal(d.draft, true);
  assert.equal(d.range, null);
  assert.match(C.keep({ when: "1998", text: "x" }).error, /title/);
  assert.match(C.keep({ title: "x", text: "x" }).error, /when/i);
  assert.match(C.keep({ title: "x", when: "last summer", text: "x" }).error, /isn't a time/);
  assert.match(C.keep({ title: "x", when: "1998" }).error, /remember/);
  const m = kept({ id: "m-1", title: "First bike", when: "June 1998" });
  assert.equal(m.id, "m-1");
  assert.equal(m.draft, false);
  assert.deepEqual(m.range, { from: "1998-06-01", to: "1998-06-30", precision: "month", label: "June 1998" });
});

test("a source is a record reference, never a copy: duplicates, junk and more than the limit are dropped", () => {
  const m = kept({ sources: ["daedalus/device/d1", "daedalus/device/d1", "kin/person/p-7", "http://example.com/x", "<b>", "titan/coin"] });
  assert.deepEqual(m.sources, ["daedalus/device/d1", "kin/person/p-7"]);
  const many = Array.from({ length: 40 }, (_, i) => `records/doc/d${i}`);
  assert.equal(kept({ sources: many }).sources.length, C.LIMIT.sources);
});

test("find by period: a memory is found by any period it overlaps, oldest first, and never while it is a draft", () => {
  const ms = [
    kept({ id: "a", title: "Grandmother's kitchen", when: "about 1994", text: "Bread on Sundays." }),
    kept({ id: "b", title: "First bike", when: "June 1998", text: "A red bike, a long hill." }),
    kept({ id: "c", title: "High school", when: "2001-2005", text: "The bus at seven." }),
    { ...C.draft({ id: "d", title: "Unfinished", when: "1998" }) },
  ];
  const ids = (f) => C.find(ms, f).map((m) => m.id);
  assert.deepEqual(ids({}), ["a", "b", "c"]);
  assert.deepEqual(ids({ from: "1990-01-01", to: "1999-12-31" }), ["a", "b"]);
  assert.deepEqual(ids({ from: "1996-01-01", to: "1996-12-31" }), ["a"]);      // "about 1994" reaches 1996
  assert.deepEqual(ids({ from: "1997-01-01", to: "1997-12-31" }), []);
  assert.deepEqual(ids({ from: "2003-01-01", to: "2003-12-31" }), ["c"]);      // inside the span
  assert.deepEqual(ids({ q: "red HILL" }), ["b"]);                               // every word, any case
  assert.deepEqual(ids({ q: "bread bus" }), []);
});

test("periods count each kept memory once per decade and once per year it touches", () => {
  const ms = [kept({ when: "about 1998" }), kept({ when: "1999" }), kept({ when: "2001-2002" }), C.draft({ when: "1999" })];
  const p = C.periods(ms);
  assert.deepEqual(p.map((d) => [d.decade, d.count]), [[1990, 2], [2000, 2]]);
  assert.deepEqual(p[0].years, [{ year: 1996, count: 1 }, { year: 1997, count: 1 }, { year: 1998, count: 1 }, { year: 1999, count: 2 }]);
  assert.deepEqual(p[1].years, [{ year: 2000, count: 1 }, { year: 2001, count: 1 }, { year: 2002, count: 1 }]);   // "about 1998" reaches 2000
  assert.deepEqual(C.periods([]), []);
});

test("export and import: only new memories are added, a broken file changes nothing, a draft stays a draft", () => {
  const a = kept({ id: "a" }), b = C.draft({ id: "b", title: "Half" });
  const file = C.envelope([a, b]);
  assert.equal(file.schema, "chronicle-memories/1");
  const p = C.plan([a], JSON.parse(JSON.stringify(file)));
  assert.deepEqual(p.add.map((m) => [m.id, m.draft]), [["b", true]]);
  assert.match(C.plan([], { schema: "x" }).error, /isn't a Chronicle file/);
  assert.match(C.plan([], { schema: "chronicle-memories/1", memories: [{ id: 1 }] }).error, /nothing was imported/);
});

test("the pillar declares its memories private and owns them; the page loads the records reader before the model", () => {
  const pj = JSON.parse(fs.readFileSync(new URL("../../pillars/chronicle/pillar.json", import.meta.url)));
  assert.equal(pj.state, "live");
  const rec = (pj.records || []).find((r) => r.collection === "memory");
  assert.ok(rec, JSON.stringify(pj.records));
  assert.equal(rec.visibility, "private");
  const html = fs.readFileSync(new URL("../../pillars/chronicle/index.html", import.meta.url), "utf8");
  assert.ok(html.indexOf("kit/records.js") > 0 && html.indexOf("kit/records.js") < html.indexOf("memories.js"));
  assert.doesNotMatch(html, /placeholder/i);
});
