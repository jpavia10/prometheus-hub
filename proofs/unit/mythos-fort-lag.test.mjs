/* fort178: the lag Joseph measured on 30 Dec 2026 (7 frames a second at home, 8 to 9 in Claude's town; in his own small town too). Drawing the whole scene is the dearest thing his phone does, and since fort171 a town with
   a building site did it in every frame: the picture that is slid was begun, and begun again, and never done. Told here with stand-ins; measured in docs/agents/handoffs/claude-lag.md. */
import test from "node:test";
import assert from "node:assert/strict";
const at = "../../pillars/mythos/fort/js/", { Still, STRIPS, GROW, DEAR } = await import(at + "still.js"), { Scene } = await import(at + "scene.js"), { GROUND_FRAG } = await import(at + "glsl.js");

/* a phone on which the whole scene takes `whole` ms and a slid frame `slid`, and a town that is changed by tick(n) */
const phone = ({ whole = 110, slid = 14, every = .5, tick = () => {} } = {}) => {
  const S = { opts: {}, U: { uCutBox: { value: { z: 0 } } }, w: 400, h: 800, every, cam: { z: 26, yaw: 0 }, canvas: { width: 400, height: 800 }, aimed: { su: 0, sv: 0 }, spots: [], dirty: false, soft: false, more: false, partly: false, lists: 1, shades: 1, time: 0, laidOut: 0, fillIn() { S.laidOut++; return S.laidOut % 5 === 0; } };
  const P = new Still(S, { Batch: null, matOf: () => "obj", own: new Set(), vert: "", mk: () => ({}), frag: GROUND_FRAG }), seen = { whole: 0, slid: 0, ms: 0, row: 0, longest: 0, patched: 0 };
  P.sign = () => "same"; P.turf = { drop() {}, begin() {} }; P.sizes = () => { P.mx = 40; P.my = 64; }; P.covers = (p) => !!p; P.hop = () => false; P.patch = () => { seen.patched++; return true; };
  P.begin = (z = S.cam.z) => { P.job = { i: 0, z, su: 0, sv: 0, mx: 40, my: 64, age: 0, w: 480, h: 928, lists: S.lists, shade: S.shades }; S.dirty = S.more || false; S.partly = S.more; };
  P.strip = () => { const p = P.job; if (p.lists !== S.lists || p.shade !== S.shades) { P.job = null; return; } if (++p.i >= STRIPS) { P.job = null; P.now = p; } };
  let now = 1000; P.gauge = ((g) => () => g.call(P, now))(P.gauge); let n = 0;
  const frame = () => { tick(S, n++); const redo = P.stats.redo || 0, r = P.step(), ms = r ? slid + ((P.stats.redo || 0) - redo) * whole * 1.3 : whole; now += ms; seen.ms += ms; S.time += ms / 1000; seen[r ? "slid" : "whole"]++; seen.row = r ? 0 : seen.row + 1; seen.longest = Math.max(seen.longest, seen.row); if (!r) { S.dirty = S.more; S.partly = S.more; } return r; };
  return { S, P, seen, frame, fps: () => 1000 * (seen.whole + seen.slid) / seen.ms };
};

