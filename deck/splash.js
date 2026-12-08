/**
 * Prometheus Hub — the cinematic intro (video first). 2026-12-07, Grok, for the owner: "Redo the main intro splash. Right now I rate it
 * as a three out of a hundred ... if you need to generate a 1080p or higher video, then do that ... extremely elaborate, grand, over the
 * top, psychedelic". Then: "We need a phone copy too".
 *
 * The film: a titan on the ridge reaches into a nebula, the fire becomes a chrome mandala, the pillar glyphs orbit it, and the flame
 * settles in a calm starfield. Phones held upright get the 9:16 cut (23 s, art/intro/intro-9x16.mp4); everything else the 16:9 cut
 * (15 s, art/intro/intro-16x9.mp4). On top: an ember layer that follows the pointer and bursts on the film's big beats, the PROMETHEUS
 * title igniting letter by letter in molten gold-to-iridescent over the calm ending, tap-for-sound with a fade in, and the flame
 * swallowing the screen on the way out.
 *
 * Fallbacks: reduced motion or Save-Data → the still poster with the title fading in; the film fails to load or play → Gemini's WebGL
 * shader intro (deck/splash-shader.js, kept as it was).
 *
 * Contract kept for proofs/run.py INTRO-1: .pm-splash with .pm-splash-title "PROMETHEUS", .pm-splash-sub, a canvas inside; Escape,
 * Space, Enter, a click or a tap skip; on exit nothing is left (no rAF, no video element, no .pm-splash-canvas), sessionStorage
 * "prometheus.splash.seen.v1" = "1", and onComplete runs once (deck/views/orrery.js boot() turns that into "prom:booted").
 *
 *   import { mountPrometheusSplash } from "./deck/splash.js";
 *   mountPrometheusSplash({ subtitle: "27 pillars · one fire", pillars: ["Kairos", ...], onComplete: () => {} });
 */

const SESSION_KEY = "prometheus.splash.seen.v1";
const STYLE_ID = "prometheus-splash-video-styles";
const BASE = new URL("../art/intro/", import.meta.url).href;

/* Timings come from frames pulled out of the films (see the commit): reveal = when the calm ending begins, beats = the big changes. */
const CUTS = {
  tall: { src: "intro-9x16.mp4", poster: "poster-9x16.jpg", still: "poster-9x16-end.jpg", reveal: 19.2, hold: 1.5, beats: [3.4, 6.0, 8.1, 13.0, 15.6, 19.0] },
  wide: { src: "intro-16x9.mp4", poster: "poster-16x9.jpg", still: "poster-16x9-end.jpg", reveal: 12.5, hold: 2.6, beats: [5.1, 6.9, 9.0, 12.0] },
};

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
.pm-splash{position:fixed;inset:0;z-index:2147483000;overflow:hidden;background:#03020a;color:#f3efff;cursor:pointer;
  font-family:"Outfit",system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;
  contain:strict;touch-action:manipulation}
.pm-splash-video,.pm-splash-still{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transform-origin:50% 50%;will-change:transform,filter}
.pm-splash.ended .pm-splash-video{transition:transform 6s cubic-bezier(.2,.6,.2,1);transform:scale(1.06)}
.pm-splash-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen}
.pm-splash-vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 120% 90% at 50% 50%,transparent 52%,rgba(2,1,8,.62) 100%)}
.pm-splash-scrim{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 1.6s ease;
  background:radial-gradient(70% 34% at 50% 22%,rgba(3,2,12,.62),rgba(3,2,12,.25) 55%,transparent 80%)}
.pm-splash.reveal .pm-splash-scrim{opacity:1}
.pm-splash-pulse{position:absolute;inset:-25%;pointer-events:none;opacity:0;mix-blend-mode:screen;
  background:radial-gradient(circle at 50% 50%,rgba(255,244,220,.85),rgba(255,140,60,.38) 18%,rgba(190,80,255,.22) 36%,rgba(60,200,255,.12) 50%,transparent 64%)}
