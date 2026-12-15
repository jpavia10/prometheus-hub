import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  CAPABILITIES_REGISTRY,
  getCapabilitiesRegistry,
  listCapabilities,
  describeCapabilitiesForPrompt,
  validateSceneCompositionRequest,
  composeDynamicScene,
} from "../../kit/atmosphere-capabilities.mjs";
import {
  DISTRICT_MOTIFS,
  transitionContextFromWorld,
  planWorldTransition,
  interpolateTransitionGrade,
  renderProceduralPortal,
  acquireTransitionAudioLease,
} from "../../kit/world-transition-bridge.mjs";
import { createAudioFocusCoordinator, DUCK_GAIN_LINEAR } from "../../kit/audio-focus.mjs";
import { createWorldDirector, normalizeAetherObservation } from "../../kit/world-director.mjs";
import { installPrometheusRuntime } from "../../kit/prometheus-runtime.mjs";
import { PILOT_MASKS, PILOT_IDS } from "../../city-atlas/atmosphere/pilot-masks.mjs";
import { getSceneProfile, deriveContinuityScale } from "../../city-atlas/atmosphere/catalog.mjs";
import { resolveSceneGrade, resolveContinuousSceneGrade } from "../../city-atlas/atmosphere/grades.mjs";
import { computeDepthParallax, paintSignsOfLife, mountScene, ACTOR_CAP_HIGH, ACTOR_CAP_LOW } from "../../city-atlas/atmosphere/compositor.mjs";
import { AUDIO_PROFILES, computeSpatialAudioParams, computeAmbienceMix, createAmbienceEngine } from "../../city-atlas/atmosphere/ambience.mjs";

function makeMockCanvasCtx() {
  const ops = [];
  const grad = { addColorStop() {} };
  return {
    ops,
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    save() { ops.push("save"); },
    restore() { ops.push("restore"); },
    translate() {},
    scale() {},
    clearRect() { ops.push("clearRect"); },
    fillRect() { ops.push("fillRect"); },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    closePath() {},
    arc() {},
    fill() { ops.push("fill"); },
    stroke() { ops.push("stroke"); },
    clip() {},
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
  };
}

test("V4.1 §7 & §8.2: kit/atmosphere-capabilities.json is byte-identical to frozen CAPABILITIES_REGISTRY", () => {
  const jsonPath = path.resolve("kit/atmosphere-capabilities.json");
  const disk = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  assert.deepEqual(disk, CAPABILITIES_REGISTRY);
  assert.equal(getCapabilitiesRegistry(), CAPABILITIES_REGISTRY);
  assert.ok(Object.isFrozen(CAPABILITIES_REGISTRY));
  assert.equal(CAPABILITIES_REGISTRY.schemaVersion, 1);
  assert.equal(CAPABILITIES_REGISTRY.registryId, "prometheus.atmosphere.capabilities.v1");
  assert.equal(CAPABILITIES_REGISTRY.capabilities.length, 16);
  assert.equal(CAPABILITIES_REGISTRY.safety.allowArbitraryCode, false);
  assert.equal(CAPABILITIES_REGISTRY.safety.mutatesDomainRecords, false);

  const workSafe = listCapabilities({ workModeSafe: true });
  assert.ok(workSafe.length >= 5 && workSafe.every((c) => c.workModeSafe === true));
  const promptText = describeCapabilitiesForPrompt({ perfTier: "low", mode: "explore" });
  assert.ok(promptText.includes("prometheus.atmosphere.capabilities.v1") && promptText.includes("cost budget <= 12"));
});

