// The gallery's own rooms and its floor (21 Dec 2026): every painting exists at the size stated, every line points inside its painting,
// every room's works are real and have a shelf picture, and every laid floor's stones lie on the floor in colours the page has.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", ".."), P = path.join(ROOT, "pillars/aesthetica"), G = createRequire(import.meta.url)(path.join(P, "shows.js"));
const FLOOR = JSON.parse(fs.readFileSync(path.join(P, "floor/index.js"), "utf8").split("AESTHETICA_FLOOR = ")[1].replace(/;\s*$/, ""));
function webp(f) { const b = fs.readFileSync(f), t = b.toString("latin1", 12, 16); if (t === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; if (t === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; } return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; }

test("every painting is in the hub at the size stated, with something to look at inside it", () => {
  assert.ok(G.ids.length >= 50);
  for (const id of G.ids) {
    const w = G.work(id); assert.deepEqual(webp(path.join(ROOT, w.file)), [w.w, w.h], w.file); assert.ok(w.looks.length >= 3, id);
    for (const l of w.looks) { assert.ok(l.x >= 0 && l.x <= 1 && l.y >= 0 && l.y <= 1 && l.z > 0.1 && l.z <= 1, `${id}: ${l.t}`); assert.ok(l.t.length > 20 && l.t.length < 130, `${id}: ${l.t}`); assert.doesNotMatch(l.t, /—|–/); }
  }
});
test("the rooms: unique ids, real works, each work in one room, a shelf picture for each", () => {
  const ids = G.ROOMS.map((r) => r.id), hung = G.ROOMS.flatMap((r) => r.works); assert.equal(new Set(ids).size, ids.length); assert.equal(new Set(hung).size, hung.length); assert.equal(G.ROOMS.length, 10);
  for (const w of hung) assert.ok(G.work(w), w); for (const w of G.ids) assert.ok(fs.existsSync(path.join(P, "thumbs", w + ".webp")), w); for (const r of G.ROOMS) assert.ok(["wide", "book", "square"].includes(r.shape) && r.works.length >= 3);
});
test("every floor: its stones are on the floor, its colours exist, and it opens a real painting", () => {
  const laid = Object.keys(FLOOR.laid); assert.deepEqual([...laid, "peacock"].sort(), Object.keys(G.FLOOR).sort()); assert.ok(laid.length >= 12); const colours = Buffer.from(FLOOR.colours, "base64").length / 3; assert.ok(colours > 60 && colours <= 256);
  for (const id of laid) { assert.ok(G.work(G.FLOOR[id]), id); const b = fs.readFileSync(path.join(P, "floor", id + ".bin")); assert.equal(b.length, FLOOR.laid[id] * 8); for (let i = 0; i < b.length; i += 8) { const x = b.readUInt16LE(i) / 32, y = b.readUInt16LE(i + 2) / 32; assert.ok(x >= 0 && x <= 1080 && y > 1100 && y < 1815, `${id} ${x},${y}`); assert.ok(b[i + 6] < colours && b[i + 5] > 0 && b[i + 7] > 0); } }
  const p = fs.readFileSync(path.join(P, "floor/peacock.bin")); assert.equal(p.length, FLOOR.stones * 40); assert.ok(FLOOR.stones > 2000);
});
