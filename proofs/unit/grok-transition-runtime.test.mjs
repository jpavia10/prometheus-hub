/* Unit tests for the runtime-contract adapter (Grok, 14 Dec 2026): WorldSnapshotV1 + audio focus, provisional. */
import test from "node:test";
import assert from "node:assert/strict";
import { atmosphereOf, createShimReader, createShimAudioFocus, connectRuntime, CONTRACT } from "../../lab/transitions/adapter/runtime.mjs";
const ROOT = "https://example.test/prometheus-hub/";
test("runtime contract: atmosphere from a WorldSnapshotV1, shim shape, pass-through lease", async () => {
  assert.equal(atmosphereOf(null), null); assert.equal(atmosphereOf({ version: 2 }), null);
  const a = atmosphereOf({ version: 1, phase: "night", variant: "rain", weather: "rain", mode: "work", tier: "low", intensity: 0.5, source: "actual" });
  assert.equal(a.variant, "rain"); assert.equal(a.pace, 0.75); assert.match(a.tint, /^rgba\(60,82,112,0\.080\)$/);
  const s = createShimReader({ win: null, now: () => Date.UTC(2026, 11, 14, 20) }).snapshot();
  for (const k of ["version", "phase", "season", "weather", "source", "variant", "mode", "motionAllowed", "tier", "ambience", "intensity", "muted", "effectIds", "seedDay", "atmosphere"]) assert.ok(k in s, k);
  assert.equal(s.version, 1); assert.equal(s.source, "fallback"); assert.ok(Object.isFrozen(s));
  const af = createShimAudioFocus(); let dir = null; const lease = af.acquire({ ownerId: "t", focusClass: "cinematic", onUpdate: (d) => (dir = d) });
  assert.equal(dir.status, "muted"); lease.release();
  const win = { matchMedia: () => ({ matches: false }), navigator: {} };
  const rt = await connectRuntime({ root: ROOT, win, importer: () => Promise.reject(new Error("404")) });
  assert.deepEqual(rt.source, { world: "shim", audio: "shim" }); assert.equal(rt.hooks.world.snapshot().version, 1);
  const host = await connectRuntime({ root: ROOT, win: { ...win, PrometheusRuntime: { world: { snapshot: () => ({ version: 1, variant: "dusk", phase: "dusk", mode: "explore", tier: "high", muted: true, intensity: 1 }), subscribe: () => () => {} }, audioFocus: af } }, importer: () => { throw new Error("must not import"); } });
  assert.deepEqual(host.source, { world: "host", audio: "host" }); assert.equal(host.atmosphere().variant, "dusk");
  assert.equal(CONTRACT.audioClass, "cinematic");
});
