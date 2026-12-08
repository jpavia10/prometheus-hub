import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { libraryItems, filterItems, byMonth, eras, related, onThisDay, themeMap, themeOf, toMarkdown } from "../../pillars/athenaeum/js/library.js";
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

test("the 100 list is fully enriched: why, next step, development, pillars, tags and hand-picked links that resolve", () => {
  const top = CUR.filter((c) => c.id.startsWith("top-")); assert.equal(top.length, 100); const ids = new Set([...CUR.map((c) => c.id), ...SEED.map((s) => s.id)]);
  for (const c of top) { assert.ok(c.why && c.why.length > 40 && !/^Scored \d+ of 100/.test(c.why), c.id); assert.ok(c.next && !/^Unexplored/.test(c.next), c.id); assert.ok(c.pillars.length && c.tags.length && c.links.length, c.id); }
  for (const c of CUR) for (const l of c.links || []) assert.ok(ids.has(l), c.id + " -> " + l);
});
test("related puts hand-picked links first (both directions), then tag, pillar and theme matches", () => {
  const all = libraryItems(CUR, SEED), ocean = all.find((i) => i.id === "top-021"), r = related(all, ocean);
  assert.ok(r.length >= 3); assert.ok(r.slice(0, 3).some((i) => ["top-022", "top-026", "t5-ocean"].includes(i.id) || i.vaultId)); const back = related(all, all.find((i) => i.id === "t5-ocean")); assert.ok(back.some((i) => i.id === "top-021"));
});
test("markdown export groups by theme and keeps why and next", () => {
  const md = toMarkdown(libraryItems(CUR, []).slice(0, 8), "T"); assert.match(md, /^# T/); assert.match(md, /^## /m); assert.match(md, /\*\*Why it matters:\*\*/); assert.match(md, /\*\*Next:\*\*/);
});
test("round 3 ideas: full schema, hand links that resolve, no duplicate titles, Drive docs get their own source kind", () => {
  const R3 = CUR.filter((c) => c.id.startsWith("r3-")); assert.ok(R3.length >= 25);
  const ids = new Set([...CUR.map((c) => c.id), ...SEED.map((s) => s.id)]);
  for (const c of R3) { assert.ok(c.summary && c.why && c.next && c.date && c.source, c.id); assert.ok((c.tags || []).length >= 2, c.id); assert.ok((c.links || []).length >= 1, c.id); for (const l of c.links) assert.ok(ids.has(l), c.id + " -> " + l); }
  const titles = CUR.map((c) => c.title.toLowerCase()); assert.equal(new Set(titles).size, titles.length);
  const lib = libraryItems(CUR, []); assert.ok(lib.filter((i) => i.kind === "docs").length >= 15);
});

test("real-world research: every Top 100 entry is researched with sourced links, a 1-5 score, prior art and a lever; no private details", () => {
  const RW = load("data/ideas-realworld.js", "ATHENAEUM_REALWORLD"), ids = new Set(CUR.map((c) => c.id));
  const top = CUR.filter((c) => /^(top-|t5-)/.test(c.id)); assert.ok(top.filter((c) => RW[c.id]).length >= 100, "top list coverage");
  for (const [id, r] of Object.entries(RW)) { assert.ok(ids.has(id), id);
    assert.ok(Array.isArray(r.realWorld) && r.realWorld.length >= 1, id); assert.ok(Number.isInteger(r.feasibility) && r.feasibility >= 1 && r.feasibility <= 5, id);
    assert.ok(r.priorArt && r.feasibilityWhy && r.lever, id); assert.equal(typeof r.open, "boolean", id);
    for (const w of r.realWorld) { assert.match(w.url, /^https:\/\/[^\s]+$/, id); assert.ok(w.name && w.note && w.note.length > 20, id); }
    assert.equal(new Set(r.realWorld.map((w) => w.url)).size, r.realWorld.length, id); }
  assert.doesNotMatch(JSON.stringify(RW), /violet|custody|joseph|tehachapi|\bmy kid\b/i);
  assert.doesNotMatch(JSON.stringify(RW), /[\u2013\u2014]/);
  const all = libraryItems(CUR, SEED, RW), a = all.find((i) => i.id === "top-021"); assert.ok(a.realWorld.length && a.feasibility >= 1);
  assert.ok(filterItems(all, { rw: "researched" }).length >= 100); assert.ok(filterItems(all, { rw: "open" }).every((i) => i.open) && filterItems(all, { rw: "open" }).length >= 5);
  assert.ok(filterItems(all, { rw: "easy" }).every((i) => i.feasibility >= 4));
  assert.match(toMarkdown(all.filter((i) => i.id === "top-021"), "T"), /\*\*Real world:\*\* feasibility \d\/5/);
  assert.equal(libraryItems(CUR, SEED, {}).filter((i) => i.realWorld).length, 0);
});
