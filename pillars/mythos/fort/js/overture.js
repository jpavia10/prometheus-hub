/* The film before a new town (Joseph, 31 Dec 2026: "New town only: existing intro/loading screen preloads cinematic, visible Skip, replay from
   menu/help, smooth fade into PR429 playable wagon arrival. Established saves bypass untouched. Compressed streaming/phone cut, never 49MB
   service-worker precache, graceful offline fallback.")
   The film comes over the loading screen when the land is ready, and the town's own time stands still behind it: the wagons set out when it has
   faded. There are two cuts, one for a phone held upright and one for everything wider (tools/fort/film.mjs makes them both). They are streamed from
   art/intro/, which sw.js never keeps. Whatever goes wrong with the film, no signal, a browser that won't play it, a line that stalls, the game goes on
   without a word: it is never what a town waits for. */
export const CUTS = { tall: { film: "fort-tall.mp4", still: "fort-tall.webp" }, wide: { film: "fort-wide.mp4", still: "fort-wide.webp" } };
/* seconds: how long the finished land waits for the film to be there; how long the film may stand still on a bad line; how long it takes to go */
export const WAIT = 4, STALL = 7, FADE = 1.5, CUT = .6;
/* how much of it must have arrived before it starts */
export const AHEAD = 3;
/* the mark that he has seen it on this land. A new town takes it away again (main.js, cleared) */
export const SEEN = "prometheus.mythos.fort.film";
export const cutFor = (w, h) => (h > w ? "tall" : "wide");

/* Is this land that nobody has begun on, and has he not seen the film for it yet? here: what is saved (carry.js) */
export function due(here, storage) {
  if (!here || here.realm || here.fort && here.fort.up && here.fort.up.length) return false;
  try { return storage.getItem(SEEN) === null; } catch (_) { return false; }
}
export const forget = (storage) => { try { storage.removeItem(SEEN); } catch (_) { /* then it isn't shown a second time */ } };

const LOOK = `
#overture{position:fixed;inset:0;z-index:60;background:#000;overflow:hidden;opacity:0;transition:opacity .7s;color:#f6efdf;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#overture.on{opacity:1}#overture.off{opacity:0;transition:opacity var(--fade,1.5s) cubic-bezier(.4,0,.5,1);pointer-events:none}
#overture video,#overture img{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);object-fit:cover;display:block;background:#000}
#overture .shade{position:absolute;inset:auto 0 0;height:190px;pointer-events:none;background:linear-gradient(transparent,#0b070399 62%,#0b0703d9)}
#overture .ends{position:absolute;left:0;right:0;bottom:max(20px,calc(12px + env(safe-area-inset-bottom,0px)));display:flex;justify-content:space-between;align-items:center;gap:12px;padding:0 max(18px,env(safe-area-inset-right,0px)) 0 max(18px,env(safe-area-inset-left,0px))}
#overture button{flex:none;min-height:50px;min-width:50px;padding:0 20px;border-radius:25px;border:1px solid #ffe3a25e;background:#1a100aa8;color:#ffeecb;font:600 16px/1 var(--ui,inherit);letter-spacing:.01em;cursor:pointer;display:inline-flex;align-items:center;gap:9px;backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}
#overture button:focus-visible{outline:2px solid #ffda84;outline-offset:2px}#overture button svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#overture .go{background:linear-gradient(#ffdd91,#e9ae54);color:#301d11;border-color:#ffe3a2;padding:0 28px}
#overture .snd .x{display:none}#overture .snd[aria-pressed=false] .w{display:none}#overture .snd[aria-pressed=false] .x{display:inline}
#overture .snd.ask{animation:ov-ask 2.2s ease-in-out infinite}@keyframes ov-ask{50%{border-color:#ffe3a2;box-shadow:0 0 0 5px #ffce7224}}
#overture u{position:absolute;left:0;right:0;bottom:0;height:3px;background:#f6c56f;transform-origin:0 50%;transform:scaleX(var(--k,0));opacity:.85}
@media(prefers-reduced-motion:reduce){#overture .snd.ask{animation:none}}`;
const svg = (...ds) => { const N = "http://www.w3.org/2000/svg", s = document.createElementNS(N, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); for (const [d, c] of ds) { const p = document.createElementNS(N, "path"); p.setAttribute("d", d); if (c) p.setAttribute("class", c); s.append(p); } return s; };
const EAR = () => svg(["M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"], ["M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11", "w"], ["M16 9.500l5 5m0-5l-5 5", "x"]);

