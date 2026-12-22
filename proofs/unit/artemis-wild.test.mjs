// Artemis's field guide (22 Dec 2026): thirty-nine whole animals, each drawn and each with a page to check it on; the finder finds; a sighting is kept
// whole; the dangerous ones say what to do; the lists give no doses.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const W = createRequire(import.meta.url)("../../pillars/artemis/wild.js"), ink = fs.readFileSync(new URL("../../pillars/artemis/wildink.js", import.meta.url), "utf8"), page = fs.readFileSync(new URL("../../pillars/artemis/shelf.js", import.meta.url), "utf8");

test("thirty-nine whole animals, each drawn, each with a page to check it on", () => {
  assert.equal(W.ANIMALS.length, 39); assert.equal(new Set(W.ANIMALS.map((a) => a.id)).size, 39); assert.ok(W.ANIMALS.filter((a) => a.kind === "bird").length >= 14 && W.ANIMALS.filter((a) => a.kind === "big").length >= 8);
  for (const a of W.ANIMALS) { assert.match(a.id, /^[a-z]+$/); assert.ok(ink.includes(`\n    ${a.id}(K)`), a.id + " has no drawing"); assert.match(a.see.url, /^https:\/\/(www\.)?(allaboutbirds\.org|wildlife\.ca\.gov|californiaherps\.com|fs\.usda\.gov|tejonconservancy\.org|forestwatch\.org)\//, a.id); assert.ok(a.see.title.length > 10); for (const k of ["line", "know", "look", "odd"]) assert.ok(a[k] && a[k].length > 12, `${a.id}.${k}`); assert.ok(W.SIZE[a.size] && W.WHEN[a.when] && a.where.length && a.where.every((x) => W.WHERE[x]), a.id); assert.ok(a.cols.length && a.cols.some((c) => W.COLS.includes(c)), a.id); assert.ok(a.months.length && a.months.every((m) => m >= 1 && m <= 12), a.id); assert.ok(!/—|–/.test(a.line + a.know + a.look + a.odd + a.meet), a.id + " has a dash"); }
});
test("the ones that matter say what to do, and the page says how sure it is", () => {
  for (const id of ["bear", "lion", "rattlesnake", "coyote", "skunk", "bat", "raccoon", "groundsquirrel"]) assert.ok(W.byId(id).meet.length > 40, id); assert.match(W.byId("bear").meet, /Don't run/); assert.match(W.byId("lion").meet, /Don't run/); assert.match(W.byId("rattlesnake").meet, /911/); assert.match(W.byId("bat").meet, /rabies/);
  assert.match(page, /general guidance, not checked against the official page/); assert.match(page, /general guidance, not advice for your animal/);
});
test("the finder puts the right animal first, and the day's animal is one that is about", () => {
  const first = (q) => (W.find(q)[0] || { a: {} }).a.id; assert.equal(first({ size: "m", col: "blue", where: "pines" }), "stellers"); assert.equal(first({ size: "m", col: "black", where: "town", when: "n" }), "skunk"); assert.equal(first({ size: "s", col: "green", where: "town", when: "d" }), "hummingbird"); assert.equal(first({ size: "x", col: "black", where: "sky" }), "condor"); assert.ok(W.find({ size: "x", col: "tan", when: "n" }).slice(0, 2).some((x) => x.a.id === "lion")); assert.deepEqual(W.find({}), []); assert.ok(W.find({ col: "gray" }).length <= 7);
  const got = new Set(); for (let d = 20000; d < 20365; d++) for (const h of [2, 7, 12, 18, 22]) { const m = 1 + Math.floor((d - 20000) / 30.5) % 12, a = W.today(d, m, h); assert.ok(W.about(a, m)); got.add(a.id); } assert.ok(got.size > 28, `${got.size} different animals in a year`);
});
test("a sighting is kept whole or refused", () => {
  const s = W.sighting({ animal: "raven", day: "2026-12-22", where: " on the wire ", note: "x".repeat(900) }).sighting; assert.equal(s.where, "on the wire"); assert.equal(s.note.length, 600); assert.ok(s.id && s.at); assert.ok(W.sighting({ animal: "unicorn", day: "2026-12-22" }).error); assert.ok(W.sighting({ animal: "raven", day: "yesterday" }).error);
});
test("the lists for his own animals are whole, sourced where they name a danger, and give no doses", () => {
  assert.equal(new Set(W.LISTS.map((l) => l.id)).size, W.LISTS.length); for (const l of W.LISTS) { assert.ok(l.items.length >= 5 && ink.includes(`\n    l_${l.id}(K)`), l.id); if (l.see) assert.match(W.PETS[l.see].url, /avma\.org|vetmed\.ucdavis\.edu/); assert.ok(!/\b\d+(\.\d+)?\s?(mg|ml|cc|tablet)/i.test(l.items.join(" ")), l.id); }
});
