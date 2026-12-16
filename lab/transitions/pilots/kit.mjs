/* Small shared helpers for transition pilots. Each pilot keeps its own signature; only arithmetic lives here. */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const easeInOut = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const easeOut = (x) => 1 - Math.pow(1 - x, 3);
export const easeIn = (x) => x * x * x;
export function rng(seed = 7) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function stage(env) {
  const ctx = env.canvas.getContext("2d", { alpha: true });
  env.overlay.style.background = "transparent";
  return ctx;
}
/** Media layer: plate or video drawn by the browser beneath the canvas; pilots only control opacity. */
export function mediaOpacity(env, a) {
  if (!env.video) return;
  env.video.style.opacity = a > 0 ? "1" : "0"; // the video is fully opaque whenever it shows; the canvas above fades instead, so the destination never leaks through mid-crossfade
  backdrop(env, a > 0);
}
/** Solid dark fill under a playing video plus a tiny, smoothly upscaled (so cheaply "blurred") dimmed copy of the poster in the side bars.
 *  Created lazily, only once the video really plays, so a skip or a failed video never pays for it. */
function backdrop(env, on) {
  let b = env.backdropEl;
  if (!b) {
    if (!on) return;
    b = env.backdropEl = document.createElement("div");
    b.setAttribute("aria-hidden", "true");
    b.style.cssText = "position:absolute;inset:0;z-index:0;background:" + MIDNIGHT + ";pointer-events:none;overflow:hidden";
    const img = env.plate;
    if (img && img.width) {
      const c = document.createElement("canvas"); c.width = 64; c.height = Math.max(16, Math.round(64 * env.h() / env.w()));
      try { drawCover(c.getContext("2d"), img, c.width, c.height); } catch { /* tainted or closed bitmap: keep the solid fill */ }
      c.style.cssText = "position:absolute;inset:-4%;width:108%;height:108%;opacity:.42;filter:saturate(.8) brightness(.7)";
      b.append(c);
    }
    env.overlay.prepend(b);
  }
  b.style.display = on ? "block" : "none";
}
/** Draw the still plate into the canvas with cover-at-focal fit (never stretched). */
export function drawCover(ctx, img, W, H, focal = { x: 0.5, y: 0.5 }, zoom = 1) {
  const s = Math.max(W / img.width, H / img.height) * zoom;
  const dw = img.width * s, dh = img.height * s;
  ctx.drawImage(img, (W - dw) * focal.x, (H - dh) * focal.y, dw, dh);
}
/** Draw a plate contained in the centre, returning its rectangle (ultrawide keeps native framing; wings fill the rest). */
export function drawContain(ctx, img, W, H, zoom = 1) {
  const s = Math.min(W / img.width, H / img.height) * zoom;
  const dw = img.width * s, dh = img.height * s, x = (W - dw) / 2, y = (H - dh) / 2;
  ctx.drawImage(img, x, y, dw, dh);
  return { x, y, w: dw, h: dh };
}
export const MIDNIGHT = "#060a14";

/* ---- Destination experience helpers (Grok, 14 Dec 2026, PR "destinations") ---- */

/** Optional, never-required interaction. Pointer movement (mouse, trackpad, pen hover) and device tilt (Android Chrome
 *  fires deviceorientation without a permission prompt; iOS simply never fires it and nothing is requested) steer the
 *  scene. pointerdown is NOT handled here: it stays the player's immediate skip. With no input at all a slow scripted
 *  "ghost" keeps the scene alive, so the interaction is visible but never needed. Everything is removed on dispose. */
