// Archimedes's playable models: the physics behind each one, checked against what is known (periods, energy, floating, the crown,
// gear ratios, the tackle, the throw, eclipses, Torricelli's outflow, the speed of a wave), and every model on the shelf is complete.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../../pillars/archimedes/physics.js"), near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ""} ${a} vs ${b}`), RAD = Math.PI / 180;

test("a pendulum keeps the time the formula gives, at small and large swings, and keeps its energy", () => {
  near(P.period(1), 2 * Math.PI * Math.sqrt(1 / P.G), 1e-9); near(P.lengthFor(2), 0.9940, 0.001, "a one-second tick");
  near(P.period(1, 90 * RAD) / P.period(1), 1.18034, 1e-4, "at 90 degrees the period is 18.034% longer");
  for (const th of [5, 40, 90, 150]) { const o = { L: 0.8 }; let s = { th: th * RAD, w: 0 }, t = 0, last = s.w; const e0 = P.swingEnergy(s, o), dt = 1 / 480; let T = 0; while (t < 12) { last = s.w; s = P.swing(s, o, dt); t += dt; if (last > 0 && s.w <= 0) { T = t - dt * (0 - s.w) / Math.max(1e-12, last - s.w); break; } } near(T, P.period(0.8, th * RAD), 0.004, `period at ${th}`); near(P.swingEnergy(s, o) / e0, 1, 1e-6, "energy"); }
  near(P.period(1, 0, P.GRAVITY.moon) / P.period(1), Math.sqrt(9.81 / 1.62), 1e-9);
});
test("the row of pendulums meets again after exactly one minute", () => {
  const r = P.row(); assert.equal(r.length, 15); for (const p of r) { near(60 / p.period, p.swings, 1e-9); near(P.period(p.L), p.period, 1e-9); }
  assert.ok(r[0].L > r[14].L && r[14].L > 0.2);
});
test("a block floats where the water it pushes aside weighs what it does", () => {
  for (const [k, rho] of Object.entries(P.DENSITY)) for (const [q, w] of Object.entries(P.WATER)) { const o = { a: 0.2, rho, water: w, floor: 0.9 }; let s = { z: 0.02, v: 0 }; for (let i = 0; i < 60 * 40; i++) s = P.bob(s, o, 1 / 60); if (rho < w) near(s.z / 0.2, rho / w, 0.004, `${k} in ${q}`); else near(s.z, 0.9, 1e-6, `${k} sinks in ${q}`); }
  near(P.sunk(917, 1025), 0.895, 0.001, "nine tenths of an iceberg");
});
test("the crown: pure gold balances under water, silver makes it lighter, and the density gives the mixture back", () => {
  near(P.crown(1000, 0).light, 0, 1e-9); const c = P.crown(1000, 0.3); assert.ok(c.light > 12 && c.light < 14, String(c.light)); near(P.silverIn(c.density), 0.3, 1e-9); near(P.crown(1000, 0.3, 0).light, 0, 1e-12, "in air it hides");
});
test("gears: teeth pass one for one, neighbours turn opposite ways, and a tooth always meets a gap", () => {
  const z = [12, 20, 36], t = P.train(z, 3); assert.deepEqual(t.map((x) => Math.round(x * 1e6) / 1e6), [3, -1.8, 1]);
  const c = [[0, 0], [16, 3], [40, -8]]; for (const a0 of [0, 0.3, 1.7]) { const a = P.mesh(z, c, a0); for (let i = 0; i < 2; i++) { const al = Math.atan2(c[i + 1][1] - c[i][1], c[i + 1][0] - c[i][0]), fr = (x) => ((x % 1) + 1) % 1; near(fr((al - a[i]) * z[i] / (2 * Math.PI) + (al + Math.PI - a[i + 1]) * z[i + 1] / (2 * Math.PI)), 0.5, 1e-9); } }
  const a = P.mesh(z, c, 0), b = P.mesh(z, c, 0.1); near((b[2] - a[2]) / 0.1, 12 / 36, 1e-9, "the last wheel's turning");
});
test("the tackle: less pull, more rope, the same work", () => { for (let n = 1; n <= 6; n++) { const t = P.tackle(n, 100); near(t.pull * t.rope(1), 100, 1e-9); } near(P.tackle(4, 100).pull, 25, 1e-9); });
test("a throw: 45 degrees goes furthest without air, less with it, and the arm's energy is all there", () => {
  const v = 20, R = (d, o) => P.flight(v, d, o).range; near(R(45), v * v / P.G, 0.02); near(R(30), R(60), 0.02); assert.ok(R(45) > R(40) && R(45) > R(50));
  const f = P.flight(v, 60); near(f.top, (v * Math.sin(60 * RAD)) ** 2 / (2 * P.G), 0.01); near(f.speed, v, 0.05, "it lands as fast as it left"); assert.ok(R(45, { k: 0.01 }) < R(45) * 0.9); assert.ok(R(40, { k: 0.02 }) > R(48, { k: 0.02 }), "with air the best angle is lower");
  near(0.5 * 1200 * 0.8 ** 2, 0.5 * 3 * P.drawn(0.8) ** 2, 1e-9);
});
test("the moon stands where the eclipses say it did", () => {   // an eclipse of the sun is a new moon, of the moon a full one: NASA eclipse catalogues (times of greatest eclipse, UT)
  const off = (iso, a) => { const d = P.moon(Date.parse(iso)).angle - a; return ((d + 540) % 360) - 180; };
  for (const [t, a] of [["2017-08-21T18:26Z", 0], ["2024-04-08T18:17Z", 0], ["2026-08-12T17:46Z", 0], ["2022-05-16T04:12Z", 180], ["2025-03-14T06:59Z", 180], ["2026-03-03T11:34Z", 180]]) assert.ok(Math.abs(off(t, a)) < 0.9, `${t}: ${off(t, a)}`);
  const n = P.nextPhase(Date.parse("2026-08-01T00:00Z"), 0); near(n / 36e5, Date.parse("2026-08-12T17:37Z") / 36e5, 2, "next new moon"); assert.equal(P.moon(n).name, "New moon"); assert.ok(P.moon(Date.parse("2025-03-14T06:59Z")).lit > 0.995);
});
test("the water clock empties as Torricelli says, and the fourth-root bowl falls evenly", () => {
  const o = { H: 0.4, R: 0.1, hole: 0.002, shape: "straight" }, d = P.drain(o); near(d.time, (0.1 / 0.002) ** 2 / 0.62 * Math.sqrt(2 * 0.4 / P.G), 1e-6); near(d.level(d.time / 2), 0.1, 1e-9, "half the time, a quarter of the water");
  const e = P.drain({ ...o, shape: "even" }); near(e.level(e.time / 2), 0.2, 1e-9); near(e.when(e.level(100)), 100, 1e-6);
  for (const shape of ["straight", "cone", "even"]) { const q = P.drain({ ...o, shape }); let h = 0.4, t = 0; while (t < q.time * 0.7) { h -= 0.62 * Math.PI * 0.002 ** 2 * Math.sqrt(2 * P.G * h) / (Math.PI * q.radius(h) ** 2) * 0.05; t += 0.05; } near(h, q.level(t), 0.0006, shape); }
});
test("a wave in the tank travels at its speed and never grows on its own", () => {
  const t = P.tank(240, 160, { c: 0.5, edge: 0 }), peak = () => { let m = 0; for (const v of t.u) m = Math.max(m, Math.abs(v)); return m; };
  t.add(60, 80, 3, 1); const m0 = peak(); const front = () => { let x = 235; while (x > 60 && Math.abs(t.u[80 * 240 + x]) < 0.03) x--; return x; };
  for (let i = 0; i < 60; i++) t.step(); const a = front(); for (let i = 0; i < 120; i++) t.step(); near((front() - a) / 120, 0.5, 0.03, "cells a step");
  for (let i = 0; i < 4000; i++) t.step(); assert.ok(peak() < m0, `${peak()} after ${m0}`);
});
test("every model on the shelf has a picture, a question, a reason and a place in the player", () => {
  const D = new URL("../../pillars/archimedes/", import.meta.url), shelf = fs.readFileSync(new URL("shelf.js", D), "utf8"), play = fs.readFileSync(new URL("play.js", D), "utf8");
  const ids = [...shelf.slice(shelf.indexOf("const ITEMS"), shelf.indexOf("const play =")).matchAll(/(\w+): \["/g)].map((m) => m[1]), made = [...play.matchAll(/add\(\{ id: "(\w+)", name: "[^"]+", ask: "[^"]+\?", tip: "[^"]+",\s+why: "[^"]{60,}"/g)].map((m) => m[1]);
  assert.equal(ids.length, 12); assert.deepEqual([...ids].sort(), [...made].sort()); const rows = [...shelf.matchAll(/items: \[([^\]]+)\]\.map\(item\)/g)].flatMap((m) => JSON.parse(`[${m[1]}]`)); assert.deepEqual([...rows].sort(), [...ids].sort());
  for (const id of ids) assert.ok(fs.statSync(new URL(`thumbs/${id}.webp`, D)).size < 40000, id);
});
