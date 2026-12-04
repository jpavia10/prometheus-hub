/* Prometheus Zero-Backend Same-Origin Bridge (Expedition WP3 / IMP-10)
   Allows standalone GitHub Pages apps on https://jpavia10.github.io (titan-reliquary,
   opt-in unlocked midas-ledger, hearth) to publish non-sensitive aggregate summaries
   under prometheus.bridge.<source> with strict zero-knowledge guardrails. */
(function () {
  "use strict";
  const PREFIX = "prometheus.bridge.";
  const ALLOWED_SOURCES = new Set(["titan", "midas", "hearth"]);
  const FORBIDDEN_KEY_RE = /(password|passphrase|secret|token|midasKey|privateKey|ssn|accountNumber|routingNumber|rawTransactions|cvv|pin)/i;
  const MAX_STALE_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

  function getLS() {
    try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (_) { return null; }
  }

  function hasForbiddenField(obj, depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 5) return false;
    for (const [k, v] of Object.entries(obj)) {
      if (FORBIDDEN_KEY_RE.test(k)) return k;
      if (v && typeof v === "object") {
        const hit = hasForbiddenField(v, depth + 1);
        if (hit) return hit;
      }
    }
    return false;
  }

  function publish(source, summary) {
    if (!ALLOWED_SOURCES.has(source)) throw new Error(`PBridge: unsupported source "${source}"`);
    if (!summary || typeof summary !== "object" || Array.isArray(summary)) throw new Error("PBridge: summary must be an object");
    const bad = hasForbiddenField(summary);
    if (bad) throw new Error(`PBridge zero-knowledge guard rejected sensitive field "${bad}"`);

    const envelope = {
      schema: "prometheus-bridge",
      v: 1,
      source,
      updatedAt: new Date().toISOString(),
      summary,
    };
    const ls = getLS();
    if (ls) ls.setItem(PREFIX + source, JSON.stringify(envelope));
    return envelope;
  }

  function read(source, nowMs = Date.now()) {
    if (!ALLOWED_SOURCES.has(source)) return null;
    const ls = getLS();
    if (!ls) return null;
    const raw = ls.getItem(PREFIX + source);
    if (!raw) {
      if (source === "midas") {
        const nativeRaw = ls.getItem("prometheus.midas.summary");
        if (nativeRaw) {
          try {
            const nat = JSON.parse(nativeRaw);
            if (nat && typeof nat === "object" && !hasForbiddenField(nat)) {
              const ts = Date.parse(nat.at || "");
              const ageMs = Number.isFinite(ts) ? Math.max(0, nowMs - ts) : Infinity;
              return { schema: "prometheus-midas-native", v: nat.v || 1, source: "midas", updatedAt: nat.at || null, summary: nat, ageMs, isStale: ageMs > MAX_STALE_MS };
            }
          } catch (_) {}
        }
      }
      return null;
    }
    try {
      const env = JSON.parse(raw);
      if (!env || env.schema !== "prometheus-bridge" || env.source !== source || !env.summary) return null;
      const ts = Date.parse(env.updatedAt);
      const ageMs = Number.isFinite(ts) ? Math.max(0, nowMs - ts) : Infinity;
      return { ...env, ageMs, isStale: ageMs > MAX_STALE_MS };
    } catch (_) {
      return null;
    }
  }

  function readAll(nowMs = Date.now()) {
    const out = {};
    for (const src of ALLOWED_SOURCES) {
      const rec = read(src, nowMs);
      if (rec) out[src] = rec;
    }
    return out;
  }

  function clear(source) {
    const ls = getLS();
    if (!ls) return;
    if (source) {
      if (ALLOWED_SOURCES.has(source)) ls.removeItem(PREFIX + source);
    } else {
      for (const src of ALLOWED_SOURCES) ls.removeItem(PREFIX + src);
    }
  }

  const PBridge = { publish, read, readAll, clear, PREFIX, ALLOWED_SOURCES: [...ALLOWED_SOURCES] };
  if (typeof window !== "undefined") window.PBridge = PBridge;
  if (typeof globalThis !== "undefined") globalThis.PBridge = PBridge;
})();