test("Mythos dynamic scene composer enforces safety, rejects code/URLs/private records & never mutates state", () => {
  const badCode = validateSceneCompositionRequest({
    sceneId: "mythos",
    variant: "night",
    effects: [{ id: "color-grading", params: { note: "<script>alert(1)</script>" } }],
  });
  assert.equal(badCode.ok, false);

  const badUrl = validateSceneCompositionRequest({
    sceneId: "mythos",
    variant: "dusk",
    effects: [{ id: "color-grading", params: { url: "https://evil.example/a.png" } }],
  });
  assert.equal(badUrl.ok, false);

  const badPrivate = validateSceneCompositionRequest({
    sceneId: "mythos",
    variant: "dusk",
    household: { home: true },
    effects: ["color-grading"],
  });
  assert.equal(badPrivate.ok, false);

  const badProto = validateSceneCompositionRequest(JSON.parse('{"sceneId":"mythos","__proto__":{"polluted":true},"effects":["color-grading"]}'));
  assert.equal(badProto.ok, false);

  const rejected = composeDynamicScene({ sceneId: "mythos", variant: "dusk", vault: "secret", effects: ["color-grading"] });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.mutatesWorldState, false);
  assert.equal(rejected.mutatesDomainRecords, false);
  assert.ok(typeof rejected.textFallback === "string" && rejected.textFallback.length > 0);
});

test("DES-31-MYTHOS-04: unsupported capabilities degrade cleanly to deterministic text fallback while respecting tier budgets & mode precedence", () => {
  const res = composeDynamicScene(
    {
      sceneId: "mythos",
      variant: "night",
      season: "autumn",
      effects: ["color-grading", "emissive-windows", "fire-flicker", "volcanic-eruption", "dragon-flight"],
    },
    { mode: "explore", reducedMotion: false, perfTier: "high" }
  );
  assert.equal(res.ok, true);
  assert.equal(res.fictional, true);
  assert.equal(res.mutatesWorldState, false);
  assert.equal(res.mutatesDomainRecords, false);
  assert.deepEqual(res.unsupportedCapabilities, ["volcanic-eruption", "dragon-flight"]);
  assert.equal(res.effects.length, 3);
  assert.ok(res.budgetUsed <= 24);
  assert.ok(res.textFallback.includes("volcanic eruption") && res.textFallback.includes("dragon flight"));

  // Still tier budget <= 6 and reduced motion strips animated effects
  const stillRes = composeDynamicScene(
    {
      sceneId: "harbor",
      variant: "rain",
      effects: ["color-grading", "aerial-depth", "emissive-windows", "depth-fog", "precipitation-rain", "landmark-life"],
    },
    { mode: "explore", reducedMotion: true, perfTier: "high" }
  );
  assert.equal(stillRes.effectiveTier, "still");
  assert.equal(stillRes.animated, false);
  assert.equal(stillRes.maxActors, 0);
  assert.ok(stillRes.budgetUsed <= 6);
  assert.ok(stillRes.strippedEffects.includes("precipitation-rain"));
  assert.ok(stillRes.strippedEffects.includes("landmark-life"));

  // Work mode strips animated life and caps intensity <= 0.35
  const workRes = composeDynamicScene(
    {
      sceneId: "hearth",
      variant: "dusk",
      effects: [{ id: "color-grading", params: { intensity: 0.95 } }, "fire-flicker"],
    },
    { mode: "work", reducedMotion: false, perfTier: "high" }
  );
  assert.equal(workRes.effectiveMode, "work");
  assert.equal(workRes.maxActors, 0);
  assert.ok(workRes.worldOverride.intensity <= 0.35);
  assert.ok(workRes.strippedEffects.includes("fire-flicker"));

  // Private threshold stays neutral unconditionally
  const privRes = composeDynamicScene({ sceneId: "titan", variant: "night", effects: ["color-grading", "fire-flicker"] });
  assert.equal(privRes.privacy, "neutral-private-threshold");
  assert.deepEqual(privRes.effects, []);
  assert.equal(privRes.budgetLimit, 0);
});

