/* The sawmill's crew (js/sawcrew.js, crewkit.js): what is seen at the mill is what the mill does. Joseph, 30 Dec 2026: "log feed, saw motion, workers completing tasks with their own animations"; nobody jumps, blinks out or stops in mid-stroke */
import test from "node:test";
import assert from "node:assert/strict";
import { RIGS } from "../../pillars/mythos/fort/js/wardrobe.js";
import { Mill, PIT, STAGE, WORTH, bundle, tall } from "../../pillars/mythos/fort/js/sawcrew.js";
import { hold, grip, gripOn, ARM } from "../../pillars/mythos/fort/js/crewkit.js";
import { LOT, SKID, deckX, stageX, train, cutting, DRIVE } from "../../pillars/mythos/fort/js/milldrive.js";
import { stillOut } from "../../pillars/mythos/fort/js/yardstock.js";
import { ASIDE } from "../../pillars/mythos/fort/js/woodkit.js";
import { MAN_VERT } from "../../pillars/mythos/fort/js/army-gl.js";
import { Mesh } from "../../pillars/mythos/fort/js/build.js";

const HZ = 30, MORE = [0, 1, 1.6, 2.3, 3.1, 4], many = (o) => o.beams + o.planks;
/* a mill as trades.js runs it, ten steps a second, and its crew thirty pictures a second. phase(t): "run", "full", "wait" or "still" */
function town(l, secs, phase, each) {
  const m = new Mill(l), pace = MORE[l], y = { run: null, tray: { logs: 160 }, goods: { beams: 40, planks: 40 }, why: "" }; let acc = 0, n = 0;
  const step = (now) => {
    y.why = ""; if (now === "still") return; if (now === "wait") y.tray.logs = 0; else if (now === "run" && y.tray.logs < 120) y.tray.logs += 40;
    if (!y.run) { if (now === "full") { y.why = "full"; return; } if (y.tray.logs < 40) { y.why = "wait"; return; } y.tray.logs -= 40; y.run = { t: 0, T: 24, out: n++ % 2 ? { beams: 40 } : { beams: 10, planks: 30 } }; }
    if (now === "full") { y.why = "full"; return; } y.run.t += .1 * pace; if (y.run.t >= y.run.T) { for (const g in y.run.out) y.goods[g] += y.run.out[g]; y.run = null; } if (now === "run" && many(y.goods) > 160) { y.goods.beams = Math.min(y.goods.beams, 80); y.goods.planks = Math.min(y.goods.planks, 80); }
  };
  for (let i = 0; i < secs * HZ; i++) { const t = i / HZ, now = phase(t); acc += 1 / HZ; if (acc >= .1 - 1e-9) { acc -= .1; step(now); } m.dt = i ? 1 / HZ : 0; m.tell({ run: y.run, t: y.run ? y.run.t : 0, pace: now === "still" ? 0 : pace, why: y.why, logs: y.tray.logs, goods: y.goods }); m.go(m.dt, 1); m.trim(y.goods); if (each) each(m, y, t, now); } return [m, y];
}
const grips = (w) => { const z = w.ph % 1; return w.act === 63 ? [Math.floor(w.ph / 100) / 200, z] : [Math.floor(w.ph) / 1000, z]; };

