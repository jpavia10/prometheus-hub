/* Mythos · "Ink and Page" — immersive destination piece (Grok, 14 Dec 2026, v2).
   Expressive keeps the 1.3 s ink-and-page threshold (mythos-threshold.mjs). Immersive, three acts:
   I   Threshold — fiction begins as ink: drops bloom on a midnight page and an invented coastline draws itself (seeded
       noise, not a real place, not any Mythos world's data). Your pointer leaves its own trail of ink.
   II  Passage — the page becomes a star cloth; a loom shuttle crosses it and each pass stitches a star of an invented
       constellation (V4.1 Theatre signature: star cloths and a loom shuttle). The shuttle follows your pointer's height:
       you tug the thread.
   III Arrival — the candlelit map room light of Claude Duet's Living Table (its own palette: amber, parchment, lavender and
       cyan mist), with the coastline from act I now lying on a round table between candles. This is a THRESHOLD into Mythos's
       existing entry; it does not redesign or replace Mythos. The Mythos interior is a planned placeholder, labelled on screen.
   Then the page turns onto Mythos itself (Duet's), already loaded beneath. */
import * as threshold from "./mythos-threshold.mjs";
import { seg, easeInOut, easeOut, easeIn, rng, stage, drawCover, input, caption, interiorLabel, glow, acts, lerp, clamp } from "./kit.mjs";

