/* Prometheus Renaissance V4.1 — Shared Audio Focus Lease Protocol (§4.3)
 * Coordinates all audio producers without forcing replacement of existing pillar players:
 * - Five focus classes: practice | media | cinematic | ambience | ui
 * - Priority: practice/media > cinematic > ambience (ui short non-intrusive chimes)
 * - Foreground practice/media ducks ambience by -18 dB (gain x 0.1259, 150ms attack, 400ms release)
 * - Mute is an absolute hard stop; zero autoplay before explicit user gesture
 * - Cross-tab coordination via BroadcastChannel('prometheus.audio.focus.v1'):
 *   random session token, 2s heartbeat, 6s expiry, deterministic last-explicit-gesture win,
 *   immediate release on document.hidden / pagehide.
 */

export const AUDIO_FOCUS_CLASSES = Object.freeze(["practice", "media", "cinematic", "ambience", "ui"]);
export const DUCK_GAIN_LINEAR = 0.1259; // -18 dB (10^(-18/20))
export const DUCK_ATTACK_MS = 150;
export const DUCK_RELEASE_MS = 400;
export const LEASE_HEARTBEAT_MS = 2000;
export const LEASE_EXPIRE_MS = 6000;
export const CHANNEL_NAME = "prometheus.audio.focus.v1";

const PRIORITY = Object.freeze({
  practice: 40,
  media: 40,
  cinematic: 30,
  ambience: 10,
  ui: 5,
});

// Every tab compares the same lease identity, regardless of locality.
function leaseKey(sessionId, leaseId) { return JSON.stringify([sessionId, leaseId]); }
function compareKeys(a, b) { return a < b ? -1 : a > b ? 1 : 0; }

function makeToken() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Create a document-scoped audio focus coordinator (singleton helper exported below).
 * Accepts injectable `channelFactory`, `now`, `visibilitySource`, and `mutedSource` for deterministic unit tests.
 */
