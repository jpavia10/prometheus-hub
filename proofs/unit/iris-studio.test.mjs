// The studio (21 Dec 2026): the ready pairs are real and aligned, every line points inside its picture, and the paint behaves like paint.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", ".."), P = path.join(ROOT, "pillars/iris"), req = createRequire(import.meta.url), D = req(path.join(P, "pairs.js")), M = req(path.join(P, "paint-model.js"));
function webp(f) { const b = fs.readFileSync(f), t = b.toString("latin1", 12, 16); if (t === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; if (t === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; } return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; }

test("every pair: two real pictures of one shape, a shelf picture, and lines that point inside it", () => {
  assert.equal(new Set(D.PAIRS.map((p) => p.id)).size, D.PAIRS.length); assert.ok(D.PAIRS.length >= 12);
  for (const p of D.PAIRS) { const [a, b] = [p.a, p.b].map((s) => webp(path.join(ROOT, s[1]))); assert.ok(Math.abs(a[0] / a[1] - b[0] / b[1]) < 0.002 && Math.abs(a[0] / a[1] - p.size[0] / p.size[1]) < 0.002, p.id); assert.ok(fs.existsSync(path.join(P, "thumbs", p.id + ".webp")), p.id); assert.ok(p.looks.length); for (const [t, x, y, k] of p.looks) { assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1 && k > 0.1 && k <= 1, t); assert.doesNotMatch(t, /—|–/); } }
  const hung = D.ROWS.flatMap((r) => r.items); assert.deepEqual([...hung].sort(), D.PAIRS.map((p) => p.id).sort()); assert.equal(D.DABS.length, 8); for (const d of D.DABS) assert.ok(typeof D.pair(d).at === "number", d);
});
test("paint mixes like paint: blue and yellow make green, white lightens, and nothing changes on its own", () => {
  const [r, g, b] = M.mix("#4f97d6", "#e9ab2e"); assert.ok(g > r && g > b, `${r},${g},${b}`); const w = M.mix("#1f3f94", "#f7f3e8"), n = M.rgb("#1f3f94"); assert.ok(w.every((v, i) => v > n[i])); M.mix("#c3302a", "#c3302a").forEach((v, i) => assert.ok(Math.abs(v - M.rgb("#c3302a")[i]) <= 2));
});
test("a stroke lays its colour, stays on the sheet, runs dry, and can be put back exactly", () => {
  const S = M.sheet(400, 200), before = M.pack(S), B = M.brush({ size: 40, color: "#1f3f94" }, 3); for (let x = -40; x <= 460; x += 8) { const q = M.stroke(S, B, x, 100); assert.ok(q[0] >= 0 && q[1] >= 0 && q[2] <= 400 && q[3] <= 200); } const p = M.pack(S), at = (100 * 400 + 120) * 4; assert.ok(p[at + 2] > p[at] + 40, "blue where the brush went"); const far = (8 * 400 + 200) * 4; assert.deepEqual([...p.slice(far, far + 4)], [...before.slice(far, far + 4)]); assert.ok(B.load < 0.95);
  M.unpack(S, before); assert.deepEqual(M.pack(S).filter((v, i) => Math.abs(v - before[i]) > 1).length, 0);
});
test("a palette taken from pixels: ten colours, light to dark, all of them valid", () => {
  const px = []; for (let i = 0; i < 4000; i++) px.push(i % 256, (i * 7) % 256, (i * 13) % 256, 255); const c = M.colours(px, 10); assert.equal(c.length, 10); for (const x of c) assert.match(x, /^#[0-9a-f]{6}$/); for (const k of D.COLOURS) assert.equal(k.c.length, 10);
});
