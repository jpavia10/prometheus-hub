import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { validateManifest, pickVariant, transitionPlan, prefetchPlan, evictionPlan, cacheVerified, cacheVariant, assetKey, SEGMENT_MAX } from "../../kit/media/media.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");
const H = (s) => createHash("sha256").update(s).digest("hex");
const O = "https://media.example.org";
const variant = (q, bytes, extra = {}) => ({ quality: q, sha256: H(q + bytes), bytes, url: `${O}/${q}-${bytes}.mp4`, ...extra });
function sample() {
  return {
    media: 1, origins: [O], packs: [{ id: "transitions" }, { id: "arts" }],
    assets: [
      { id: "transitions/to-kin@1", access: "public", mime: "video/mp4", license: "owned", source: "Iris draft", poster: "transitions/to-kin-poster@1",
        variants: [variant("standard", 4e6), variant("high", 9e6), variant("ultra", 30e6)] },
      { id: "transitions/to-kin-poster@1", access: "public", mime: "image/webp", license: "owned", source: "Iris draft", variants: [variant("standard", 2e5)] },
      { id: "arts/river-night@1", access: "public", mime: "video/webm", license: "owned", source: "Iris draft", variants: [variant("high", 20e6)] },
    ],
    transitions: [{ from: "hub", to: "kin", asset: "transitions/to-kin@1", durationMs: 1600 }],
  };
}

test("the manifest on main is valid and empty: no media host is approved yet", () => {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, "kit/media/manifest.json"), "utf8"));
  assert.deepEqual(validateManifest(m), []);
  assert.equal(m.origins.length, 0);
});

test("a manifest is refused for private media, foreign origins, query strings, unsplit large files and reused revisions", () => {
  const m = sample();
  m.assets.push({ id: "arts/secret@1", access: "private", mime: "video/mp4", license: "x", source: "x", variants: [variant("high", 1e6, { url: "https://evil.example/x.mp4?token=1" })] });
  m.assets.push({ ...m.assets[2] });
  m.assets.push({ id: "arts/huge@1", access: "public", mime: "video/mp4", license: "x", source: "x", variants: [variant("ultra", 3 * SEGMENT_MAX)] });
  const errs = validateManifest(m);
  for (const want of ["only public media", "approved origin", "duplicate id", "hashed segments"]) assert.ok(errs.some((e) => e.includes(want)), `${want}\n${errs.join("\n")}`);
  assert.deepEqual(validateManifest(sample()), []);
});

test("variants follow the screen, the connection and Save-Data", () => {
  const a = sample().assets[0];
  assert.equal(pickVariant(a, { width: 390, dpr: 2 }).quality, "standard");
  assert.equal(pickVariant(a, { width: 1440 }).quality, "high");
  assert.equal(pickVariant(a, { width: 1440, dpr: 2, mode: "cinematic" }).quality, "ultra");
  assert.equal(pickVariant(a, { saveData: true }), null);
  assert.equal(pickVariant(a, { effectiveType: "3g" }), null);   // only a 'low' variant would do on a slow link
});

test("navigation never waits: video when ready, poster next, then the procedural Aetherium portal, and skip or reduced motion is instant", () => {
  const m = sample(), [vid, poster] = m.assets;
  const high = vid.variants[1].sha256, still = poster.variants[0].sha256;
  for (const p of [transitionPlan({ from: "hub", to: "kin", manifest: m, ready: new Set([high]) }), transitionPlan({ from: "hub", to: "kin", manifest: m })]) {
    assert.equal(p.navigate, "now"); assert.equal(p.maxBlockMs, 0); assert.equal(p.skippable, true);
  }
  assert.equal(transitionPlan({ from: "hub", to: "kin", manifest: m, ready: new Set([high]) }).mode, "video");
  assert.equal(transitionPlan({ from: "hub", to: "kin", manifest: m, ready: new Set([still]) }).mode, "poster");
  assert.equal(transitionPlan({ from: "hub", to: "kin", manifest: m }).mode, "procedural");
  assert.equal(transitionPlan({ from: "hub", to: "kin", manifest: m, procedural: false }).mode, "instant");
  assert.equal(transitionPlan({ from: "hub", to: "kin", manifest: m, ready: new Set([high]), skip: true }).mode, "instant");
  assert.equal(transitionPlan({ from: "hub", to: "kin", manifest: m, ready: new Set([high, still]), reducedMotion: true }).mode, "poster");
  assert.equal(transitionPlan({ from: "hub", to: "kin", manifest: m, ready: new Set([high]), reducedMotion: true }).mode, "instant");
});