.pm-splash-cap{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 17vh);text-align:center;pointer-events:none;
  font-weight:300;font-size:clamp(11px,1.15vw + 6px,17px);letter-spacing:.5em;text-indent:.5em;text-transform:uppercase;color:rgba(244,238,255,.9);
  text-shadow:0 0 18px rgba(120,80,255,.55),0 2px 10px rgba(0,0,0,.8);opacity:0;filter:blur(8px);transform:translateY(8px);
  transition:opacity 1.1s ease,filter 1.1s ease,transform 1.4s cubic-bezier(.2,.7,.1,1)}
.pm-splash-cap b{display:block;font-weight:500;letter-spacing:.62em;margin-top:.9em;color:#ffd890;text-shadow:0 0 22px rgba(255,150,40,.8),0 2px 10px rgba(0,0,0,.8)}
.pm-splash.cap .pm-splash-cap{opacity:1;filter:blur(0);transform:none}
.pm-splash-brand{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 14vh);display:flex;flex-direction:column;align-items:center;
  text-align:center;pointer-events:none;padding:0 3vw}
.pm-splash-title{position:relative;margin:0;font-weight:250;font-size:clamp(38px,10.2vw,134px);line-height:1;letter-spacing:.16em;margin-right:-.16em;
  white-space:nowrap;font-variant-numeric:tabular-nums}
.pm-l{position:relative;display:inline-block;opacity:0;color:transparent;-webkit-text-fill-color:transparent;
  background:linear-gradient(100deg,#fff6dc 0%,#ffd36e 12%,#ff9a2e 24%,#ff5a3c 34%,#ff4fa3 46%,#a77bff 58%,#5fd6ff 70%,#b8fff0 80%,#ffe7a6 90%,#fff6dc 100%);
  background-size:500% 100%;-webkit-background-clip:text;background-clip:text}
.pm-l::before,.pm-l::after{content:attr(data-ch);position:absolute;left:0;top:0;z-index:-1;-webkit-text-fill-color:currentColor;mix-blend-mode:screen;opacity:0}
.pm-l::before{color:rgba(255,40,140,.75)}
.pm-l::after{color:rgba(40,230,255,.75)}
.pm-splash.reveal .pm-l{animation:pm-ignite 1.25s cubic-bezier(.16,.84,.2,1) calc(var(--i) * 115ms) both,pm-iris 7s linear calc(var(--i) * -0.4s) infinite}
.pm-splash.reveal .pm-l::before{animation:pm-chroma-a 1.6s ease-out calc(var(--i) * 115ms) both,pm-jit 3.2s ease-in-out calc(1.6s + var(--i) * 115ms) infinite}
.pm-splash.reveal .pm-l::after{animation:pm-chroma-b 1.6s ease-out calc(var(--i) * 115ms) both,pm-jit 3.2s ease-in-out calc(1.7s + var(--i) * 115ms) infinite reverse}
@keyframes pm-ignite{
  0%{opacity:0;transform:translateY(.32em) scale(1.9);filter:blur(16px) brightness(4) drop-shadow(0 0 0 rgba(255,160,40,0))}
  30%{opacity:1;filter:blur(3px) brightness(2.6) drop-shadow(0 0 40px rgba(255,170,60,.95))}
  100%{opacity:1;transform:none;filter:blur(0) brightness(1.05) drop-shadow(0 0 16px rgba(255,140,40,.55)) drop-shadow(0 0 42px rgba(170,90,255,.28))}}
@keyframes pm-iris{from{background-position:0% 50%}to{background-position:500% 50%}}
@keyframes pm-chroma-a{0%{opacity:0;transform:translate(-.22em,.04em)}25%{opacity:.95}100%{opacity:.55;transform:translate(-.028em,0)}}
@keyframes pm-chroma-b{0%{opacity:0;transform:translate(.22em,-.04em)}25%{opacity:.95}100%{opacity:.55;transform:translate(.028em,0)}}
@keyframes pm-jit{0%,100%{transform:translate(-.028em,0)}50%{transform:translate(-.012em,.008em)}}
.pm-splash-title::after{content:attr(data-text);position:absolute;inset:0;pointer-events:none;color:transparent;-webkit-text-fill-color:transparent;
  background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.0) 44%,rgba(255,255,255,.95) 50%,rgba(255,255,255,0) 56%,transparent 62%);
  background-size:300% 100%;background-position:120% 0;-webkit-background-clip:text;background-clip:text;opacity:0}
