/* Prometheus transition player (Grok, 14 Dec 2026) - isolated, composable, zero dependencies.
   Contract:
   1. navigate() is called synchronously inside go(), before any overlay, import, fetch or decode. A missing, slow or broken
      cinematic can therefore never delay or block the destination.
   2. The overlay sits above the already-visible destination. Tap, click, Esc or any key removes it in the same frame.
   3. Every asset has a timeout; the whole overlay has a hard cap; any exception tears it down.
   4. Pilot code and media load lazily, per destination, only when that transition is requested (or on intent prefetch).
   5. Sound is off unless the person turned it on; it is synthesized live (Web Audio), never a recording.
   It reads no destination data. For protected gateways (Titan, Midas) it only knows the public URL. */
import { planTransition, qualityFor } from "./plan.mjs";

const PILOTS = {
  titan: () => import("./pilots/titan.mjs"),
  athenaeum: () => import("./pilots/athenaeum.mjs"),
  foundry: () => import("./pilots/foundry.mjs"),
  hearth: () => import("./pilots/hearth.mjs"),
  mythos: () => import("./pilots/mythos.mjs"),
  district: () => import("./pilots/district.mjs"),
  generic: () => import("./pilots/generic.mjs"),
};
const ADDR = "https://jpavia10.github.io/prometheus-media-transitions/";
let manifestP = null;

/** Own flagship pilot first, then the descriptor's named shared pilot (district), else the generic iris. */
function pilotKey(d) { const p = d.destination.pillar, n = d.style && d.style.pilot; return PILOTS[p] ? p : (n && n !== "generic" && PILOTS[n] ? n : "generic"); }

