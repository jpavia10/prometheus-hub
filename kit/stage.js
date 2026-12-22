/* Stage (2026-11-13): the engine under each pillar's signature instrument, the live picture at the top of the page. The engine is
   shared (canvas at device sharpness, one animation loop that stops off screen and in a background tab, reduced motion = still
   frames, redraw the moment the pillar saves); the picture is the pillar's own (pillars/<id>/stage.js). Data comes only from the
   pillar's own records and the reference data it already ships; nothing here writes anything.
   PK.stage({ label, height: [phone, desktop], data(), draw(g, S), readouts(d) -> [{ v, k, tone? }], tap?(x, y, S), init?(S) })
   PK.ink: drawing helpers. */
(function () {
  "use strict";
  const PK = window.PK; if (!PK) return;
  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search);
  const css = (n, f) => (getComputedStyle(document.body).getPropertyValue(n) || "").trim() || f;
  const hex = (c) => { c = String(c || "#ffffff").replace("#", ""); if (c.length === 3) c = c.split("").map((x) => x + x).join(""); const n = parseInt(c.slice(0, 6), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (c, a) => { const [r, g, b] = Array.isArray(c) ? c : hex(c); return `rgba(${r},${g},${b},${a == null ? 1 : a})`; };
  const mix = (a, b, t) => { const A = Array.isArray(a) ? a : hex(a), B = Array.isArray(b) ? b : hex(b); return [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * t)); };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  /* 2026-11-20: a device that cannot draw a frame inside its budget switches to "lite" for the rest of the visit: no canvas glow
     (shadowBlur is the most expensive thing a 2D canvas does). Measured, never guessed: see the governor in loop(). */
  let lite = /[?&]lite=1\b/.test(location.search);
  const ink = {
    rgba, mix, hex, clamp, lerp, ease,
    glow(g, color, blur) { if (lite) return; g.shadowColor = color; g.shadowBlur = blur; },
    noGlow(g) { g.shadowBlur = 0; g.shadowColor = "transparent"; },
    dot(g, x, y, r, color, a = 1) { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); g.fillStyle = rgba(color, a); g.fill(); },
    halo(g, x, y, r, color, a = 1) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(color, a)); gr.addColorStop(0.35, rgba(color, a * 0.35)); gr.addColorStop(1, rgba(color, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); },
    line(g, x1, y1, x2, y2, color, w = 1, a = 1) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = rgba(color, a); g.lineWidth = w; g.stroke(); },
    arc(g, x, y, r, a0, a1, color, w = 2, a = 1) { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = rgba(color, a); g.lineWidth = w; g.stroke(); },
    text(g, s, x, y, o = {}) { g.font = `${o.weight || 500} ${o.size || 11}px ${o.font || "Outfit, system-ui, sans-serif"}`; g.textAlign = o.align || "left"; g.textBaseline = o.base || "middle"; g.fillStyle = rgba(o.color || "#ffffff", o.alpha == null ? 1 : o.alpha); const sp = o.spacing && "letterSpacing" in g; if (sp) g.letterSpacing = o.spacing + "px"; g.fillText(String(s), x, y); if (sp) g.letterSpacing = "0px"; },
    fit(g, s, max, size, weight) { g.font = `${weight || 500} ${size}px Outfit, system-ui, sans-serif`; s = String(s); if (g.measureText(s).width <= max) return s; while (s.length > 2 && g.measureText(s + "…").width > max) s = s.slice(0, -1); return s.trimEnd() + "…"; },
    rand(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
    days(a, b) { return Math.round((new Date(String(b).slice(0, 10) + "T12:00:00") - new Date(String(a).slice(0, 10) + "T12:00:00")) / 864e5); },
    today() { const q = new URLSearchParams(location.search).get("today"); return /^\d{4}-\d{2}-\d{2}$/.test(q || "") ? q : PK.day(); },
  };

  /* Readouts count to their value (2026-11-20). The element's text is the final value from the first moment (screen readers,
     copy, proofs read it); only the drawn digits tween, through data-tween and a ::after in prometheus.css. */
  const NUM = /^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/;
  function tween(el, from, to) {
    if (STILL) return; const m = NUM.exec(to); if (!m) return;
    if (!/^[$€£+−-]?\s*$/.test(m[1]) || /[\d:\/]/.test(m[3]) || m[3].length > 6) return;   // amounts, counts, percents; never times, dates or labels
    const end = parseFloat(m[2].replace(/,/g, "")); if (!isFinite(end)) return;
    const fm = from != null && NUM.exec(String(from)); const start = fm ? parseFloat(fm[2].replace(/,/g, "")) : 0;
    if (!isFinite(start) || start === end) return;
    const dec = (m[2].split(".")[1] || "").length, commas = m[2].includes(","), t0 = performance.now(), dur = 750;
    const fmt = (v) => { let s = Math.abs(v).toFixed(dec); if (commas) { const [i, f] = s.split("."); s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (f ? "." + f : ""); } return m[1] + (v < 0 ? "-" : "") + s + m[3]; };
    const step = (now) => { const k = ease((now - t0) / dur); if (k >= 1 || !el.isConnected) { el.removeAttribute("data-tween"); return; } el.setAttribute("data-tween", fmt(start + (end - start) * k)); requestAnimationFrame(step); };
    el.setAttribute("data-tween", fmt(start)); requestAnimationFrame(step);
  }

  function stage(o) {
    const shell = document.querySelector(".shell"), hero = shell && shell.querySelector(".hero"), main = document.getElementById("app");
    if (!shell || !main || document.documentElement.classList.contains("is-embed")) return null;
    const canvas = PK.h("canvas", { "aria-hidden": "true" }), layer = PK.h("div.pk-stage-layer");
    // The page holds the picture's place from the start (<section class="pk-stage" data-stage-slot>, sized by the frame's own CSS and the
    // readouts' measured height): inserted only now, after the data scripts, it pushed the page down once already painted (Odyssey's
    // live PERF-2 layout shift of 0.40 on a cold visit, 11 Dec 2026). A page without a slot still gets the section inserted here.
    const slot = shell.querySelector("section.pk-stage[data-stage-slot]");
    let sec, reads;
    if (slot) {
      sec = slot; sec.removeAttribute("data-stage-slot"); sec.removeAttribute("aria-hidden"); sec.setAttribute("aria-label", o.label || "At a glance");
      (sec.querySelector(".pk-stage-frame") || sec.insertBefore(PK.h("div.pk-stage-frame"), sec.firstChild)).append(canvas, layer);
      reads = sec.querySelector(".pk-stage-reads") || sec.appendChild(PK.h("div.pk-stage-reads")); reads.setAttribute("role", "group"); reads.setAttribute("aria-label", o.label || "At a glance");
    } else {
      reads = PK.h("div.pk-stage-reads", { role: "group", "aria-label": o.label || "At a glance" });
      sec = PK.h("section.pk-stage", { "aria-label": o.label || "At a glance" }, PK.h("div.pk-stage-frame", null, canvas, layer), reads);
      (hero && hero.nextSibling ? shell.insertBefore(sec, hero.nextSibling) : shell.insertBefore(sec, main));
    }
    const g = canvas.getContext("2d"), S = { w: 1, h: 1, dpr: 1, t: 0, dt: 0, still: STILL, ptr: { x: -1, y: -1, on: false, down: false }, layer, canvas, data: null, accent: css("--accent", "#7fd1ff"), accent2: css("--accent-2", "#b9a2ff"), tick: 0 };
    const ripples = [];
    const pillarSlug = ((document.body && document.body.dataset.pillar) || "stage").toUpperCase();
    let raf = 0, last = 0, seen = true, dirty = true;
    const size = () => { const r = canvas.getBoundingClientRect(); S.w = Math.max(1, r.width); S.h = Math.max(1, r.height); S.dpr = Math.min(2, window.devicePixelRatio || 1); const w = Math.round(S.w * S.dpr), h = Math.round(S.h * S.dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } dirty = true; };
    const frame = () => {
      g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      g.clearRect(0, 0, S.w, S.h);
      if (!canvas.__ac) {
        const cs = getComputedStyle(document.body);
        canvas.__ac = cs.getPropertyValue("--accent").trim() || "#ff9d5c";
        canvas.__ac2 = cs.getPropertyValue("--accent-2").trim() || "#4de8ff";
      }
      if (!o.bare) {
      /* subtle perspective instrument grid + corner reticles + telemetry scope label */
      g.save();
      g.strokeStyle = canvas.__ac2;
      g.globalAlpha = 0.065;
      g.lineWidth = 1;
      const hz = S.h * 0.42;
      for (let i = 1; i <= 5; i++) {
        const y = hz + Math.pow(i / 5, 1.55) * (S.h - hz);
        g.beginPath(); g.moveTo(0, y); g.lineTo(S.w, y); g.stroke();
      }
      for (let k = -4; k <= 4; k++) {
        g.beginPath(); g.moveTo(S.w * 0.5 + k * 28, hz); g.lineTo(S.w * 0.5 + k * (S.w * 0.16), S.h); g.stroke();
      }
      g.strokeStyle = canvas.__ac;
      g.globalAlpha = 0.22;
      const b = 12, p = 10;
      g.beginPath();
      g.moveTo(p, p + b); g.lineTo(p, p); g.lineTo(p + b, p);
      g.moveTo(S.w - p - b, p); g.lineTo(S.w - p, p); g.lineTo(S.w - p, p + b);
      g.moveTo(p, S.h - p - b); g.lineTo(p, S.h - p); g.lineTo(p + b, S.h - p);
      g.moveTo(S.w - p - b, S.h - p); g.lineTo(S.w - p, S.h - p); g.lineTo(S.w - p, S.h - p - b);
      g.stroke();
      ink.text(g, `STAGE · ${pillarSlug} · LIVE`, p + 8, p + 8, { size: 9, weight: 600, color: canvas.__ac2, alpha: 0.45, spacing: 1.4 });
      g.restore();
      }

      if (S.data != null) try { o.draw(g, S, ink); } catch (e) { console.error("[stage]", e); }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.t += S.dt || 0.016;
        const a = 1 - rp.t / 0.65;
        if (a <= 0) { ripples.splice(i, 1); continue; }
        g.save();
        g.strokeStyle = canvas.__ac;
        g.globalAlpha = a * 0.65;
        g.lineWidth = 1.6 * a + 0.5;
        g.beginPath();
        g.arc(rp.x, rp.y, 10 + rp.t * 140, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }
      if (S.ptr && S.ptr.on && !o.bare) {
        g.save();
        g.strokeStyle = canvas.__ac2;
        g.globalAlpha = 0.28;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(S.ptr.x - 10, S.ptr.y); g.lineTo(S.ptr.x + 10, S.ptr.y);
        g.moveTo(S.ptr.x, S.ptr.y - 10); g.lineTo(S.ptr.x, S.ptr.y + 10);
        g.arc(S.ptr.x, S.ptr.y, 14, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }
      ink.noGlow(g); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; dirty = false;
    };
    /* The governor (2026-11-20). Measured at phone size with the CPU slowed 4x, stages held the main thread for most of every
       second, so scrolling and tab turns stuttered. Now: the cost of each frame is averaged; a stage that runs long draws every
       2nd or 3rd frame instead of every frame (steady 30 or 20 fps beats a ragged 60); while the page scrolls the scroll gets the
       frame; after 12 s untouched the picture settles to 30 fps; and a stage that is slow even so loses its glow (lite). */
    let cost = 0, every = 1, n = 0, lastInput = performance.now(), scrolling = -1e9;
    addEventListener("scroll", () => { scrolling = performance.now(); }, { passive: true, capture: true });
    for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(ev, () => { lastInput = performance.now(); }, { passive: true, capture: true });
    let gap = 0, lastRaw = 0;
    const loop = (t) => {
      /* 2026-11-20 (Gemini trial 4 #15): off screen, in a background tab or with reduced motion and nothing new, the loop now stops
         instead of keeping an empty frame callback alive; it wakes when the stage scrolls back, the tab returns or data changes. */
      raf = 0;
      if (!seen || document.hidden) { last = t; gap = 0; lastRaw = 0; return; }
      if (STILL && !dirty) return;
      raf = requestAnimationFrame(loop);
      const dRaw = lastRaw ? t - lastRaw : 0; lastRaw = t;
      const step = Math.max(every, t - lastInput > 12000 ? 2 : 1, t - scrolling < 140 || performance.now() < (window.__pkBusy || 0) ? 3 : 1);   // a panel turning in (kit.js turnIn) gets the frames too
      if (++n % step && !dirty) return;
      S.dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t; S.t += S.dt; S.tick++;
      const t0 = performance.now(); frame(); const c = performance.now() - t0;
      /* 2026-11-20: the first frames (fonts, first layout, warm-up) always run long, and they used to switch every stage to lite
         for the whole visit on the first frame. The governor now starts judging after a 2 s warm-up, and judges lite by the real
         time between frames, not only by the time spent in draw(): canvas glow costs its time in raster, after draw() returns, so
         a phone that keeps 40+ frames a second keeps the glow and one that cannot loses it. */
      if (S.t > 2) {
        cost = cost ? cost * 0.9 + c * 0.1 : c;
        every = cost > 14 ? 3 : cost > 7 ? 2 : 1;
        if (dRaw && dRaw < 250 && t - scrolling > 400 && performance.now() > (window.__pkBusy || 0)) gap = gap ? gap * 0.95 + dRaw * 0.05 : dRaw;
        if (!lite && (cost > 10 || (S.t > 3.5 && gap > 25))) lite = true;
      }
      S.cost = cost; S.every = every; S.lite = lite; S.gap = gap;
    };
    let shown = [];
    const paintReads = () => { let list = []; try { list = (S.data != null && o.readouts && o.readouts(S.data, S)) || []; } catch (e) { console.error("[stage readouts]", e); } const same = list.length === shown.length && list.every((r, i) => shown[i] && shown[i].v === r.v && shown[i].k === r.k);
      if (same) return; const before = new Map(shown.map((r) => [r.k, r.v])); shown = list;
      reads.replaceChildren(...list.map((r) => { const b = PK.h("b", null, String(r.v)); tween(b, before.has(r.k) ? before.get(r.k) : null, String(r.v)); return PK.h("div.pk-read" + (r.tone ? "." + r.tone : ""), null, b, PK.h("span", null, r.k)); })); };
    const refresh = () => { try { S.data = o.data ? o.data(S) : null; } catch (e) { console.error("[stage data]", e); S.data = null; } paintReads(); dirty = true; if (STILL) frame(); };
    const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    /* A scene (kit/place.js) can be taken hold of: grab(x, y) answers whether something is under the finger, and while it is held the
       page doesn't scroll. drag(x, y, dx, dy) follows it, release(x, y) lets go; a tap is a press that didn't travel. */
    let from = null, held = false, moved = 0;
    if (o.grab) canvas.addEventListener("touchstart", (e) => { const t = e.touches[0], r = canvas.getBoundingClientRect(); if (e.touches.length === 1 && o.grab(t.clientX - r.left, t.clientY - r.top, S) === true) e.preventDefault(); }, { passive: false });
    canvas.addEventListener("pointermove", (e) => { const px = S.ptr.x, py = S.ptr.y; [S.ptr.x, S.ptr.y] = at(e); S.ptr.on = true; if (from) { moved = Math.max(moved, Math.hypot(S.ptr.x - from[0], S.ptr.y - from[1])); if (o.drag) { o.drag(S.ptr.x, S.ptr.y, S.ptr.x - px, S.ptr.y - py, S, held); dirty = true; } } else if (o.hover) o.hover(S.ptr.x, S.ptr.y, S); if (STILL) frame(); });
    const letGo = () => { if (from && o.release) { o.release(S.ptr.x, S.ptr.y, S, moved); dirty = true; if (STILL) frame(); } from = null; held = false; S.ptr.down = false; };
    canvas.addEventListener("pointercancel", letGo);
    canvas.addEventListener("pointerleave", () => { S.ptr.on = false; if (!from) S.ptr.down = false; });
    canvas.addEventListener("pointerdown", (e) => { [S.ptr.x, S.ptr.y] = at(e); S.ptr.on = true; S.ptr.down = true; from = [S.ptr.x, S.ptr.y]; moved = 0; held = !!(o.grab && o.grab(S.ptr.x, S.ptr.y, S)); if (o.drag || o.release) try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* a synthetic pointer */ } if (!STILL && !o.bare) ripples.push({ x: S.ptr.x, y: S.ptr.y, t: 0 }); if (o.press) o.press(S.ptr.x, S.ptr.y, S); });
    canvas.addEventListener("pointerup", (e) => { const [x, y] = at(e), far = moved; S.ptr.x = x; S.ptr.y = y; letGo(); if (o.tap && (!o.drag || far < 9)) { o.tap(x, y, S); refresh(); } });
    if (o.tap || o.press || o.drag) { canvas.removeAttribute("aria-hidden"); canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", o.label || "Signature view"); canvas.style.cursor = "pointer"; }
    const wake = () => { if (!raf && seen && !document.hidden && (!STILL || dirty)) raf = requestAnimationFrame(loop); };
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: "60px" }).observe(sec);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("resize", () => { size(); if (STILL) frame(); });
    window.addEventListener("pk:store", refresh); window.addEventListener("storage", refresh); window.addEventListener("focus", refresh);
    size(); if (o.init) o.init(S, ink); refresh(); if (STILL) { S.t = 2.4; frame(); } raf = requestAnimationFrame(loop);
    if (!window.__pkSpecular) {
      window.__pkSpecular = true;
      document.addEventListener("pointermove", (e) => {
        const gEl = e.target && e.target.closest ? e.target.closest(".glass, .pk-read") : null;
        if (!gEl) return; const rc = gEl.getBoundingClientRect();
        gEl.style.setProperty("--mx", ((e.clientX - rc.left) / Math.max(1, rc.width) * 100).toFixed(1) + "%");
        gEl.style.setProperty("--my", ((e.clientY - rc.top) / Math.max(1, rc.height) * 100).toFixed(1) + "%");
        gEl.style.setProperty("--myp", Math.round(e.clientY - rc.top) + "px");
      }, { passive: true });
    }
    const api = { S, refresh, frame: () => frame(), section: sec };
    (window.__stage = window.__stage || []).push(api);
    return api;
  }
  PK.stage = stage; PK.ink = ink;
})();
