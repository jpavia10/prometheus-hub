import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createAudioFocusCoordinator,
  DUCK_GAIN_LINEAR,
  DUCK_ATTACK_MS,
  DUCK_RELEASE_MS,
} from "../../kit/audio-focus.mjs";
import { computeAmbienceMix, createAmbienceEngine } from "../../city-atlas/atmosphere/ambience.mjs";

function makeVirtualBus() {
  const peers = new Set();
  return () => {
    const ch = {
      onmessage: null,
      postMessage(data) {
        for (const p of peers) {
          if (p !== ch && typeof p.onmessage === "function") {
            p.onmessage({ data });
          }
        }
      },
      close() {
        peers.delete(ch);
      },
    };
    peers.add(ch);
    return ch;
  };
}

test("V4.1 §4.3 audio focus priority: practice/media ducks ambience -18 dB (150ms attack / 400ms release) and mute is hard stop", () => {
  let now = 1000;
  const focus = createAudioFocusCoordinator({
    now: () => now,
    initialMuted: false,
    initialHidden: false,
    heartbeatMs: 0,
    disableDomListeners: true,
    channelFactory: () => null,
  });

  const events = [];
  const amb = focus.acquire({
    ownerId: "hearth-ambience",
    focusClass: "ambience",
    gestureMs: now,
    onUpdate: (d) => events.push(d),
  });
  assert.equal(amb.getDirective().status, "active");
  assert.equal(amb.getDirective().gainMultiplier, 1);

  // Foreground Piano practice acquires focus -> ambience ducks -18 dB (0.1259)
  now += 500;
  const piano = focus.acquire({ ownerId: "piano", focusClass: "practice", gestureMs: now });
  assert.equal(piano.getDirective().status, "active");
  assert.equal(amb.getDirective().status, "ducked");
  assert.equal(amb.getDirective().gainMultiplier, DUCK_GAIN_LINEAR);
  assert.equal(amb.getDirective().rampMs, DUCK_ATTACK_MS);

  // Releasing Piano restores ambience with 400ms release ramp
  piano.release();
  assert.equal(amb.getDirective().status, "active");
  assert.equal(amb.getDirective().gainMultiplier, 1);
  assert.equal(amb.getDirective().rampMs, DUCK_RELEASE_MS);

  // Mute is an absolute hard stop
  focus.setMuted(true);
  assert.equal(amb.getDirective().status, "muted");
  assert.equal(amb.getDirective().gainMultiplier, 0);

  // Unmute + hidden tab suspends ambience
  focus.setMuted(false);
  assert.equal(amb.getDirective().status, "active");
  focus.setHidden(true);
  assert.equal(amb.getDirective().status, "suspended");
  assert.equal(amb.getDirective().gainMultiplier, 0);

  amb.release();
  focus.dispose();
});

test("V4.1 §4.3 cross-tab BroadcastChannel lease: newer gesture wins and stalled remote lease expires after 6s", () => {
  let now = 5000;
  const factory = makeVirtualBus();

  const tabA = createAudioFocusCoordinator({
    sessionId: "tab-a",
    now: () => now,
    initialMuted: false,
    initialHidden: false,
    heartbeatMs: 0,
    expireMs: 6000,
    disableDomListeners: true,
    channelFactory: factory,
  });
  const tabB = createAudioFocusCoordinator({
    sessionId: "tab-b",
    now: () => now,
    initialMuted: false,
    initialHidden: false,
    heartbeatMs: 0,
    expireMs: 6000,
    disableDomListeners: true,
    channelFactory: factory,
  });

  const ambA = tabA.acquire({ ownerId: "city-a", focusClass: "ambience", gestureMs: now });
  assert.equal(ambA.getDirective().status, "active");

  // Tab B starts ambience with newer explicit gesture -> Tab A suspends so two tabs never overlap
  now += 1000;
  const ambB = tabB.acquire({ ownerId: "city-b", focusClass: "ambience", gestureMs: now });
  assert.equal(ambB.getDirective().status, "active");
  assert.equal(ambA.getDirective().status, "suspended");

  // Simulate Tab B crashing/stalling without releasing: after >6s, Tab A expires stalled lease and recovers cleanly
  now += 6500;
  tabA.reconcile(now);
  assert.equal(ambA.getDirective().status, "active");

  tabA.dispose();
  tabB.dispose();
});

