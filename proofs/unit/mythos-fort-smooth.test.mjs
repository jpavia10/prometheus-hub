/* fort170: no black frame when the detail changes, and no frame that does everything at once (js/scene.js, js/still.js; Joseph, 29 Dec 2026:
   "random black flashes like frame drops ... especially at the beginning"). The order of things is told here with stand-ins; what it looks like and what it costs was measured in a browser (docs/agents/handoffs/claude-smooth-frames.md). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const at = "../../pillars/mythos/fort/js/", { Still, STRIPS, GROW, Sheet } = await import(at + "still.js"), { Scene } = await import(at + "scene.js"), { GROUND_FRAG } = await import(at + "glsl.js");

test("the canvas is given a new size only just before a picture is drawn on it", () => {
  const did = [], canvas = { width: 300, height: 150 }, S = Object.create(Scene.prototype);
  Object.assign(S, { canvas, spots: [], w: 1, h: 1, dpr: 1, renderer: { setSize: (w, h) => { canvas.width = w; canvas.height = h; did.push("wiped"); } } });
  S.resize(400, 800, 1.5);
  assert.deepEqual(did, [], "nothing is wiped while the last picture is still the one to be shown"); assert.equal(S.w, 400); assert.equal(S.dpr, 1.5); assert.equal(S.dirty, true);
  S.fit(); assert.deepEqual(did, ["wiped"]); assert.deepEqual([canvas.width, canvas.height], [600, 1200]); assert.equal(S.sizing, null);
  S.dirty = false; S.resize(400, 800, 1.5); assert.equal(S.sizing, null, "told the same size again, it does nothing"); assert.equal(S.dirty, false);
  const body = Scene.prototype.frame.toString(); assert.ok(body.indexOf("this.fit()") > 0 && body.indexOf("this.fit()") < body.indexOf("this.view()"), "and a frame gives it before anything is worked out or drawn");
});

/* the picture that is slid, with a scene that only counts */
const still = () => {
  const S = { opts: {}, U: { uCutBox: { value: { z: 0 } } }, w: 400, h: 800, every: 1, cam: { z: 26, yaw: 0 }, canvas: { width: 400, height: 800 }, aimed: { su: 0, sv: 0 }, spots: [], dirty: false, soft: false, more: false }, P = new Still(S, { Batch: null, matOf: () => "obj", own: new Set(), vert: "", mk: () => ({}), frag: GROUND_FRAG });
  const seen = { strips: 0, most: 0, begun: 0 }; P.sign = () => "same"; P.turf = { drop() {}, begin() {} }; P.sizes = () => { P.mx = 40; P.my = 64; }; P.covers = (p) => !!p; P.hop = () => false;
  P.begin = (z = S.cam.z) => { seen.begun++; P.job = { i: 0, z, su: 0, sv: 0, mx: 40, my: 64, age: 0, w: 480, h: 928 }; };
  P.strip = () => { seen.strips++; const p = P.job; if (++p.i >= STRIPS) { P.job = null; P.now = p; } };
  const frame = () => { const n = seen.strips, r = P.step(); seen.most = Math.max(seen.most, seen.strips - n); S.dirty = false; return r; };
  return { S, P, seen, frame };
};
test("the first picture is painted a few strips a frame, and until it is there the scene is drawn as it is", () => {
  const { P, seen, frame } = still(); let whole = 0; while (!frame() && whole < 60) whole++;
  assert.ok(P.now, "there is a picture in the end"); assert.ok(whole <= 4 + STRIPS / GROW, `and soon: after ${whole} frames`); assert.ok(seen.most <= GROW, `${seen.most} strips in one frame`); assert.equal(seen.begun, 1);
});
test("when the town changes the old picture is not shown again, and the new one is not painted in one go", () => {
  const { S, P, seen, frame } = still(); for (let i = 0; i < 40; i++) frame(); const old = P.now; assert.ok(old); seen.most = 0; S.dirty = true;
  assert.equal(frame(), false, "that very frame shows the scene as it now is"); assert.notEqual(P.now, old); assert.equal(P.was, null); let n = 0; while (!frame() && n < 60) n++;
  assert.ok(P.now && P.now !== old); assert.ok(seen.most <= GROW, `${seen.most} strips in one frame`); assert.ok(n <= 4 + STRIPS / GROW);
});
test("no zoom, slow or fast, in or out, paints a whole picture in one frame", () => {
  for (const by of [.90, .955, .985, 1.015, 1.045, 1.10]) { const { S, P, seen, frame } = still(); for (let i = 0; i < 40; i++) frame(); P.covers = (p) => !!p && S.cam.z / p.z > .84 && S.cam.z / p.z < 3; seen.most = 0; for (let i = 0; i < 50; i++) { S.cam.z *= by; frame(); } assert.ok(seen.most <= STRIPS / 2, `${by}: ${seen.most} strips in one frame`); }
});
test("a longer sheet of ground sends only its new rows, and holds the same triangles as one cut at once", () => {
  const a = new Sheet(10, 8), b = new Sheet(10, 8), ix = a.geo.index; a.cut(3, 2); ix.clearUpdateRanges(); a.cut(3, 5); assert.deepEqual(ix.updateRanges, [{ start: 3 * 2 * 6, count: 3 * 3 * 6 }]); b.cut(3, 5); assert.deepEqual([...ix.array.slice(0, 90)], [...b.geo.index.array.slice(0, 90)]);
  ix.clearUpdateRanges(); a.cut(3, 4); assert.deepEqual(ix.updateRanges, [], "a shorter one has nothing to send"); a.cut(4, 4); b.cut(4, 4); assert.deepEqual([...ix.array.slice(0, 96)], [...b.geo.index.array.slice(0, 96)], "another width is cut anew");
});
test("everything is sent to the graphics card and drawn with once before the loading screen goes", () => {
  const s = readFileSync(new URL(at + "scene.js", import.meta.url), "utf8"), m = readFileSync(new URL(at + "main.js", import.meta.url), "utf8"); assert.match(s, /if \(more\.length\) this\.prime\(c\)/); const warm = m.indexOf("S.warm([C.T.man"); assert.ok(warm > m.indexOf("await S.scans("), "after the photographs have come"); assert.ok(warm < m.indexOf('bt.classList.add("off")'), "and before the screen is lifted");
});
test("who walks where is worked out a little at a time, and comes to the same", () => {
  const S = Object.create(Scene.prototype), road = (x, y) => (y === 5 || x === 7 ? 1 : 0), p = { used: [0, 0, 30, 30] }; Object.assign(S, { spots: [], walks: new Set([p]), runs: { beats: () => [] }, land: { tile: () => 0, heightAt: () => 0 } });
  S.land.tile = (x, y) => (x >= 0 && y >= 0 && x <= 30 && y <= 30 && road(x, y) ? S.land.road : 0); const { IDX } = land; S.land.road = IDX.road; const once = S.streets(p); assert.ok(once.length > 2);
  let turns = 0; while (S.stroll(() => true) && turns < 500) turns++; assert.ok(turns > 20, "in many small turns"); assert.deepEqual(p.folk, once); assert.equal(S.walks.size, 0); assert.equal(S.dirty && S.soft, true, "and it is put into the picture without starting that anew");
});
const land = await import(at + "land.js");
