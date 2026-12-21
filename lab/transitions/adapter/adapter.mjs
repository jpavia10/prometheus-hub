/* Prometheus transition integration adapter (Grok, 14 Dec 2026). Wired into the Hub on 18-19 Dec 2026 (on by default from 19 Dec;
   the city's rooms, city-atlas/interiors/?room=<id>, count as arriving at <id>).
   A small, explicit bridge between the real Hub navigation and the transition player. It REPLACES NOTHING:
   - The city viewer (city-atlas/viewer.js) keeps sole ownership of the camera, the City Finder, history.pushState/popstate,
     deep links and the First Fire arrival. The adapter never patches history, never calls preventDefault on a link, never
     intercepts a Navigation API event and never moves the camera.
   - It only (1) notices that a navigation to an application page is starting, (2) paints a short departure veil that can
     never block input, (3) plays the destination's arrival over the already-loaded application page and (4) plays a short
     return journey over the city when the person comes back (back link or browser Back).
   Pilot API (stable for Priority B pilots): a descriptor (prometheus.transition v1) + a pilot module exporting
   mount(env) -> { frame(p, tMs), dispose(), onPlate?(img), onVideo?(video) }. The adapter adds two read-only style fields
   a pilot MAY use: env.style.direction ("forward" | "return") and env.style.atmosphere ({ phase, variant, weather,
   intensity, pace, tint, source }). Pilots that ignore them still work.
   Protected thresholds (Titan, Midas, Continuity, the money area) are neutral: plain navigation, no note, no veil, no overlay, no read. */

import { PILLARS } from "../plan.mjs";

export const ADAPTER_API = 1;
export const PROTECTED = Object.freeze(["titan", "midas", "money", "continuity"]);
export const KEYS = Object.freeze({ pending: "prometheus.ptx.pending", ret: "prometheus.ptx.return", last: "prometheus.ptx.last" });
export const FRESH_MS = 8000;
export const VEIL_MAX_MS = 1500;
/** An arrival that could only start this long after navigation start would cover a page the person can already use: skip it. */
export const LATE_MS = 2500;
const FLAGSHIP_DESCRIPTORS = new Set(["athenaeum", "foundry", "hearth", "mythos", "titan"]);
/** Route folder -> stable V4.1 destination id, where they differ (atlas.json: presence lives at pillars/sylade/). */
export const ROUTE_ALIAS = Object.freeze({ sylade: "presence" });
const ID_RE = /^[a-z0-9-]{1,32}$/;
/** True only for one of the 42 canonical atlas destination ids that is not protected. Everything else gets plain navigation. */
export function isJourneyId(id) { return typeof id === "string" && ID_RE.test(id) && PILLARS.includes(id) && !PROTECTED.includes(id); }
/** The viewer's history.state, reduced to well-formed plain values, or null (a corrupt state is never trusted or copied). */
export function sanitizeAtlasState(s) {
  try {
    if (!s || typeof s !== "object" || s.prometheusAtlas !== 2) return null;
    const place = typeof s.place === "string" && ID_RE.test(s.place) ? s.place : null;
    const pillar = s.pillar == null ? null : typeof s.pillar === "string" && ID_RE.test(s.pillar) ? s.pillar : undefined;
    if (!place || pillar === undefined) return null;
    return { place, pillar, entry: s.entry === true };
  } catch { return null; }
}
const FIRST_FIRE_SEEN = "prometheus.atlas.firstFire.v2"; // city-atlas/first-fire/arrival.js: unset = First Fire will play on this load