.pm-splash.reveal .pm-splash-title::after{animation:pm-sweep 4.6s cubic-bezier(.45,0,.2,1) 1.9s infinite}
@keyframes pm-sweep{0%{opacity:1;background-position:120% 0}38%{opacity:1;background-position:-20% 0}39%,100%{opacity:0;background-position:-20% 0}}
.pm-splash-rule{width:min(62vw,560px);height:1px;margin:clamp(14px,2.4vh,26px) 0 clamp(12px,2vh,20px);transform:scaleX(0);opacity:0;
  background:linear-gradient(90deg,transparent,rgba(255,206,120,.95) 30%,rgba(255,255,255,1) 50%,rgba(180,140,255,.95) 70%,transparent);
  box-shadow:0 0 14px rgba(255,190,90,.7)}
.pm-splash.reveal .pm-splash-rule{transition:transform 1.4s cubic-bezier(.2,.8,.1,1) 1.15s,opacity .6s ease 1.15s;transform:scaleX(1);opacity:1}
.pm-splash-sub{margin:0;font-weight:300;font-size:clamp(11px,.7vw + 8px,17px);letter-spacing:.46em;text-indent:.46em;text-transform:uppercase;
  color:rgba(242,238,255,.92);text-shadow:0 0 18px rgba(255,170,80,.45),0 1px 8px rgba(0,0,0,.85);opacity:0;filter:blur(6px)}
.pm-splash.reveal .pm-splash-sub{transition:opacity 1.2s ease 1.55s,filter 1.2s ease 1.55s;opacity:1;filter:blur(0)}
.pm-splash-names{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 70px);margin:0;width:min(92vw,980px);text-align:center;pointer-events:none;font-weight:300;font-size:clamp(9px,.35vw + 7px,12px);line-height:1.9;
  letter-spacing:.3em;text-transform:uppercase;color:rgba(226,222,246,.62);text-shadow:0 1px 6px rgba(0,0,0,.9)}
.pm-splash-names span{opacity:0;display:inline-block;margin:0 .45em;white-space:nowrap}
.pm-splash.reveal .pm-splash-names span{transition:opacity .9s ease calc(2s + var(--i) * 45ms),color 1s;opacity:1}
.pm-splash-sound{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);right:calc(env(safe-area-inset-right,0px) + 14px);display:flex;align-items:center;gap:10px;
  min-height:44px;padding:0 18px 0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(10,8,24,.36);
  -webkit-backdrop-filter:blur(12px) saturate(1.5);backdrop-filter:blur(12px) saturate(1.5);color:rgba(246,242,255,.92);font:500 11px/1 "Outfit",system-ui,sans-serif;
  letter-spacing:.24em;text-transform:uppercase;cursor:pointer;opacity:0;animation:pm-fade .9s ease .5s forwards}
.pm-splash-sound:hover,.pm-splash-sound:focus-visible{border-color:rgba(255,214,140,.6);outline:none;background:rgba(30,20,50,.5)}
.pm-eq{display:flex;align-items:flex-end;gap:2px;height:13px}
.pm-eq i{width:2px;height:4px;border-radius:1px;background:currentColor;opacity:.85}
.pm-splash-sound[aria-pressed="true"] .pm-eq i{animation:pm-eq .9s ease-in-out infinite alternate}
.pm-splash-sound[aria-pressed="true"] .pm-eq i:nth-child(2){animation-delay:-.3s}
.pm-splash-sound[aria-pressed="true"] .pm-eq i:nth-child(3){animation-delay:-.6s}
.pm-splash-sound[aria-pressed="true"] .pm-eq i:nth-child(4){animation-delay:-.15s}
@keyframes pm-eq{from{height:3px}to{height:13px}}
.pm-splash-hint{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);transform:translateX(-50%);border:0;background:none;padding:10px 16px;
  color:rgba(240,236,255,.7);font:400 11px/1 "Outfit",system-ui,sans-serif;letter-spacing:.34em;text-indent:.34em;text-transform:uppercase;white-space:nowrap;
  text-shadow:0 1px 8px rgba(0,0,0,.9);cursor:pointer;opacity:0;animation:pm-fade 1s ease 1.4s forwards}
