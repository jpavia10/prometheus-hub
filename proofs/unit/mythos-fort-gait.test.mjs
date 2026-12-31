/* How people get about (gait.js, crowd.js): nobody jumps, spins round in one picture, stops in the middle of a stroke, or is suddenly there or gone. */
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { glide, rolling, stroll, gait, LEG, person, follow, fade, told, porter, beside, towed, round, WALKS, STEP } from "../../pillars/mythos/fort/js/gait.js";
import { whereabouts } from "../../pillars/mythos/fort/js/errands.js";
import { Crowd } from "../../pillars/mythos/fort/js/crowd.js";
const DT = 1 / 60, hyp = Math.hypot, OPEN = () => true, o0 = (n, more = {}) => ({ n, dt: DT, calm: true, tall: .3, load: 0, old: 0, open: OPEN, high: () => 0, ...more });

test("a carrier the town moves ten times a second is drawn moving in every picture, and no faster than he goes", () => {
  const R = { t: 0, acc: 0 }, h = { x: 0, y: 0, a: 0, walked: 0, t: 0 }; let last = null, still = 0, most = 0;
  for (let i = 0; i < 300; i++) { R.acc += DT; if (R.acc >= STEP - 1e-9) { R.acc -= STEP; R.t += STEP; h.x += .12; h.walked += .12; } const g = glide(h, R); if (last !== null && i > 14) { const d = g.x - last; if (d < 1e-6) still++; most = Math.max(most, d); } last = g.x; }
  assert.equal(still, 0); assert.ok(most < 1.2 * DT * 1.3, `at most ${most}`);
});
test("whoever is called up a long way off is simply there, and is not flown across the town", () => {
  const R = { t: 0, acc: 0 }, h = { x: 0, y: 0, a: 0, walked: 0 }; glide(h, R); h.x = 30; R.t = .1; assert.equal(glide(h, R).x, 30);
});
test("what is paid in once a second rolls on evenly and never goes back", () => {
  const R = { t: 0, acc: 0 }, o = { turn: 0 }; let was = 0, back = 0; for (let i = 0; i < 1200; i++) { R.t += DT; if (i % 60 === 0) o.turn = (o.turn + .13) % 1; const v = rolling(o, "turn", R).turn; const d = ((v - was) % 1 + 1) % 1; if (d > .5) back++; was = v; } assert.equal(back, 0);
});
test("up and down a street: no hop, no turn on the spot, for a long time", () => {
  const w = { x0: 3, y0: 4, ux: .6, uy: .8, len: 7, side: .1, pace: .35, rest: 2, off: .3 }; let p = null; for (let t = 0; t < 200; t += DT) { const q = { ...stroll(w, t) }; if (p) { assert.ok(hyp(q.x - p.x, q.y - p.y) < .35 * DT * 1.05 + 1e-9, `at ${t}`); assert.ok(Math.abs(round(q.a, p.a)) < .12, `turns ${round(q.a, p.a)} at ${t}`); } p = q; }
});
test("an errand goes round its corners and turns at its end without a hop", () => {
  const e = { pts: [[0, 0], [4, 0], [4, 3]], len: 7, sd: .2, door: true }; let p = null; for (let t = 0; t < 120; t += DT) { const q = whereabouts(e, t); if (p) assert.ok(hyp(q.x - p.x, q.y - p.y) < .03, `at ${t}: ${hyp(q.x - p.x, q.y - p.y)}`); p = q; }
});
test("the feet go as far as he does, at a stroll and at a walk", () => {
  for (const v of [.2, .35, .5, .8, 1.1]) { const g = gait(v, .3), foot = LEG * Math.sin(g.amp) * .3, way = Math.PI * 2 / g.per; assert.ok(Math.abs(foot / way - 1) < .02, `${v}: ${foot} a round against ${way}`); }
});
test("work that is suddenly somewhere else near by: he walks there and takes no leap", () => {
  const q = person(.4); let n = 0; const at = (x, act) => follow(q, x, 0, 0, 0, act, n * .1, null, o0(++n)); for (let i = 0; i < 60; i++) at(0, 4); let was = q.x, most = 0, walked = false; for (let i = 0; i < 400; i++) { at(1.6, 4); most = Math.max(most, Math.abs(q.x - was)); was = q.x; walked = walked || WALKS(q.act); } assert.ok(most < .04, `${most}`); assert.ok(walked); assert.equal(q.x, 1.6); assert.equal(q.act, 4); assert.equal(q.vis, 1);
});
test("too far, or a wall between: he is gone from here before he is there", () => {
  const q = person(.4); let n = 0; const at = (x) => follow(q, x, 0, 0, 0, 4, n * .1, null, o0(++n)); for (let i = 0; i < 60; i++) at(0); for (let i = 0; i < 60; i++) { const x = q.x, v = q.vis; at(20); if (Math.abs(q.x - x) > .05) { assert.ok(v < .12, `seen when he went: ${v}`); assert.ok(q.vis < .12); } } assert.equal(q.x, 20);
});
test("he turns, and is not turned", () => {
  const q = person(.1); let n = 0; for (let i = 0; i < 30; i++) follow(q, 0, 0, 0, 0, 40, 0, null, o0(++n)); let most = 0; for (let i = 0; i < 90; i++) { const a = q.a; follow(q, 0, 0, 0, Math.PI, 40, 0, null, o0(++n)); most = Math.max(most, Math.abs(round(q.a, a))); } assert.ok(most < .2, `${most}`); assert.ok(Math.abs(round(q.a, Math.PI)) < .04);
});
test("when the strokes stop coming he lowers the pick and does not freeze with it in the air", () => {
  const q = person(.1); let n = 0; for (let i = 0; i < 60; i++) follow(q, 0, 0, 0, 0, 3, i * .08, ["pick"], o0(++n)); assert.equal(q.act, 3); for (let i = 0; i < 60; i++) follow(q, 0, 0, 0, 0, 3, 4.72, ["pick"], o0(++n)); assert.equal(q.act, 0); assert.deepEqual(q.gear, ["pick"]); for (let i = 0; i < 60; i++) follow(q, 0, 0, 0, 0, 3, 4.8 + i * .08, ["pick"], o0(++n)); assert.equal(q.act, 3);
});
test("no pose is cut into another: what the shader is told goes out of one before it goes into the next", () => {
  const q = person(.1); let n = 0; for (let i = 0; i < 60; i++) follow(q, 0, 0, 0, 0, 4, i * .1, null, o0(++n)); let was = told(q); for (let i = 0; i < 80; i++) { follow(q, 0, 0, 0, 0, 5, i * .1, null, o0(++n)); const v = told(q); if (Math.round(v) !== Math.round(was)) { assert.ok(was - Math.round(was) < -.3, `left at ${was}`); assert.ok(v - Math.round(v) < -.3, `came in at ${v}`); } was = v; } assert.equal(told(q), 5);
});
test("a lift is one stoop in the time the town gives it: empty hands going down, the load coming up, and the other way round when it is put down", () => {
  const up = (st, t) => ({ ...porter({ st, t, walked: 0 }, false, st === "drop" || st === "put") }); assert.equal(up("load", 1.1).has, false); assert.equal(up("load", .05).has, true); assert.equal(up("drop", .8).has, true); assert.equal(up("drop", .02).has, false); assert.equal(up("tip", .02).has, false); let p = -1; for (let t = 1.1; t > 0; t -= DT) { const v = up("load", t).ph; assert.ok(v >= p); p = v; }
  assert.equal(porter({ st: "carry", t: 0, walked: 2 }, true, true).act, 6); assert.equal(porter({ st: "go", t: 0, walked: 2 }, true, false).act, 1);
});
test("two carriers on one way and at one heap are two people, and neither hops when he stops", () => {
  const a = {}, b = {}; let A, B, p = null; for (let i = 0; i < 200; i++) { const go = i < 100; A = beside(a, 1, go, 7, DT); B = beside(b, 1, go, 9, DT); if (p) assert.ok(hyp(A.x - p[0], A.y - p[1]) < .04); p = [A.x, A.y]; if (i === 90 || i === 199) assert.ok(hyp(A.x - B.x, A.y - B.y) > .02, `${i}`); }
});
test("a cart that has to go back comes round in a bow", () => {
  const h = {}; towed(h, 0, 0, 0, -.6, DT); let was = 0, most = 0; for (let i = 0; i < 150; i++) { const q = towed(h, 0, 0, 0, .6, DT); most = Math.max(most, Math.abs(round(q.yaw, was))); was = q.yaw; assert.ok(Math.abs(hyp(q.bx, q.by) - .6) < 1e-6); } assert.ok(most < .06, `${most}`); assert.ok(Math.abs(round(was, Math.PI)) < .06);
});