/** What a URL is, relative to the Hub root: { kind: "pillar"|"protected"|"hub"|"other", id? }. Pure; no DOM. */
export function classify(url, rootHref, base) {
  let u, root; try { root = new URL(rootHref); u = new URL(url, base || rootHref); } catch { return { kind: "other" }; }
  if (/titan-reliquary|midas-ledger/.test(u.hostname + u.pathname)) return { kind: "protected", id: /midas/.test(u.href) ? "midas" : "titan" };
  if (u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return { kind: "other" };
  const rest = u.pathname.slice(root.pathname.length);
  if (rest === "" || rest === "index.html" || /^lab\/integration\/(index\.html)?$/.test(rest)) return { kind: "hub" };
  // A destination's room in the city (19 Dec 2026): "Step inside" opens city-atlas/interiors/?room=<id>. That is the
  // arrival Joseph actually makes, so it counts as arriving at <id>; `room: true` keeps the lab halls off the real room.
  if (/^city-atlas\/interiors\/(?:index\.html)?$/.test(rest)) {
    const r = u.searchParams.get("room");
    if (!r || !ID_RE.test(r)) return { kind: "other" };
    const id = ROUTE_ALIAS[r] || r;
    if (PROTECTED.includes(id)) return { kind: "protected", id };
    return PILLARS.includes(id) ? { kind: "pillar", id, room: true } : { kind: "other" };
  }
  const m = rest.match(/^pillars\/([a-z0-9-]+)\/(?:index\.html)?$/);
  if (!m) return { kind: "other" };
  const id = ROUTE_ALIAS[m[1]] || m[1];
  if (PROTECTED.includes(id)) return { kind: "protected", id };
  return PILLARS.includes(id) ? { kind: "pillar", id } : { kind: "other" }; // unknown folder: plain navigation
}

/** Where a destination's descriptor lives (flagships own one; the other 37 are under descriptors/city/). */
export function descriptorPath(id) { if (!isJourneyId(id)) throw new TypeError("not a journey destination"); return "descriptors/" + (FLAGSHIP_DESCRIPTORS.has(id) ? "" : "city/") + id + ".json"; }

/** Read a short-lived note; returns null when missing, stale, malformed or for another destination. Removes it. */
export function takeNote(store, key, now = Date.now(), want = null) {
  let raw = null; try { raw = store.getItem(key); store.removeItem(key); } catch { return null; } // always consumed, even when corrupt
  let n = null; try { n = JSON.parse(raw || "null"); } catch { return null; }
  if (!n || typeof n !== "object" || Array.isArray(n) || !Number.isFinite(n.t) || !(now - n.t < FRESH_MS) || n.t > now + 1000) return null;
  if (want && n.id !== want) return null;
  return n;
}
/** New documents use the current navigation start; BFCache restores use the current wall clock. */
export function noteReferenceTime(now, timeOrigin, restored = false) {
  return !restored && Number.isFinite(timeOrigin) && timeOrigin > 0 && timeOrigin <= now ? Math.round(timeOrigin) : now;
}
export function putNote(store, key, data, now = Date.now()) { try { store.setItem(key, JSON.stringify({ ...data, t: now })); return true; } catch { return false; } }

/** Decorate a descriptor for this journey: direction, atmosphere (from the runtime contract) and pacing. Never mutates. */
export function decorate(d, { direction = "forward", atmosphere = null, rootRoute = "../../" } = {}) {
  const x = JSON.parse(JSON.stringify(d));
  x.style = { ...(x.style || {}), direction };
  if (!x.style.pilot) x.style.pilot = x.destination.pillar;
  if (atmosphere) x.style.atmosphere = atmosphere;
  const pace = atmosphere && Number.isFinite(atmosphere.pace) ? Math.min(1.25, Math.max(0.6, atmosphere.pace)) : 1;
  const CAP = { expressive: 1600, immersive: 8000 };
  for (const l of ["expressive", "immersive"]) if (x.levels && x.levels[l]) x.levels[l].durationMs = Math.min(CAP[l], Math.round(x.levels[l].durationMs * pace));
  if (direction === "return") {
    // The way home: short, procedural only (no plate or video fetch), arriving at the city the viewer already restored.
    x.id = x.id.replace(/\.v(\d+)$/, "-return.v$1");
    x.origin = { scene: "app:" + x.destination.pillar, anchor: (x.anchors && x.anchors.exit) || "WORLD" };
    x.destination = { ...x.destination, scene: "city", route: rootRoute, routeKind: "hub-page" };
    for (const l of ["expressive", "immersive"]) if (x.levels && x.levels[l]) {
      x.levels[l].durationMs = Math.min(l === "expressive" ? 650 : 900, x.levels[l].durationMs);
      x.levels[l].layers = (x.levels[l].layers || []).filter((y) => y.startsWith("procedural:") || y.startsWith("css:"));
      if (!x.levels[l].layers.length) x.levels[l].layers = ["procedural:generic.iris"];
    }
    for (const a of Object.keys(x.variants || {})) { const v = x.variants[a] || {}; x.variants[a] = { ...(v.inherit ? { inherit: v.inherit } : {}), fit: v.fit || "cover-focal", ...(v.focal ? { focal: v.focal } : {}) }; }
    if (x.resources) x.resources = { ...x.resources, maxBytes: 0, prefetch: "none" };
    if (x.accessibility) x.accessibility = { ...x.accessibility, reducedMotion: "fade", announce: "Back in the city" };
  }
  return x;
}

/** Which journey (if any) this page load should play. Pure decision table; the caller supplies the facts. */
export function decideOnLoad({ page, navType, pending, ret, last, locked, firstFire, sinceNavStartMs = 0, lateMs = LATE_MS }) {
  if (locked) return { play: null, why: "locked (protected threshold)" };
  if (page.kind === "pillar") {
    if (!isJourneyId(page.id)) return { play: null, why: "unknown or protected destination" };
    if (navType === "back_forward") return { play: null, why: "history traversal into an app: direct" };
    if (navType === "reload") return { play: null, why: "reload: direct" };
    if (pending && pending.id === page.id) return sinceNavStartMs > lateMs ? { play: null, why: "late: page scripts ran " + Math.round(sinceNavStartMs) + " ms after navigation start; the page is already usable" } : { play: "arrival", id: page.id, from: pending.from };
    return { play: null, why: "direct URL or no fresh note" };
  }
  if (page.kind === "hub") {
    if (firstFire) return { play: null, why: "First Fire arrival owns this load" };
    if (ret && ret.from != null) return isJourneyId(ret.from) ? { play: "return", id: ret.from, via: "link" } : { play: null, why: "rejected return id" };
    if (navType === "back_forward" && last && last.id != null) return isJourneyId(last.id) ? { play: "return", id: last.id, via: "history" } : { play: null, why: "rejected return id" };
    return { play: null, why: "direct URL or no fresh note" };
  }
  return { play: null, why: "not a hub or app page" };
}

/** Install on a page. Returns a small handle; window.__ptxAdapter mirrors it for tests. */
export function installAdapter({ player, root, hereHref, runtime = null, win = window, doc = document, log: extLog = null, fetchImpl = (u, o) => fetch(u, o), lateMs = LATE_MS, afterJourney = null, onInvalidate = null } = {}) {
  const rootHref = new URL(root, win.location.href).href;
  const page = classify(win.location.href, rootHref);
  const ss = win.sessionStorage;
  const events = [];
  const log = (type, data = {}) => { const e = { type, t: Math.round(win.performance.now()), ...data }; events.push(e); if (events.length > 400) events.shift(); try { extLog && extLog(e); } catch {} };
  const descCache = new Map();
  const listeners = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); listeners.push([target, type, fn, opts]); };

  // Request generations: every journey request takes a new epoch; departure, skip, input during loading, pagehide and
  // dispose bump it. Anything that resumes after an await with a stale epoch stops before mounting or touching audio.
  let epoch = 0, pendingAc = null, disposed = false;
  function invalidate(reason) { epoch++; try { onInvalidate?.(reason); } catch {} if (pendingAc) { pendingAc.abort(); pendingAc = null; if (reason) log("cancelled", { reason }); } }
  function clearNotes() { for (const k of Object.values(KEYS)) { try { ss.removeItem(k); } catch {} } }
  function loadDescriptor(id) {
    if (blocked() || !isJourneyId(id)) return Promise.resolve(null);
    if (!descCache.has(id)) descCache.set(id, Promise.resolve().then(() => blocked() ? null : fetchImpl(new URL(descriptorPath(id), hereHref).href, {})).then((r) => (r?.ok && !blocked() ? r.json() : null)).then((d) => (d && d.destination && d.destination.pillar === id ? d : null)).then(d=>{if(!d)descCache.delete(id);return d;}).catch(() => { descCache.delete(id); return null; }));
    return descCache.get(id);
  }
  const atmosphere = () => { try { return runtime && runtime.atmosphere ? runtime.atmosphere() : null; } catch { return null; } };

  // ---- 1. Departure: notice, never intercept. ----
  let veil = null, veilTimer = 0;
  function showVeil(id) {
    hideVeil();
    veil = doc.createElement("div");
    veil.className = "ptx-veil"; veil.setAttribute("aria-hidden", "true"); veil.dataset.ptxVeil = id;
    const a = atmosphere();
    veil.style.cssText = "position:fixed;inset:0;z-index:2147482999;pointer-events:none;opacity:0;transition:opacity 140ms ease-out;background:radial-gradient(120% 90% at 50% 55%, rgba(6,10,20,.35), rgba(6,10,20,.82))" + (a && a.tint ? ";box-shadow:inset 0 0 0 100vmax " + a.tint : "");
    doc.body.append(veil);
    win.requestAnimationFrame(() => { if (veil) veil.style.opacity = "1"; });
    veilTimer = win.setTimeout(() => { hideVeil(); log("veil-timeout", { id }); }, VEIL_MAX_MS); // navigation cancelled, slow or failed: the page stays usable
  }
  function hideVeil() { win.clearTimeout(veilTimer); if (veil) { veil.remove(); veil = null; } }

  function neutralize(reason) { invalidate(reason); hideVeil(); clearNotes(); try { player.skip(reason); } catch {} }
  function blocked() { return page.kind === "protected" || locked(); }
  function departing(url, how, ts) {
    const c = classify(url, rootHref, win.location.href);
    if (blocked() || c.kind === "protected") { neutralize("protected"); log("protected", { how }); return; } // neutral threshold: stale notes cleared, nothing written, nothing shown
    if (c.kind === "pillar" && !(page.kind === "pillar" && page.id === c.id)) {
      invalidate("departure");
      let st = null; try { st = sanitizeAtlasState(win.history.state); } catch {}
      putNote(ss, KEYS.pending, { id: c.id, from: page.kind === "pillar" ? "app:" + page.id : "city", atlas: st, how });
      if (!c.room || !win.__ptxPaint?.depart(c.id, false)) showVeil(c.id);
      log("depart", { id: c.id, how, tapToNoteMs: ts != null ? Math.round(win.performance.now() - ts) : null });
      return;
    }
    if (c.kind === "hub" && page.kind === "pillar" && isJourneyId(page.id)) { invalidate("departure"); if (page.room) win.__ptxPaint?.depart(page.id, true); putNote(ss, KEYS.ret, { from: page.id, how }); log("depart-home", { from: page.id, how }); }
  }
  on(doc, "click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    departing(a.href, "link", e.timeStamp);
  }, { capture: true, passive: true });
  // Script-driven navigation (City Finder rows call location.assign): reported by the Navigation API, never intercepted.
  const nav = win.navigation;
  if (nav && typeof nav.addEventListener === "function") on(nav, "navigate", (e) => {
    if (!e || !e.destination || e.destination.sameDocument || e.hashChange || e.downloadRequest || e.navigationType === "reload" || e.navigationType === "traverse") return;
    // Independently observe a navigation if the anchor observer missed it.
    // Preserve an existing matching, fresh note rather than recording twice.
    const c = classify(e.destination.url, rootHref, win.location.href);
    if (e.userInitiated && e.sourceElement && !blocked() && c.kind !== "protected") {
      let n = null;
      try { n = JSON.parse(ss.getItem(c.kind === "hub" ? KEYS.ret : KEYS.pending) || "null"); } catch {}
      if (n && Number.isFinite(n.t) && Date.now()-n.t>=0 && Date.now()-n.t<FRESH_MS &&
          (c.kind === "pillar" && n.id === c.id || c.kind === "hub" && page.kind === "pillar" && n.from === page.id)) return;
    }
    departing(e.destination.url, "script", null);
  });
  // Intent prefetch: hovering or focusing an Enter link warms the pilot code (no media).
  const warm = (e) => { if (blocked()) return; const a = e.target && e.target.closest && e.target.closest("a[href]"); if (!a) return; const c = classify(a.href, rootHref, win.location.href); if (c.kind !== "pillar" || !isJourneyId(c.id)) return; loadDescriptor(c.id).then((d) => { if (d && !blocked() && !disposed) try { player.prefetch(d); } catch {} }); };
  on(doc, "pointerover", warm, { passive: true }); on(doc, "focusin", warm);
  // An app page remembers it was showing, so browser Back to the city can play the way home.
  if (page.kind === "pillar" && isJourneyId(page.id)) on(win, "pagehide", () => { if (blocked()) clearNotes(); else putNote(ss, KEYS.last, { id: page.id }); });
  on(win, "pagehide", () => invalidate("pagehide"));
  // Restored from the back/forward cache: drop any veil left from the departure, then maybe play the way home.
  on(win, "pageshow", (e) => { hideVeil(); if (e.persisted) { log("bfcache-restore", {}); onLoad("back_forward", true); } });

  // ---- 2. Arrival / return ----
  let journey = null;
  async function play(kind, id, extra = {}) {
    if (disposed) return null;
    if (blocked()) { neutralize("protected"); return null; }
    if ((kind !== "arrival" && kind !== "return") || !isJourneyId(id)) { log("rejected", { kind: String(kind).slice(0, 16), id: String(id).slice(0, 40) }); return null; }
    invalidate("superseded");
    const my = epoch, ac = new AbortController(); pendingAc = ac;
    // A tap or key while the descriptor is still loading cancels the request (same rule as skipping a playing overlay).
    const cancel = () => { if (my === epoch) invalidate("input-during-load"); };
    win.addEventListener("keydown", cancel, { capture: true }); win.addEventListener("pointerdown", cancel, { capture: true });
    const t0 = win.performance.now();
    let d = null;
    const paint = win.__ptxPaint;
    const selected = paint?.supports(id) && (page.room || kind === "return" && paint.move?.k === id);
    try { d = selected ? genericDescriptor(id, doc.title) : await loadDescriptor(id); } catch { d = null; } finally { win.removeEventListener("keydown", cancel, { capture: true }); win.removeEventListener("pointerdown", cancel, { capture: true }); }
    if (my !== epoch || ac.signal.aborted || disposed) { log("superseded", { id, kind }); return null; } // stale request: never mounts, never requests audio
    pendingAc = null;
    if (blocked()) { neutralize("protected"); return null; }
    const descriptorMs = Math.round(win.performance.now() - t0);
    if (!d) { log("descriptor-missing", { id }); d = genericDescriptor(id, kind === "return" ? "" : doc.title); }
    const atm = atmosphere();
    const dd = decorate(d, { direction: kind === "return" ? "return" : "forward", atmosphere: atm, rootRoute: new URL(".", rootHref).href });
    if (selected) {
      dd.style.paint = true;
      dd.id = 'tx.city~' + id + (kind === 'return' ? '.paint-return.v1' : '.paint.v1');
    }
    const st = { kind, id, descriptor: dd.id, descriptorMs, atmosphere: atm, startedAt: t0, ...extra, offerEpoch: my };
    journey = st;
    log(kind, { id, descriptor: dd.id, descriptorMs });
    const done = player.go(dd, { navigate: null });
    st.done = done.then((s) => { st.result = { ended: s && s.ended, plan: s && s.plan && s.plan.mode, level: s && s.plan && s.plan.level, playedMs: s && s.playedMs, firstFrameMs: s && s.firstFrameMs, maxFrameMs: s && s.maxFrameMs, mountMs: s && s.mountMs, governor: s && s.governor || null }; log("end", { id, kind, ...st.result });
      const isCurrent = () => !disposed && !blocked() && journey === st && st.offerEpoch === epoch && page.kind === "pillar" && page.id === id;
      if (kind === "arrival" && ["complete", "instant", "key", "tap", "adapter", "hard-cap", "governor"].includes(st.result.ended) && isCurrent()) {
        try { afterJourney?.({ kind, id, isCurrent }); } catch {}
      }
      return st.result; });
    return st;
  }
  function navType() { try { const n = win.performance.getEntriesByType("navigation")[0]; return n ? n.type : "navigate"; } catch { return "navigate"; } }
  function locked() { try { return !!doc.getElementById?.("pk-lock") || (!!win.localStorage.getItem("prometheus.lock.hash") && win.sessionStorage.getItem("prometheus.lock.open") !== "1"); } catch { return true; } }
  function firstFire() { const ff = win.FirstFire; if (ff && ff.active) return true; try { return !win.localStorage.getItem(FIRST_FIRE_SEEN) && !(win.navigator.connection && win.navigator.connection.saveData); } catch { return false; } }
  function onLoad(type = navType(), restored = false) {
    if (blocked()) { neutralize("protected"); return null; }
    const now = Date.now();
    // A pending note must have been fresh when THIS navigation started (not when a slow page finally ran its scripts).
    const pending = page.kind === "pillar" ? takeNote(ss, KEYS.pending, type === "back_forward" ? now : Math.round(win.performance.timeOrigin), page.id) : null;
    // A full history navigation can take longer than FRESH_MS to load the Hub.
    // Qualify the departure note at navigation start, not script execution.
    // A restored document still has its OLD timeOrigin, so use now for BFCache.
    const reference = noteReferenceTime(now, win.performance.timeOrigin, restored);
    const ret = page.kind === "hub" ? takeNote(ss, KEYS.ret, reference) : null;
    const last = page.kind === "hub" ? takeNote(ss, KEYS.last, reference) : null;
    const dec = decideOnLoad({ page, navType: type, pending, ret, last, locked: locked(), firstFire: firstFire(), sinceNavStartMs: win.performance.now(), lateMs });
    log("load", { page: page.kind + (page.id ? ":" + page.id : ""), navType: type, decision: dec.play || "none", why: dec.why || null, pending: !!pending, returnNote: !!ret, lastNote: !!last, sinceNavStartMs: Math.round(win.performance.now()) });
    if (dec.play === "arrival") return play("arrival", dec.id, { from: dec.from, how: pending && pending.how, tapToScriptMs: pending ? now - pending.t : null, tapToNavStartMs: pending ? Math.round(win.performance.timeOrigin - pending.t) : null });
    // A browser traversal without a fresh painting is already a complete native
    // restoration. Do not cover it with a different pilot.
    if (dec.play === "return" && win.__ptxPaint?.supports(dec.id) && !win.__ptxPaint.move) return null;
    if (dec.play === "return") return play("return", dec.id, { via: dec.via });
    if (page.kind === "protected") clearNotes();
    return null;
  }

  // A lock can appear while a descriptor is loading or a journey is playing.
  // Never resume that journey after unlock; a fresh, public navigation is required.
  const onLock = () => { if (!disposed && blocked()) neutralize("protected"); };
  const lockObserver = typeof win.MutationObserver === "function" && doc.body ? new win.MutationObserver(onLock) : null;
  lockObserver?.observe(doc.body, {childList:true});
  on(win,"storage",onLock); on(win,"pk:lock",onLock);
  const handle = {
    api: ADAPTER_API, page, events, get journey() { return journey; },
    skip: () => {
      const active = !pendingAc && journey && !journey.result && journey.offerEpoch === epoch ? journey : null;
      invalidate("skip");
      if (active) active.offerEpoch = epoch; // explicit skip may offer the current room, never a stale one
      player.skip("adapter");
    },
    /** Test and lab hook: play a journey on this page without navigating (used for leak and rapid-interrupt measurement). */
    debugPlay: (id, kind = "arrival") => play(kind, id, { debug: true }), // same validation and generation rules as real journeys
    start: () => onLoad(),
    dispose() { disposed = true; lockObserver?.disconnect(); invalidate("dispose"); hideVeil(); for (const [t, ty, fn, o] of listeners.splice(0)) t.removeEventListener(ty, fn, o); try { player.skip("dispose"); } catch {} },
  };
  return handle;
}