test("nobody leaps, at any grade, whatever the mill does", () => {
  const DAY = (t) => (t < 60 ? "run" : t < 95 ? "full" : t < 125 ? "run" : t < 160 ? "wait" : t < 185 ? "run" : t < 200 ? "still" : "run");
  for (const l of [1, 2, 3, 4, 5]) { const was = new Map(); town(l, 230, DAY, (m, y, t) => { for (const w of m.men) { const p = was.get(w); if (p && p.on && w.on) { const d = Math.hypot(w.u - p.u, w.v - p.v, w.h - p.h); assert.ok(d < .075, `grade ${l}, ${w.role} went ${d.toFixed(3)} in one picture at ${t.toFixed(1)} s`); } was.set(w, { u: w.u, v: w.v, h: w.h, on: w.on }); assert.ok([w.u, w.v, w.h, w.a, w.ph].every(Number.isFinite)); } }); }
});
test("whatever they hold is within their reach", () => {
  for (const l of [1, 3, 5]) town(l, 120, (t) => (t < 80 ? "run" : "full"), (m, y, t) => { for (const w of m.men) if ([60, 61, 63].includes(w.act)) { const [h, z] = grips(w), q = hold(h, z, .262, w.act === 61); assert.ok(q.arm < ARM + .05, `grade ${l}, ${w.role} at ${t.toFixed(1)} s: ${q.arm.toFixed(3)} of ${ARM.toFixed(3)}`); } });
  /* one number carries both, and the shader takes it apart again in the same way */ assert.ok(Math.abs(grip(.166, .077) - 166.077) < 1e-9); assert.equal(Math.floor(gripOn(.13, .08, Math.PI)), 26 * 100 + 50); for (const a of [60, 61, 62, 63, 64]) assert.ok(MAN_VERT.includes(`a==${a}`), `pose ${a}`);
});
test("the saw goes with both men's hands on it, and only while there is something to saw", () => {
  for (const l of [1, 3]) town(l, 130, (t) => (t < 70 ? "run" : t < 100 ? "full" : "wait"), (m) => { for (const p of m.pits) { if (!(p.w > .3)) continue; assert.ok(p.log && p.log.cut <= 1); for (const [w, at] of [[p.A, .216], [p.B, -.154]]) { assert.equal(w.act, 60); const [h, z] = grips(w); assert.ok(Math.abs(w.h + h - p.saw.y - at) < .002, "hand at the handle"); assert.ok(Math.abs(w.u + Math.sin(w.a) * z - p.saw.u) < .002); } } });
});
test("when it halts the saw runs out its stroke and the wheel runs down, and neither goes on", () => {
  for (const l of [1, 3]) { let from = null, cut = null, slow = 0; town(l, 60, (t) => (t < 30 ? "run" : "full"), (m, y, t) => { const p = m.pits.find((q) => q.log && !q.log.boards) || m.pits[0]; if (t < 30) from = p.w; else { if (p.w > 0 && p.w < from) slow++; if (t > 45) { for (const q of m.pits) assert.equal(q.w, 0); const c = m.pits.map((q) => q.log && q.log.cut); if (cut) assert.deepEqual(c, cut); cut = c; } } }); assert.ok(from === 0 || slow > 8, `${slow} pictures`); }
  let last = 1, spin = 0, n = 0; town(5, 60, (t) => (t < 25 ? "run" : "full"), (m, y, t) => { if (t < 25) { last = m.speed; return; } if (t > 40) { assert.equal(m.speed, 0); if (spin) assert.equal(m.spin, spin); spin = m.spin; return; } if (!m.running && m.gate < .5) { assert.ok(m.speed <= last + 1e-9, "it only gets slower"); assert.ok(last - m.speed < .02, "and never all at once"); if (m.speed > 0) n++; } last = m.speed; }); assert.ok(n > HZ * 2, `it takes ${n / HZ} s to come to rest`);
  /* the wheels still mesh wherever it stops */ for (const a of [0, 1.7, 40.3]) { const p = train(a), [w, i, c] = DRIVE.teeth; assert.ok(Math.abs(p.wheel * w + p.idler * i - Math.PI) < 1e-9 && Math.abs(p.idler * i + p.pinion * c - Math.PI) < 1e-9 && Math.abs(Math.hypot(p.x - DRIVE.crank, p.y - p.head) - DRIVE.rod) < 1e-9); } assert.ok(cutting({ t: 3, T: 24 }).head);
});
test("every board there is, is drawn once: in the yard, in the log, on the bearers or on a shoulder", () => {
  for (const l of [1, 2, 3, 4, 5]) {
    let most = 0; const [m, y] = town(l, 160, (t) => (t < 100 ? "run" : "full"), (m, y, t) => { const o = m.aside(); for (const g of ["beams", "planks"]) { assert.ok(o[g] >= -1e-9 && o[g] <= y.goods[g] + .5, `grade ${l}: ${o[g]} ${g} about, of ${y.goods[g]}`); } most = Math.max(most, many(o)); }); assert.ok(most >= WORTH, "they were seen on their way"); assert.equal(many(m.aside()), 0, "and when it has stopped they are all in the yard"); void y;
  }
  const y = {}, S = {}; ASIDE.set(y, { beams: 7, at: 10 }); assert.equal(stillOut(y, 10.5).beams, 7); assert.equal(stillOut(y, 14), null, "a crew nobody sees has nothing in its hands"); assert.equal(stillOut(S, 1), null);
  for (const o of [{ beams: 40, planks: 0 }, { beams: 13, planks: 27 }]) { const L = bundle(o); assert.equal(L.length, 40); assert.equal(new Set(L.map((q) => q.slice(1).map((v) => v.toFixed(4)).join())).size, 40); assert.ok(tall(o) < .13); }
});
test("a log lies by the saw for every forty timber, and a batch takes one of them", () => {
  for (const l of [1, 3, 5]) town(l, 90, () => "run", (m, y) => { const owed = m.pits.reduce((a, p) => a + p.owed.length, 0), deck = m.pits.reduce((a, p) => a + p.deck.length, 0); assert.equal(deck, Math.floor(y.tray.logs / WORTH) + owed); for (const p of m.pits) assert.ok(p.owed.length <= 1); });
});
test("starved, nobody saws and somebody sweeps; full, they sit down on the log; shut, they go home", () => {
  let swept = 0, sat = 0, home = false; town(1, 90, (t) => (t < 20 ? "run" : "wait"), (m, y, t) => { if (t > 60) { assert.equal(m.pits[0].log, null, "what was paid for was finished"); assert.equal(m.pits[0].w, 0); if (m.men.some((w) => w.tool && w.tool.kind === "broom")) swept++; } }); assert.ok(swept > HZ);
  town(1, 80, (t) => (t < 40 ? "run" : "full"), (m, y, t) => { if (t > 60 && m.pits[0].log && m.pits[0].A.act === 10) sat++; }); assert.ok(sat > HZ); town(3, 90, (t) => (t < 40 ? "run" : "still"), (m, y, t) => { if (t > 80) home = m.men.every((w) => !w.on); }); assert.ok(home);
});
test("the deck and the bearers stand on the mill's own plot, and everything they handle has a model", () => {
  for (const l of [1, 3, 5]) { for (const x of deckX(l)) assert.ok(Math.abs(x) + PIT.half < LOT.w / 2 + .01); for (const x of stageX(l)) assert.ok(Math.abs(x) + PIT.half < LOT.w / 2); } assert.ok(STAGE.v + .1 < LOT.d / 2 && SKID.front[0] < PIT.v);
  for (const k of ["millSpinLog", "millSpinBoards", "millSpinPole", "millSpinBroom", "s_board", "s_balk"]) for (const lod of [0, 1, 2]) { const B = new Mesh(lod); assert.ok(RIGS[k], k); RIGS[k](B); assert.ok(B.idx.length && B.p.every(Number.isFinite) && B.n.every(Number.isFinite), k); assert.ok(B.idx.length / 3 <= 60, `${k} is cheap`); }
});
