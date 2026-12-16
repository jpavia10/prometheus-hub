/* Lab harness for the transition player. Not a Hub entrypoint. */
import { createTransitionPlayer } from "./player.mjs";
import { PILLARS } from "./plan.mjs";

const qs = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const descriptors = {};
const lat = []; const evt = []; const ends = []; const events = [];
window.__ptx = { lat, evt, ends, events, ready: false };

const player = createTransitionPlayer({
  mediaBase: qs.get("media") || null,
  level: qs.get("level") || "expressive",
  onEvent: (e) => { events.push(e); if (e.type === "end") ends.push(e); },
});
window.__ptx.player = player;

function setLevel(l) { player.level = l; document.querySelectorAll("[data-level]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.level === l))); }
setLevel(player.level);
document.querySelectorAll("[data-level]").forEach((b) => b.addEventListener("click", () => setLevel(b.dataset.level)));
$("#sound").addEventListener("change", (e) => { player.sound = e.target.checked; });
const rmBox = $("#rm"); rmBox.checked = matchMedia("(prefers-reduced-motion: reduce)").matches || qs.has("rm");
const offBox = $("#offline"); offBox.checked = qs.has("offline");
const stBox = $("#stress"); stBox.checked = qs.has("stress");

async function descriptor(key) {
  if (!descriptors[key]) descriptors[key] = fetch("descriptors/" + key + ".json").then((r) => r.json());
  return descriptors[key];
}
function show(id) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("on", v.id === id));
  const v = document.getElementById(id);
  if (v && v.classList.contains("dest")) v.focus({ preventScroll: true });
}

// Descriptor JSON is tiny and fetched on intent (hover/focus/touchstart) and at idle; navigation never waits for it.
const resolved = {};
const fetchDesc = (key) => descriptor(key).then((d) => { resolved[key] = d; markInterior(key, d); return d; }).catch(() => null);
// Honest interior status on each destination view (V4.1 interiorStatus): "planned" until a reviewed interior exists.
function markInterior(key, d) {
  const id = key.startsWith("city/") ? "any" : key === "generic-kairos" ? "kairos" : key, sec = document.getElementById(id);
  if (!sec || !d || !d.interior) return;
  let p = sec.querySelector(".interior-status"); if (!p) { p = document.createElement("p"); p.className = "interior-status"; (sec.querySelector("h1") || sec.firstChild).after(p); }
  p.dataset.status = d.interior.status;
  p.textContent = d.interior.status === "completed" ? "Interior: completed" : "Interior: planned placeholder. The arrival scene is a labelled preview, not a built interior.";
}
(window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => ["titan", "athenaeum", "foundry", "hearth", "mythos", "generic-kairos"].forEach(fetchDesc));
document.querySelectorAll("[data-tx]").forEach((a) => {
  const getKey = () => a.dataset.tx;
  const warm = () => fetchDesc(getKey()).then((d) => d && player.prefetch(d));
  a.addEventListener("pointerenter", warm, { once: true }); a.addEventListener("focus", warm, { once: true }); a.addEventListener("touchstart", warm, { once: true, passive: true });
  a.addEventListener("click", (e) => {
    e.preventDefault();
    const target = a.getAttribute("href").slice(1);
    const navigate = () => { history.pushState({ v: target }, "", "#" + target); show(target); };
    const t0 = e.timeStamp;
    const opts = { event: e, reducedMotion: rmBox.checked ? true : null, offline: offBox.checked };
    const key = getKey(), d = resolved[key];
    if (d) player.go(d, { ...opts, navigate });
    else { navigate(); fetchDesc(key).then((x) => x && player.go(x, { ...opts, navigate: null })); }
    requestAnimationFrame(() => lat.push({ id: key, level: player.level, ms: performance.now() - t0, overlay: player.active }));
  });
});
document.querySelectorAll(".back").forEach((b) => b.addEventListener("click", () => { history.pushState({ v: "city" }, "", "#"); show("city"); }));
addEventListener("popstate", () => show((location.hash || "#city").slice(1) || "city"));
if (location.hash && document.getElementById(location.hash.slice(1))) show(location.hash.slice(1));

// Event Timing: real input-to-next-paint durations for clicks, taps and keys.
try { new PerformanceObserver((l) => { for (const x of l.getEntries()) if (["click", "pointerdown", "pointerup", "keydown"].includes(x.name)) evt.push({ name: x.name, duration: x.duration, processing: x.processingEnd - x.processingStart, delay: x.processingStart - x.startTime }); }).observe({ type: "event", durationThreshold: 16, buffered: true }); } catch {}

// Rendering pressure: a heavy background canvas plus ~8 ms of main-thread work per frame, standing in for a living world.
const pc = $("#pressure"), px = pc.getContext("2d");
function pressure(now) {
  if (stBox.checked) {
    document.body.classList.add("stress");
    if (pc.width !== innerWidth) { pc.width = innerWidth; pc.height = innerHeight; }
    for (let i = 0; i < 400; i++) { px.fillStyle = "hsla(" + ((i * 7 + now / 10) % 360) + ",30%,40%,.05)"; px.beginPath(); px.arc((i * 97 + now / 3) % pc.width, (i * 57) % pc.height, 40, 0, 7); px.fill(); }
    const until = performance.now() + 8; while (performance.now() < until) { /* busy */ }
  } else document.body.classList.remove("stress");
  requestAnimationFrame(pressure);
}
requestAnimationFrame(pressure);
window.__ptx.ready = true;

// "Any of the 42": flagships use their own descriptor, every other destination its district descriptor (descriptors/city/<id>.json).
const FLAGSHIPS = new Set(["titan", "athenaeum", "foundry", "hearth", "mythos"]);
const pick = $("#pick42"), pickGo = $("#pick-go");
if (pick && pickGo) {
  PILLARS.forEach((id) => pick.append(new Option(id.charAt(0).toUpperCase() + id.slice(1), id)));
  const sync = () => { const id = pick.value; pickGo.dataset.tx = FLAGSHIPS.has(id) ? id : "city/" + id; $("#any h1").textContent = pick.selectedOptions[0].text; fetchDesc(pickGo.dataset.tx).then((d) => d && player.prefetch(d)); };
  pick.addEventListener("change", sync); sync();
}
