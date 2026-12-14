/* Prometheus transition planner, descriptor v1 (Grok, 14 Dec 2026). Pure functions, no DOM, so Node tests and the
   browser player share them. Rule zero: navigation is never planned, delayed or gated here. The player navigates first and
   this module only decides what (if anything) plays over the destination while it appears. */

export const DESCRIPTOR = "prometheus.transition";
export const VERSION = 1;
export const LEVELS = Object.freeze(["direct", "expressive", "immersive"]);
export const ASPECTS = Object.freeze(["portrait", "landscape", "ultrawide"]);
/* The 42 stable destination IDs, canonical city order, from V4.1 sec 9.1 (plus the city itself as an origin). */
export const PILLARS = Object.freeze(["observatory", "aether", "elysium", "athenaeum", "academia", "archimedes", "aesthetica", "polis", "records", "privacy", "continuity", "aegis", "hearth", "garage", "bastion", "demeter", "ambrosia", "artemis", "kairos", "hermes", "presence", "selling", "kin", "chronicle", "apollo", "argus", "dionysia", "orpheus", "calliope", "games", "mythos", "piano", "foundry", "forge", "daedalus", "atlas", "iris", "titan", "midas", "icarus", "odyssey", "quartermaster"]);
const ASSET_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*@\d+$/;
const SCENE = /^(\*|city|district:[a-z0-9-]+|exterior:[a-z0-9-]+|interior:[a-z0-9-]+|app:[a-z0-9-]+)$/;
const ANCHORS = new Set(["WORLD", "IRIS", "VEIL", "SHAFT", "HORIZON"]);
const LAYER = /^(plate|video|poster|procedural:[a-z0-9-]+\.[a-z0-9-]+|css:[a-z0-9-]+)$/;
const CAP = { direct: 0, expressive: 1600, immersive: 8000 };

/** Width/height to a composition class. 21:9 (2.33) and the 3440x1440 monitor (2.39) are ultrawide; phones held upright are portrait. */
export function aspectClass(w, h) {
  const r = w / Math.max(1, h);
  return r < 0.8 ? "portrait" : r >= 2 ? "ultrawide" : "landscape";
}