test("a town that is being built in does not draw the whole scene in every frame", () => {
  /* a building site moves its shadows five times a second: that is what began the picture anew */
  const site = (S) => { const k = Math.floor(S.time / .2); if (k !== S.k) { S.k = k; if (!S.held) S.shades++; } }, { seen, frame, fps, P } = phone({ tick: (S) => { S.held = !!P0.now; site(S); } }); var P0 = P; for (let i = 0; i < 200; i++) frame();
  assert.ok(seen.whole <= 3, `${seen.whole} of 200 frames drew everything`); assert.ok(fps() > 45, `${fps().toFixed(0)} frames a second`);
});
test("where it was thought to be cheap and is not, that is found out, and the picture gets done all the same", () => {
  const { seen, frame, P } = phone({ every: 1, tick: (S) => { if (!P0.now) S.shades++; } }); var P0 = P; for (let i = 0; i < 60; i++) frame(); assert.ok(P.cost > DEAR && P.dear); assert.ok(P.now, "there is a picture"); assert.ok(seen.longest <= 5, `${seen.longest} whole frames in a row`);
});
test("even where the whole scene is cheap, a picture that is begun again and again is painted at once in the end", () => {
  const { seen, frame, P } = phone({ every: 1, whole: 17, slid: 17, tick: (S) => { if (!P0.now) S.shades++; } }); var P0 = P; for (let i = 0; i < 60; i++) frame(); assert.equal(P.dear, false); assert.ok(P.now); assert.ok(seen.longest <= 16, `${seen.longest}`);
});
test("a change nobody can point to costs one heavy frame, not a dozen", () => {
  const { S, P, seen, frame } = phone(); for (let i = 0; i < 40; i++) frame(); const old = P.now, w = seen.whole; S.dirty = true; assert.equal(frame(), true, "the new picture is there in that same frame"); assert.notEqual(P.now, old, "and it is not the old one"); for (let i = 0; i < 40; i++) frame(); assert.equal(seen.whole, w);
});
test("land that is still being laid out is shown as far as it has come, and fills in", () => {
  const { S, P, seen, frame } = phone(); S.more = S.dirty = S.partly = true; for (let i = 0; i < 120; i++) frame(); assert.ok(seen.whole <= 2, `${seen.whole} whole frames`); assert.ok(S.laidOut > 80, "more of it is laid out in nearly every frame"); const p = P.now; for (let i = 0; i < 40; i++) frame(); assert.notEqual(P.now, p, "and taken into the picture now and then");
  S.more = false; S.partly = false; S.dirty = true; frame(); const last = P.now; for (let i = 0; i < 6; i++) frame(); assert.equal(P.now, last, "when all is there, nothing is begun over");
});
test("what he builds meanwhile is not taken for land that is only late", () => {
  const S = Object.create(Scene.prototype); S.spots = []; S.dirty = true; S.partly = true; S.spot(3, 4, 2, 2, 5); assert.equal(S.partly, false); assert.equal(S.spots.length, 1, "and it is known where"); S.partly = true; S.dirty = true; assert.equal(S.partly, false);
});
test("a building that goes up is painted where it stands, not with everything round it", () => {
  const { S, seen, frame, fps } = phone(); for (let i = 0; i < 30; i++) frame(); const w = seen.whole; S.news = [{ x: 5, z: 5, w: 2, d: 2, H: 3, t0: S.time, len: 2 }]; S.rising = true; for (let i = 0; i < 60; i++) frame(); S.rising = false; const n = seen.patched; for (let i = 0; i < 4; i++) frame();
  assert.equal(seen.whole, w); assert.ok(n >= 15 && n <= 22, `${n} times in 60 frames`); assert.equal(seen.patched, n + 1, "and once more when it is up"); assert.ok(fps() > 40);
});
test("a phone that draws everything in time goes on as it did: a few strips a frame", () => {
  const { P, seen, frame } = phone({ whole: 16.7, slid: 16.7, every: 1 }); let n = 0; while (!frame() && n < 60) n++; assert.ok(n <= 4 + STRIPS / GROW); assert.equal(P.stats.redo || 0, 0);
});
test("the squares the last picture had no time for are built a few at a time, and one whose models are still being made waits", () => {
  const S = Object.create(Scene.prototype), p = { i: 0 }; let made = false; Object.assign(S, { spots: [], chunks: new Map(), stale: new Set(), wild: new Map(), budget: 9, more: true, later: false, lacks: [[p, 1, 1], [p, 2, 1], [null, 3, 3]], grove(i, j, k) { this.wild.set(k, {}); }, chunk(p, i, j) { assert.ok(this.budget > 1e6, "and not given up half way"); if (i === 2 && !made) { this.more = true; return null; } this.chunks.set(p.i * 1e6 + j * 1000 + i, {}); } });
  assert.equal(S.fillIn(50), false); assert.equal(S.chunks.size, 1); assert.equal(S.wild.size, 1); assert.deepEqual(S.lacks, [[p, 2, 1]]); assert.equal(S.budget, 9); made = true; assert.equal(S.fillIn(50), true); assert.equal(S.chunks.size, 2); assert.equal(S.more, true, "it is for the next gathering to say that all is there");
});
