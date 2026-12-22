// Chronicle's book (21 Dec 2026): every link in links/index.js says what its record says and points at something real; nobody living
// is among the faces or the dates; and what is written by hand (memories) is not touched by any of it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", ".."), P = path.join(ROOT, "pillars"), M = createRequire(import.meta.url)(path.join(P, "chronicle/links/make.cjs"));
const page = {}; new Function("window", fs.readFileSync(path.join(P, "chronicle/links/index.js"), "utf8"))(page); const L = page.CHRONICLE_LINKS, R = M.records(), KIN = R.KIN_LINEAGE, living = new Set(KIN.people.filter((p) => p.living).map((p) => p.id)), has = (f) => fs.existsSync(path.join(P, f));

test("the links are what the records say today (run links/make.cjs when this fails)", () => { assert.deepEqual(L, JSON.parse(JSON.stringify(M.build()))); });
test("trips, stories and faces: real, unique, with their pictures here", () => {
  assert.equal(L.trips.length, R.ODYSSEY_DATA.seedTrips.length); assert.equal(L.stories.length, KIN.stories.length); for (const l of [L.trips, L.stories, L.faces]) assert.equal(new Set(l.map((x) => x.id)).size, l.length);
  for (const t of L.trips) { assert.ok(has(`odyssey/photos/${t.pic}.webp`) && has(`odyssey/photos/t/${t.pic}.webp`), t.id); assert.ok(t.start <= t.end); } for (const s of L.stories) for (const c of s.ch) assert.ok(!c[3] || has(`kin/lineage/docs/${c[3]}.webp`), c[3]); for (const f of L.faces) { assert.ok(has(`kin/lineage/docs/${f.face}.webp`)); assert.ok(!living.has(f.id), f.name); }
});
test("dates: real days, records that exist, nobody living, no cause of death", () => {
  const hist = new Set(R.PK_HISTORY.entries.map((e) => e.id)), who = new Set(KIN.people.map((p) => p.id)), trips = new Set(L.trips.map((t) => t.id)); let n = 0;
  for (const [d, l] of Object.entries(L.days)) { assert.match(d, /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/); for (const [y, k, id, title] of l) { n++; assert.ok(Number.isInteger(y) && y <= 2026 && title); if (k === "h") assert.ok(hist.has(id), id); else if (k === "p") assert.ok(trips.has(id), id); else { assert.ok(who.has(id) && !living.has(id), id); assert.doesNotMatch(title, /burns|disease|cancer/i); } } } assert.ok(n > 300);
});
test("the stories can be read without the family records they hang on", () => {
  const src = fs.readFileSync(path.join(P, "chronicle/reader.js"), "utf8"), keys = /"([a-zA-Z ]+)"\.split\(" "\)/.exec(src)[1].split(" "), bare = Object.fromEntries(keys.map((k) => [k, []])); new Function("window", fs.readFileSync(path.join(P, "kin/lineage/stories.js"), "utf8"))({ KIN_LINEAGE: bare }); assert.deepEqual(bare.stories.map((s) => s.id), L.stories.map((s) => s.id));
});
test("nothing in the place writes anywhere but Chronicle's own memories", () => { for (const f of ["reader.js", "shelf.js", "stage.js"]) assert.doesNotMatch(fs.readFileSync(path.join(P, "chronicle", f), "utf8"), /setItem|\.publish\(|setDone|S\.set\(/, f); });