function mediaEnv() {
  const c = (typeof navigator !== "undefined" && navigator.connection) || {};
  const mem = (typeof navigator !== "undefined" && navigator.deviceMemory) || 8;
  const cores = (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 8;
  return { saveData: !!c.saveData, effectiveType: c.effectiveType || "4g", lowPower: mem < 2 || cores < 3, offline: typeof navigator !== "undefined" && navigator.onLine === false };
}

export function createTransitionPlayer(opts = {}) {
  const o = {
    manifestUrl: new URL("../../kit/media/manifest.json", import.meta.url).href,
    mediaBase: null,          // rewrite the media origin (local tests, branch preview); null = manifest URLs as published
    level: "expressive",
    sound: false,
    reducedMotion: null,      // null = follow prefers-reduced-motion
    root: typeof document !== "undefined" ? document.body : null,
    onEvent: () => {},
    ...opts,
  };
  let current = null;
  const log = (type, data) => { try { o.onEvent({ type, t: performance.now(), ...data }); } catch {} };

  async function manifest() {
    if (!manifestP) manifestP = fetch(o.manifestUrl, { cache: "force-cache" }).then((r) => r.ok ? r.json() : null).catch(() => null);
    return manifestP;
  }
  async function urlFor(assetId, quality) {
    const m = await manifest();
    const a = m && (m.assets || []).find((x) => x.id === assetId);
    if (!a) return null;
    const rank = ["low", "standard", "high"];
    const usable = (a.variants || []).filter((v) => rank.includes(v.quality) && !v.segments);
    const want = rank.indexOf(quality);
    const pick = usable.filter((v) => rank.indexOf(v.quality) <= want).sort((x, y) => rank.indexOf(y.quality) - rank.indexOf(x.quality))[0] || usable.sort((x, y) => rank.indexOf(x.quality) - rank.indexOf(y.quality))[0];
    if (!pick) return null;
    return o.mediaBase ? pick.url.replace(ADDR, o.mediaBase) : pick.url;
  }
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

  function loadImage(src, ms, pending) {
    let i;
    const p = new Promise((res, rej) => { i = new Image(); i.decoding = "async"; i.onload = () => { if (!pending || pending.has(i)) (i.decode ? i.decode() : Promise.resolve()).catch(() => {}).then(() => { if (pending && !pending.has(i)) return; pending && pending.delete(i); res(i); }); }; i.onerror = () => { pending && pending.delete(i); rej(new Error("image")); }; pending && pending.add(i); i.src = src; });
    return withTimeout(p, ms).catch((e) => { if (i && pending && pending.has(i)) { i.onload = i.onerror = null; i.src = ""; pending.delete(i); } throw e; });
  }

  /** Warm a destination on hover/focus: imports its pilot code only (no media), so the first frame is ready. */
  function prefetch(d) { const k = pilotKey(d); PILOTS[k]().catch(() => {}); }

  function skip(reason = "skip") { if (typeof window !== "undefined") window.__ptxPaint?.move?.stop(reason); if (current) current.end(reason); }

  /** Navigate now; then play the cinematic over the destination if the plan allows. Resolves with timing stats. */
  function go(d, { navigate, event = null, level = o.level, sound = o.sound, reducedMotion = null, offline = false } = {}) {
    const t0 = event && event.timeStamp ? event.timeStamp : performance.now();
    if (current) current.end("interrupted");
    const w = innerWidth, h = innerHeight;
    const env = mediaEnv();
    if (offline) env.offline = true;
    const rm = reducedMotion != null ? reducedMotion : o.reducedMotion == null ? matchMedia("(prefers-reduced-motion: reduce)").matches : o.reducedMotion;
    // Defer to the host's living-world runtime when it is provided (Carbon's WorldDirector reader): scene-free, still tier,
    // work mode and mute all win over the transition's own wishes. Absent hooks = the transition decides alone.
    let snap = null; try { snap = o.hooks && o.hooks.world && o.hooks.world.snapshot(); } catch {}
    if (!snap || typeof snap !== "object" || snap.version !== 1) snap = null; // malformed WorldSnapshot: ignore it, decide alone
    const hostReduced = !!(snap && (snap.tier === "still" || (snap.accessibility && snap.accessibility.reducedMotion)));
    let lvl = level;
    if (snap && snap.mode === "work" && lvl === "immersive") lvl = "expressive";
    const hostMuted = !!(snap && snap.muted) || !!(o.hooks && o.hooks.audioFocus && o.hooks.audioFocus.isMuted && o.hooks.audioFocus.isMuted());
    const plan = planTransition(d, { width: w, height: h, requested: lvl, reducedMotion: rm || hostReduced, sound: sound && !hostMuted, sceneFree: !!(snap && snap.mode === "scene-free"), lowPower: env.lowPower || !!(snap && snap.tier === "low"), ...env, ...(snap && snap.tier === "low" ? { lowPower: true } : {}) });
    // 1. Navigation first, unconditionally.
    let navError = null;
    try { navigate && navigate(); } catch (e) { navError = e; }
    const tNav = performance.now();
    log("navigate", { id: d && d.id, ms: tNav - t0, plan: plan.mode, level: plan.level });
    if (navError) log("navigate-error", { message: String(navError) });
    if (d.style?.paint && typeof window !== "undefined") {
      const bridge = window.__ptxPaint;
      const direct = () => { bridge?.move?.stop("instant"); return { plan, ended:"instant", playedMs:0 }; };
      if (!bridge?.move || plan.mode === "instant" || !o.root) return Promise.resolve(direct());
      return import("./astra/threshold.mjs").then(({playThreshold}) =>
        playThreshold(bridge, plan, rm || hostReduced, t0)).catch(direct);
    }
    if (plan.mode === "instant" || !o.root) return Promise.resolve({ plan, navMs: tNav - t0, ended: "instant" });
    return play(d, plan, t0, tNav);
  }

  function play(d, plan, t0, tNav) {
    const ov = document.createElement("div");
    ov.className = "ptx-overlay ptx-" + d.destination.pillar + " ptx-" + plan.aspect;
    ov.setAttribute("data-ptx", d.id); // not aria-hidden: the Skip button inside stays exposed; picture layers are aria-hidden
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483000;overflow:hidden;background:#060a14;contain:strict;cursor:pointer;opacity:1;transition:opacity 260ms ease";
    const live = document.createElement("div");
    live.setAttribute("role", "status");
    live.style.cssText = "position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);";
    live.textContent = plan.announce || "";
    const hint = document.createElement("button");
    hint.type = "button"; hint.className = "ptx-skip"; hint.textContent = "Skip";
    hint.setAttribute("aria-label", "Skip transition"); hint.tabIndex = -1; // any key already skips, so focus never needs to enter (or be trapped in) the overlay
    hint.style.cssText = "position:absolute;z-index:5;right:max(16px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));font:500 14px/1 Outfit,system-ui,sans-serif;letter-spacing:.08em;color:#e8ecf4;background:rgba(10,16,30,.82);border:1px solid rgba(232,236,244,.35);border-radius:999px;padding:12px 18px;min-width:44px;min-height:44px"; // no backdrop-filter: a blur pass over the overlay costs the first paint on large screens
    ov.append(hint);
    o.root.append(ov, live);

    let ended = false, raf = 0, cap = 0, mounted = null, video = null, audio = null, lease = null;
    const pending = new Set(); // in-flight image loads, cancelled on end so nothing keeps downloading or decoding
    const started = performance.now();
    const abort = typeof AbortController !== "undefined" ? new AbortController() : null; // cancels the descriptor-scoped fetches
    const stats = { plan, navMs: tNav - t0, firstFrameMs: null, video: "none", ended: null };
    let resolve; const done = new Promise((r) => (resolve = r));

    const onKey = (e) => { if (e.key === "Escape") e.preventDefault(); end("key"); };
    const onPtr = (e) => { e.preventDefault(); e.stopPropagation(); end("tap"); };
    ov.addEventListener("pointerdown", onPtr, { capture: true });
    addEventListener("keydown", onKey, { capture: true });
    const onHide = () => end("pagehide");
    addEventListener("pagehide", onHide, { once: true });

    function end(reason) {
      if (ended) return; ended = true;
      cancelAnimationFrame(raf); clearTimeout(cap);
      removeEventListener("keydown", onKey, { capture: true });
      removeEventListener("pagehide", onHide); // without this every finished journey stayed reachable from window (found by the integration leak test)
      ov.removeEventListener("pointerdown", onPtr, { capture: true });
      ov.style.pointerEvents = "none";
      // Skips vanish at once and the heavy teardown waits one task, so the uncovered destination paints first.
      const quick = reason !== "complete";
      if (quick) { ov.remove(); live.remove(); }
      else { ov.style.opacity = "0"; setTimeout(() => { ov.remove(); live.remove(); }, 280); }
      for (const img of pending) { img.onload = img.onerror = null; img.src = ""; } pending.clear();
      if (abort) abort.abort();
      try { audio && audio.stop(); } catch {}
      try { lease && lease.release(); } catch {}
      const v = video; video = null;
      // GPU teardown (WebGL context loss, canvas release) waits until the uncovered destination has painted.
      requestAnimationFrame(() => setTimeout(() => {
        try { mounted && mounted.dispose(); } catch {}
        if (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch {} }
      }, 32));
      stats.ended = reason; stats.playedMs = performance.now() - started;
      log("end", { id: d.id, reason, playedMs: stats.playedMs, maxFrameMs: stats.maxFrameMs, governor: stats.governor, video: stats.video });
      if (current && current.ov === ov) current = null;
      resolve(stats);
    }
    current = { end, ov };
    cap = setTimeout(() => end("hard-cap"), plan.hardCapMs || 3000);

    (async () => {
      try {
        const q = qualityFor({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio, ...mediaEnv() });
        const v = plan.variant || {};
        // Reduced motion: a still poster that dissolves, or a plain fade. No movement.
        if (plan.mode === "poster" || plan.mode === "fade") {
          if (plan.mode === "poster") {
            const src = await urlFor(v.poster || v.plate, "standard").catch(() => null);
            const img = src && await loadImage(src, plan.assetTimeoutMs, pending).catch(() => null);
            if (img && !ended) { img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:" + focal(v); ov.prepend(img); }
          }
          stats.firstFrameMs = performance.now() - t0;
          setTimeout(() => end("complete"), plan.durationMs);
          return;
        }
        // Let the navigation frame paint before any pilot work starts (input and navigation first, cinematic second).
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        if (ended) return;
        const key = pilotKey(d);
        const mod = await withTimeout(PILOTS[key](), 600).catch(() => withTimeout(PILOTS.generic(), 400));
        if (ended) return;
        const canvas = document.createElement("canvas");
        canvas.setAttribute("aria-hidden", "true");
        canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:2";
        ov.prepend(canvas);
        // Resolution budget: at most ~1.6 MP of canvas to start; the frame governor below lowers it further if frames run long.
        // Ultrawide gets a smaller pixel budget (1.0 MP): at 3440x1440 the overlay is ~5 MP of compositing, and the canvas is upscaled smoothly anyway.
        const budget = plan.aspect === "ultrawide" ? 1.0e6 : 1.6e6;
        let dpr = Math.min(devicePixelRatio || 1, plan.level === "immersive" ? 1.5 : 1.25, Math.sqrt(budget / (innerWidth * innerHeight)));
        const sizeCanvas = () => { canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr); layerEnv && (layerEnv.dpr = dpr); };
        let layerEnv = null;
        sizeCanvas();
        layerEnv = { canvas, overlay: ov, dpr, plan, aspect: plan.aspect, level: plan.level, variant: v, style: d.style, plate: null, video: null, w: () => canvas.width, h: () => canvas.height };
        // Plate (still) and video load in parallel, each with its own timeout; failure removes only that layer.
        if (plan.layers.includes("plate") && v.plate) {
          urlFor(v.plate, "standard").then((src) => src && loadImage(src, plan.assetTimeoutMs, pending)).then((img) => { if (img && !ended) { layerEnv.plate = img; mounted && mounted.onPlate && mounted.onPlate(img); } }).catch(() => log("asset-fail", { layer: "plate" }));
        }
        if (plan.layers.includes("video") && v.video) {
          urlFor(v.video, q).then((src) => {
            if (!src || ended) return;
            video = document.createElement("video");
            Object.assign(video, { muted: true, playsInline: true, preload: "auto", src });
            video.setAttribute("muted", ""); video.setAttribute("playsinline", ""); video.setAttribute("aria-hidden", "true"); video.disablePictureInPicture = true;
            video.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:1;opacity:0;object-fit:" + (v.fit === "cover-focal" ? "cover" : "contain") + ";object-position:" + focal(v);
            ov.prepend(video);
            const ok = new Promise((res, rej) => { video.addEventListener("playing", res, { once: true }); video.addEventListener("error", () => rej(new Error("video")), { once: true }); });
            video.play().catch(() => {});
            return withTimeout(ok, plan.assetTimeoutMs).then(() => {
              if (ended) return;
              stats.video = "playing"; layerEnv.video = video;
              mounted && mounted.onVideo && mounted.onVideo(video);
            });
          }).catch((e) => { stats.video = "fallback:" + e.message; log("asset-fail", { layer: "video", message: e.message }); if (video) { try { video.pause(); video.removeAttribute("src"); video.load(); } catch {} video.remove(); video = null; } });
        }
        if (plan.sound) {
          // Sound only under an ACTIVE shared audio-focus lease (Carbon's coordinator, class "cinematic"). No coordinator,
          // a throwing one, no lease, or a muted / suspended directive = silent; the visual transition carries on regardless.
          const af = o.hooks && o.hooks.audioFocus;
          if (af && typeof af.acquire === "function") import("./audio.mjs").then((m) => {
            if (ended) return;
            let dir = null;
            try { lease = af.acquire({ ownerId: "grok-transition", focusClass: "cinematic", gestureMs: Date.now(), onUpdate: (x) => { dir = x; if (!audio) return; if (!x || x.status === "muted" || x.status === "suspended") audio.setGain(0); else if (Number.isFinite(x.gainMultiplier)) audio.setGain(x.gainMultiplier); } }); } catch { lease = null; }
            if (!lease) return;
            try { dir = (lease.getDirective && lease.getDirective()) || dir; } catch {}
            if (ended || !dir || (dir.status !== "active" && dir.status !== "ducked")) { try { lease.release(); } catch {} lease = null; return; }
            audio = m.play(plan.sound, plan.durationMs);
            if (Number.isFinite(dir.gainMultiplier)) audio.setGain(dir.gainMultiplier);
          }).catch(() => {});
        }
        const m0 = performance.now();
        mounted = mod.mount(layerEnv);
        stats.mountMs = +(performance.now() - m0).toFixed(1); // pilot setup (shader compile, textures) runs once, outside frame()
        const T = plan.durationMs;
        let skipNext = false, halfRate = o.hooks && o.hooks.tier && o.hooks.tier() === "low", slow = 0;
        const frame = (now) => {
          if (ended) return;
          const t = now - started;
          if (stats.firstFrameMs == null) stats.firstFrameMs = performance.now() - t0;
          if (canvas.width !== Math.round(innerWidth * dpr)) sizeCanvas();
          // Frame governor: a draw over 10 ms shrinks the canvas, then halves the frame rate, so no frame becomes a long task
          // that delays a tap, a key or the next navigation. Defers to the host's governor tier when one is provided.
          if (skipNext) { skipNext = false; raf = requestAnimationFrame(frame); return; }
          // Yield on input: if a tap, key or click is waiting, skip drawing this frame so the input (usually a skip) is handled first.
          try { const sch = navigator.scheduling; if (sch && sch.isInputPending && sch.isInputPending({ includeContinuous: false })) { raf = requestAnimationFrame(frame); return; } } catch {}
          const f0 = performance.now();
          try { mounted.frame(Math.min(1, t / T), t); } catch (e) { log("pilot-error", { message: String(e) }); return end("error"); }
          const cost = performance.now() - f0;
          stats.maxFrameMs = Math.max(stats.maxFrameMs || 0, cost);
          if (cost > 10) { slow++; if (dpr > 0.5) { dpr = Math.max(0.5, dpr * 0.75); sizeCanvas(); stats.governor = "dpr " + dpr.toFixed(2); } else halfRate = true; }
          if (halfRate) skipNext = true;
          if (cost > 120 && slow > 3) return end("governor");
          if (t >= T) return end("complete");
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      } catch (e) { log("player-error", { message: String(e) }); end("error"); }
    })();
    return done;
  }

  return { go, skip, prefetch, get active() { return !!current || (typeof window !== "undefined" && !!window.__ptxPaint?.move); }, set level(l) { o.level = l; }, get level() { return o.level; }, set sound(s) { o.sound = !!s; }, get sound() { return o.sound; } };
}

function focal(v) { const f = v.focal || { x: 0.5, y: 0.5 }; return (f.x * 100).toFixed(1) + "% " + (f.y * 100).toFixed(1) + "%"; }

/** Destination-side helper for multi-page navigation: the origin navigates at once with #ptx=<id>; the destination page,
    already loaded and interactive, calls this to play the entrance over itself. Not wired into any Hub page (integration
    belongs to ChatGPT's navigation layer). */
export function arrivalFromHash(hash = typeof location !== "undefined" ? location.hash : "") {
  const m = /[#&]ptx=([a-z0-9.~*-]+)/.exec(hash || "");
  return m ? m[1] : null;
}