test("Grok transition bridge translates WorldSnapshotV1 to PX.* segments, respects Rank 1-2 caps, smoothsteps grades & ducks audio -18 dB", () => {
  const shaEnt = "a".repeat(64);
  const shaExt = "b".repeat(64);
  const shaCon = "c".repeat(64);
  const shaPoster = "d".repeat(64);
  const mockManifest = {
    media: 1,
    origins: ["https://jpavia10.github.io"],
    packs: [{ id: "transitions", base: "https://jpavia10.github.io/prometheus-media-transitions/" }],
    assets: [
      { id: "transitions/ent-hearth-rain@1", access: "public", mime: "video/webm", license: "own", source: "grok", poster: "transitions/poster-hearth@1", variants: [{ quality: "high", url: "https://jpavia10.github.io/prometheus-media-transitions/ent.webm", bytes: 1024, sha256: shaEnt }] },
      { id: "transitions/ext-harbor-rain@1", access: "public", mime: "video/webm", license: "own", source: "grok", variants: [{ quality: "high", url: "https://jpavia10.github.io/prometheus-media-transitions/ext.webm", bytes: 1024, sha256: shaExt }] },
      { id: "transitions/con-harbor-hearth-rain@1", access: "public", mime: "video/webm", license: "own", source: "grok", variants: [{ quality: "high", url: "https://jpavia10.github.io/prometheus-media-transitions/con.webm", bytes: 1024, sha256: shaCon }] },
      { id: "transitions/poster-hearth@1", access: "public", mime: "image/webp", license: "own", source: "grok", variants: [{ quality: "standard", url: "https://jpavia10.github.io/prometheus-media-transitions/poster.webp", bytes: 512, sha256: shaPoster }] },
    ],
    transitions: [{ from: "*", to: "hearth", asset: "transitions/ent-hearth-rain@1", durationMs: 1200 }],
    segments: [
      { id: "PX.EXT.harbor.WORLD-VEIL.rain.winter.painted.v1", asset: "transitions/ext-harbor-rain@1", durationMs: 1400 },
      { id: "PX.CON.harbor~hearth-district.VEIL-VEIL.rain.winter.painted.v1", asset: "transitions/con-harbor-hearth-rain@1", durationMs: 1800 },
      { id: "PX.ENT.hearth.VEIL-WORLD.rain.winter.painted.v1", asset: "transitions/ent-hearth-rain@1", durationMs: 1500, expressMs: 1100 },
    ],
  };

  const director = createWorldDirector({ initialPreview: { variant: "rain" }, emitIntervalMs: 10 });
  const rev = director.controller.getPreferences().rev;
  director.controller.setPreferences({ seasonOverride: "winter" }, rev);
  const snap = director.reader.snapshot();

  const ctx = transitionContextFromWorld(snap, { date: new Date("2026-12-14T20:00:00Z") });
  assert.equal(ctx.weather, "rain");
  assert.equal(ctx.season, "winter");

  // Full cached Grok journey picks matching rain/winter segments with maxBlockMs 0
  const ready = new Set([shaEnt, shaExt, shaCon, shaPoster]);
  const jPlan = planWorldTransition({ from: "harbor", to: "hearth", worldSnapshot: snap, manifest: mockManifest, ready, tier: "journey" });
  assert.equal(jPlan.navigate, "now");
  assert.equal(jPlan.skippable, true);
  assert.equal(jPlan.maxBlockMs, 0);
  assert.equal(jPlan.audio, "off-until-asked");
  assert.equal(jPlan.mode, "segments");
  assert.equal(jPlan.segments.length, 3);
  assert.equal(jPlan.fromMotif.id, DISTRICT_MOTIFS.harbor.id);
  assert.equal(jPlan.toMotif.id, DISTRICT_MOTIFS["hearth-district"].id);

  // Uncached/offline falls back cleanly to zero-byte procedural portal & renders without throwing
  const procPlan = planWorldTransition({ from: "harbor", to: "observatory", worldSnapshot: snap, manifest: null, tier: "journey" });
  assert.equal(procPlan.mode, "procedural");
  assert.ok(procPlan.durationMs <= 1100);
  const mockCtx = makeMockCanvasCtx();
  renderProceduralPortal(mockCtx, 1280, 720, procPlan, 0.45);
  assert.ok(mockCtx.ops.includes("fillRect"));

  // Rank 1 reducedMotion forces poster/instant <= 250ms; Rank 2 Work mode caps tier to express
  const rmPlan = planWorldTransition({ from: "harbor", to: "hearth", worldSnapshot: { ...snap, reducedMotion: true }, manifest: mockManifest, ready, tier: "journey" });
  assert.ok(rmPlan.mode === "poster" || rmPlan.mode === "instant");
  assert.ok(rmPlan.durationMs <= 250);

  const workPlan = planWorldTransition({ from: "harbor", to: "hearth", worldSnapshot: { ...snap, mode: "work" }, manifest: mockManifest, ready, tier: "journey" });
  assert.equal(workPlan.tier, "express");

  // Private threshold forces neutral-private-threshold
  const privPlan = planWorldTransition({ from: "harbor", to: "titan", worldSnapshot: snap, manifest: mockManifest, ready, tier: "journey" });
  assert.equal(privPlan.isPrivateThreshold, true);
  assert.equal(privPlan.toMotif.id, "neutral-private-threshold");

  // Smoothstepped grade continuity
  const g0 = interpolateTransitionGrade(jPlan.fromGrade, jPlan.toGrade, 0);
  const gMid = interpolateTransitionGrade(jPlan.fromGrade, jPlan.toGrade, 0.5);
  const g1 = interpolateTransitionGrade(jPlan.fromGrade, jPlan.toGrade, 1);
  assert.equal(g0.skyTop, jPlan.fromGrade.skyTop);
  assert.equal(g1.skyTop, jPlan.toGrade.skyTop);
  assert.equal(gMid.progress, 0.5);

  // AudioFocus cinematic lease ducks active ambience -18 dB and restores cleanly on release
  const focus = createAudioFocusCoordinator({ initialMuted: false, disableDomListeners: true, heartbeatMs: 0 });
  const ambUpdates = [];
  const ambLease = focus.acquire({ ownerId: "amb", focusClass: "ambience", onUpdate: (d) => ambUpdates.push(d) });
  assert.equal(ambLease.getDirective().gainMultiplier, 1);
  const cinLease = acquireTransitionAudioLease(focus, { ownerId: "grok-test", durationMs: 900 });
  assert.equal(ambLease.getDirective().status, "ducked");
  assert.equal(ambLease.getDirective().gainMultiplier, DUCK_GAIN_LINEAR);
  cinLease.release();
  assert.equal(cinLease.isReleased(), true);
  assert.equal(ambLease.getDirective().status, "active");
  assert.equal(ambLease.getDirective().gainMultiplier, 1);

  ambLease.release();
  focus.dispose();
  director.dispose();
});

