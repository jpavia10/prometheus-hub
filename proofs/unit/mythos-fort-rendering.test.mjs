import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { skyAt } from "../../pillars/mythos/fort/js/sky.js";
import { OBJ_FRAG, TREE_FRAG } from "../../pillars/mythos/fort/js/glsl.js";
import { Scene } from "../../pillars/mythos/fort/js/scene.js";
import { Eye } from "../../pillars/mythos/fort/js/eye.js";

test("night skyAt(0) is lifted for legibility while daytime skyAt(14) is unchanged", () => {
  const mid = skyAt(0);
  const noon = skyAt(14);
  assert.ok(mid.sunCol[0] >= 0.28 && mid.sunCol[2] >= 0.65, "midnight moonlight lifted");
  assert.ok(mid.sky[2] >= 0.30 && mid.gnd[2] >= 0.12, "midnight sky and bounce lifted");
  assert.ok(mid.expo >= 1.40, "midnight exposure lifted");
  assert.ok(mid.sunCol[2] > mid.sunCol[0] * 1.8, "cool blue night palette preserved");
  assert.deepEqual(noon.sunCol, [3.15, 2.8, 2.24], "midday sunCol untouched");
  assert.equal(noon.expo, 0.61, "midday exposure untouched");
});

test("OBJ_FRAG and TREE_FRAG skip snow coating on ghosts and boost contrast on snow", () => {
  assert.match(OBJ_FRAG, /uSnow>\.01&&vSeed>=0\.&&uGhost\.a<=0\./);
  assert.match(OBJ_FRAG, /smoothstep\(\.05,\.6,uSnow\)/);
  assert.match(TREE_FRAG, /\(uGhost\.a>0\.\?0\.:uSnow\)/);
  assert.match(TREE_FRAG, /smoothstep\(\.05,\.6,uSnow\)/);
});

test("Scene.view() lifts pitch over steep mountain ridges and leaves flat town views unchanged", () => {
  const flatCtx = {
    cam: { x: 2500, y: 2500, z: 24, yaw: Math.PI / 4, pitch: 0 },
    w: 390, h: 844,
    U: { uMid: { value: { set() {} } } },
    land: { heightAt: () => 2 },
  };
  Scene.prototype.view.call(flatCtx);
  const flatPitch = flatCtx.cam.pitch;
  assert.ok(flatPitch > 0.6 && flatPitch < 0.72, `flat town pitch unchanged (${flatPitch})`);

  const mtnCtx = {
    cam: { x: 2600, y: 400, z: 24, yaw: 0, pitch: 0 },
    w: 390, h: 844,
    U: { uMid: { value: { set() {} } } },
    land: { heightAt: (x, y) => (y > 410 ? 60 : 5) },
  };
  Scene.prototype.view.call(mtnCtx);
  assert.ok(mtnCtx.cam.pitch > flatPitch + 0.35, `mountain ridge lifts pitch (${mtnCtx.cam.pitch} vs ${flatPitch})`);
  assert.ok(mtnCtx.cam.pitch <= 1.52, "pitch stays within upper clamp");
});

test("Scene.chunk dedupes waiting chunks via lackAt and Eye.grass caches by quantized tile", () => {
  let builds = 0;
  const ctx = {
    chunks: new Map(),
    stale: new Set(),
    maker: { made: 1 },
    late: () => false,
    buildChunk() { builds++; this.lack = true; return null; },
  };
  const plot = { i: 0, x0: 2400, y0: 2400 };
  Scene.prototype.chunk.call(ctx, plot, 1, 1);
  Scene.prototype.chunk.call(ctx, plot, 1, 1);
  assert.equal(builds, 1, "chunk does not spin-rebuild while maker.made is unchanged");
  ctx.maker.made = 2;
  Scene.prototype.chunk.call(ctx, plot, 1, 1);
  assert.equal(builds, 2, "chunk retries once maker.made advances");

  // Eye.grass cache check
  let heightCalls = 0, addCalls = 0;
  const eyeCtx = {
    at: [2500, 0, 2500],
    f: [0, 0, -1],
    S: {
      land: { plotAt: () => null, heightAt: () => { heightCalls++; return 1; } },
      roadAt: () => 10,
      B: { tuft: { list: { add() { addCalls++; } } } },
    },
  };
  Eye.prototype.grass.call(eyeCtx);
  const firstCalls = heightCalls;
  assert.ok(firstCalls > 0);
  Eye.prototype.grass.call(eyeCtx);
  assert.equal(heightCalls, firstCalls, "second Eye.grass call at same quantized tile reuses cache");
  assert.equal(addCalls, 2);

  const src = fs.readFileSync(new URL("../../pillars/mythos/fort/js/scene.js", import.meta.url), "utf8");
  assert.match(src, /tryBatch\(key, lod\)/);
  // Planning a whole town's streets inside a frame is only for a drawing with no time budget (tests). In the running game it never
  // happens there: it goes through walks, a few rows at a time (mythos-fort-smooth.test.mjs).
  assert.match(src, /if \(!p\.folk && !this\.budget\) p\.folk = this\.streets\(p\); if \(!p\.folk \|\| p\.walked\) this\.walks\.add\(p\);/);
  assert.equal(src.split("this.streets(p)").length - 1, 1, "and nowhere else");
});
