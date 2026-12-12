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

test("the manifest on main is valid and points only at the three public media repos on the Hub's own origin", () => {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, "kit/media/manifest.json"), "utf8"));
  assert.deepEqual(validateManifest(m), []);
  assert.deepEqual(m.origins, ["https://jpavia10.github.io"]);
  assert.deepEqual(m.packs.map((p) => p.base), ["transitions", "worlds", "audio"].map((k) => `https://jpavia10.github.io/prometheus-media-${k}/`));
  for (const a of m.assets) assert.equal(a.access, "public");
});

test("a file outside its pack's own repo is refused, even on the same origin", () => {
  const m = sample();
  m.packs = [{ id: "transitions", base: `${O}/media-transitions/` }, { id: "arts", base: `${O}/media-arts/` }];
  for (const a of m.assets) for (const v of a.variants) v.url = v.url.replace(O + "/", `${O}/media-${a.id.split("/")[0]}/`);
  assert.deepEqual(validateManifest(m), []);
  m.assets[2].variants[0].url = `${O}/media-transitions/x.webm`;
  assert.match(validateManifest(m).join("\n"), /pack's own repo/);
  m.packs[0].base = "http://elsewhere.example/";
  assert.match(validateManifest(m).join("\n"), /base must be an https folder/);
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

// --- journeys (Grok's anchor grammar) ---
import { journeyPlan, parseSegmentId, joinOf, pickSegment } from "../../kit/media/media.mjs";
function journeys() {
  const m = sample();
  m.packs.push({ id: "px" });
  const add = (name, bytes) => { const v = variant("high", bytes); m.assets.push({ id: `px/${name}@1`, access: "public", mime: "video/mp4", license: "owned", source: "test", variants: [v] }); return v.sha256; };
  const seg = (id, name, durationMs, extra = {}) => { m.segments = m.segments || []; m.segments.push({ id, asset: `px/${name}@1`, durationMs, ...extra }); };
  const h = {
    ent: add("ent-kin", 3e6), entSnow: add("ent-kin-snow", 3e6), ext: add("ext-hub", 3e6), con: add("con-life-civic", 4e6), bes: add("bes", 9e6), veil: add("con-veil", 4e6),
  };
  seg("PX.ENT.kin.IRIS-WORLD.base.any.painted.v1", "ent-kin", 6000);
  seg("PX.ENT.kin.IRIS-WORLD.snow.winter.painted.v1", "ent-kin-snow", 6000);
  seg("PX.EXT.hub.WORLD-IRIS.base.any.painted.v1", "ext-hub", 5000);
  seg("PX.CON.civic~life.IRIS-IRIS.base.any.painted.v1", "con-life-civic", 8000);
  seg("PX.BES.hub~kin.IRIS-WORLD.first.any.painted.v1", "bes", 14000);
  return { m, h };
}
const all = (h) => new Set(Object.values(h));
const DAY = new Date(2026, 6, 4, 14);

test("segment ids parse, and entrances must end on the page's own painting", () => {
  assert.deepEqual(parseSegmentId("PX.CON.civic~life.IRIS-VEIL.rain.any.painted.v2"), { type: "CON", subject: "civic~life", anchorIn: "IRIS", anchorOut: "VEIL", variant: "rain", season: "any", style: "painted", v: 2 });
  assert.equal(parseSegmentId("PX.ENT.kin.IRIS-MOON.base.any.painted.v1"), null);
  const { m } = journeys();
  assert.deepEqual(validateManifest(m), []);
  m.segments.push({ id: "PX.ENT.kin.IRIS-IRIS.night.any.painted.v1", asset: "px/ent-kin@1", durationMs: 4000 }, { id: "PX.CON.life~civic.IRIS-IRIS.base.any.painted.v1", asset: "px/nope@1", durationMs: 4000 });
  const e = validateManifest(m).join("\n");
  assert.match(e, /must end on WORLD/); assert.match(e, /alphabetical/); assert.match(e, /not in this manifest/);
});

test("anchors join by cut, blend or dissolve, and WORLD joins only itself", () => {
  assert.equal(joinOf("IRIS", "IRIS").kind, "cut");
  assert.equal(joinOf("IRIS", "SHAFT").frames, 6);
  assert.equal(joinOf("VEIL", "WORLD").kind, "dissolve");
  assert.equal(joinOf("WORLD", "IRIS"), null);
});

test("express plays only the last 1.3 s of the entrance and never blocks navigation", () => {
  const { m, h } = journeys();
  const p = journeyPlan({ from: "hub", to: "kin", manifest: m, ready: all(h), context: { date: DAY } });
  assert.equal(p.tier, "express"); assert.equal(p.maxBlockMs, 0); assert.equal(p.navigate, "now");
  assert.ok(p.durationMs <= 1500);
  assert.deepEqual(p.segments, [{ id: "PX.ENT.kin.IRIS-WORLD.base.any.painted.v1", asset: "px/ent-kin@1", startMs: 4700, endMs: 6000 }]);
});

test("a snowy winter evening picks the snow entrance; summer never does", () => {
  const { m, h } = journeys();
  const w = journeyPlan({ from: "hub", to: "kin", manifest: m, ready: all(h), context: { date: new Date(2026, 11, 20, 18), weather: "snow" } });
  assert.match(w.segments[0].id, /snow\.winter/);
  const s = journeyPlan({ from: "hub", to: "kin", manifest: m, ready: all(h), context: { date: DAY, weather: "snow" } });
  assert.match(s.segments[0].id, /base\.any/);
});

test("journey chains exit, connector and entrance within 6 s; odyssey prefers the bespoke film", () => {
  const { m, h } = journeys();
  const j = journeyPlan({ from: "hub", to: "kin", fromDistrict: "civic", toDistrict: "life", tier: "journey", manifest: m, ready: all(h), context: { date: DAY } });
  assert.equal(j.tier, "journey"); assert.equal(j.segments.length, 3); assert.equal(j.durationMs, 6000);
  assert.deepEqual(j.joins.map((x) => x.kind), ["cut", "cut"]);
  const o = journeyPlan({ from: "hub", to: "kin", fromDistrict: "civic", toDistrict: "life", tier: "odyssey", manifest: m, ready: all(h), context: { date: DAY, firstVisit: true } });
  assert.equal(o.tier, "odyssey"); assert.equal(o.durationMs, 14000); assert.equal(o.segments.length, 1);
});

test("anything not cached falls back a tier, then to the old plan; reduced motion never plays video", () => {
  const { m, h } = journeys();
  const noCon = new Set([h.ent, h.ext]);
  assert.equal(journeyPlan({ from: "hub", to: "kin", fromDistrict: "civic", toDistrict: "life", tier: "journey", manifest: m, ready: noCon, context: { date: DAY } }).tier, "express");
  const none = journeyPlan({ from: "hub", to: "kin", tier: "journey", manifest: m, ready: new Set(), context: { date: DAY } });
  assert.equal(none.tier, "fallback");
  assert.notEqual(journeyPlan({ from: "hub", to: "kin", manifest: m, ready: all(h), reducedMotion: true }).mode, "segments");
  assert.equal(pickSegment(m, "ENT", "atlas", { date: DAY }), null);
});