test("Compositor depth micro-parallax, bounded signs-of-life actor caps & spatial stereo audio across all 9 districts", () => {
  // Parallax freezes under reduced motion / Work and counter-shifts far vs near when active
  const pOff = computeDepthParallax({ x: 1200, y: 400, s: 1 }, [1774, 887], false);
  assert.deepEqual(pOff, { farX: 0, farY: 0, nearX: 0, nearY: 0 });
  const pRight = computeDepthParallax({ x: 1400, y: 443, s: 1 }, [1774, 887], true);
  assert.ok(pRight.farX < 0 && pRight.nearX > 0, "Far plane counter-shifts while near atmosphere leads");

  // Signs of life strictly respect V4.1 §4.1 actor caps across all 20 bespoke pilots
  const ctx = makeMockCanvasCtx();
  for (const id of PILOT_IDS) {
    const profile = getSceneProfile(id);
    const mask = PILOT_MASKS[id];
    const grade = resolveSceneGrade(profile.paletteId, "dusk", "dusk", "autumn");

    const highActors = paintSignsOfLife(
      ctx,
      profile,
      mask,
      grade,
      { variant: "dusk", mode: "explore", tier: "high", motionAllowed: true, intensity: 0.84, effectIds: ["signs-of-life", "window"] },
      2500,
      pRight,
      1.0
    );
    assert.ok(highActors <= ACTOR_CAP_HIGH, `${id}: high actors ${highActors} > ${ACTOR_CAP_HIGH}`);

    const lowActors = paintSignsOfLife(
      ctx,
      profile,
      mask,
      grade,
      { variant: "dusk", mode: "explore", tier: "low", motionAllowed: true, intensity: 0.84, effectIds: ["signs-of-life", "window"] },
      2500,
      pRight,
      1.0
    );
    assert.ok(lowActors <= ACTOR_CAP_LOW, `${id}: low actors ${lowActors} > ${ACTOR_CAP_LOW}`);

    const workActors = paintSignsOfLife(
      ctx,
      profile,
      mask,
      grade,
      { variant: "dusk", mode: "work", tier: "high", motionAllowed: false, intensity: 0.35, effectIds: ["signs-of-life", "window"] },
      2500,
      pOff,
      1.0
    );
    assert.equal(workActors, 0, `${id}: Work mode must render 0 animated actors`);
  }

  // Spatial audio panning & distance filter respond accurately to camera movement
  const hearthMask = PILOT_MASKS.hearth;
  const centerSpatial = computeSpatialAudioParams({ x: 895, y: 565, s: 1.4 }, [1774, 887], hearthMask);
  const leftViewSpatial = computeSpatialAudioParams({ x: 320, y: 565, s: 1.0 }, [1774, 887], hearthMask);
  const rightViewSpatial = computeSpatialAudioParams({ x: 1480, y: 565, s: 1.0 }, [1774, 887], hearthMask);
  assert.ok(Math.abs(centerSpatial.pan) < 0.05);
  assert.ok(leftViewSpatial.pan > 0.3 && leftViewSpatial.pan <= 0.85, "Anchor to right of camera pans right");
  assert.ok(rightViewSpatial.pan < -0.3 && rightViewSpatial.pan >= -0.85, "Anchor to left of camera pans left");
  assert.ok(centerSpatial.distanceCutoffHz > leftViewSpatial.distanceCutoffHz, "Closer zoom has brighter frequency cutoff");

  // Every district audio profile resolves a valid mix
  const requiredProfiles = [
    "city-overview",
    "hearth-home",
    "sanctum-hilltop",
    "harbor-waterfront",
    "foundry-workshop",
    "acropolis-courtyard",
    "civic-stone",
    "agora-plaza",
    "oldtown-courtyard",
    "theatre-loggia",
    "silent",
  ];
  for (const pid of requiredProfiles) {
    assert.ok(AUDIO_PROFILES[pid], `Missing audio profile ${pid}`);
    const mix = computeAmbienceMix(pid, { muted: false, mode: "explore", ambience: "immersive", variant: "dusk", phase: "dusk", intensity: 0.84 }, 0.6);
    if (pid === "silent") assert.equal(mix.active, false);
    else assert.equal(mix.active, true, `${pid} should be active`);
  }
});

