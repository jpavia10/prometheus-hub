// Cinema's list: every film has what its card needs, an address laid out as Wikimedia Commons lays it out, a right to be shown, and a card shape that exists.
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
const L = createRequire(import.meta.url)("../../pillars/dionysia/films.js"), house = fs.readFileSync(new URL("../../pillars/dionysia/house.js", import.meta.url), "utf8");
test("every film is complete, unique and may be shown", () => {
  assert.ok(L.length >= 20); assert.equal(new Set(L.map((f) => f.id)).size, L.length); assert.ok(L.filter((f) => f.tonight).length >= 7);
  for (const f of L) { assert.ok(f.title && f.by && f.why && f.mins > 0 && f.kind && f.src.length, f.id); assert.ok(f.year < 1931 || /CC BY|hub's own/.test(f.lic) || f.by === "NASA", f.id + ": no right stated"); assert.ok(new RegExp(`\\n    ${f.art}\\(g, w, ht\\)`).test(house), f.id + ": no card shape " + f.art); assert.ok(house.includes(`["${f.kind}", `), f.id + ": no shelf"); }
});
test("addresses follow from the file's name", () => {
  for (const n of ["", "a", "abc", "Le_Voyage_dans_la_Lune_(1902).webm", "Zażółć gęślą jaźń – 123"]) assert.equal(L.md5(n), crypto.createHash("md5").update(n).digest("hex"));
  for (const f of L.filter((x) => x.file)) { const m = crypto.createHash("md5").update(f.file).digest("hex"); assert.ok(f.src[1].startsWith(`https://upload.wikimedia.org/wikipedia/commons/${m[0]}/${m.slice(0, 2)}/`), f.id); assert.ok(f.page.startsWith("https://commons.wikimedia.org/wiki/File:")); }
  for (const f of L.filter((x) => !x.file)) for (const s of f.src) assert.ok(fs.existsSync(new URL("../../pillars/dionysia/" + s, import.meta.url)), s);
});
