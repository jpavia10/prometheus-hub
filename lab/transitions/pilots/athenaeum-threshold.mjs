/* Pilot B - Athenaeum: "Portico and Constellation" (Grok, 14 Dec 2026).
   Signature: vertical symmetry and a growing network. Two colonnades part like great doors around a seam of
   illuminated-manuscript gold; gold-leaf scrollwork (pure ornament, no letters) climbs the seam; above, a constellation of
   knowledge forms - nodes linking into a graph - and the camera passes through it into the destination.
   Deliberately contains no words, dates or invented history. */
import { seg, easeInOut, easeOut, easeIn, rng, stage, drawCover, drawContain, mediaOpacity, MIDNIGHT } from "./kit.mjs";

export function mount(env) {
  const ctx = stage(env);
  const immersive = env.level === "immersive";
  const rand = rng(4);
  // one pre-rendered glow sprite instead of a radial gradient per node per frame
  const glow = document.createElement("canvas"); glow.width = glow.height = 64;
  { const g = glow.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,244,220,1)"); r.addColorStop(0.2, "rgba(236,200,130,0.4)"); r.addColorStop(1, "rgba(236,200,130,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const N = immersive ? 64 : 38;
  const nodes = Array.from({ length: N }, () => ({ x: rand(), y: rand(), z: 0.25 + rand() * 0.75, b: rand() }));
  const edges = [];
  for (let i = 0; i < N; i++) { const d = nodes.map((n, j) => [j, Math.hypot(n.x - nodes[i].x, (n.y - nodes[i].y) * 0.6)]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]); for (const [j] of d.slice(0, 2)) if (i < j) edges.push([i, j, rand()]); }
  const P = immersive ? { form: [0.05, 0.45], part: [0.45, 0.78], pass: [0.62, 0.95], open: [0.8, 1] } : { form: [0, 0.45], part: [0.15, 0.85], pass: [0.4, 0.95], open: [0.55, 1] };

  function colonnade(W, H, gap, side, a) {
    // one half of the portico: fluted pearl columns sliding apart from the seam
    const half = W / 2, x0 = side < 0 ? half - gap - half : half + gap;
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(x0, 0, x0 + half, 0); g.addColorStop(0, "#c9cdd6"); g.addColorStop(1, "#8b909c");
    ctx.fillStyle = "#0b1222"; ctx.fillRect(x0, 0, half, H);
    const cols = env.aspect === "portrait" ? 2 : env.aspect === "ultrawide" ? 6 : 4, cw = half / cols;
    for (let i = 0; i < cols; i++) { const x = x0 + i * cw + cw * 0.18, w = cw * 0.64;
      const cg = ctx.createLinearGradient(x, 0, x + w, 0); cg.addColorStop(0, "#5d6372"); cg.addColorStop(0.35, "#e9e6df"); cg.addColorStop(0.7, "#a8abb3"); cg.addColorStop(1, "#4a4f5c");
      ctx.fillStyle = cg; ctx.fillRect(x, H * 0.12, w, H * 0.78);
      ctx.strokeStyle = "rgba(40,44,56,0.35)"; ctx.lineWidth = Math.max(1, w * 0.02);
      for (let f = 1; f < 6; f++) { ctx.beginPath(); ctx.moveTo(x + (w * f) / 6, H * 0.14); ctx.lineTo(x + (w * f) / 6, H * 0.88); ctx.stroke(); }
      ctx.fillStyle = "#d8d5ce"; ctx.fillRect(x - w * 0.12, H * 0.09, w * 1.24, H * 0.04); ctx.fillRect(x - w * 0.12, H * 0.88, w * 1.24, H * 0.04);
    }
    ctx.fillStyle = "#e3e0d8"; ctx.fillRect(x0, H * 0.04, half, H * 0.05);
    ctx.restore();
  }
  function scroll(xc, H, grow, side, a) {
    // gold-leaf vine scrollwork climbing the seam (ornament only)
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = "rgba(232,192,112,0.9)"; ctx.lineWidth = Math.max(1, H * 0.003);
    const top = H * (1 - grow);
    ctx.beginPath(); for (let y = H; y > top; y -= 4) { const x = xc + side * (10 + Math.sin(y * 0.02) * 8) * env.dpr; y === H ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
    for (let y = H - 40; y > top; y -= 46 * env.dpr) { const x = xc + side * (14 + Math.sin(y * 0.02) * 8) * env.dpr; ctx.beginPath(); ctx.arc(x + side * 9 * env.dpr, y, 7 * env.dpr, side > 0 ? Math.PI : 0, side > 0 ? Math.PI * 2.4 : Math.PI * 1.4, side < 0); ctx.stroke(); }
    ctx.restore();
  }
  function constellation(W, H, form, pass, region) {
    const cx = W / 2, cy = region.cy, zoom = 1 + easeIn(pass) * 3.5;
    const proj = (n) => [cx + (n.x - 0.5) * W * region.wx * zoom * (0.6 + n.z * 0.4), cy + (n.y - 0.5) * H * region.hy * zoom * (0.6 + n.z * 0.4)];
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const [i, j, r] of edges) { const k = seg(form, r * 0.6, r * 0.6 + 0.4); if (k <= 0) continue; const [x1, y1] = proj(nodes[i]), [x2, y2] = proj(nodes[j]);
      ctx.strokeStyle = "rgba(226,186,110," + (0.5 * k * (1 - pass * 0.6)) + ")"; ctx.lineWidth = Math.max(1, env.dpr * 0.8); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); ctx.stroke(); }
    for (const n of nodes) { const k = seg(form, n.b * 0.5, n.b * 0.5 + 0.3); if (k <= 0) continue; const [x, y] = proj(n), r = (1 + n.z * 2.4) * env.dpr * (1 + pass * 2);
      ctx.globalAlpha = 0.9 * k; ctx.drawImage(glow, x - r * 5, y - r * 5, r * 10, r * 10); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  return {
    frame(p) {
      const W = env.w(), H = env.h(), uw = env.aspect === "ultrawide", por = env.aspect === "portrait";
      const form = easeOut(seg(p, ...P.form)), part = easeInOut(seg(p, ...P.part)), pass = seg(p, ...P.pass), open = easeIn(seg(p, ...P.open));
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
      if (immersive && env.plate) { ctx.save(); ctx.globalAlpha = 0.25 + 0.75 * form; if (uw) drawContain(ctx, env.plate, W, H, 1 + pass * 0.4); else drawCover(ctx, env.plate, W, H, env.variant.focal || { x: 0.5, y: 0.5 }, 1 + pass * 0.5); ctx.restore(); }
      const videoA = immersive && env.video ? seg(p, 0.12, 0.22) * (1 - seg(p, P.open[0] - 0.05, P.open[0] + 0.05)) : 0;
      mediaOpacity(env, videoA);
      if (videoA > 0) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0," + videoA + ")"; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      // manuscript light: a gold seam that blooms as the doors part
      const gap = (W / 2) * part;
      const seamW = Math.max(2 * env.dpr, gap * 2);
      const lg = ctx.createLinearGradient(W / 2 - seamW, 0, W / 2 + seamW, 0);
      lg.addColorStop(0, "rgba(255,200,120,0)"); lg.addColorStop(0.5, "rgba(255,226,170," + (0.55 * (1 - open)) + ")"); lg.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = lg; ctx.fillRect(W / 2 - seamW, 0, seamW * 2, H);
      constellation(W, H, form, pass, por ? { cy: H * 0.22, wx: 1.1, hy: 0.36 } : { cy: H * 0.24, wx: uw ? 1.0 : 0.95, hy: 0.42 });
      // doors (the colonnades) only in Expressive or at the start of Immersive; Immersive uses the painted portico instead
      const doorA = immersive ? 1 - seg(p, 0.02, 0.16) : 1;
      if (doorA > 0) { colonnade(W, H, gap, -1, doorA); colonnade(W, H, gap, 1, doorA); }
      scroll(W / 2 - gap, H, form, -1, 1 - open); scroll(W / 2 + gap, H, form, 1, 1 - open);
      // pass through: the seam becomes the doorway into the destination
      if (open > 0) { const ow = Math.max(gap, W * 0.02) + open * W; ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillRect(W / 2 - ow, 0, ow * 2, H); ctx.restore(); }
    },
    dispose() { ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