/* How large the picture is drawn. It fills the screen; where that would cost more than an eighth of its height or its width (a phone on its side) it stays whole that far, and the rest is black */
export function sizeOf(w, h, vw, vh) { const a = vw / vh, full = Math.max(w / a, h), whole = Math.min(w / a, h), H = Math.min(full, whole * 1.14); return [Math.round(H * a), Math.round(H)]; }

export class Overture {
  /* o: { el, base: where art/ is, storage, calm: he asked for less motion or less data, quiet: start without sound, size(): [w, h] } */
  constructor(o) { Object.assign(this, { quiet: false, calm: false, size: () => [innerWidth, innerHeight] }, o); this.state = "new"; this.cut = null; }
  url(f) { return new URL("art/intro/" + f, this.base).href; }
  /* begins to fetch it, while the land is still being made */
  load() {
    if (this.video) return this; const v = this.video = this.el("video", { playsinline: true, preload: this.calm ? "none" : "auto", disablepictureinpicture: true, "aria-label": "The film of the Fort", tabindex: "-1" });
    v.muted = true; this.bad = false; v.addEventListener("error", () => { if (v.getAttribute("src")) this.bad = true; this.tell?.(); }); this.take(cutFor(...this.size())); return this;
  }
  take(cut, at = 0) { if (cut === this.cut) return; this.cut = cut; const v = this.video, C = CUTS[cut]; v.poster = this.url(C.still); v.src = this.url(C.film); if (at > 0) { const go = () => { v.removeEventListener("loadedmetadata", go); try { v.currentTime = at; } catch (_) { /* from the beginning, then */ } }; v.addEventListener("loadedmetadata", go); } v.load?.(); }
  /* how many seconds have arrived beyond where it stands */
  ahead() { const v = this.video, b = v.buffered; for (let i = 0; b && i < b.length; i++) if (b.start(i) <= v.currentTime + .1) { const d = b.end(i) - v.currentTime; if (d > 0) return d; } return 0; }
  /* is there enough of it to begin? Waits no longer than so many seconds, and not at all when it can't be had */
  ready(secs = WAIT) {
    this.load(); const v = this.video, yes = () => v.readyState >= 4 || v.readyState >= 3 && this.ahead() >= AHEAD; if (this.calm) return Promise.resolve(!this.bad && navigator.onLine !== false);
    return new Promise((done) => { const names = ["canplay", "canplaythrough", "progress", "loadeddata"]; let t = 0; const end = (r) => { clearTimeout(t); this.tell = null; for (const n of names) v.removeEventListener(n, look); done(r); }, look = () => { if (this.bad || navigator.onLine === false) end(false); else if (yes()) end(true); }; for (const n of names) v.addEventListener(n, look); this.tell = look; t = setTimeout(() => end(!this.bad && v.readyState >= 3), secs * 1000); look(); });
  }
  /* Shows it. begin(): the game goes on from here, while the film fades. Gives how it ended: "end", "skip" or "lost" */
  run({ begin } = {}) {
    if (this.state !== "new") return this.over || Promise.resolve("lost"); this.state = "on"; this.over = new Promise((r) => { this.done = r; }); this.load(); const { el, video: v } = this, root = this.root = el("div", { id: "overture", role: "dialog", "aria-modal": "true", "aria-label": "The film of the Fort" });
    if (!document.getElementById("overture-look")) { const s = el("style", { id: "overture-look" }); s.textContent = LOOK; document.head.append(s); }
    const bar = el("u", {}), skip = el("button", { type: "button", class: "skip", onclick: () => this.leave("skip") }, "Skip", svg(["M6 5l8 7-8 7zM18 5v14"])), snd = this.snd = el("button", { type: "button", class: "snd", onclick: () => this.hear(v.muted) }, EAR(), el("span", {}, "")), ends = el("div", { class: "ends" }, snd, skip);
    root.append(v, el("i", { class: "shade" }), ends, bar); const fit = () => { const [w, h] = this.size(), c = cutFor(w, h); if (c !== this.cut && this.state === "on") { const at = v.currentTime, went = !v.paused; this.take(c, at); if (went) this.go(); } const tall = this.cut === "tall", [W, H] = sizeOf(w, h, tall ? 720 : 16, tall ? 1560 : 9); v.style.width = W + "px"; v.style.height = H + "px"; };
    const key = (e) => { if (e.key === "Escape") { e.preventDefault(); this.leave("skip"); } e.stopPropagation(); }, seen = () => { if (this.state !== "on") return; if (document.hidden) v.pause(); else if (!this.asks) this.go(); };
    let was = 0, since = performance.now(); const look = () => { if (this.state !== "on") return; const t = v.currentTime, n = performance.now(); if (v.duration > 0) bar.style.setProperty("--k", Math.min(1, t / v.duration).toFixed(4)); if (t !== was || v.paused && (this.asks || document.hidden)) { was = t; since = n; } else if (n - since > STALL * 1000) this.leave("lost"); }, clock = setInterval(look, 200);
    const end = () => this.leave("end"), gone = () => this.leave("lost"); v.addEventListener("ended", end); v.addEventListener("error", gone); addEventListener("resize", fit); addEventListener("keydown", key, true); document.addEventListener("visibilitychange", seen);
    this.free = () => { clearInterval(clock); removeEventListener("resize", fit); removeEventListener("keydown", key, true); document.removeEventListener("visibilitychange", seen); v.removeEventListener("ended", end); v.removeEventListener("error", gone); };
    this.begin = begin; fit(); document.body.append(root); this.tone(); void root.offsetWidth; root.classList.add("on"); skip.focus?.({ preventScroll: true }); try { this.storage?.setItem(SEEN, new Date().toISOString()); } catch (_) { /* it may come once more */ }
    /* who asked for less motion, or to save data, sees the picture and decides */
    if (this.calm) { this.asks = true; snd.hidden = true; const watch = el("button", { type: "button", class: "go", onclick: () => { watch.remove(); skip.replaceChildren("Skip", svg(["M6 5l8 7-8 7zM18 5v14"])); snd.hidden = false; this.asks = false; this.quiet = false; this.go(); } }, "Watch the film"); skip.replaceChildren("Begin"); ends.prepend(watch); } else this.go();
    return this.over;
  }
  /* with its sound if the browser lets it; if not, without, and a button says so */
  async go() {
    const v = this.video, play = async () => { try { await v.play(); return true; } catch (_) { return false; } }; if (this.state !== "on") return; v.muted = this.quiet; v.volume = 1; if (await play()) { this.tone(); return; } if (this.state !== "on") return;
    v.muted = true; if (await play()) { this.tone(true); return; } if (this.state === "on" && !document.hidden) this.leave("lost");
  }
  hear(on) { const v = this.video; v.muted = !on; this.quiet = !on; if (on && v.paused && !this.asks) this.go(); this.tone(); }
  tone(ask = false) { const on = !this.video.muted, s = this.snd; s.setAttribute("aria-pressed", String(on)); s.classList.toggle("ask", ask); s.querySelector("span").textContent = on ? "Sound" : ask ? "Tap for sound" : "No sound"; s.setAttribute("aria-label", on ? "Turn the sound off" : "Turn the sound on"); }
  /* the game goes on at once, and the film goes from in front of it. Its sound goes with it */
  leave(how) {
    if (this.state !== "on") return; this.state = "off"; this.free(); const v = this.video, root = this.root, fade = how === "end" ? FADE : CUT, v0 = v.volume, t0 = performance.now(); root.style.setProperty("--fade", fade + "s"); try { this.begin?.(how); } catch (e) { console.error(e); }
    const out = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / (fade * 700)); try { v.volume = v0 * (1 - k); } catch (_) { /* some phones keep their own volume */ } if (k >= 1) { clearInterval(out); v.pause(); } }, 40);
    /* a moment in the dark, so that the first picture of the game is there when it opens */ setTimeout(() => root.classList.replace("on", "off"), how === "end" ? 260 : 90); setTimeout(() => { clearInterval(out); try { v.pause(); v.removeAttribute("src"); v.load?.(); } catch (_) { /* gone */ } root.remove(); this.done(how); }, fade * 1000 + 420);
  }
}
