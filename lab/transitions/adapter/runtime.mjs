/* Runtime-contract adapter for transitions (Grok, 14 Dec 2026) - PROVISIONAL, replaceable.
   Consumes the shared runtime published by Carbon on carbon/v41-living-world-runtime (486e37dd) and mirrored on
   chatgpt/carbon-runtime-proof: WorldSnapshotV1 through a frozen WorldReader { snapshot(), subscribe() } from
   kit/world-director.mjs, and audio focus through getSharedAudioFocus() from kit/audio-focus.mjs
   (channel "prometheus.audio.focus.v1", class "cinematic" for transition sound).
   It implements NO atmosphere engine, NO audio-focus coordinator and NO camera: it only reads and requests.

   Resolution order (first that works wins; the result says which):
   1. "host"   - the shell hands over its own reader / coordinator: window.PrometheusRuntime = { world, audioFocus }.
                 THIS IS THE SWAP POINT FOR CARBON: once the shell owns the one WorldDirector, it exposes its scene
                 reader here and nothing in the transition code changes.
   2. "carbon" - kit/world-director.mjs + kit/audio-focus.mjs exist on this deployment (not on main yet): a read-only
                 local director (createWorldDirector, never setPreferences) and the shared audio-focus singleton.
   3. "shim"   - neither exists: a thin, static WorldSnapshotV1-shaped snapshot (local clock phase, reduced motion,
                 save-data; weather "unknown", source "fallback") and a pass-through audio lease. Flagged as a shim. */

export const CONTRACT = Object.freeze({ world: "WorldSnapshotV1", worldVersion: 1, audioChannel: "prometheus.audio.focus.v1", audioClass: "cinematic", publishedOn: "carbon/v41-living-world-runtime@486e37dd" });

const TINT = { dawn: [255, 176, 120, 0.10], day: [0, 0, 0, 0], dusk: [255, 122, 64, 0.13], night: [18, 34, 84, 0.22], rain: [60, 82, 112, 0.16], snow: [220, 232, 255, 0.12] };
const PACE = { explore: 1, rest: 1.15, work: 0.75, "scene-free": 1 };

/** WorldSnapshotV1 -> what a transition needs: tint, pace and phase. Pure. Unknown or malformed snapshots give null. */
export function atmosphereOf(s) {
  if (!s || typeof s !== "object" || s.version !== 1) return null;
  const variant = TINT[s.variant] ? s.variant : (TINT[s.phase] ? s.phase : "day");
  const k = Math.max(0, Math.min(1, Number.isFinite(s.intensity) ? s.intensity : 0.8));
  const [r, g, b, a] = TINT[variant];
  return Object.freeze({ phase: s.phase || null, variant, weather: s.weather || "unknown", source: s.source || "fallback", mode: s.mode || "explore",
    tier: s.tier || "high", motionAllowed: s.motionAllowed !== false, intensity: k, pace: PACE[s.mode] || 1,
    tint: a > 0 ? "rgba(" + r + "," + g + "," + b + "," + (a * k).toFixed(3) + ")" : null });
}

