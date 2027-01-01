/* fort181: where drawing is dear, the shadow of what he sees from close by is cast by the plainer model of the same thing (js/scene.js; Joseph's phone, 30 Dec 2026: 9 frames a second in Claude's town, close up). */
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../kit/vendor/three/build/three.module.min.js";
const at = "../../pillars/mythos/fort/js/", { Scene, Batch, toGeometry } = await import(at + "scene.js"), { Mesh } = await import(at + "build.js"), { model } = await import(at + "draw.js");
const make = (key, lod) => { const B = new Mesh(lod); model(B, key); return toGeometry(B); }, tris = (g) => g.index.count / 3;
const town = (dear = true) => {
  const S = Object.create(Scene.prototype), asked = []; Object.assign(S, { slide: { dear }, eye: null, batches: new Map(), geoCache: new Map(), maker: { ask: (kind, name, lod) => asked.push(name + "|" + lod) } }); const main = new THREE.Scene(), shade = new THREE.Scene(), mat = new THREE.MeshBasicMaterial();
  const stand = (key, lod, n) => { const g = make(key, lod); S.geoCache.set(key + "|" + lod, g); const b = new Batch(g, [[main, mat, 1], [shade, mat, 0]]); for (let i = 0; i < n; i++) b.list.push(i * 5, 0, 0, 0, 0, i, 0, 1); b.commit(); S.batches.set(key + "|" + lod, b); return b; };
  return { S, stand, asked };
};
test("the shadow is cast by the plainer model, and what he sees is not", () => {
  const { S, stand } = town(), b = stand("big_manor:3", 0, 8), plain = make("big_manor:3", 1); S.geoCache.set("big_manor:3|1", plain); S.plainly();
  assert.equal(b.meshes[0].geometry, b.geo); assert.notEqual(b.meshes[1].geometry, b.geo); assert.equal(tris(b.meshes[1].geometry), tris(plain)); assert.ok(tris(plain) < tris(b.geo) / 2, "less than half the triangles");
});
test("it stands in the same places, also when more are built and when the list has to grow", () => {
  const { S, stand } = town(), b = stand("big_manor:3", 0, 8); S.geoCache.set("big_manor:3|1", make("big_manor:3", 1)); S.plainly();
  for (const n of [9, 200, 3]) { b.reset(); for (let i = 0; i < n; i++) b.list.push(i, 1, 2, 3, 0, 0, 0, 1); b.commit(); const g = b.meshes[1].geometry; assert.equal(g.instanceCount, n); assert.equal(g.attributes.iA, b.geo.attributes.iA); assert.equal(g.attributes.iB, b.geo.attributes.iB); assert.ok(g.attributes.iA.array.length >= n * 4); }
});
test("until the plainer one is there it is asked for, once a picture at most, and the shadow is its own", () => {
  const { S, stand, asked } = town(), b = stand("big_library:4", 0, 2); S.plainly(); assert.deepEqual(asked, ["big_library:4|1"]); assert.equal(b.meshes[1].geometry, b.geo);
});
test("where drawing is cheap, or he walks in the street, nothing changes, and it goes back when it becomes so", () => {
  const { S, stand, asked } = town(false), b = stand("big_manor:3", 0, 8); S.geoCache.set("big_manor:3|1", make("big_manor:3", 1)); S.plainly(); assert.equal(b.meshes[1].geometry, b.geo); assert.equal(asked.length, 0);
  S.slide.dear = true; S.plainly(); assert.notEqual(b.meshes[1].geometry, b.geo); S.eye = {}; S.plainly(); assert.equal(b.meshes[1].geometry, b.geo); S.eye = null; S.plainly(); assert.notEqual(b.meshes[1].geometry, b.geo); S.slide.dear = false; S.plainly(); assert.equal(b.meshes[1].geometry, b.geo);
});
test("the plainer model is about as large, so its shadow falls where it did", () => {
  for (const key of ["big_manor:3", "big_library:4", "big_chapel:5", "big_keep:4", "big_barracks:3", "big_townhall:4", "roundhouse:2", "beehive:2", "big_greenhouse:5"]) { const box = (l) => { const g = make(key, l); g.computeBoundingBox(); return g.boundingBox; }, a = box(0), b = box(1); for (const ax of ["x", "y", "z"]) for (const side of ["min", "max"]) assert.ok(Math.abs(a[side][ax] - b[side][ax]) < .3, `${key} ${side} ${ax}: ${a[side][ax].toFixed(2)} and ${b[side][ax].toFixed(2)}`); }
});
