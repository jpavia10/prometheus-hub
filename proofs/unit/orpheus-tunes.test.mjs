// The harp's music: every bar holds its beats, every voice of a piece ends together, every note has a string, and the melodies most people
// know are checked against their own shape, interval by interval.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const O = createRequire(import.meta.url)("../../pillars/orpheus/tunes.js");

test("every bar of every voice holds its beats, and the voices end together", () => {
  assert.ok(O.TUNES.length >= 12); assert.equal(new Set(O.TUNES.map((t) => t.id)).size, O.TUNES.length);
  for (const t of O.TUNES) {
    const vs = t.v ? t.v.map((x) => x[0]) : [t.tune], ends = [];
    vs.forEach((s, k) => { const v = O.voice(s), bars = v.bars.slice(); if (t.pickup) assert.equal(bars.shift(), t.pickup, `${t.id} voice ${k} pickup`); bars.forEach((b, i) => assert.equal(b, t.beats, `${t.id} voice ${k} bar ${i + 1}: ${b} beats`)); ends.push(v.end); });
    if (t.chords) ends.push(O.under(t.chords, t.beats, t.style).end + (t.pickup || 0));
    assert.equal(new Set(ends).size, 1, `${t.id}: voices end at ${ends}`); assert.ok(t.year < 1929, t.id); assert.ok(t.by && t.why, t.id);
    const b = O.tune(t.id); assert.ok(b.notes.every((n) => n.i >= 0 && n.i < O.STRINGS && n.midi >= 36 && n.midi <= 87 && n.t >= 0 && n.t < b.end), t.id); assert.ok(b.notes.some((n) => n.lead));
  }
});
const steps = (id, n) => { const m = O.voice(O.TUNES.find((t) => t.id === id).tune).notes.slice(0, n).map((x) => x.midi); return m.slice(1).map((x, i) => x - m[i]); };
test("the tunes move the way the tunes move", () => {
  assert.deepEqual(steps("ode", 15), [0, 1, 2, 0, -2, -1, -2, -2, 0, 2, 2, 0, -2, 0]);
  assert.deepEqual(steps("twinkle", 14), [0, 7, 0, 2, 0, -2, -2, 0, -1, 0, -2, 0, -2]);
  assert.deepEqual(steps("jingle", 11), [0, 0, 0, 0, 0, 0, 3, -7, 2, 2]);
  assert.deepEqual(steps("silent", 12), [2, -2, -3, 3, 2, -2, -3, 10, 0, -3, 1]);
  assert.deepEqual(steps("joy", 8), [-1, -2, -2, -2, -1, -2, -2]);
  assert.deepEqual(steps("grace", 8), [5, 4, -4, 4, -2, -2, -3]);
  assert.deepEqual(steps("auld", 12), [5, 0, 0, 4, -2, -2, 2, 2, -4, 0, 4]);
  assert.deepEqual(steps("greensleeves", 10), [3, 2, 2, 1, -1, -2, -3, -4, 2]);
  assert.deepEqual(steps("jacques", 8), [2, 2, -4, 0, 2, 2, -4]);
});
test("the prelude has Bach's thirty-five bars and starts and ends at home", () => {
  const v = O.voice(O.TUNES[0].v[0][0]); assert.equal(v.bars.length, 35); assert.deepEqual(v.notes.slice(0, 8).map((n) => n.midi), [60, 64, 67, 72, 76, 67, 72, 76]);
  assert.deepEqual(v.notes.slice(-5).map((n) => n.midi), [36, 48, 64, 67, 72]); assert.equal(v.notes.length, 34 * 16 + 5);
});
test("music with no end repeats exactly for the same night and never leaves the harp", () => {
  for (const e of O.ENDLESS) for (let b = 0; b < 60; b++) { const a = O.endless(e.id, 5, b); assert.deepEqual(a, O.endless(e.id, 5, b)); assert.ok(a.length >= 1 && a.every((n) => n.i >= 0 && n.i < 30 && n.t < 9), e.id + b); const pc = new Set(e.scale.split(" ").map((x) => O.note(x + "4").midi % 12)); assert.ok(a.slice(1).every((n) => pc.has(n.midi % 12)), e.id); }
});