/** Minimal structural check of a WorldSnapshotV1 before anything reads it. */
export function isSnapshotV1(s) {
  return !!s && typeof s === "object" && s.version === 1 && typeof s.phase === "string" && typeof s.mode === "string" && typeof s.tier === "string" && typeof s.muted === "boolean";
}
/** Thin WorldSnapshotV1-shaped reader. Static per call; no weather fetch, no timers, no persistence. */
export function createShimReader({ win = typeof window !== "undefined" ? window : null, now = () => Date.now() } = {}) {
  const snapshot = () => {
    const d = new Date(now()), h = d.getHours();
    const phase = h >= 5 && h < 8 ? "dawn" : h >= 8 && h < 17 ? "day" : h >= 17 && h < 20 ? "dusk" : "night";
    const rm = !!(win && win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const sd = !!(win && win.navigator && win.navigator.connection && win.navigator.connection.saveData);
    return Object.freeze({ version: 1, zone: (Intl.DateTimeFormat().resolvedOptions().timeZone) || "UTC", phase, season: "neutral", timeMode: "real",
      weather: "unknown", source: "fallback", observedAtMs: null, variant: phase, mode: "explore", motionAllowed: !rm,
      tier: rm ? "still" : sd ? "low" : "high", ambience: "off", intensity: 0.84, muted: true, effectIds: Object.freeze([]),
      seedDay: d.toISOString().slice(0, 10), atmosphere: Object.freeze({}) });
  };
  return Object.freeze({ snapshot, subscribe: (fn) => { try { fn(snapshot()); } catch {} return () => {}; } });
}
/** Placeholder lease with the published directive shape, always muted. Not a coordinator: no cross-tab state, no ducking. */
export function createShimAudioFocus() {
  // Fail silent: without the shared coordinator there is no focus to hold, so the lease is born muted and the player stays quiet.
  return Object.freeze({ shim: true, isMuted: () => true, acquire({ onUpdate } = {}) { const dir = Object.freeze({ status: "muted", gainMultiplier: 0, rampMs: 0 }); try { onUpdate && onUpdate(dir); } catch {} return Object.freeze({ getDirective: () => dir, touchGesture() {}, release() {} }); } });
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

/** Resolve the runtime. Never throws; never blocks a navigation (callers do not await it before navigating). */
export async function connectRuntime({ root, win = window, importer = (u) => import(u), timeoutMs = 400, allowModules = true } = {}) {
  const host = win.PrometheusRuntime;
  let world = null, audioFocus = null, source = { world: "shim", audio: "shim" }, dispose = () => {};
  if (host && host.world && typeof host.world.snapshot === "function") { world = host.world; source.world = "host"; }
  if (host && host.audioFocus && typeof host.audioFocus.acquire === "function") { audioFocus = host.audioFocus; source.audio = "host"; }
  // A partial host must not cause a second director or a competing coordinator.
  if (allowModules && !host && (!world || !audioFocus)) {
    const [wd, af] = await Promise.all([
      world ? null : withTimeout(importer(new URL("kit/world-director.mjs", root).href), timeoutMs).catch(() => null),
      audioFocus ? null : withTimeout(importer(new URL("kit/audio-focus.mjs", root).href), timeoutMs).catch(() => null),
    ]);
    const lateHost = win.PrometheusRuntime;
    if (lateHost) {
      if (typeof lateHost.world?.snapshot === "function") { world = lateHost.world; source.world = "host"; }
      if (typeof lateHost.audioFocus?.acquire === "function") { audioFocus = lateHost.audioFocus; source.audio = "host"; }
    } else if (wd && typeof wd.createWorldDirector === "function") {
      try {
        const rm = win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const dir = wd.createWorldDirector({ storage: null, reducedMotion: rm });
        world = dir.createSceneReader(); source.world = "carbon"; // read-only: the transition never sees the controller
        dispose = () => { try { dir.dispose && dir.dispose(); } catch {} };
      } catch { world = null; }
    }
    if (!lateHost && af && typeof af.getSharedAudioFocus === "function") { try { audioFocus = af.getSharedAudioFocus(); source.audio = "carbon"; } catch { audioFocus = null; } }
  }
  if (!world) world = createShimReader({ win });
  if (!audioFocus) audioFocus = createShimAudioFocus();
  let last = null;
  const snap = () => { try { const x = world.snapshot(); last = isSnapshotV1(x) ? x : null; } catch { last = null; } return last; }; // malformed or throwing reader = no snapshot
  const subscriptions=new Set();let closed=false;
  function subscribeAtmosphere(listener){
    if(closed||typeof listener!=="function")return ()=>{};
    let active=true,unsubscribe=null,delivered=false;
    const notify=()=>{if(!active||closed)return;delivered=true;try{listener(atmosphereOf(snap()));}catch{}};
    const stop=()=>{if(!active)return;active=false;subscriptions.delete(stop);try{unsubscribe?.();}catch{}};
    subscriptions.add(stop);
    try{if(typeof world.subscribe==="function"){const u=world.subscribe(notify);if(typeof u==="function")unsubscribe=u;}}catch{}
    if(!delivered)notify();
    if(!active||closed){try{unsubscribe?.();}catch{}}
    return stop;
  }
  return {
    contract: CONTRACT, source,
    hooks: { world: { snapshot: snap }, audioFocus, tier: () => { const s = snap(); return s && s.tier; } },
    atmosphere: () => atmosphereOf(snap()),
    subscribeAtmosphere,
    dispose(){if(closed)return;closed=true;for(const stop of [...subscriptions])stop();dispose();},
  };
}
