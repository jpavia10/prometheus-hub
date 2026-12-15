/* One-line include target for the transition integration candidate (Grok, 14 Dec 2026).
   Hub shell:     <script type="module" src="lab/transitions/adapter/boot.mjs"><\/script>
   App pages:     <script type="module" src="../../lab/transitions/adapter/boot.mjs"><\/script>
   NOT included by any production page. It runs when the page opts in: the isolated candidate page
   (lab/integration/, <html data-ptx-candidate>) or localStorage "prometheus.ptx" === "1".
   Settings (localStorage): prometheus.ptx.level = direct|expressive|immersive, prometheus.ptx.media = media origin override,
   prometheus.ptx.sound = "1" to allow synthesized transition sound (audio focus still decides). */
const HERE = new URL("../", import.meta.url);   // .../lab/transitions/
const ROOT = new URL("../../", HERE);           // Hub root
function get(k, d) { try { const v = localStorage.getItem("prometheus.ptx" + (k ? "." + k : "")); return v == null ? d : v; } catch { return d; } }
const enabled = () => document.documentElement.hasAttribute("data-ptx-candidate") || get("", "0") === "1";

if (typeof window !== "undefined" && enabled() && !window.__ptxAdapter) {
  window.__ptxHook = window.__ptxHook || { version: 1, superseded: "adapter" }; // the older hook.mjs stays inert if also present
  const t0 = performance.now();
  const [{ installAdapter }, { createTransitionPlayer }, rt] = await Promise.all([import("./adapter.mjs"), import("../player.mjs"), import("./runtime.mjs").catch(() => null)]);
  // Shared-runtime contract (WorldSnapshotV1 + audio focus) is optional: without runtime.mjs the player decides alone.
  const runtime = rt ? await rt.connectRuntime({ root: ROOT, allowModules: get("runtime", "auto") !== "shim" }) : { source: { world: "none", audio: "none" }, contract: null, hooks: undefined, atmosphere: () => null, dispose() {} };
  // Audio needs BOTH the person's opt-in and a real shared coordinator (host or Carbon); otherwise it fails silent.
  const af = runtime.hooks && runtime.hooks.audioFocus, audioStats = { acquired: 0 };
  const shared = !!af && (runtime.source.audio === "host" || runtime.source.audio === "carbon");
  const focus = shared ? { acquire: (o) => { audioStats.acquired++; return af.acquire(o); }, isMuted: () => { try { return !!(af.isMuted && af.isMuted()); } catch { return true; } }, getActiveCount: () => { try { return af.getActiveCount ? af.getActiveCount() : null; } catch { return null; } } } : null;
  const hooks = runtime.hooks ? { ...runtime.hooks, audioFocus: focus } : undefined;
  const player = createTransitionPlayer({ level: get("level", "expressive"), mediaBase: get("media", null), sound: get("sound", "0") === "1" && shared, hooks });
  // prometheus.ptx.lateMs: test-only override of the "page already usable" cut-off (feature checks on a slow emulator).
  const lateMs = Math.min(20000, Math.max(500, +get("lateMs", "2500") || 2500));
  // Optional interior layer: after an Athenaeum arrival ends (played OR skipped) a small pill offers the reading room. Never automatic, never blocks.
  // Optional interior layers (reading room, workshop): offered after that destination's arrival ends (played OR skipped). Never automatic, never blocks.
  const ROOMS = { athenaeum: { mod: "../athenaeum/hall.mjs", fn: "offerHall", pref: "athenaeum.hall" }, foundry: { mod: "../foundry/workshop.mjs", fn: "offerWorkshop", pref: "foundry.workshop" }, hearth: { mod: "../hearth/home.mjs", fn: "offerHome", pref: "hearth.home" } };
  let hall = null; const imports = {}; const loadRoom = (id) => (imports[id] = imports[id] || import(ROOMS[id].mod));
  const afterJourney = ({ kind, id }) => { if (kind !== "arrival" || !ROOMS[id] || get(ROOMS[id].pref, "offer") === "off") return;
    loadRoom(id).then((m) => { if (window.__ptxAdapter && !hall) hall = m[ROOMS[id].fn]({ atmosphere: () => runtime.atmosphere() }); handle.hall = hall; }).catch(() => {}); };
  const handle = installAdapter({ player, root: ROOT.href, hereHref: HERE.href, runtime, lateMs, afterJourney });
  handle.runtime = { source: runtime.source, contract: runtime.contract, atmosphere: runtime.atmosphere() };
  handle.audioFocus = focus || {}; handle.audioStats = audioStats; // tests: acquisitions and active leases // tests read getActiveCount() to prove the lease is released
  handle.bootMs = Math.round(performance.now() - t0);
  window.__ptxAdapter = handle;
  addEventListener("pagehide", (e) => { if (!e.persisted) { runtime.dispose(); if (hall) hall.dispose(); } });
  handle.start();
  // Warm the small room module on the Athenaeum page itself at idle, so the offer also works if the network drops later. Failure is silent.
  if (handle.page.kind === "pillar" && ROOMS[handle.page.id] && get(ROOMS[handle.page.id].pref, "offer") !== "off") (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => loadRoom(handle.page.id).catch(() => {}));
}