test("prefetch fetches the next step's transition first, within budget, and nothing on metered or Save-Data", () => {
  const m = sample();
  const plan = prefetchPlan(m, { at: "hub", neighbours: ["kin"], district: "arts", unmetered: true, freeBytes: 1e9, device: { width: 1440 } });
  assert.deepEqual(plan.map((p) => p.asset), ["transitions/to-kin@1", "transitions/to-kin-poster@1", "arts/river-night@1"]);
  assert.deepEqual(prefetchPlan(m, { at: "hub", neighbours: ["kin"], unmetered: false, freeBytes: 1e9 }), []);
  assert.deepEqual(prefetchPlan(m, { at: "hub", neighbours: ["kin"], unmetered: true, saveData: true, freeBytes: 1e9 }), []);
  assert.equal(prefetchPlan(m, { at: "hub", neighbours: ["kin"], district: "arts", unmetered: true, freeBytes: 60e6, device: { width: 1440 } }).length, 2);   // 20% of 60 MB
});

test("eviction drops the least recently used, never a pinned or in-use pack", () => {
  const e = [{ key: "a", bytes: 50, lastUsed: 1, pack: "arts" }, { key: "b", bytes: 50, lastUsed: 2, pack: "town", pinned: true }, { key: "c", bytes: 50, lastUsed: 3, pack: "life" }, { key: "d", bytes: 50, lastUsed: 0, pack: "kin-now" }];
  assert.deepEqual(evictionPlan(e, { usage: 200, quota: 200, keepPacks: ["kin-now"] }), ["a"]);
  assert.deepEqual(evictionPlan(e, { usage: 260, quota: 200, keepPacks: ["kin-now"] }), ["a", "c"]);
  assert.deepEqual(evictionPlan(e, { usage: 100, quota: 200 }), []);
});

test("verified caching stores only content whose size and SHA-256 match, segment by segment", async () => {
  const store = new Map();
  const cache = { match: async (k) => store.get(k), put: async (k, v) => { store.set(k, v); } };
  const body = (bytes) => ({ ok: true, type: "basic", body: new Response(bytes).body });
  const seg = (s) => ({ sha256: H(s), bytes: Buffer.byteLength(s), url: `${O}/${H(s)}.bin`, data: s });
  const parts = [seg("first part"), seg("second part")];
  const fetcher = async (url) => body(parts.find((p) => url.endsWith(p.sha256 + ".bin"))?.data ?? "tampered");
  const big = { quality: "ultra", sha256: H("whole"), bytes: SEGMENT_MAX + 1, url: `${O}/whole.mp4`, segments: parts };
  // the segments' declared sizes add up to the real ones here; the variant size only decides that it must be split
  const r = await cacheVariant(big, { mime: "video/mp4", cache, fetcher, allowedOrigins: [O] });
  assert.deepEqual(r, { segments: 2, stored: 2 });
  assert.deepEqual(await cacheVariant(big, { mime: "video/mp4", cache, fetcher, allowedOrigins: [O] }), { segments: 2, stored: 0 });   // resumable
  const bad = { sha256: H("expected"), bytes: 8, url: `${O}/x.bin`, access: "public" };
  await assert.rejects(cacheVerified(bad, { cache, fetcher: async () => body("tampered"), allowedOrigins: [O] }), /Digest mismatch/);
  await assert.rejects(cacheVerified({ ...bad, url: "https://other.example/x.bin" }, { cache, fetcher, allowedOrigins: [O] }), /Origin denied/);
  assert.throws(() => assetKey({ sha256: H("x"), access: "private" }), /Private/);
});