export function createAudioFocusCoordinator(options = {}) {
  const nowFn = typeof options.now === "function" ? options.now : () => Date.now();
  const sessionId = options.sessionId || makeToken();
  const heartbeatMs = Number.isFinite(options.heartbeatMs) ? options.heartbeatMs : LEASE_HEARTBEAT_MS;
  const expireMs = Number.isFinite(options.expireMs) ? options.expireMs : LEASE_EXPIRE_MS;

  let muted = Boolean(options.initialMuted);
  let hidden = Boolean(options.initialHidden);
  let disposed = false;

  const localLeases = new Map(); // leaseId -> { id, ownerId, focusClass, gestureMs, active, onUpdate }
  const remoteLeases = new Map(); // remoteKey -> { sessionId, focusClass, gestureMs, expiresAtMs }

  let channel = null;
  let crossTabSupported = false;
  try {
    if (typeof options.channelFactory === "function") {
      channel = options.channelFactory(CHANNEL_NAME);
      crossTabSupported = Boolean(channel);
    } else if (typeof BroadcastChannel === "function") {
      channel = new BroadcastChannel(CHANNEL_NAME);
      crossTabSupported = true;
    }
  } catch {
    channel = null;
    crossTabSupported = false;
  }

  function post(msg) {
    if (!channel || disposed) return;
    try {
      channel.postMessage({ ...msg, sessionId, sentAtMs: nowFn() });
    } catch {
      /* ignore closed channel */
    }
  }

  function pruneExpiredRemotes(nowMs = nowFn()) {
    for (const [key, r] of remoteLeases.entries()) {
      if (r.expiresAtMs <= nowMs) remoteLeases.delete(key);
    }
  }

  /** Compute active foreground priority and whether a given lease is audible, ducked, or suspended. */
  function evaluateState(nowMs = nowFn()) {
    pruneExpiredRemotes(nowMs);
    const activeForeground = [];

    for (const lease of localLeases.values()) {
      if (!lease.active) continue;
      if (lease.focusClass === "practice" || lease.focusClass === "media" || lease.focusClass === "cinematic") {
        activeForeground.push({
          key: leaseKey(sessionId, lease.id),
          sessionId,
          focusClass: lease.focusClass,
          priority: PRIORITY[lease.focusClass],
          gestureMs: lease.gestureMs,
        });
      }
    }

    for (const [key, r] of remoteLeases.entries()) {
      if (r.focusClass === "practice" || r.focusClass === "media" || r.focusClass === "cinematic") {
        activeForeground.push({
          key,
          sessionId: r.sessionId,
          focusClass: r.focusClass,
          priority: PRIORITY[r.focusClass],
          gestureMs: r.gestureMs,
        });
      }
    }

    // Winner among foreground leases: highest priority, then most recent explicit gesture, then deterministic key tie-break
    activeForeground.sort((a, b) => b.priority - a.priority || b.gestureMs - a.gestureMs || compareKeys(a.key, b.key));
    const fgWinner = activeForeground[0] || null;

    // Also resolve ambience cross-tab ownership (only one active ambience producer across tabs)
    const activeAmbience = [];
    for (const lease of localLeases.values()) {
      if (lease.active && lease.focusClass === "ambience") {
        activeAmbience.push({ key: leaseKey(sessionId, lease.id), gestureMs: lease.gestureMs });
      }
    }
    for (const [key, r] of remoteLeases.entries()) {
      if (r.focusClass === "ambience") {
        activeAmbience.push({ key, gestureMs: r.gestureMs });
      }
    }
    activeAmbience.sort((a, b) => b.gestureMs - a.gestureMs || compareKeys(a.key, b.key));
    const ambWinner = activeAmbience[0] || null;

    return { fgWinner, ambWinner };
  }

  function reconcile(nowMs = nowFn()) {
    if (disposed) return;
    const { fgWinner, ambWinner } = evaluateState(nowMs);

    for (const lease of localLeases.values()) {
      const localKey = leaseKey(sessionId, lease.id);
      let status = "active";
      let gainMultiplier = 1.0;
      let rampMs = DUCK_RELEASE_MS;

      if (muted || !lease.active) {
        status = "muted";
        gainMultiplier = 0;
        rampMs = DUCK_ATTACK_MS;
      } else if (hidden && lease.focusClass !== "ui") {
        status = "suspended";
        gainMultiplier = 0;
        rampMs = DUCK_ATTACK_MS;
      } else if (lease.focusClass === "ambience") {
        if (ambWinner && ambWinner.key !== localKey) {
          status = "suspended";
          gainMultiplier = 0;
          rampMs = DUCK_ATTACK_MS;
        } else if (fgWinner && (fgWinner.focusClass === "practice" || fgWinner.focusClass === "media")) {
          status = "ducked";
          gainMultiplier = DUCK_GAIN_LINEAR;
          rampMs = DUCK_ATTACK_MS;
        } else if (fgWinner && fgWinner.focusClass === "cinematic") {
          status = "ducked";
          gainMultiplier = DUCK_GAIN_LINEAR;
          rampMs = DUCK_ATTACK_MS;
        }
      } else if (lease.focusClass === "practice" || lease.focusClass === "media" || lease.focusClass === "cinematic") {
        if (fgWinner && fgWinner.key !== localKey) {
          status = "suspended";
          gainMultiplier = 0;
          rampMs = DUCK_ATTACK_MS;
        }
      }

      const prev = lease.lastDirective;
      if (!prev || prev.status !== status || prev.gainMultiplier !== gainMultiplier) {
        lease.lastDirective = Object.freeze({ status, gainMultiplier, rampMs });
        try {
          lease.onUpdate?.(lease.lastDirective);
        } catch {
          /* isolate callback error */
        }
      }
    }
  }

  function broadcastLocalLeases() {
    if (!channel || disposed || hidden || muted) return;
    for (const lease of localLeases.values()) {
      if (!lease.active) continue;
      post({
        type: "lease-heartbeat",
        leaseId: lease.id,
        focusClass: lease.focusClass,
        gestureMs: lease.gestureMs,
      });
    }
  }

  if (channel) {
    channel.onmessage = (ev) => {
      const msg = ev?.data;
      if (!msg || typeof msg !== "object" || msg.sessionId === sessionId) return;
      if (typeof msg.sessionId !== "string" || typeof msg.leaseId !== "string") return;
      const key = leaseKey(msg.sessionId, msg.leaseId);
      if (msg.type === "lease-release") {
        remoteLeases.delete(key);
        reconcile();
      } else if (msg.type === "lease-heartbeat" && AUDIO_FOCUS_CLASSES.includes(msg.focusClass)) {
        remoteLeases.set(key, {
          sessionId: msg.sessionId,
          focusClass: msg.focusClass,
          gestureMs: Number.isFinite(msg.gestureMs) ? msg.gestureMs : nowFn(),
          expiresAtMs: nowFn() + expireMs,
        });
        reconcile();
      }
    };
  }

  let timer = null;
  if (heartbeatMs > 0) {
    timer = setInterval(() => {
      broadcastLocalLeases();
      reconcile();
    }, heartbeatMs);
    timer.unref?.();
  }

  function onVisibilityChange() {
    if (typeof document === "undefined") return;
    setHidden(Boolean(document.hidden));
  }

  function onPageHide() { setHidden(true); }
  function onPageShow() { onVisibilityChange(); }

  if (typeof document !== "undefined" && !options.disableDomListeners) {
    hidden = Boolean(document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);
  }
  if (typeof window !== "undefined" && !options.disableDomListeners) {
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
  }

  function setMuted(nextMuted) {
    const val = Boolean(nextMuted);
    if (val === muted) return;
    muted = val;
    if (muted) {
      for (const lease of localLeases.values()) {
        post({ type: "lease-release", leaseId: lease.id });
      }
    } else {
      broadcastLocalLeases();
    }
    reconcile();
  }

  function setHidden(nextHidden) {
    const val = Boolean(nextHidden);
    if (val === hidden) return;
    hidden = val;
    if (hidden) {
      for (const lease of localLeases.values()) {
        post({ type: "lease-release", leaseId: lease.id });
      }
    } else {
      broadcastLocalLeases();
    }
    reconcile();
  }

  /** Acquire a focus lease for a producer. Must only be activated after an explicit user gesture. */
  function acquire({ ownerId = "scene", focusClass = "ambience", gestureMs = nowFn(), onUpdate } = {}) {
    if (disposed) throw new Error("Audio focus coordinator disposed");
    if (!AUDIO_FOCUS_CLASSES.includes(focusClass)) {
      throw new TypeError(`Unknown audio focusClass: ${focusClass}`);
    }
    const id = `${ownerId}-${makeToken()}`;
    const lease = {
      id,
      ownerId,
      focusClass,
      gestureMs: Number.isFinite(gestureMs) ? gestureMs : nowFn(),
      active: true,
      onUpdate,
      lastDirective: null,
    };
    localLeases.set(id, lease);
    if (!muted && !hidden) {
      post({ type: "lease-heartbeat", leaseId: id, focusClass, gestureMs: lease.gestureMs });
    }
    reconcile();

    return Object.freeze({
      id,
      focusClass,
      getDirective: () => lease.lastDirective,
      touchGesture(ts = nowFn()) {
        lease.gestureMs = ts;
        if (lease.active && !muted && !hidden) {
          post({ type: "lease-heartbeat", leaseId: id, focusClass, gestureMs: lease.gestureMs });
        }
        reconcile();
      },
      release() {
        if (!lease.active) return;
        lease.active = false;
        localLeases.delete(id);
        post({ type: "lease-release", leaseId: id });
        reconcile();
      },
    });
  }

  function dispose() {
    if (disposed) return;
    // Publish release and silence producers before disabling post().
    setMuted(true);
    disposed = true;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    for (const lease of localLeases.values()) lease.active = false;
    localLeases.clear();
    remoteLeases.clear();
    try {
      channel?.close?.();
    } catch {
      /* ignore */
    }
    if (typeof document !== "undefined" && !options.disableDomListeners) {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
    if (typeof window !== "undefined" && !options.disableDomListeners) {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    }
  }

  return Object.freeze({
    sessionId,
    crossTabSupported,
    acquire,
    setMuted,
    setHidden,
    reconcile,
    isMuted: () => muted,
    getActiveCount: () => localLeases.size,
    dispose,
  });
}

let sharedCoordinator = null;
export function getSharedAudioFocus() {
  if (!sharedCoordinator) {
    sharedCoordinator = createAudioFocusCoordinator({ initialMuted: true });
  }
  return sharedCoordinator;
}