/* the crowd itself, with a picture that is only numbers */
const town = (n = 6) => {
  const L = Array.from({ length: n }, (_, i) => ({ id: i + 1, m: 0, w: i < 3 ? "mill" : null, s: 0, age: 30 })), people = { stamp: 1, L, age: (p) => p.age, look: () => ({ who: "man", k: 1, coat: 0 }), block: () => null, by: (i) => L[i - 1] };
  const drawn = [], S = { time: 0, cam: { x: 0, y: 0, z: 40, yaw: 0 }, w: 400, h: 800, hits: [], U: { uTime: { value: 0 } }, project: (x, h, y) => [200 + (x - S.cam.x) * 40, 400 + (y - S.cam.y) * 40] }, c = new Crowd(S, { heightAt: () => 0 }); c.realm = { people, look: (x, y) => 0 };
  const T = { crew: (n) => n, under: "under", push: (b, A) => { if (b === "man") drawn.push([A[0], A[2]]); } };
  const frame = (f) => { S.time += DT; S.U.uTime.value = S.time; S.hits.length = 0; drawn.length = 0; c.begin(T, .26, 1); f(); c.leave((p) => p[0] > -14 && p[1] > -14 && p[0] < 414 && p[1] < 826); return drawn.map((q) => q.slice()); };
  return { c, S, L, people, frame, work: (role, x, y, act = 4) => { const p = c.part(role, (q) => q.w === "mill"); if (p) c.put("man", x, y, 0, 0, act, S.time * 5, .5, [0, 0, 0], null, 1, p); return p; } };
};
test("a part stays with the one who has it while it is played", () => {
  const t = town(); let who = null; for (let i = 0; i < 900; i++) t.frame(() => { const p = t.work("mill/1", 0, 0); if (who) assert.equal(p, who); who = p; t.work("mill/2", 1, 0); });
});
test("nobody is drawn in two places in one picture", () => {
  const t = town(); let n; for (let i = 0; i < 30; i++) n = t.frame(() => { const p = t.work("mill/1", 0, 0); t.c.put("man", 3, 3, 0, 0, 1, 0, .5, [0, 0, 0], null, 1, p); }).length; assert.equal(n, 1);
});
test("when the shop stops its man goes in at the nearest door, on his feet, and is not cut off", () => {
  const t = town(); t.c.doors = new Map([[2 * 8192 + 0, [2.3, .3]]]); for (let i = 0; i < 40; i++) t.frame(() => t.work("mill/1", 0, 0)); let p = null, far = 0, n = 0; for (let i = 0; i < 900; i++) { const D = t.frame(() => {}); if (!D.length) break; n++; if (p) assert.ok(hyp(D[0][0] - p[0], D[0][1] - p[1]) < .04, `picture ${i}`); p = D[0]; far = p[0]; } assert.ok(n > 120, `gone after ${n} pictures`); assert.ok(far > 2.2, `last seen at ${far}`);
});
test("whoever is wanted comes out of a door near by; without one, or at the edge of the picture, he is there", () => {
  const t = town(); t.c.doors = new Map([[2 * 8192 + 0, [2.3, .3]]]); for (let i = 0; i < 5; i++) t.frame(() => {}); let first = null, last; for (let i = 0; i < 400; i++) { const D = t.frame(() => t.work("mill/1", 0, 0)); if (D.length && !first) first = D[0]; last = D[0]; } assert.ok(first[0] > 2, `first at ${first[0]}`); assert.ok(hyp(...last) < .01);
});
test("when he looks elsewhere the people of the place he left are free for the one he looks at", () => {
  const t = town(3); for (let i = 0; i < 60; i++) t.frame(() => { for (let j = 0; j < 3; j++) assert.ok(t.work("a" + j, j, 0)); }); t.S.cam.x = 30; let got = null; for (let i = 0; i < 60 && !got; i++) t.frame(() => { got = t.work("b0", 30, 5); }); assert.ok(got, "somebody within a second");
});
test("somebody who changes his work does not keep the old part", () => {
  const t = town(); let p; for (let i = 0; i < 10; i++) t.frame(() => { p = t.work("mill/1", 0, 0); }); p.w = "forge"; t.people.stamp++; let q; t.frame(() => { q = t.work("mill/1", 0, 0); }); assert.notEqual(q, p);
});
test("the same people cost no search of the whole town when nobody is left for a part", () => {
  const t = town(1); let asked = 0; for (let i = 0; i < 120; i++) t.frame(() => { for (let j = 0; j < 5; j++) t.c.part("x" + j, () => { asked++; return false; }); }); assert.ok(asked < 200, `${asked} questions in two seconds`);
});
test("the small figures seen from far off stay away while people are seen close, also when the scene is gathered afresh", () => {
  const src = readFileSync(new URL("../../pillars/mythos/fort/js/crowd.js", import.meta.url), "utf8"), at = src.indexOf("const aloof = "), fn = new Function(src.slice(at, src.indexOf("\n", at)) + "; return aloof;")(), m = { visible: true, layer: 0, layers: { set: (n) => { m.layer = n; } } }, b = { meshes: [m], list: { n: 3 } };
  fn(b, false); assert.equal(m.visible, false); m.visible = true; /* scene.js, commit */ assert.equal(m.layer, 1); fn(b, true); assert.equal(m.visible, true); assert.equal(m.layer, 0);
});
test("in a gown nobody strides out so far that it stands behind like a sail", () => {
  const run = (gown) => { const q = person(.3); for (let i = 1; i < 200; i++) follow(q, i * .024, 0, 0, Math.PI / 2, 1, i, null, o0(i, { gown })); return q.amp; }; assert.ok(run(true) <= .6 + 1e-9, `${run(true)}`); assert.ok(run(false) > .8);
});
test("somebody on his way off can still be tapped, for as long as he is seen", () => {
  const t = town(); t.c.doors = new Map([[2 * 8192 + 0, [2.3, .3]]]); let who; for (let i = 0; i < 40; i++) t.frame(() => { who = t.work("mill/1", 0, 0); }); for (let i = 0; i < 100; i++) { t.frame(() => {}); assert.equal(t.S.hits.length, 1); assert.equal(t.S.hits[0][0], who); }
});
test("whoever is seen walking off is not called to work across the town until he is out of sight, except by name", () => {
  const t = town(1), door = [2.3, .3]; t.c.doors = new Map([[2 * 8192 + 0, door]]); for (let i = 0; i < 40; i++) t.frame(() => t.work("mill/1", 0, 0)); let last = null, got = 0; for (let i = 0; i < 900 && !got; i++) { const D = t.frame(() => { if (t.work("far", 0, 9)) got = i; }); if (!got && D.length) last = D[0]; } assert.ok(got > 100, `taken after ${got}`); assert.ok(hyp(last[0] - door[0], last[1] - door[1]) < .2, `last seen at ${last}`);
  const u = town(1); for (let i = 0; i < 40; i++) u.frame(() => u.work("mill/1", 0, 0)); let called; u.frame(() => {}); u.frame(() => { u.c.cast.clear(); u.c.free.add(u.L[0]); called = u.c.part("court1", (p) => p === u.L[0]); }); assert.equal(called, u.L[0]);
});
test("with no door near he steps out of the way before he waits: he does not stand in whoever takes his place", () => {
  const t = town(2); t.c.doors = new Map(); for (let i = 0; i < 40; i++) t.frame(() => t.work("mill/1", 0, 0)); let n = 0, together = 0; for (let i = 0; i < 1500; i++) { const D = t.frame(() => { t.c.put("man", 0, 0, 0, 0, 4, t.S.time * 5, .5, [0, 0, 0], null, 1, t.L[1]); }); if (D.length < 2) continue; n++; if (hyp(D[0][0] - D[1][0], D[0][1] - D[1][1]) < .1) together++; } assert.ok(n > 240, `he waited ${n} pictures`); assert.ok(together < 100, `${together} pictures one in the other`);
});
