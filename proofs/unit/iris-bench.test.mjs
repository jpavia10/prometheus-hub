/* Iris (V4.2): the comparison bench. Which files it opens, one frame for two sizes, a zoom that keeps the point under the
   finger, decisions that need a reason, keep both fingerprints and never store the picture, an import that never replaces,
   and the promotion reconciled. Synthetic records only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const B = require("../../pillars/iris/bench.js");
const json = (p) => JSON.parse(readFileSync(new URL("../../" + p, import.meta.url), "utf8"));
const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const V = (c, w = 1200, h = 800, extra = {}) => ({ name: c + ".png", type: "image/png", bytes: 1000 + w, width: w, height: h, sha: c.repeat(64).slice(0, 64), ...extra });

test("the bench opens raster pictures and refuses SVG, empty and oversized files", () => {
  assert.equal(B.accept("a.png", "image/png", 10), null);
  assert.equal(B.accept("a.webp", "image/webp", 10), null);
  assert.match(B.accept("a.svg", "image/svg+xml", 10), /script/);
  assert.match(B.accept("a.pdf", "application/pdf", 10), /PNG, JPEG/);
  assert.match(B.accept("a.png", "image/png", 0), /empty/);
  assert.match(B.accept("a.png", "image/png", B.LIMIT.bytes + 1), /60 MB/);
});

test("two sizes share one frame, and a zoom keeps the point under the finger", () => {
  const f = B.fit(600, 400, 1200, 800), g = B.fit(600, 400, 800, 800);
  assert.deepEqual([f.s, f.x, f.y], [0.5, 0, 0]);
  assert.deepEqual([g.w, g.h, g.x], [400, 400, 100]);
  const v0 = { z: 1, x: 0, y: 0, bw: 600, bh: 400 };
  const v1 = B.zoomAt(v0, 2, 300, 200);
  assert.deepEqual([v1.z, v1.x, v1.y], [2, -300, -200]);   /* the centre stays the centre */
  assert.equal((300 - v1.x) / v1.z, 300);
  assert.equal(B.zoomAt(v1, 100, 0, 0).z, 16);             /* clamped */
  assert.deepEqual(B.zoomAt(v1, 0.01, 0, 0), { z: 1, x: 0, y: 0, bw: 600, bh: 400 });
  assert.deepEqual(B.clampView({ z: 2, x: 50, y: -999 }, 600, 400), { z: 2, x: 0, y: -400, bw: 600, bh: 400 });
});

test("a decision needs both versions, a choice and, for A or B, a reason; it keeps both fingerprints and no picture", () => {
  const a = V("a", 1200, 800, { tool: "Render 1", source: "harbour at dusk" }), b = V("b", 2048, 1024);
  assert.match(B.decide({ a, choice: "a", reason: "x" }).error, /both versions/);
  assert.match(B.decide({ a, b, choice: "maybe" }).error, /Choose/);
  assert.match(B.decide({ a, b, choice: "b", reason: "  " }).error, /Say why/);
  assert.ok(B.decide({ a, b, choice: "neither" }).decision);
  const d = B.decide({ id: "d1", at: "2026-12-17T07:00:00Z", title: "Harbour", a: { ...a, dataUrl: "data:image/png;base64,AAAA" }, b, choice: "a", reason: "Softer light on the water", viewed: ["wipe", "difference", "bogus"] }).decision;
  assert.equal(d.a.sha, a.sha); assert.equal(d.b.sha, b.sha);
  assert.equal(d.a.dataUrl, undefined);                    /* provenance only */
  assert.equal(d.a.tool, "Render 1");
  assert.deepEqual(d.viewed, ["wipe", "difference"]);
  assert.equal(B.describe(a, b), "A is 1200 × 800, B is 2048 × 1024; both are fitted to the same frame. A is 2 KB (png), B is 3 KB (png).");
  assert.equal(B.describe(a, a), "These are the same file, byte for byte.");
  assert.deepEqual(B.check(d, a, b), { a: true, b: true, swapped: false });
  assert.deepEqual(B.check(d, b, a), { a: false, b: false, swapped: true });
});

test("import adds decisions by id, never replaces, and refuses damage whole", () => {
  const d1 = B.decide({ id: "d1", a: V("a"), b: V("b"), choice: "a", reason: "r" }).decision;
  const d2 = B.decide({ id: "d2", a: V("c"), b: V("d"), choice: "both", reason: "" }).decision;
  const p = B.plan([d1], B.envelope([{ ...d1, reason: "changed elsewhere" }, d2]));
  assert.deepEqual(p.add.map((d) => d.id), ["d2"]);
  assert.equal(p.kept, 1);
  assert.deepEqual(B.plan([], { schema: "iris-decision/1", decision: d1 }).add.map((d) => d.id), ["d1"]);
  assert.match(B.plan([], { schema: "iris-decisions/1", decisions: [d1, d1] }).error, /share an id/);
  assert.match(B.plan([], { schema: "iris-decisions/1", decisions: [{ ...d1, a: { ...d1.a, sha: "nope" } }] }).error, /isn't complete/);
  assert.match(B.plan([], { schema: "other" }).error, /isn't an Iris/);
});

test("promotion: Iris is live everywhere it is counted, and its code reads and writes nothing else", () => {
  const reg = json("pillars.json").pillars.find((p) => p.id === "iris");
  assert.equal(reg.state, "live"); assert.equal(reg.protectionLevel, "private_local");
  assert.match(read("deck/pillars.js"), /P\("iris", "Iris · Atelier", "Iris", .*"pillars\/iris\/", 120, "prism"\)/);
  assert.equal(json("city-atlas/atlas.json").pillars.iris.route, "pillars/iris/");
  assert.equal(json("docs/pillars/proposed.json").pillars.find((p) => p.id === "iris"), undefined);
  const html = read("pillars/iris/index.html");
  assert.doesNotMatch(html, /PLACEHOLDER|Not built yet/);
  const room = read("city-atlas/interiors/registry.mjs").split("\n").find((l) => l.trim().startsWith("iris:"));
  for (const frag of ["#compare", "#decisions", "#open"]) assert.ok(room.includes(`"${frag}"`), frag);
  assert.ok(json("art/worlds/index.json").worlds.includes("iris"));
  for (const f of ["app.js", "bench.js", "stage.js", "app.css"]) assert.ok(read("sw.js").includes(`"./pillars/iris/${f}"`), f);
  const code = read("pillars/iris/app.js");
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|sendBeacon|indexedDB/);
  assert.deepEqual([...code.matchAll(/localStorage\.setItem\(\s*"([^"]+)"/g)].map((m) => m[1]), []);
});