.pm-splash-hint:hover,.pm-splash-hint:focus-visible{color:#ffe2a8;outline:none}
.pm-splash-hint kbd{font:inherit;padding:2px 6px;margin-left:.3em;border:1px solid rgba(255,255,255,.25);border-radius:4px;letter-spacing:.12em}
.pm-splash-progress{position:absolute;left:0;right:0;bottom:0;height:2px;transform-origin:0 50%;transform:scaleX(0);pointer-events:none;opacity:.75;
  background:linear-gradient(90deg,#ffcf6e,#ff6a3d 35%,#ff4fa3 60%,#8f7bff 80%,#5fd6ff);box-shadow:0 0 10px rgba(255,140,80,.7)}
.pm-splash-iris{position:absolute;left:50%;top:50%;width:24vmax;height:24vmax;margin:-12vmax 0 0 -12vmax;border-radius:50%;pointer-events:none;transform:scale(0);
  background:radial-gradient(circle,#fffdf6 0%,#fff1cc 26%,#ffc46a 42%,#ff7b3a 56%,rgba(255,70,120,.55) 66%,rgba(140,80,255,.2) 72%,rgba(140,80,255,0) 76%)}
@keyframes pm-fade{to{opacity:1}}
.pm-splash.still-mode .pm-l,.pm-splash.still-mode .pm-l::before,.pm-splash.still-mode .pm-l::after,.pm-splash.still-mode .pm-splash-title::after{animation:none}
.pm-splash.still-mode .pm-l{transition:opacity 1.2s ease;filter:drop-shadow(0 0 14px rgba(255,140,40,.5))}
.pm-splash.still-mode.reveal .pm-l{opacity:1}
@media (prefers-reduced-motion: reduce){.pm-splash *{animation-duration:.01ms!important;animation-iteration-count:1!important}}
`;
  document.head.appendChild(s);
}

const el = (tag, cls, attrs) => { const n = document.createElement(tag); if (cls) n.className = cls; if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

/* ------------------------------------------------------------------ the ember layer */
function createEmbers(canvas, phone) {
  const ctx = canvas.getContext("2d");
  const sprites = [];
  const HUES = 24;
  for (let i = 0; i < HUES; i++) {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), h = (i / HUES) * 360, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, `hsla(${h},100%,96%,1)`); r.addColorStop(0.18, `hsla(${h},100%,74%,.9)`); r.addColorStop(0.45, `hsla(${h},100%,58%,.28)`); r.addColorStop(1, `hsla(${h},100%,50%,0)`);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); sprites.push(c);
  }
  const MAX = phone ? 150 : 280, ps = [];
  let W = 1, H = 1, dpr = 1, acc = 0;
  const resize = () => { dpr = Math.min(1.5, window.devicePixelRatio || 1); W = Math.max(1, Math.round(innerWidth * dpr)); H = Math.max(1, Math.round(innerHeight * dpr)); canvas.width = W; canvas.height = H; };
  resize();
  const hueIdx = (deg) => (((Math.round(deg / 15) % HUES) + HUES) % HUES);
  function add(x, y, vx, vy, life, size, hue) { if (ps.length >= MAX * 1.6) ps.shift(); ps.push({ x, y, vx, vy, life, age: 0, size, hue: hueIdx(hue), seed: Math.random() * 100 }); }
  function burst(cx, cy, n, wild) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (180 + Math.random() * 620) * dpr;
      add(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, 0.7 + Math.random() * 1.3, (1.4 + Math.random() * 3.2) * dpr, wild ? Math.random() * 360 : 22 + Math.random() * 30);
    }
  }
  function step(dt, t, mode, ptr) {
    /* mode: "open" (sparse gold/blue), "wild" (every colour), "calm" (gold) */
    const want = mode === "open" ? MAX * 0.35 : mode === "wild" ? MAX : MAX * 0.55;
    acc += dt * want / 3.2;
    while (acc > 1 && ps.length < want) {
      acc -= 1;
      const hue = mode === "wild" ? Math.random() * 360 : mode === "open" ? (Math.random() < 0.7 ? 28 + Math.random() * 24 : 200 + Math.random() * 40) : 24 + Math.random() * 26;
      add(Math.random() * W, H + 10 * dpr, (Math.random() - 0.5) * 30 * dpr, -(40 + Math.random() * 110) * dpr, 2.6 + Math.random() * 3.6, (0.7 + Math.random() * 2.1) * dpr, hue);
    }
    if (acc > 1) acc = 1;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    const px = ptr.x * dpr, py = ptr.y * dpr, R = 170 * dpr;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i]; p.age += dt;
      if (p.age >= p.life || p.y < -40 * dpr) { ps.splice(i, 1); continue; }
      p.vx += Math.sin(p.y * 0.0042 / dpr + t * 1.3 + p.seed) * 22 * dpr * dt;
      p.vy -= 6 * dpr * dt;
      if (ptr.on) {
        const dx = p.x - px, dy = p.y - py, d = Math.hypot(dx, dy);
        if (d < R && d > 1) { const f = (1 - d / R); p.vx += (-dy / d * 520 + dx / d * 160) * f * dpr * dt; p.vy += (dx / d * 520 + dy / d * 160) * f * dpr * dt; }
      }
      p.vx *= 1 - 1.4 * dt; p.vy *= 1 - 0.5 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.age / p.life, a = Math.min(1, k * 6) * (1 - k) * (0.75 + 0.25 * Math.sin(t * 9 + p.seed));
      const s = p.size * 7;
      ctx.globalAlpha = a; ctx.drawImage(sprites[p.hue], p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }
  return { resize, burst, step, add, get dpr() { return dpr; }, get size() { return [W, H]; },
    dispose() { ps.length = 0; canvas.width = 0; canvas.height = 0; sprites.length = 0; } };
}

/* ------------------------------------------------------------------ the splash */
export function mountPrometheusSplash(options = {}) {
  const { onComplete = null, skipIfSeen = false, container = document.body, subtitle = "Every pillar · one fire", pillars = [], forceVideoFail = false } = options;
  if (skipIfSeen) {
    try { if (sessionStorage.getItem(SESSION_KEY) === "1") { queueMicrotask(() => onComplete && onComplete({ skipped: true, reason: "seen" })); return { dismiss() {}, destroy() {}, getState: () => ({ disposed: true }) }; } } catch (e) { /* storage blocked */ }
  }
  ensureStyles();
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const stillMode = options.still != null ? !!options.still : (reduced || saveData);
  const tall = innerHeight > innerWidth;                     // a phone held upright gets the 9:16 cut
  const phone = Math.min(innerWidth, innerHeight) < 700;
  const cut = tall ? CUTS.tall : CUTS.wide;

  /* DOM */
  const root = el("div", "pm-splash" + (stillMode ? " still-mode" : ""), { role: "dialog", "aria-modal": "true", "aria-label": "Prometheus Hub intro", "data-cut": tall ? "9x16" : "16x9" });
  let video = null, still = null;
  if (stillMode) {
    still = el("img", "pm-splash-still", { alt: "", src: BASE + cut.still, decoding: "async" });
  } else {
    video = document.createElement("video");
    video.className = "pm-splash-video";
    video.muted = true; video.defaultMuted = true; video.playsInline = true; video.autoplay = true; video.preload = "auto";
    for (const a of ["muted", "playsinline", "webkit-playsinline", "autoplay", "disablepictureinpicture", "disableremoteplayback"]) video.setAttribute(a, "");
    video.setAttribute("aria-hidden", "true"); video.poster = BASE + cut.poster;
  }
  const canvas = el("canvas", "pm-splash-canvas", { "aria-hidden": "true" });
  const vignette = el("div", "pm-splash-vignette"), scrim = el("div", "pm-splash-scrim"), pulseEl = el("div", "pm-splash-pulse"), iris = el("div", "pm-splash-iris");
  const cap = el("p", "pm-splash-cap", { "aria-hidden": "true" }); cap.innerHTML = "Before the hub, there was fire<b>Prometheus</b>";
  const brand = el("div", "pm-splash-brand");
  const title = el("h1", "pm-splash-title", { "data-text": "PROMETHEUS", "aria-label": "Prometheus" });
  "PROMETHEUS".split("").forEach((ch, i) => { const s = el("span", "pm-l", { "data-ch": ch }); s.style.setProperty("--i", i); s.textContent = ch; title.appendChild(s); });
  const rule = el("div", "pm-splash-rule");
  const sub = el("p", "pm-splash-sub"); sub.textContent = String(subtitle).replace(/°/g, "");
  brand.append(title, rule, sub);
  let namesEl = null;
  if (pillars.length) { const names = el("p", "pm-splash-names", { "aria-hidden": "true" }); pillars.forEach((n, i) => { const s = el("span"); s.style.setProperty("--i", i); s.textContent = n; names.appendChild(s); }); namesEl = names; }
  const sound = el("button", "pm-splash-sound", { type: "button", "aria-pressed": "false", "aria-label": "Turn the sound on" });
  sound.innerHTML = '<span class="pm-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="pm-sound-label">Tap for sound</span>';
  const hint = el("button", "pm-splash-hint", { type: "button" }); hint.innerHTML = (typeof matchMedia === "function" && matchMedia("(pointer: fine)").matches ? "Click to enter <kbd>Esc</kbd>" : "Tap to enter");
  const progress = el("div", "pm-splash-progress");
  root.append(...[video || still, canvas, vignette, scrim, pulseEl, cap, brand].filter(Boolean));
  if (video) root.append(sound);
  if (namesEl) root.append(namesEl);
  root.append(hint, progress, iris);
  (container || document.body).appendChild(root);

  const embers = stillMode ? null : createEmbers(canvas, phone);
  const st = { disposed: false, dismissing: false, reason: null, raf: 0, timers: [], revealed: false, beatAt: 0, playing: false, ended: false, endAt: 0,
    fade: null, fellBack: false, last: performance.now(), t0: performance.now(), ptr: { x: 0, y: 0, on: false }, lastSpark: 0 };
  let completed = false;
  const later = (fn, ms) => { const id = setTimeout(fn, ms); st.timers.push(id); return id; };
  const complete = (info) => { if (completed) return; completed = true; try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) { /* ignore */ } if (typeof onComplete === "function") onComplete(info); };

  function teardown() {
    if (st.disposed) return; st.disposed = true;
    if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0;
    st.timers.forEach(clearTimeout); st.timers.length = 0;
    removeEventListener("keydown", onKey, true); removeEventListener("resize", onResize); removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerdown", onDown);
    if (video) {
      try { video.pause(); } catch (e) { /* ignore */ }
      video.removeAttribute("src"); try { video.load(); } catch (e) { /* ignore */ }
      video.remove(); video = null;
    }
    if (embers) embers.dispose(); else { canvas.width = 0; canvas.height = 0; }
    root.getAnimations && root.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    root.remove();
  }
  function destroy() { const r = st.reason || "complete"; teardown(); complete({ skipped: r !== "auto", reason: r, renderer: st.fellBack ? "shader" : stillMode ? "still" : "video", disposed: true }); }

  function reveal() {
    if (st.revealed) return; st.revealed = true; root.classList.add("reveal");
    if (!embers) return;
    [...title.children].forEach((s, i) => later(() => {
      if (st.disposed) return; const r = s.getBoundingClientRect(), d = embers.dpr;
      embers.burst((r.left + r.width / 2) * d, (r.top + r.height / 2) * d, phone ? 9 : 14, false);
    }, 120 + i * 115));
  }
  function pulse() {
    if (!embers || st.disposed) return;
    const [W, H] = embers.size; embers.burst(W / 2, H * (tall ? 0.45 : 0.5), phone ? 40 : 70, true);
    if (pulseEl.animate) {
      pulseEl.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 0.85, transform: "scale(1)", offset: 0.22 }, { opacity: 0, transform: "scale(1.35)" }], { duration: 900, easing: "ease-out" });
      if (video) video.animate([{ filter: "none" }, { filter: "saturate(1.6) hue-rotate(28deg) brightness(1.25)", offset: 0.25 }, { filter: "none" }], { duration: 850, easing: "ease-out" });
    }
  }

  function dismiss(reason = "user") {
    if (st.disposed || st.dismissing) return;
    st.dismissing = true; st.reason = reason; root.style.pointerEvents = "none";
    if (st.fellBack) return;                                   // the shader intro is taking over; it ends things itself
    if (stillMode || !root.animate) { destroy(); return; }
    const W = innerWidth, H = innerHeight, big = (Math.hypot(W, H) / (Math.max(W, H) * 0.24 * 0.55)) * 1.1;
    const ease = "cubic-bezier(.7,0,.84,0)";
    iris.animate([{ transform: "scale(0)" }, { transform: `scale(${big.toFixed(2)})` }], { duration: 620, easing: ease, fill: "forwards" });
    if (video) video.animate([{ transform: "scale(1)", filter: "none" }, { transform: "scale(1.45)", filter: "brightness(2.4) saturate(1.7)" }], { duration: 620, easing: ease, fill: "forwards" });
    brand.animate([{ opacity: 1, transform: "none", letterSpacing: "0em" }, { opacity: 0, transform: "scale(1.18)", letterSpacing: ".08em" }], { duration: 420, easing: "ease-in", fill: "forwards" });
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, delay: 560, easing: "ease-out", fill: "forwards" });
    if (embers) { const [w, h] = embers.size; embers.burst(w / 2, h / 2, phone ? 70 : 120, true); }
    if (video && !video.muted) st.fade = { from: video.volume, to: 0, t0: performance.now(), dur: 700 };
    later(destroy, 1080);
  }

  function fallBack(why) {
    if (st.fellBack || st.disposed || stillMode) return;
    st.fellBack = true; console.info("[splash] film unavailable (" + why + "), using the shader intro");
    if (st.dismissing) { destroy(); return; }
    import("./splash-shader.js").then((m) => {
      if (st.disposed) return;
      teardown();                                              // our overlay goes, the shader's own .pm-splash takes its place
      if (st.dismissing) { complete({ skipped: true, reason: st.reason }); return; }
      m.mountPrometheusSplash({ subtitle: sub.textContent, container, onComplete: (r) => complete({ ...r, renderer: "shader" }) });
    }).catch((e) => { console.warn("[splash]", e); destroy(); });
  }

  /* events */
  function onKey(e) {
    if (e.key === "Escape" || e.key === " " || e.code === "Space" || (e.key === "Enter" && e.target !== sound)) { e.preventDefault(); e.stopPropagation(); dismiss("keyboard"); }
  }
  function onDown(e) { if (sound.contains(e.target)) return; dismiss("pointer"); }
  function onMove(e) {
    st.ptr.x = e.clientX; st.ptr.y = e.clientY; st.ptr.on = true;
    const now = performance.now();
    if (embers && now - st.lastSpark > 28) { st.lastSpark = now; const d = embers.dpr; embers.add(e.clientX * d, e.clientY * d, (Math.random() - 0.5) * 120 * d, -(40 + Math.random() * 120) * d, 0.8 + Math.random() * 0.9, (1 + Math.random() * 1.6) * d, st.revealed ? 30 + Math.random() * 20 : Math.random() * 360); }
  }
  function onResize() { if (embers) embers.resize(); }
  sound.addEventListener("click", (e) => {
    e.stopPropagation(); if (!video) return;
    if (video.muted) {
      video.muted = false; try { video.volume = 0; } catch (x) { /* iOS: volume is read only, it just comes in at full */ }
      st.fade = { from: 0, to: 1, t0: performance.now(), dur: 1600 };
      if (video.paused && !st.ended) video.play().catch(() => {});
      sound.setAttribute("aria-pressed", "true"); sound.setAttribute("aria-label", "Turn the sound off"); sound.querySelector(".pm-sound-label").textContent = "Sound on";
    } else {
      video.muted = true; st.fade = null;
      sound.setAttribute("aria-pressed", "false"); sound.setAttribute("aria-label", "Turn the sound on"); sound.querySelector(".pm-sound-label").textContent = "Tap for sound";
    }
  });
  hint.addEventListener("click", (e) => { e.stopPropagation(); dismiss("pointer"); });
  addEventListener("keydown", onKey, true);
  addEventListener("resize", onResize, { passive: true });
  addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("pointerdown", onDown);

  /* the clock is the film itself */
  function tick(now) {
    st.raf = 0; if (st.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - st.last) / 1000)); st.last = now;
    const t = video ? video.currentTime : 0, dur = video && isFinite(video.duration) ? video.duration : 0;
    if (dur) progress.style.transform = `scaleX(${Math.min(1, t / dur).toFixed(4)})`;
    root.classList.toggle("cap", t > 0.25 && t < 2.9);
    while (st.beatAt < cut.beats.length && t >= cut.beats[st.beatAt]) { if (t - cut.beats[st.beatAt] < 0.6) pulse(); st.beatAt++; }
    if (t >= cut.reveal) reveal();
    if (st.fade && video) {
      const k = Math.min(1, (now - st.fade.t0) / st.fade.dur);
      try { video.volume = Math.max(0, Math.min(1, st.fade.from + (st.fade.to - st.fade.from) * k)); } catch (x) { /* ignore */ }
      if (k >= 1) st.fade = null;
    }
    if (st.ended && !st.dismissing && now - st.endAt > cut.hold * 1000) dismiss("auto");
    if (embers) embers.step(dt, now / 1000, st.revealed || st.ended ? "calm" : t < (tall ? 2.6 : 4.6) ? "open" : "wild", st.ptr);
    st.raf = requestAnimationFrame(tick);
  }

  if (stillMode) {
    later(reveal, 60);
    later(() => dismiss("auto"), 3600);
  } else {
    video.addEventListener("playing", () => { st.playing = true; });
    video.addEventListener("ended", () => { st.ended = true; st.endAt = performance.now(); reveal(); root.classList.add("ended"); });
    video.addEventListener("error", () => fallBack("error"));
    video.src = forceVideoFail ? BASE + "missing.mp4" : BASE + cut.src;
    root.prepend(video);
    const p = video.play(); if (p && p.catch) p.catch((e) => { if (e && e.name === "AbortError") return; fallBack(e && e.name || "play"); });
    later(() => { if (!st.playing && !st.dismissing && video && video.currentTime === 0) fallBack("stalled"); }, 7000);
    st.raf = requestAnimationFrame(tick);
  }

  return {
    dismiss, destroy: () => { st.reason = st.reason || "api"; destroy(); },
    getState: () => ({ disposed: st.disposed, rafActive: !!st.raf, revealed: st.revealed, playing: st.playing, ended: st.ended, fellBack: st.fellBack,
      cut: tall ? "9x16" : "16x9", mode: stillMode ? "still" : "video", time: video ? video.currentTime : 0 }),
    seek(sec) { if (video) { video.currentTime = sec; st.beatAt = cut.beats.filter((b) => b < sec).length; } },
    pause() { if (video) video.pause(); },
  };
}

export default mountPrometheusSplash;