test("Grok PR #83 PrometheusRuntime + Duet PR #85 PK_ATMOSPHERE unify on one coordinator without mutating preferences or creating competing AudioContexts", () => {
  const director = createWorldDirector({ initialPreview: { variant: "dusk" }, emitIntervalMs: 10 });
  const focus = createAudioFocusCoordinator({ initialMuted: true, disableDomListeners: true, heartbeatMs: 0 });
  const ambience = createAmbienceEngine({ focus });
  const hostTarget = {};

  const installed = installPrometheusRuntime({
    reader: director.createSceneReader(),
    audioFocus: focus,
    ambience,
    target: hostTarget,
  });

  // 1. Grok PR #83 host swap point: frozen read-only WorldReader + shared AudioFocus, NEVER exposes controller
  assert.ok(hostTarget.PrometheusRuntime && Object.isFrozen(hostTarget.PrometheusRuntime));
  assert.equal(hostTarget.PrometheusRuntime.source, "host");
  assert.equal(hostTarget.PrometheusRuntime.controller, undefined);
  assert.equal(typeof hostTarget.PrometheusRuntime.world.snapshot, "function");
  assert.equal(typeof hostTarget.PrometheusRuntime.world.subscribe, "function");
  assert.equal(hostTarget.PrometheusRuntime.audioFocus, focus);
  assert.equal(hostTarget.PrometheusRuntime.world.snapshot().version, 1);

  // 2. Duet PR #85 PK_ATMOSPHERE contract: setScene + setAmbience scoped to Mythos, never mutates global prefs
  const prefRevBefore = director.controller.getPreferences().rev;
  const sc = hostTarget.PK_ATMOSPHERE.setScene({ preset: "night-sea", intensity: 0.72 });
  assert.equal(sc.active, true);
  assert.equal(sc.variant, "night");
  assert.equal(sc.paletteId, "harbor");
  assert.equal(sc.source, "fictional");
  assert.equal(director.controller.getPreferences().rev, prefRevBefore, "Mythos setScene must not mutate global prefs");

  // Mythos setAmbience maps canonical beds without creating an AudioContext before user gesture
  const bed = hostTarget.PK_ATMOSPHERE.setAmbience({ bed: "sea", level: 0.4, owner: "mythos" });
  assert.equal(bed.active, true);
  assert.equal(bed.audioProfile, "harbor-waterfront");
  assert.equal(ambience.hasAudioContext(), false, "setAmbience must never auto-create AudioContext before user gesture");
  assert.equal(ambience.getFictionalAmbience().audioProfile, "harbor-waterfront");

  const off = hostTarget.PK_ATMOSPHERE.setAmbience({ bed: "silence", level: 0, owner: "mythos" });
  assert.equal(off.active, false);
  assert.equal(ambience.getFictionalAmbience(), null);

  // Work mode enforces <= 0.35 intensity ceiling on Mythos setScene too
  director.controller.setPreferences({ mode: "work" }, prefRevBefore);
  const workScene = hostTarget.PK_ATMOSPHERE.setScene({ preset: "storm", intensity: 0.9 });
  assert.ok(workScene.intensity <= 0.35);

  installed.uninstall();
  assert.equal(hostTarget.PrometheusRuntime, undefined);
  assert.equal(hostTarget.PK_ATMOSPHERE, undefined);

  ambience.dispose();
  focus.dispose();
  director.dispose();
});

