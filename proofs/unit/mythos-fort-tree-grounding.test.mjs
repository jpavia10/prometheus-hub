import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { treeSink, treesIn } from "../../pillars/mythos/fort/js/woods.js";

const FORT_DIR = path.resolve("pillars/mythos/fort");
const glslSrc = fs.readFileSync(path.join(FORT_DIR, "js/glsl.js"), "utf8");
const floraSrc = fs.readFileSync(path.join(FORT_DIR, "js/flora.js"), "utf8");
const sceneSrc = fs.readFileSync(path.join(FORT_DIR, "js/scene.js"), "utf8");

// Measured lowest opaque pixel (alpha >= 0.42) per 4x4 cell in art/trees-n.webp (WebGL flipY=true vUv.y)
const SCANNED_VMIN = [
  0.141, 0.141, 0.277, 0.145,
  0.197, 0.123, 0.205, 0.189,
  0.189, 0.172, 0.152, 0.254,
  0.254, 0.279, 0.166, 0.090,
];

test("fort122: TREE_FOOT_PH in flora.js and TREE_FOOT in glsl.js match and ground every scanned atlas cell", () => {
  const fm = floraSrc.match(/export const TREE_FOOT_PH = \[([^\]]+)\]/);
  assert.ok(fm, "TREE_FOOT_PH exported in flora.js");
  const floraVals = fm[1].split(",").map((v) => Number(v.trim()));
  assert.equal(floraVals.length, 16);

  const gm = glslSrc.match(/const float TREE_FOOT\[16\]=float\[16\]\(([^)]+)\)/);
  assert.ok(gm, "TREE_FOOT[16] declared in TREE_VERT");
  const glslVals = gm[1].split(",").map((v) => Number(v.trim()));
  assert.deepEqual(glslVals, floraVals, "glsl.js TREE_FOOT matches flora.js TREE_FOOT_PH");

  for (let i = 0; i < 16; i++) {
    assert.ok(
      glslVals[i] >= SCANNED_VMIN[i],
      `cell ${i} baseY (${glslVals[i]}) must be >= scanned vMin (${SCANNED_VMIN[i]}) so trunk never floats`,
    );
  }
  // Specifically verify previously floating cells (ash=2, willow=6, bare=11,12, barebirch=13)
  for (const idx of [2, 6, 11, 12, 13]) {
    assert.ok(glslVals[idx] > 0.20, `cell ${idx} lifts baseY above 0.20`);
  }
});

test("fort122: TREE_VERT disables ortho fr*tanP lift in street view (uEye.w > 0.) and uses per-cell baseY", () => {
  const m = glslSrc.match(/export const TREE_VERT = [\s\S]*?`;/);
  assert.ok(m, "TREE_VERT found");
  const vert = m[0];
  assert.match(vert, /uniform float uTanP, uCosP, uShadowPass, uTreePh;/);
  assert.match(vert, /float eye=uEye\.w>0\.\?1\.:0\.;/);
  assert.match(vert, /float fr=\(uShadowPass>\.5\|\|eye>\.5\)\?0\.:\.30\*s;/);
  assert.match(vert, /float cosP=eye>\.5\?1\.:max\(uCosP,\.18\);/);
  assert.match(vert, /float tanP=eye>\.5\?0\.:uTanP;/);
  assert.match(vert, /float baseY=uTreePh>\.5\?TREE_FOOT\[clamp\(int\(cell\+\.5\),0,15\)\]:\.20;/);
  assert.match(vert, /\(aQ\.y-baseY\)\*s/);
  assert.match(vert, /cd\.y\/cosP\+fr\*tanP/);
});

test("fort122: treeSink embeds flat trees by 0.04 and increases sink on sloped terrain", () => {
  const flatLand = { heightAt: () => 5.0 };
  const slopedLand = { heightAt: (x) => 5.0 + x * 0.8 };
  const cliffLand = { heightAt: (x) => 5.0 + x * 5.0 };

  const flatSink = treeSink(flatLand, 10, 10, 2.5);
  const slopeSink = treeSink(slopedLand, 10, 10, 2.5);
  const cliffSink = treeSink(cliffLand, 10, 10, 2.5);

  assert.equal(flatSink, 0.04);
  assert.ok(slopeSink > flatSink, `sloped sink (${slopeSink}) > flat sink (${flatSink})`);
  assert.ok(Math.abs(cliffSink - 0.22) < 1e-9, `cliff sink capped at 0.22 (got ${cliffSink})`);
});

test("fort122: treesIn applies slope-aware grounding sink and scene.js embeds placed trees by 0.04", () => {
  const makeLand = (fn) => ({
    forestAt: () => 0.9,
    heightAt: fn,
    plotAt: () => null,
    tile: () => 0,
  });
  const flat = treesIn(makeLand(() => 10), 0, 0, () => 99).trees;
  const sloped = treesIn(makeLand((x) => 10 + x * 0.9), 0, 0, () => 99).trees;
  assert.ok(flat.length > 0 && sloped.length > 0);
  const f0 = flat[0];
  const s0 = sloped.find((t) => t.key === f0.key);
  assert.ok(s0, "matching tree found");
  const flatDrop = 10 - f0.h;
  const slopedDrop = (10 + s0.x * 0.9) - s0.h;
  assert.ok(Math.abs(flatDrop - 0.04) < 1e-6);
  assert.ok(slopedDrop > flatDrop + 0.05, `sloped tree sunk deeper (${slopedDrop}) than flat (${flatDrop})`);
  assert.match(sceneSrc, /tree\(out, kind, x, y, z, size, seed\) \{ out\.tree\.push\(x, y - \.04, z,/);
});