test("V4.1 §4.E ambience engine: zero AudioContext before gesture, respects Work mode quiet cap & muted hard stop", () => {
  const focus = createAudioFocusCoordinator({ initialMuted: true, heartbeatMs: 0, disableDomListeners: true, channelFactory: () => null });
  let createdContexts = 0;
  const fakeParam = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } });
  const fakeNode = () => ({ connect() { return this; }, start() {}, stop() {}, gain: fakeParam(), frequency: fakeParam(), Q: fakeParam() });
  const fakeAcFactory = () => {
    createdContexts++;
    return {
      state: "running",
      sampleRate: 32000,
      currentTime: 0,
      destination: {},
      createGain: fakeNode,
      createBiquadFilter: fakeNode,
      createOscillator: fakeNode,
      createBuffer: () => ({ getChannelData: () => new Float32Array(128) }),
      createBufferSource: fakeNode,
      resume: () => Promise.resolve(),
      suspend: () => Promise.resolve(),
      close: () => Promise.resolve(),
    };
  };

  const engine = createAmbienceEngine({ focus, audioContextFactory: fakeAcFactory });
  assert.equal(engine.hasAudioContext(), false);
  assert.equal(createdContexts, 0, "must never create AudioContext before explicit user gesture");

  // Pure mix respects mute, Work mode cap, and snow hush
  const mutedMix = computeAmbienceMix("hearth-home", { muted: true, mode: "explore", ambience: "quiet", variant: "dusk", phase: "dusk", intensity: 0.84 });
  assert.equal(mutedMix.active, false);
  assert.equal(mutedMix.master, 0);

  const exploreMix = computeAmbienceMix("hearth-home", { muted: false, mode: "explore", ambience: "quiet", variant: "dusk", phase: "dusk", intensity: 0.84 }, 0.6);
  const workMix = computeAmbienceMix("hearth-home", { muted: false, mode: "work", ambience: "quiet", variant: "dusk", phase: "dusk", intensity: 0.35 }, 0.6);
  assert.ok(exploreMix.active && workMix.master < exploreMix.master * 0.2, "Work mode must dramatically restrain ambient volume");

  // Explicit gesture creates exactly one lazy AudioContext
  const ok = engine.enableFromGesture({ muted: false, mode: "explore", ambience: "quiet", variant: "dusk", phase: "dusk", intensity: 0.84 }, "hearth-home");
  assert.equal(ok, true);
  assert.equal(createdContexts, 1);
  assert.equal(engine.hasAudioContext(), true);

  engine.dispose();
  focus.dispose();
});


test("equal timestamps choose the same winner in every tab, for ambience and foreground", () => {
  for (const focusClass of ["ambience", "media"]) {
    const channelFactory = makeVirtualBus();
    const options = { now: () => 1000, heartbeatMs: 0, disableDomListeners: true, channelFactory };
    const a = createAudioFocusCoordinator({ ...options, sessionId: "tab-a" });
    const b = createAudioFocusCoordinator({ ...options, sessionId: "tab-b" });
    try {
      const lb = b.acquire({ focusClass, ownerId: "b", gestureMs: 1000 });
      const la = a.acquire({ focusClass, ownerId: "a", gestureMs: 1000 });
      assert.equal(la.getDirective().status, "active");
      assert.equal(lb.getDirective().status, "suspended");
      la.release();
      assert.equal(lb.getDirective().status, "active");
    } finally { a.dispose(); b.dispose(); }
  }
});

test("disposing an audible coordinator silences its producer and releases peer immediately", () => {
  const channelFactory = makeVirtualBus();
  const options = { now: () => 1000, heartbeatMs: 0, disableDomListeners: true, channelFactory };
  const a = createAudioFocusCoordinator({ ...options, sessionId: "tab-a" });
  const b = createAudioFocusCoordinator({ ...options, sessionId: "tab-b" });
  try {
    const lb = b.acquire({ focusClass: "media", gestureMs: 900 });
    const la = a.acquire({ focusClass: "media", gestureMs: 1000 });
    assert.equal(lb.getDirective().status, "suspended");
    a.dispose();
    assert.equal(la.getDirective().gainMultiplier, 0);
    assert.equal(lb.getDirective().status, "active");
    assert.throws(() => a.acquire({ focusClass: "media" }), /disposed/);
  } finally { a.dispose(); b.dispose(); }
});