export function genericDescriptor(id, title) {
  const name = ((title || id).split(/[|\u2014\u2013-]/)[0].trim()) || id;
  return { descriptor: "prometheus.transition", version: 1, id: "tx.*~" + id + ".ember-iris.v1", origin: { scene: "*", anchor: "WORLD" },
    destination: { pillar: id, scene: "exterior:" + id, route: "../../pillars/" + id + "/", routeKind: "hub-page" },
    style: { signature: "ember-iris", family: "generic", pilot: "generic", grammar: ["threshold", "arrival"] }, anchors: { entry: "WORLD", exit: "IRIS" },
    levels: { direct: { durationMs: 0 }, expressive: { durationMs: 900, layers: ["procedural:generic.iris"] }, immersive: { durationMs: 1400, layers: ["procedural:generic.iris"] } },
    variants: { portrait: { fit: "cover-focal" }, landscape: { fit: "cover-focal" }, ultrawide: { inherit: "landscape", fit: "contain-with-wings" } },
    accessibility: { reducedMotion: "fade", reducedMotionMs: 200, flashSafe: true, announce: "Opening " + name },
    audio: { default: "off", source: "none" }, resources: { maxBytes: 0, requiresWebGL: false, prefetch: "none", readsDestinationData: false },
    fallback: { order: ["procedural", "instant"], assetTimeoutMs: 300, hardCapMs: 2500, offline: "procedural" } };
}