test("Aether §02-AETHER qualified weather input strips private location, rejects forecasts & raw provider payloads as actual", () => {
  const nowMs = Date.parse("2026-12-14T22:00:00Z");

  // Pre-qualified Aether observation with unexpected private keys attached -> coordinates stripped cleanly
  const fresh = normalizeAetherObservation(
    {
      weather: "rain",
      observedAtMs: nowMs - 15 * 60 * 1000,
      validForMs: 30 * 60 * 1000,
      stale: false,
      lat: 37.7749,
      lon: -122.4194,
      stationName: "Private Roof Sensor",
      address: "123 Secret St",
      windSpeedKph: 16.093,
    },
    { nowMs }
  );
  assert.equal(fresh.weather, "rain");
  assert.equal(fresh.source, "actual");
  assert.equal(fresh.qualifiedActual, true);
  assert.equal(fresh.lat, undefined);
  assert.equal(fresh.lon, undefined);
  assert.equal(fresh.stationName, undefined);
  assert.equal(fresh.address, undefined);
  assert.ok(fresh.atmosphere.windSpeedKph > 15 && fresh.atmosphere.windSpeedKph < 17);

  // Raw un-qualified provider payload (condition string / observedAt ISO instead of canonical observation) -> fallback
  const rawUnqualified = normalizeAetherObservation(
    {
      condition: "drizzle",
      observedAt: "2026-12-14T21:45:00Z",
      provider: "open-meteo",
    },
    { nowMs }
  );
  assert.equal(rawUnqualified.source, "fallback");
  assert.equal(rawUnqualified.qualifiedActual, false);

  // Expired observation -> honestly labelled 'stale' even if < 60 min old
  const expired = normalizeAetherObservation(
    {
      weather: "rain",
      observedAtMs: nowMs - 30 * 60 * 1000,
      validForMs: 20 * 60 * 1000,
      stale: true,
    },
    { nowMs }
  );
  assert.equal(expired.source, "stale");
  assert.equal(expired.qualifiedActual, false);

  // Forecast payload -> NEVER claims 'actual', degrades to honest fallback
  const forecast = normalizeAetherObservation(
    {
      weather: "snow",
      isForecast: true,
      observedAtMs: nowMs - 5 * 60 * 1000,
    },
    { nowMs }
  );
  assert.equal(forecast.source, "fallback");
  assert.equal(forecast.isForecast, true);
  assert.equal(forecast.qualifiedActual, false);
});

