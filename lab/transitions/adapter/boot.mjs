/* One-line include target for the transition integration candidate (Grok, 14 Dec 2026).
   Hub shell:     <script type="module" src="lab/transitions/adapter/boot.mjs"><\/script>
   App pages:     <script type="module" src="../../lab/transitions/adapter/boot.mjs"><\/script>
   Included by the Hub shell, the city's rooms (city-atlas/interiors/), Dionysia (Cinema) and Athenaeum.
   On by default from 19 Dec 2026 (Joseph: he wants the journeys; with them opt-in he never saw one). A device opts out with
   ?transitions=off (stored as localStorage "prometheus.ptx" = "0") and back in with ?transitions=on. Every journey is skippable
   (tap, any key, the Skip button); reduced motion gets a short still crossfade; Save-Data never gets the immersive level.
   Settings (localStorage): prometheus.ptx.level = direct|expressive|immersive, prometheus.ptx.media = media origin override,
   prometheus.ptx.sound = "1" to allow synthesized transition sound (audio focus still decides; off by default). */
import { createInteriorCoordinator, interiorUnlocked, previewAppId } from "./interior-lifecycle.mjs";
const HERE = new URL("../", import.meta.url);   // .../lab/transitions/
const ROOT = new URL("../../", HERE);           // Hub root
/** Device switch: ?transitions=off turns the journeys off for this device, ?transitions=on turns them back on.
    Read from the address the page was opened with, because the atlas may tidy the visible URL before modules run. */
export function readSwitch(href, store) {
  let q = null; try { q = new URL(href).searchParams.get("transitions"); } catch {}
  try { if (q === "on") store.setItem("prometheus.ptx", "1"); else if (q === "off") store.setItem("prometheus.ptx", "0"); } catch {}
  return q === "on" || q === "off" ? q : null;
}
/** On unless this device chose off. Anything other than "0" (unset, "1", a stale value) means on. */
export function journeysOn(store) { try { return store.getItem("prometheus.ptx") !== "0"; } catch { return true; } }
if (typeof window !== "undefined") {
  let opened = location.href; try { opened = performance.getEntriesByType("navigation")[0]?.name || opened; } catch {}
  try { readSwitch(opened, localStorage); } catch {}
}
function get(k, d) { try { const v = localStorage.getItem("prometheus.ptx" + (k ? "." + k : "")); return v == null ? d : v; } catch { return d; } }
const isolated = () => document.documentElement.hasAttribute("data-ptx-candidate") ||
  (document.documentElement.hasAttribute("data-ptx-app-preview") && !!previewAppId(location.pathname, ROOT.pathname));
const enabled = () => { if (isolated() || window.__ptxPaint) return true; try { return journeysOn(localStorage); } catch { return true; } };

let starting = false;
/** Installs the adapter once. The review seam (lab/integration/app-bootstrap.mjs) builds its shared host first and then calls this. */
export async function startAdapter() {
  if (typeof window === "undefined" || starting || window.__ptxAdapter || !enabled()) return;
  starting = true;
  // Never let the journeys break the page they decorate: offline with an empty cache (or any failed import), the page simply
  // navigates without a journey, and nothing is reported as a page error.
  try { await install(); } catch (e) { window.__ptxBootError = String(e && e.message || e).slice(0, 160); lift(); }
}
/** The room page starts dark when a journey is due (html.ptx-arriving, city-atlas/interiors/index.html); lift it once the
    journey overlay is up, or at once when no journey plays. */