export function input(env) {
  const s = { x: 0, y: 0, tx: 0, ty: 0, active: false, tilt: false, speed: 0, crank: 0, dwell: 0 };
  const ov = env.overlay; let lastMove = 0, lastA = null, lastT = 0;
  const onMove = (e) => { if (e.pointerType === "touch") return; const r = ov.getBoundingClientRect(); s.tx = clamp(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, -1, 1); s.ty = clamp(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1, -1, 1); s.active = true; lastMove = performance.now(); };
  const onTilt = (e) => { if (e.gamma == null || e.beta == null) return; s.tx = clamp(e.gamma / 28, -1, 1); s.ty = clamp((e.beta - 50) / 28, -1, 1); if (!s.tilt) lastMove = performance.now(); s.active = s.tilt = true; };
  ov.addEventListener("pointermove", onMove, { passive: true });
  if (typeof addEventListener === "function") addEventListener("deviceorientation", onTilt, { passive: true });
  return {
    state: s,
    update(t) {
      if (!s.active) { s.tx = Math.sin(t / 820) * 0.55; s.ty = Math.cos(t / 1170) * 0.32; }
      const px = s.x, py = s.y, dt = Math.max(1, t - lastT); lastT = t;
      s.x += (s.tx - s.x) * 0.16; s.y += (s.ty - s.y) * 0.16;
      s.speed = s.speed * 0.86 + (Math.hypot(s.x - px, s.y - py) * 1000 / dt) * 0.14;
      const a = Math.atan2(s.y, s.x);
      if (lastA != null && Math.hypot(s.x, s.y) > 0.12) { let d = a - lastA; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; s.crank += d; }
      lastA = a; s.dwell = s.active ? performance.now() - lastMove : 0;
      return s;
    },
    dispose() { ov.removeEventListener("pointermove", onMove); if (typeof removeEventListener === "function") removeEventListener("deviceorientation", onTilt); },
  };
}

/** Pearl caption in the overlay's lower-left corner (the Skip button owns the lower-right). Used to say honestly what an
 *  interior arrival is: "planned placeholder" vs "completed". aria-hidden: the live region already announces the destination. */
export function caption(env, text) {
  const el = document.createElement("div"); el.className = "ptx-caption"; el.setAttribute("aria-hidden", "true"); el.textContent = text;
  el.style.cssText = "position:absolute;z-index:4;left:max(16px,env(safe-area-inset-left));bottom:max(26px,env(safe-area-inset-bottom));max-width:min(62vw,520px);font:500 11px/1.35 Outfit,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:rgba(233,236,243,.82);text-shadow:0 1px 8px rgba(6,10,20,.9);opacity:0;pointer-events:none;transition:opacity 220ms linear";
  env.overlay.append(el); let last = -1;
  return { show(a) { const v = a > 0.5 ? 1 : 0; if (v !== last) { last = v; el.style.opacity = String(v); } }, el };
}
/** Interior status line for a descriptor's style.params.interior ("planned" | "completed"). Never claims more than declared. */
export function interiorLabel(status, place) {
  return status === "completed" ? place + " interior · completed" : place + " interior · planned placeholder (preview only)";
}

/** Cached soft glow sprite (one radial gradient drawn once), so pilots never build a gradient per particle per frame. */
const SPR = new Map();
export function glowSprite(rgb, size = 64) {
  const key = rgb + size; let c = SPR.get(key); if (c) return c;
  c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(size, size) : Object.assign(document.createElement("canvas"), { width: size, height: size });
  const g = c.getContext("2d"), r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  r.addColorStop(0, "rgba(" + rgb + ",1)"); r.addColorStop(0.25, "rgba(" + rgb + ",0.45)"); r.addColorStop(1, "rgba(" + rgb + ",0)");
  g.fillStyle = r; g.fillRect(0, 0, size, size); SPR.set(key, c); return c;
}
export function glow(ctx, rgb, x, y, r, a = 1) { if (a <= 0 || r <= 0) return; const p = ctx.globalAlpha; ctx.globalAlpha = p * Math.min(1, a); ctx.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = p; }
export const lerp = (a, b, t) => a + (b - a) * t;
export const rgbaHex = (hex, a) => { const n = parseInt(String(hex || "#f4ecde").slice(1), 16); const v = Number.isFinite(n) ? n : 0xf4ecde; return "rgba(" + (v >> 16) + "," + ((v >> 8) & 255) + "," + (v & 255) + "," + a + ")"; };
/** Three-act clock for immersive destination pieces: threshold, passage, interior preview, then the opening onto the page. */
export function acts(p, A) { return { a: seg(p, ...A.threshold), b: seg(p, ...A.passage), c: seg(p, ...A.interior), o: seg(p, ...A.open) }; }
