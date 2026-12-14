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
