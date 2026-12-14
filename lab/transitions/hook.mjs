/* Opt-in real-navigation hook for the transition player (Grok, 14 Dec 2026). NOT wired into any shared entrypoint.
   Integration (for ChatGPT to decide): one line in the Hub shell and the pillar pages,
     <script type="module" src="/lab/transitions/hook.mjs"><\/script>   (path relative to each page)
   Until then it runs only when a test injects it, and even then only when localStorage "prometheus.ptx" is "1".

   How it works - navigation is never delayed or intercepted:
   1. Origin page: a passive capture listener notices a plain same-origin click on a link to pillars/<id>/ and writes a
      short-lived note to sessionStorage. preventDefault is never called; the browser navigates natively, at once.
   2. Destination page: if a fresh note for this pillar is waiting, the arrival plays over the already-loaded page with
      navigate:null (the page is already there). Skip, any key, tap, reduced motion and the 250 ms rules are the player's.
   Protected gateways (Titan, Midas) and the money area are never intercepted, annotated or read: they stay plain links.
   The hook reads no pillar data: only the URL path, document.title and its own descriptor files. */
const KEY = "prometheus.ptx", NOTE = "prometheus.ptx.pending", FRESH_MS = 8000;
const PROTECTED = new Set(["titan", "midas", "money"]);
const HERE = new URL("./", import.meta.url);           // .../lab/transitions/
const ROOT = new URL("../../", HERE);                   // Hub root
const DESCRIPTORS = new Set(["athenaeum", "foundry", "hearth", "mythos"]); // pillars with a flagship descriptor; the other 37 use descriptors/city/<id>.json, the generic iris if that is missing

function enabled() { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } }
function setting(k, d) { try { return localStorage.getItem(KEY + "." + k) || d; } catch { return d; } }
export function pillarOf(url) {
  let u; try { u = new URL(url, location.href); } catch { return null; }
  if (u.origin !== ROOT.origin || !u.pathname.startsWith(ROOT.pathname)) return null;
  const m = u.pathname.slice(ROOT.pathname.length).match(/^pillars\/([a-z0-9-]+)\/(?:index\.html)?$/);
  return m && !PROTECTED.has(m[1]) ? m[1] : null;
}

function note(id) { try { sessionStorage.setItem(NOTE, JSON.stringify({ id, t: Date.now(), from: location.pathname })); } catch {} }
// Script-driven navigation (the Finder calls location.assign): the Navigation API reports it without intercepting.
// Passive only - intercept() and preventDefault() are never called. Browsers without the API just get no arrival.
function onNavigate(e) {
  if (!e || !e.destination || e.hashChange || e.downloadRequest || e.navigationType === "reload") return;
  const id = pillarOf(e.destination.url);
  if (id && pillarOf(location.href) !== id) note(id);
}
function onClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target && e.target.closest && e.target.closest("a[href]");
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
  const id = pillarOf(a.href);
  if (!id || pillarOf(location.href) === id) return;
  note(id);
}

export function genericDescriptor(id, title) {
  const name = (title || id).split(/[|\u2014\u2013-]/)[0].trim() || id;
  return { descriptor: "prometheus.transition", version: 1, id: "tx.*~" + id + ".ember-iris.v1", origin: { scene: "*", anchor: "WORLD" },
    destination: { pillar: id, scene: "exterior:" + id, route: "../../pillars/" + id + "/", routeKind: "hub-page" },
    style: { signature: "ember-iris", family: "generic", grammar: ["threshold", "arrival"] }, anchors: { entry: "WORLD", exit: "IRIS" },
    levels: { direct: { durationMs: 0 }, expressive: { durationMs: 900, layers: ["procedural:generic.iris"] }, immersive: { durationMs: 1400, layers: ["procedural:generic.iris"] } },
    variants: { portrait: { fit: "cover-focal" }, landscape: { fit: "cover-focal" }, ultrawide: { inherit: "landscape", fit: "contain-with-wings" } },
    accessibility: { reducedMotion: "fade", reducedMotionMs: 200, flashSafe: true, announce: "Opening " + name },
    audio: { default: "off", source: "none" }, resources: { maxBytes: 0, requiresWebGL: false, prefetch: "none", readsDestinationData: false },
    fallback: { order: ["procedural", "instant"], assetTimeoutMs: 300, hardCapMs: 2500, offline: "procedural" } };
}

async function arrive() {
  const id = pillarOf(location.href);
  if (!id) return null;
  let note = null;
  try { note = JSON.parse(sessionStorage.getItem(NOTE) || "null"); sessionStorage.removeItem(NOTE); } catch {}
  if (!note || note.id !== id || !(Date.now() - note.t < FRESH_MS)) return null;
  const clickToScriptMs = Date.now() - note.t;
  const ac = new AbortController(); addEventListener("pagehide", () => ac.abort(), { once: true });
  let d = null;
  // flagships have their own descriptor; every other destination has a district descriptor under descriptors/city/; anything missing falls back to the iris
  d = await fetch(new URL("descriptors/" + (DESCRIPTORS.has(id) ? "" : "city/") + id + ".json", HERE), { signal: ac.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (d && (!d.destination || d.destination.pillar !== id)) d = null;
  if (!d) d = genericDescriptor(id, document.title);
  const { createTransitionPlayer } = await import("./player.mjs");
  const events = [];
  const player = createTransitionPlayer({ level: setting("level", "expressive"), mediaBase: setting("media", null), sound: false, onEvent: (e) => events.push(e) });
  const t = performance.now();
  const done = player.go(d, { navigate: null });
  const state = { id, from: note.from, clickToScriptMs, descriptor: d.id, events, player, startedAt: t };
  window.__ptxArrival = state;
  state.done = done.then((s) => { state.result = { ended: s && s.ended, plan: s && s.plan && s.plan.mode, playedMs: s && s.playedMs }; return state.result; });
  return state;
}

if (typeof window !== "undefined" && enabled() && !window.__ptxHook) {
  window.__ptxHook = { version: 1 };
  addEventListener("click", onClick, { capture: true, passive: true });
  if (window.navigation && typeof window.navigation.addEventListener === "function") window.navigation.addEventListener("navigate", onNavigate);
  arrive().catch(() => null);
}