function lift() { try { requestAnimationFrame(() => document.documentElement.classList.remove("ptx-arriving")); } catch {} }
async function install() {
  window.__ptxHook = window.__ptxHook || { version: 1, superseded: "adapter" }; // the older hook.mjs stays inert if also present
  const t0 = performance.now();
  const [{ installAdapter }, { createTransitionPlayer }, rt] = await Promise.all([import("./adapter.mjs"), import("../player.mjs"), import("./runtime.mjs").catch(() => null)]);
  // Shared-runtime contract (WorldSnapshotV1 + audio focus) is optional: without runtime.mjs the player decides alone.
  const runtime = rt ? await rt.connectRuntime({ root: ROOT, allowModules: !isolated() && get("runtime", "auto") !== "shim" }) : { source: { world: "none", audio: "none" }, contract: null, hooks: undefined, atmosphere: () => null, dispose() {} };
  // Audio needs BOTH the person's opt-in and a real shared coordinator (host or Carbon); otherwise it fails silent.
  const af = runtime.hooks && runtime.hooks.audioFocus, audioStats = { acquired: 0 };
  const shared = !!af && (runtime.source.audio === "host" || runtime.source.audio === "carbon");
  const focus = shared ? { acquire: (o) => { audioStats.acquired++; return af.acquire(o); }, isMuted: () => { try { return !!(af.isMuted && af.isMuted()); } catch { return true; } }, getActiveCount: () => { try { return af.getActiveCount ? af.getActiveCount() : null; } catch { return null; } } } : null;
  const hooks = runtime.hooks ? { ...runtime.hooks, audioFocus: focus } : undefined;
  const player = createTransitionPlayer({ level: get("level", "expressive"), mediaBase: get("media", null), sound: get("sound", "0") === "1" && shared, hooks });
  // prometheus.ptx.lateMs: test-only override of the "page already usable" cut-off (feature checks on a slow emulator).
  const lateMs = Math.min(20000, Math.max(500, +get("lateMs", "2500") || 2500));
  const ROOMS = {
    athenaeum: { load: () => import("../athenaeum/hall.mjs"), fn: "offerHall", pref: "athenaeum.hall" },
    foundry: { load: () => import("../foundry/workshop.mjs"), fn: "offerWorkshop", pref: "foundry.workshop" },
    hearth: { load: () => import("../hearth/home.mjs"), fn: "offerHome", pref: "hearth.home" },
  };
  const imports = new Map();
  let handle;
  const rooms = createInteriorCoordinator({
    // Never on a real city room (page.room): that page IS the interior, so a lab hall on top would be a second room.
    allowed: id => handle?.page.kind === "pillar" && !handle.page.room && handle.page.id === id && interiorUnlocked(window, document),
    preference: id => get(ROOMS[id].pref, "offer") !== "off",
    loadRoom: async id => {
      const spec = ROOMS[id];
      if (!imports.has(id)) imports.set(id, spec.load().catch(e => { imports.delete(id); throw e; }));
      const m = await imports.get(id);
      return opts => m[spec.fn]({ ...opts, atmosphere: () => runtime.atmosphere(), subscribeAtmosphere: runtime.subscribeAtmosphere });
    },
  });
  handle = installAdapter({ player, root: ROOT.href, hereHref: HERE.href, runtime, lateMs,
    afterJourney: e => rooms.offer(e), onInvalidate: () => rooms.cancel() });
  Object.defineProperty(handle, "hall", { get: () => rooms.room });
  handle.runtime = { source: runtime.source, contract: runtime.contract, atmosphere: runtime.atmosphere() };
  handle.audioFocus = focus || {}; handle.audioStats = audioStats; // tests: acquisitions and active leases // tests read getActiveCount() to prove the lease is released
  handle.bootMs = Math.round(performance.now() - t0);
  window.__ptxAdapter = handle;
  addEventListener("pagehide", (e) => { rooms.cancel(); if (!e.persisted) { rooms.dispose(); runtime.dispose(); } });
  Promise.resolve(handle.start()).catch(() => null).then(lift);
  if (handle.events.at(-1)?.decision === "none") window.__ptxPaint?.move?.stop("direct");
  if (handle.page.kind === "pillar" && !handle.page.room) (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => rooms.warm(handle.page.id));
}
// A page marked for the review seam waits for app-bootstrap, so the adapter connects to that host and not to a shim.
if (typeof window !== "undefined" && !(document.documentElement.hasAttribute("data-ptx-app-preview") && !window.PrometheusRuntime)) await startAdapter();