const AMBER = "240,201,138", PARCH = "239,230,212", LAV = "201,184,234", CYAN = "159,212,230", PEARL = "233,236,243";
export function mount(env) {
  if (env.level !== "immersive") return threshold.mount(env);
  const ctx = stage(env), inp = input(env), rand = rng(31);
  const cap = caption(env, interiorLabel(((env.style || {}).params || {}).interior || "planned", "Mythos") + " · next: Mythos's own entry");
  const A = { threshold: [0, 0.32], passage: [0.28, 0.62], interior: [0.58, 0.88], open: [0.84, 1] };
  const drops = Array.from({ length: 9 }, () => ({ x: 0.2 + rand() * 0.6, y: 0.25 + rand() * 0.5, r: 0.04 + rand() * 0.08, t: rand() * 0.5 }));
  const trail = []; let lastDrop = 0, lastT = 0;
  const N = 150, coast = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; let r = 1; for (let k = 2; k < 9; k++) r += Math.sin(a * k + k * 1.7) * (0.18 / k) * (0.6 + 0.8 * ((k * 37) % 5) / 5); return [Math.cos(a) * r, Math.sin(a) * r * 0.72]; });
  const stitched = Array.from({ length: 9 }, () => ({ x: 0.15 + rand() * 0.7, y: 0, row: rand() }));
  const cloth = Array.from({ length: 120 }, () => ({ x: rand(), y: rand(), z: rand() }));
  const drawCoast = (cx, cy, S, k, col, sy = 1) => { const n = Math.floor(N * k); if (n < 2) return; ctx.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = coast[i]; i ? ctx.lineTo(cx + x * S, cy + y * S * sy) : ctx.moveTo(cx + x * S, cy + y * S * sy); } if (k >= 1) ctx.closePath(); ctx.strokeStyle = col; ctx.stroke(); };

  function page(W, H, a, s, t) {
    const m = Math.min(W, H);
    ctx.fillStyle = "#0a1020"; ctx.fillRect(0, 0, W, H);
    for (const d of drops) { const k = easeOut(seg(a, d.t, d.t + 0.5)); if (k > 0) glow(ctx, "90,110,170", d.x * W, d.y * H, d.r * m * 2.4 * k, 0.6); }
    // your ink trail: a small bloom every ~90 ms while you move
    if (s.active && t - lastDrop > 90 && s.speed > 0.05) { lastDrop = t; trail.push({ x: (s.x + 1) / 2, y: (s.y + 1) / 2, t }); if (trail.length > 40) trail.shift(); }
    for (const d of trail) { const k = clamp((t - d.t) / 700); glow(ctx, "120,140,200", d.x * W, d.y * H, m * (0.01 + 0.05 * easeOut(k)), 0.55 * (1 - k * 0.5)); }
    const S = m * (env.aspect === "ultrawide" ? 0.34 : 0.3), cst = easeOut(seg(a, 0.25, 0.9));
    ctx.lineWidth = Math.max(1.2, 1.6 * env.dpr); drawCoast(W / 2, H / 2, S, cst, "rgba(" + PEARL + ",0.85)");
    if (cst >= 1) { ctx.fillStyle = "rgba(217,184,120,0.08)"; ctx.fill(); }
  }
  function starCloth(W, H, b, s, a, t) {
    const m = Math.min(W, H);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "#0b0f24"; ctx.fillRect(0, 0, W, H);
    // the weave: fine warp and weft threads
    ctx.strokeStyle = "rgba(" + LAV + ",0.06)"; ctx.lineWidth = 1; ctx.beginPath(); const st = m * 0.018;
    for (let x = 0; x < W; x += st) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 0; y < H; y += st) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
    for (const c of cloth) glow(ctx, PEARL, c.x * W, c.y * H, m * (0.004 + 0.01 * c.z), 0.3 + 0.4 * c.z);
    glow(ctx, LAV, W * 0.3, H * 0.4, m * 0.6, 0.12); glow(ctx, CYAN, W * 0.7, H * 0.6, m * 0.5, 0.1);
    // the shuttle: crosses back and forth; its row follows your pointer (tug the thread)
    const passes = 4.5, q = b * passes, dir = Math.floor(q) % 2 ? -1 : 1, f = q % 1, sx = dir > 0 ? lerp(-0.05, 1.05, f) * W : lerp(1.05, -0.05, f) * W, sy = H * (0.5 + s.y * 0.32);
    ctx.strokeStyle = "rgba(" + AMBER + ",0.6)"; ctx.lineWidth = Math.max(1, env.dpr * 1.2); ctx.beginPath(); ctx.moveTo(dir > 0 ? 0 : W, sy); ctx.lineTo(sx, sy); ctx.stroke();
    ctx.save(); ctx.translate(sx, sy); ctx.scale(dir, 1); ctx.fillStyle = "#c9b28a"; ctx.beginPath(); ctx.moveTo(m * 0.06, 0); ctx.quadraticCurveTo(0, -m * 0.018, -m * 0.06, 0); ctx.quadraticCurveTo(0, m * 0.018, m * 0.06, 0); ctx.fill(); ctx.restore();
    // each completed pass stitches the next star, at the height the thread was tugged to
    const done = Math.min(stitched.length, Math.floor(q * 2));
    for (let i = 0; i < done; i++) if (!stitched[i].y) stitched[i].y = 0.5 + s.y * 0.32 + (stitched[i].row - 0.5) * 0.25;
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(" + AMBER + ",0.5)"; ctx.setLineDash([m * 0.008, m * 0.006]); ctx.beginPath();
    for (let i = 0; i < done; i++) { const p = stitched[i], x = p.x * W, y = p.y * H; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < done; i++) { glow(ctx, AMBER, stitched[i].x * W, stitched[i].y * H, m * 0.05, 0.9); glow(ctx, "255,244,220", stitched[i].x * W, stitched[i].y * H, m * 0.012, 1); }
    ctx.restore();
  }
  function mapRoom(W, H, c, s, a, t) {
    const m = Math.min(W, H), cx = W / 2, cy = H * 0.58, rx = Math.min(W * 0.42, m * (W > H ? 0.75 : 0.46)), ry = rx * 0.42;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "#05070e"; ctx.fillRect(0, 0, W, H);
    glow(ctx, LAV, W * 0.2, H * 0.3, m * 0.5, 0.18); glow(ctx, CYAN, W * 0.8, H * 0.6, m * 0.45, 0.14);
    // the round table and the map that act I drew, now lying on it in parchment ink
    ctx.fillStyle = "#1a1410"; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.12, rx * 1.04, ry * 1.06, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a2018"; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(" + PARCH + ",0.12)"; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.62, ry * 0.62, 0, 0, 7); ctx.fill();
    ctx.lineWidth = Math.max(1, env.dpr * 1.2); drawCoast(cx, cy, rx * 0.4, 1, "rgba(" + PARCH + ",0.7)", 0.42);
    // candles around the rim; your pointer carries one more light across the table
    const lx = cx + s.x * rx, ly = cy + s.y * ry;
    for (let i = 0; i < 5; i++) { const ang = Math.PI * (0.15 + i * 0.175) + Math.PI, x = cx + Math.cos(ang) * rx * 0.92, y = cy + Math.sin(ang) * ry * 0.92, fl = 0.85 + 0.15 * Math.sin(t / 210 + i * 2.1); ctx.fillStyle = "#e9dcc4"; ctx.fillRect(x - m * 0.006, y - m * 0.04, m * 0.012, m * 0.04); glow(ctx, AMBER, x, y - m * 0.05, m * 0.12 * fl, 0.8); glow(ctx, "255,240,210", x, y - m * 0.048, m * 0.012, 1); }
    glow(ctx, AMBER, lx, ly, m * 0.2, 0.35);
    ctx.restore();
  }
  return {
    frame(p, tms) {
      const t = tms || performance.now(); lastT = t;
      const W = env.w(), H = env.h(), m = Math.min(W, H), s = inp.update(t), { a, b, c, o } = acts(p, A);
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#05070e"; ctx.fillRect(0, 0, W, H); // opaque base: crossfades never let the page show through early
      if (b < 1) page(W, H, a, s, t);
      if (env.plate && a < 1) { ctx.save(); ctx.globalAlpha = 0.12 * (1 - b); drawCover(ctx, env.plate, W, H, { x: 0.5, y: 0.5 }, 1.04); ctx.restore(); }
      if (b > 0 && c < 1) starCloth(W, H, b, s, seg(b, 0, 0.25) * (1 - seg(c, 0, 0.3)), t);
      if (c > 0) mapRoom(W, H, easeInOut(c), s, seg(c, 0, 0.3), t);
      if (o > 0) { // the page turns: a curling diagonal edge sweeps from the right onto Mythos's own entry
        const ex = W * (1.15 - easeIn(o) * 1.7);
        ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.moveTo(ex, 0); ctx.lineTo(W + 10, 0); ctx.lineTo(W + 10, H); ctx.lineTo(ex - H * 0.35, H); ctx.closePath(); ctx.fill(); ctx.restore();
        const g = ctx.createLinearGradient(ex - H * 0.18, 0, ex - H * 0.18 - m * 0.12, 0); g.addColorStop(0, "rgba(" + PARCH + ",0.5)"); g.addColorStop(1, "rgba(" + PARCH + ",0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ex, 0); ctx.lineTo(ex - H * 0.35, H); ctx.lineTo(ex - H * 0.35 - m * 0.12, H); ctx.lineTo(ex - m * 0.12, 0); ctx.fill();
      }
      cap.show(c > 0.15 && o < 0.4 ? 1 : 0);
    },
    onPlate() {},
    dispose() { inp.dispose(); ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