/** Every problem with a descriptor, as sentences (empty array = valid). */
export function validateDescriptor(d) {
  const e = [];
  if (!d || d.descriptor !== DESCRIPTOR) return ["descriptor must be 'prometheus.transition'"];
  if (d.version !== VERSION) e.push("version must be 1");
  if (!/^tx\.[a-z0-9~*-]+\.[a-z0-9-]+\.v\d+$/.test(d.id || "")) e.push("id must look like tx.<origin>~<destination>.<signature>.v<n>");
  if (!d.origin || !SCENE.test(d.origin.scene || "")) e.push("origin.scene must be *, city, district:<id>, exterior:<id>, interior:<id> or app:<id>");
  const dest = d.destination || {};
  if (!PILLARS.includes(dest.pillar)) e.push("destination.pillar must be one of the 42 stable V4.1 IDs");
  if (!SCENE.test(dest.scene || "")) e.push("destination.scene is not a valid scene id");
  if (typeof dest.route !== "string" || !dest.route) e.push("destination.route is required (navigation never depends on the cinematic)");
  if (!["hub-page", "in-document", "external-gateway"].includes(dest.routeKind)) e.push("destination.routeKind must be hub-page, in-document or external-gateway");
  if (dest.routeKind === "external-gateway" && !/^https:\/\//.test(dest.route || "")) e.push("an external gateway route must be an absolute https URL");
  for (const k of ["entry", "exit"]) if (!ANCHORS.has((d.anchors || {})[k])) e.push("anchors." + k + " must be WORLD, IRIS, VEIL, SHAFT or HORIZON");
  if (!d.style || !/^[a-z0-9-]+$/.test(d.style.signature || "")) e.push("style.signature is required (one per pilot; not a recolour)");
  const lv = d.levels || {};
  for (const l of LEVELS) {
    const L = lv[l];
    if (!L) { e.push("levels." + l + " is required"); continue; }
    if (!Number.isSafeInteger(L.durationMs) || L.durationMs < 0 || L.durationMs > CAP[l]) e.push("levels." + l + ".durationMs must be 0.." + CAP[l]);
    for (const x of L.layers || []) if (!LAYER.test(x)) e.push("levels." + l + ": unknown layer '" + x + "'");
  }
  if (lv.direct && (lv.direct.layers || []).length) e.push("levels.direct must have no layers");
  const v = d.variants || {};
  for (const a of ASPECTS) {
    const V = v[a];
    if (!V) { e.push("variants." + a + " is required (compose for the device; never stretch)"); continue; }
    if (V.inherit && !ASPECTS.includes(V.inherit)) e.push("variants." + a + ".inherit must name another aspect");
    for (const k of ["video", "plate", "poster"]) if (V[k] !== undefined && V[k] !== null && !ASSET_ID.test(V[k])) e.push("variants." + a + "." + k + " must be a media asset id <pack>/<name>@<rev>");
    if (V.fit && !["cover-focal", "contain-with-wings", "contain"].includes(V.fit)) e.push("variants." + a + ".fit must be cover-focal, contain-with-wings or contain");
  }
  const acc = d.accessibility || {};
  if (!["poster-crossfade", "fade", "instant"].includes(acc.reducedMotion)) e.push("accessibility.reducedMotion must be poster-crossfade, fade or instant");
  if (acc.flashSafe !== true) e.push("accessibility.flashSafe must be true (no more than 3 flashes per second)");
  if (typeof acc.announce !== "string" || !acc.announce) e.push("accessibility.announce is required");
  const au = d.audio || {};
  if (au.default !== "off") e.push("audio.default must be 'off' (sound starts only when the person turns it on)");
  if (au.source && !["synth", "none"].includes(au.source)) e.push("audio.source must be synth or none in v1 (no unlicensed recordings)");
  const f = d.fallback || {};
  if (!Number.isSafeInteger(f.assetTimeoutMs) || f.assetTimeoutMs <= 0 || f.assetTimeoutMs > 3000) e.push("fallback.assetTimeoutMs must be 1..3000");
  if (!Number.isSafeInteger(f.hardCapMs) || f.hardCapMs <= 0 || f.hardCapMs > 9000) e.push("fallback.hardCapMs must be 1..9000");
  if (!["procedural", "poster", "instant"].includes(f.offline)) e.push("fallback.offline must be procedural, poster or instant");
  if (d.interior !== undefined) {
    const it = d.interior || {};
    if (!["planned", "completed"].includes(it.status)) e.push("interior.status must be planned or completed (V4.1 interiorStatus; never claim a built interior that is not)");
    const ps = d.style && d.style.params && d.style.params.interior;
    if (ps !== undefined && ps !== it.status) e.push("style.params.interior must match interior.status");
  }
  const r = d.resources || {};
  if (r.maxBytes !== undefined && (!Number.isSafeInteger(r.maxBytes) || r.maxBytes < 0)) e.push("resources.maxBytes must be a whole number");
  if (r.prefetch && !["none", "on-intent", "idle"].includes(r.prefetch)) e.push("resources.prefetch must be none, on-intent or idle");
  if (dest.pillar === "titan" || dest.pillar === "midas") {
    if (dest.routeKind !== "external-gateway") e.push(dest.pillar + " is a protected gateway: routeKind must be external-gateway");
    if (r.readsDestinationData !== false) e.push(dest.pillar + " is protected: resources.readsDestinationData must be false");
  }
  return e;
}

/** The effective level after the person's choice and the device's limits. */
export function effectiveLevel({ requested = "expressive", reducedMotion = false, saveData = false, offline = false, lowPower = false, sceneFree = false } = {}) {
  if (sceneFree) return { level: "direct", why: "scene-free mode" };
  if (!LEVELS.includes(requested)) requested = "expressive";
  if (requested === "direct") return { level: "direct", why: "chosen" };
  if (reducedMotion) return { level: "reduced", why: "prefers-reduced-motion" };
  if (requested === "immersive" && (saveData || lowPower)) return { level: "expressive", why: saveData ? "save-data" : "constrained device" };
  if (requested === "immersive" && offline) return { level: "immersive-offline", why: "offline: procedural layers only" };
  return { level: requested, why: "chosen" };
}

/** Resolve a variant for the screen: ultrawide may inherit landscape media but keeps its own fit (wings, never stretch). */
export function variantFor(d, aspect) {
  const v = (d.variants || {})[aspect] || {};
  const base = v.inherit ? (d.variants || {})[v.inherit] || {} : {};
  return { aspect, ...base, ...v, fit: v.fit || base.fit || (aspect === "portrait" ? "cover-focal" : aspect === "ultrawide" ? "contain-with-wings" : "cover-focal") };
}

/** What plays over the destination. navigate is always "now" and blocksNavigationMs is always 0. */
export function planTransition(d, env = {}) {
  const { width = 1440, height = 900 } = env;
  const base = { navigate: "now", blocksNavigationMs: 0, skippable: true, destination: d && d.destination && d.destination.route };
  const errs = validateDescriptor(d);
  if (errs.length) return { ...base, mode: "instant", why: "invalid descriptor: " + errs[0], layers: [], durationMs: 0 };
  const aspect = aspectClass(width, height);
  const { level, why } = effectiveLevel(env);
  const variant = variantFor(d, aspect);
  const announce = d.accessibility.announce;
  const hardCapMs = d.fallback.hardCapMs;
  if (level === "direct") return { ...base, mode: "instant", level, why, aspect, layers: [], durationMs: 0, announce };
  if (level === "reduced") {
    const rm = d.accessibility.reducedMotion;
    if (rm === "instant") return { ...base, mode: "instant", level, why, aspect, layers: [], durationMs: 0, announce };
    const layers = rm === "poster-crossfade" && (variant.poster || variant.plate) ? ["poster"] : [];
    return { ...base, mode: layers.length ? "poster" : "fade", level, why, aspect, variant, layers, durationMs: d.accessibility.reducedMotionMs || 240, hardCapMs: 1000, assetTimeoutMs: 150, sound: false, announce };
  }
  const key = level === "immersive-offline" ? "immersive" : level;
  let layers = [...(d.levels[key].layers || [])];
  if (level === "immersive-offline" || env.offline) layers = layers.filter((x) => x.startsWith("procedural:") || x.startsWith("css:"));
  if (!variant.video) layers = layers.filter((x) => x !== "video");
  if (!variant.plate) layers = layers.filter((x) => x !== "plate");
  const durationMs = Math.min(d.levels[key].durationMs, CAP[key]);
  return { ...base, mode: layers.length ? "layered" : "instant", level: key, offline: level === "immersive-offline" || !!env.offline, why, aspect, variant, layers, durationMs, hardCapMs: Math.min(hardCapMs, durationMs + 1500), assetTimeoutMs: d.fallback.assetTimeoutMs, sound: env.sound === true && d.audio.source === "synth" ? d.audio.synth : false, announce };
}

/** Which media variant to fetch for a layer: the smallest that still looks right on this screen. */
export function qualityFor({ width = 1440, height = 900, dpr = 1, saveData = false, effectiveType = "4g" } = {}) {
  if (saveData || /2g/.test(effectiveType)) return "low";
  const px = Math.max(width, height) * Math.min(dpr, 1.5);
  return px <= 700 ? "low" : px <= 1500 ? "standard" : "high";
}
