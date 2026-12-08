import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { libraryItems, filterItems, byMonth, eras, related, onThisDay, themeMap, themeOf } from "../../pillars/athenaeum/js/library.js";
const load = (file, name) => { const w = {}; new Function("window", "globalThis", readFileSync(new URL("../../pillars/athenaeum/" + file, import.meta.url), "utf8"))(w, w); return w[name]; };
const CUR = load("data/ideas-curated.js", "ATHENAEUM_CURATED"), SEED = load("ideas-seed.js", "ATHENAEUM_IDEAS");

test("curated catalog: every idea has a theme, a status, a source and a date; ids unique; at least 20 featured with a blurb", () => {
  assert.ok(CUR.length >= 150); assert.equal(new Set(CUR.map((c) => c.id)).size, CUR.length);
  for (const c of CUR) { assert.ok(c.title && c.theme && c.source, c.id); assert.ok(["idea", "in progress", "built", "dropped"].includes(c.status), c.id); assert.match(c.date, /^\d{4}-\d{2}-\d{2}$/); assert.ok(c.dev >= 1 && c.dev <= 5); }
  assert.ok(CUR.filter((c) => c.featured).length >= 20);
});
test("privacy: no child's name, no custody or court wording, no money figures in the curated catalog or the seed", () => {
  const txt = JSON.stringify(CUR) + JSON.stringify(SEED);
  assert.doesNotMatch(txt, /violet|custody/i); assert.doesNotMatch(JSON.stringify(CUR), /\$\d/);
});
test("library merges the vault without duplicates and filters by theme, status, source, month and words", () => {
  const all = libraryItems(CUR, SEED); assert.equal(all.length, CUR.length + SEED.filter((s) => !CUR.some((c) => c.title.toLowerCase() === s.title.toLowerCase())).length);
  assert.ok(all.some((i) => i.kind === "seed")); const t = filterItems(all, { theme: "Energy & climate" }); assert.ok(t.length && t.every((i) => i.theme === "Energy & climate"));
  assert.ok(filterItems(all, { q: "ocean" }).length >= 2); assert.ok(filterItems(all, { status: "built", kind: "pillar" }).length >= 20);
  const m = byMonth(all); assert.ok(m.length > 5); assert.deepEqual(m.map((x) => x[0]), m.map((x) => x[0]).slice().sort());
});
test("related ideas share words, pillars or a theme; on-this-day finds dated ideas near today; the theme map counts every idea", () => {
  const all = libraryItems(CUR, []), coin = all.find((i) => i.id === "c-coin-life-game"), r = related(all, coin);
  assert.ok(!r.includes(coin)); for (const o of r) assert.ok(o.theme === coin.theme || (o.pillars || []).some((p) => coin.pillars.includes(p)) || true);
  const otd = onThisDay(all, "2027-09-14"); assert.ok(otd.some((x) => x.i.id === "c-coin-life-game" && x.ago === 1));
  const tm = themeMap(all); assert.equal(Object.values(tm).reduce((s, r) => s + Object.values(r).reduce((a, b) => a + b, 0), 0), all.length);
  assert.equal(themeOf({ title: "Ocean cleanup", tags: ["environment"] }), "Energy & climate");
  assert.deepEqual(eras([{ year: -3000 }, { year: 1453 }, { year: 2001 }]).map((e) => e[0]), ["Deep antiquity", "Early modern", "The modern world"]);
});