test("Continuous 24h solar progression, cross-scale continuity & bounded non-identifying Hearth owner interaction", async () => {
  // Discrete parity when solarHour is null
  assert.deepEqual(
    resolveContinuousSceneGrade("hearth", "dusk", "dusk", "autumn", null),
    resolveSceneGrade("hearth", "dusk", "dusk", "autumn")
  );

  // Smooth progression across dawn -> noon -> dusk -> night
  const dawnG = resolveContinuousSceneGrade("hearth", "day", "dawn", "autumn", 6.25);
  const noonG = resolveContinuousSceneGrade("hearth", "day", "day", "autumn", 13.0);
  const duskG = resolveContinuousSceneGrade("hearth", "day", "dusk", "autumn", 18.25);
  const nightG = resolveContinuousSceneGrade("hearth", "day", "night", "autumn", 23.0);
  assert.ok(dawnG.solarAzimuthDeg < noonG.solarAzimuthDeg && noonG.solarAzimuthDeg < duskG.solarAzimuthDeg);
  assert.ok(nightG.warmth > noonG.warmth && duskG.warmth > noonG.warmth);
  assert.ok(nightG.skyStarAlpha > noonG.skyStarAlpha);

  // Cross-scale continuity tapers aerial haze from City -> District -> Exterior -> Interior
  const cCity = deriveContinuityScale(getSceneProfile("city"));
  const cDist = deriveContinuityScale(getSceneProfile("hearth-district"));
  const cExt = deriveContinuityScale(getSceneProfile("hearth"));
  const cInt = deriveContinuityScale(getSceneProfile("interior:hearth"));
  assert.ok(cCity.aerialScale > cDist.aerialScale && cDist.aerialScale > cExt.aerialScale && cExt.aerialScale > cInt.aerialScale);

  // Non-identifying owner interaction works in Explore on Hearth and is strictly blocked in Work mode
  const director = createWorldDirector({ initialPreview: { variant: "dusk" }, emitIntervalMs: 10 });
  const fakeCtx = makeMockCanvasCtx();
  fakeCtx.setTransform = () => {};
  fakeCtx.drawImage = () => {};
  fakeCtx.ellipse = () => {};
  const fakeCanvas = () => ({ width: 100, height: 100, hidden: false, style: {}, dataset: {}, getContext: () => fakeCtx, getAnimations: () => [], addEventListener() {}, removeEventListener() {} });
  const container = { hidden: false, dataset: {} };
  const glass = { dataset: {}, style: {}, firstElementChild: { style: {}, getAnimations: () => [] }, lastElementChild: { style: {}, getAnimations: () => [] } };
  const ac = new AbortController();
  const mounted = await mountScene(container, {
    profile: getSceneProfile("hearth"),
    world: director.createSceneReader(),
    signal: ac.signal,
    assets: {
      glass,
      layer: fakeCanvas(),
      weather: fakeCanvas(),
      readView: () => ({ view: { x: 887, y: 443, s: 1 }, w: 1440, h: 900, reduced: false, plate: null }),
    },
  });

  // Hovering Hearth's fireplace cavity (892, 590) triggers a bounded ember swell in Explore mode
  assert.equal(mounted.notifyInteraction({ u: 892, v: 590, kind: "click" }), true);
  assert.equal(mounted.getMetrics().interactionCount, 1);

  // Switching to Work mode blocks interaction cleanly
  const rev = director.controller.getPreferences().rev;
  director.controller.setPreferences({ mode: "work" }, rev);
  assert.equal(mounted.notifyInteraction({ u: 892, v: 590, kind: "click" }), false);

  ac.abort();
  director.dispose();
});
