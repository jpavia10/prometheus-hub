/* District threshold pilot (Grok, 14 Dec 2026): one parametric pilot for the 37 destinations that have no flagship pilot of their own.
   Each of the nine V4.1 district motif families has its own architectural composition (not a recolour): lens iris, portico, council leaves,
   lit doorway, courier slats, stone arch, stage curtains, workbench seam, water gangway. Every destination then personalises it with its own
   landmark focal point (from city-atlas/atlas.json), its own accent, and its own emblem drawn as the threshold seal, so no two of the 42 look alike.
   Interactive canvas compositing over the destination's exterior still (when available); it reads no destination data. */
import { seg, easeInOut, easeOut, easeIn, rng, stage, drawCover, clamp, MIDNIGHT, input, caption } from "./kit.mjs";
import { SCENES, JOURNEYS, NEUTRAL } from "./scenes.mjs";
const lerp = (a, b, t) => a + (b - a) * t;
const poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
const rgba = (hex, a) => { const n = parseInt(String(hex || "#f4ecde").slice(1), 16) || 0xf4ecde; return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; };

/* Aperture: the shape that cuts through to the destination. Unit shapes are scaled by r about (x,y); r grows past the screen diagonal. */
const SHAPES = {
  "celestial-lens": () => poly(Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3 + 0.26), Math.sin(i * Math.PI / 3 + 0.26)])),
  "library-portico": () => poly([[-0.8, 1], [-0.8, -0.55], [-0.95, -0.55], [0, -1.1], [0.95, -0.55], [0.8, -0.55], [0.8, 1]]),
  "council-threshold": () => poly([[-0.5, -1], [0.5, -1], [0.5, 1], [-0.5, 1]]),
  "warm-house-light": () => poly([[-0.45, -0.8], [0.45, -0.8], [0.45, 1], [-0.45, 1]]),
  "stone-arch": () => { const p = new Path2D(); p.moveTo(-0.6, 1); p.lineTo(-0.6, -0.2); p.arc(0, -0.2, 0.6, Math.PI, 0); p.lineTo(0.6, 1); p.closePath(); return p; },
  "water-gangway": () => poly([[-0.2, -1], [0.2, -1], [0.95, 1], [-0.95, 1]]),
};
function aperture(fam, g, q) {
  const e = easeInOut(q), p = new Path2D();
  if (fam === "clock-courier") { const n = 8, bh = g.H / n; for (let i = 0; i < n; i++) { const w = g.W * 1.05 * clamp(e * 1.4 - i * 0.04, 0, 1); p.rect(i % 2 ? 0 : g.W - w, i * bh - 0.5, w, bh + 1); } return p; }
  if (fam === "curtain-stage") { const w = g.W * 0.62 * easeOut(q) + g.u * 0.03; p.rect(g.cx - w, 0, w * 2, g.H); if (q > 0.6) { const x = g.W * 0.5 * seg(q, 0.6, 1); p.rect(g.cx - g.W * 0.5 - x, 0, g.W + x * 2, g.H); } return p; }
  if (fam === "forge-workbench") { const h = g.H * 1.1 * easeOut(q) + 2; p.rect(0, g.cy - h / 2, g.W, h); if (q > 0.7) p.rect(0, 0, g.W, g.H); return p; }
  const r = lerp(g.u * 0.05, Math.hypot(g.W, g.H) * 0.95, easeIn(q) * 0.65 + e * 0.35), x = lerp(g.cx, g.W / 2, e), y = lerp(g.cy, g.H / 2, e);
  const m = new DOMMatrix().translate(x, y).scale(r, r);
  const out = new Path2D(); out.addPath((SHAPES[fam] || SHAPES["celestial-lens"])(), m); return out;
}
/* Pre-opening architecture: what you see approach, drawn at the landmark. */
const ART = {
  "celestial-lens": (c, g, p, k) => { c.strokeStyle = rgba(g.acc, 0.5 * k); c.lineWidth = g.lw; for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(g.cx, g.cy, g.u * (0.1 + i * 0.07) * (0.6 + 0.4 * p), 0, 7); c.stroke(); } c.fillStyle = rgba(g.acc, 0.7 * k); c.fillRect(g.cx - g.lw / 2, 0, g.lw, g.cy * k); },
  "library-portico": (c, g, p, k) => { c.fillStyle = "rgba(233,236,243," + 0.1 * k + ")"; for (let i = -2; i <= 2; i++) if (i) c.fillRect(g.cx + i * g.u * 0.16 - g.u * 0.02, g.cy - g.u * 0.3 * k, g.u * 0.04, g.u * 0.62 * k); c.strokeStyle = rgba(g.acc, 0.5 * k); c.lineWidth = g.lw; c.beginPath(); c.moveTo(g.cx - g.u * 0.4, g.cy - g.u * 0.3); c.lineTo(g.cx, g.cy - g.u * 0.5); c.lineTo(g.cx + g.u * 0.4, g.cy - g.u * 0.3); c.stroke(); },
  "council-threshold": (c, g, p, k) => { c.fillStyle = "rgba(24,28,40," + 0.9 * k + ")"; const w = g.u * 0.22 * (1 + p * 0.1); c.fillRect(g.cx - w, g.cy - g.u * 0.38, w, g.u * 0.76); c.fillRect(g.cx, g.cy - g.u * 0.38, w, g.u * 0.76); c.fillStyle = rgba(g.acc, 0.35 * k); c.fillRect(g.cx - g.lw, g.cy - g.u * 0.38, g.lw * 2, g.u * 0.76); },
  "warm-house-light": (c, g, p, k) => { const gr = c.createRadialGradient(g.cx, g.cy, 0, g.cx, g.cy, g.u * 0.5); gr.addColorStop(0, "rgba(255,200,130," + 0.6 * k + ")"); gr.addColorStop(1, "rgba(255,200,130,0)"); c.fillStyle = gr; c.fillRect(0, 0, g.W, g.H); c.fillStyle = "rgba(255,210,150," + 0.5 * k + ")"; c.fillRect(g.cx - g.u * 0.07, g.cy - g.u * 0.13, g.u * 0.14, g.u * 0.26); },
  "clock-courier": (c, g, p, k) => { c.strokeStyle = rgba(g.acc, 0.4 * k); c.lineWidth = g.lw; for (let i = 0; i < 24; i++) { const x = ((i / 24 + p * 0.12) % 1) * g.W; c.beginPath(); c.moveTo(x, g.cy - g.u * (i % 6 ? 0.03 : 0.07)); c.lineTo(x, g.cy + g.u * (i % 6 ? 0.03 : 0.07)); c.stroke(); } },
  "stone-arch": (c, g, p, k) => { c.strokeStyle = rgba(g.acc, 0.55 * k); c.lineWidth = g.lw * 1.5; c.beginPath(); c.moveTo(g.cx - g.u * 0.2, g.cy + g.u * 0.3); c.lineTo(g.cx - g.u * 0.2, g.cy - g.u * 0.05); c.arc(g.cx, g.cy - g.u * 0.05, g.u * 0.2, Math.PI, 0); c.lineTo(g.cx + g.u * 0.2, g.cy + g.u * 0.3); c.stroke(); c.fillStyle = rgba(g.acc, 0.5 * k); c.fillRect(g.cx - g.u * 0.02, g.cy - g.u * 0.27, g.u * 0.04, g.u * 0.06); },
  "curtain-stage": (c, g, p, k) => { const w = g.W * 0.5; for (const s of [-1, 1]) { const gr = c.createLinearGradient(g.cx, 0, g.cx + s * w, 0); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? "rgba(70,18,30,0.95)" : "rgba(110,30,44,0.95)"); c.fillStyle = gr; c.fillRect(s < 0 ? g.cx - w : g.cx, 0, w, g.H); } const b = c.createLinearGradient(0, 0, 0, g.H); b.addColorStop(0, rgba(g.acc, 0.35 * k)); b.addColorStop(1, rgba(g.acc, 0)); c.fillStyle = b; c.beginPath(); c.moveTo(g.cx - g.u * 0.03, 0); c.lineTo(g.cx + g.u * 0.03, 0); c.lineTo(g.cx + g.u * 0.2, g.H); c.lineTo(g.cx - g.u * 0.2, g.H); c.fill(); },
  "forge-workbench": (c, g, p, k, rand) => { c.fillStyle = "rgba(255,150,60," + 0.8 * k + ")"; c.fillRect(0, g.cy - g.lw, g.W, g.lw * 2); for (let i = 0; i < 9; i++) { const sx = rand() * g.W, t = (p * 1.3 + rand()) % 1; c.fillStyle = "rgba(255,190,100," + (1 - t) * 0.8 * k + ")"; c.fillRect(sx, g.cy - t * g.u * 0.25, g.lw, g.lw); } },
  "water-gangway": (c, g, p, k) => { c.strokeStyle = rgba(g.acc, 0.35 * k); c.lineWidth = g.lw; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(g.cx + i * g.u * 0.02, g.cy); c.lineTo(g.cx + i * g.u * 0.3, g.H); c.stroke(); } for (let i = 0; i < 3; i++) { const t = (p * 0.8 + i / 3) % 1; c.strokeStyle = "rgba(233,236,243," + (1 - t) * 0.25 * k + ")"; c.beginPath(); c.ellipse(g.cx, g.cy + g.u * 0.2, g.u * (0.05 + t * 0.4), g.u * (0.015 + t * 0.1), 0, 0, 7); c.stroke(); } const f = c.createLinearGradient(0, g.cy - g.u * 0.1, 0, g.cy + g.u * 0.1); f.addColorStop(0, "rgba(200,215,230,0)"); f.addColorStop(0.5, "rgba(200,215,230," + 0.18 * k * (1 - p) + ")"); f.addColorStop(1, "rgba(200,215,230,0)"); c.fillStyle = f; c.fillRect(0, g.cy - g.u * 0.1, g.W, g.u * 0.2); },
};
export function mount(env) {
  const ctx = stage(env), immersive = env.level === "immersive";
  const S = (env.style && env.style.params) || {}, fam = S.family in ART ? S.family : "celestial-lens";
  const fx = clamp((S.focal && S.focal.x) ?? 0.5, 0.3, 0.7), fy = clamp((S.focal && S.focal.y) ?? 0.5, 0.35, 0.65);
  const emblem = (() => { try { return S.emblem ? new Path2D(S.emblem) : null; } catch { return null; } })();
  const rand = rng(S.seed || 5);
  // Bespoke threshold scene for this destination (pilots/scenes.mjs) with optional pointer/tilt interaction; the family ART is the fallback.
  const scene = SCENES[S.scene] || null, inp = scene ? input(env) : null;
  // Protected gateways (Midas) are never captioned as an interior: their third act is a closed neutral vestibule.
  const neutral = NEUTRAL.includes(S.scene);
  const cap = neutral ? caption(env, (S.name || "Destination") + " · protected gateway · threshold only") : S.interior ? caption(env, (S.name || "Destination") + (S.interior === "completed" ? " interior · completed" : " interior · planned placeholder (not built yet)")) : null;
  const T = scene ? (immersive ? { in: [0, 0.12], match: [0.04, 0.66], open: [0.66, 1] } : { in: [0, 0.1], match: [0.04, 0.5], open: [0.5, 1] }) : immersive ? { in: [0, 0.18], match: [0.1, 0.5], open: [0.5, 1] } : { in: [0, 0.12], match: [0.05, 0.42], open: [0.42, 1] };
  // Full journey (threshold, passage, interior preview, then the district's opening) where pilots/scenes.mjs has one; Immersive only.
  const J = immersive && scene ? JOURNEYS[S.scene] || null : null;
  let frames = 0;
  return {
    frame(p, tms) {
      frames++;
      const W = env.w(), H = env.h(), uw = env.aspect === "ultrawide", por = env.aspect === "portrait";
      // Compose for the device: scenes scale with the short side, a little larger on landscape and ultrawide so they hold the frame.
      const u = Math.min(W, H) * (uw ? 1.22 : por ? 1 : 1.1);
      const g = { W, H, u, cx: uw || (scene && por) ? W / 2 : W * fx, cy: H * (scene ? Math.min(fy, 0.5) : fy), acc: S.accent || "#f4ecde", lw: Math.max(1, Math.min(W, H) * 0.004), dpr: env.dpr };
      if (J) {
        const s = inp.update(tms || performance.now()), a = seg(p, 0, 0.3), b = seg(p, 0.26, 0.6), c = seg(p, 0.56, 0.88), q = seg(p, 0.86, 1);
        ctx.clearRect(0, 0, W, H); ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
        if (b < 1) {
          if (env.plate && frames > 2) { ctx.save(); ctx.globalAlpha = 0.16 + 0.3 * easeInOut(a); drawCover(ctx, env.plate, W, H, { x: g.cx / W, y: 0.5 }, 1.04 + 0.06 * a); ctx.restore(); ctx.fillStyle = "rgba(6,10,20,0.5)"; ctx.fillRect(0, 0, W, H); }
          scene(ctx, g, easeInOut(a), easeOut(seg(a, 0, 0.3)), s, tms || 0);
        }
        if (b > 0 && c < 1) { ctx.save(); ctx.globalAlpha = seg(b, 0, 0.25); J.passage(ctx, g, b, 1, s, tms || 0); ctx.restore(); }
        if (c > 0) { ctx.save(); ctx.globalAlpha = seg(c, 0, 0.25); J.interior(ctx, g, c, 1, s, tms || 0); ctx.restore(); }
        if (cap) cap.show(c > 0.15 && q < 0.5 ? 1 : 0);
        if (q > 0) { const ap = aperture(fam, g, q); ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fill(ap); ctx.restore(); if (q < 0.97) { ctx.strokeStyle = rgba(g.acc, 0.8 * (1 - q)); ctx.lineWidth = g.lw * 2; ctx.stroke(ap); } }
        return;
      }
      const k = easeOut(seg(p, ...T.in)), m = easeInOut(seg(p, ...T.match)), q = seg(p, ...T.open);
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
      if (env.plate && immersive && frames > 2) { ctx.save(); ctx.globalAlpha = 0.16 + 0.34 * m; drawCover(ctx, env.plate, W, H, { x: g.cx / W, y: 0.5 }, 1.04 + 0.06 * p); ctx.restore(); ctx.fillStyle = "rgba(6,10,20,0.5)"; ctx.fillRect(0, 0, W, H); }
      if (scene) scene(ctx, g, m, k * (1 - 0.7 * q), inp.update(tms || performance.now()), tms || 0);
      else { const r2 = rng(S.seed || 5); ART[fam](ctx, g, m, k * (1 - 0.6 * q), r2); }
      if (cap) cap.show(q > 0.02 && q < 0.6 ? 1 : 0);
      if (emblem) { ctx.save(); if (scene) { ctx.translate(g.W / 2 - u * 0.025, Math.max(u * 0.02, g.cy - u * 0.47)); ctx.scale(u * 0.0021, u * 0.0021); } else { ctx.translate(g.cx - u * 0.06, g.cy - u * 0.06); ctx.scale(u * 0.005, u * 0.005); } ctx.lineWidth = 1.6; ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = rgba(g.acc, 0.95 * m * (1 - q)); ctx.shadowColor = rgba(g.acc, 0.7); ctx.shadowBlur = 8 * m; ctx.stroke(emblem); ctx.restore(); }
      if (q > 0) { const a = aperture(fam, g, q); ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fill(a); ctx.restore(); if (q < 0.97) { ctx.strokeStyle = rgba(g.acc, 0.8 * (1 - q)); ctx.lineWidth = g.lw * 2; ctx.stroke(a); } }
    },
    dispose() { inp && inp.dispose(); ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
