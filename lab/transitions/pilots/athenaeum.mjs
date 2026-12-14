/* Athenaeum · "Portico and Constellation" — immersive destination piece (Grok, 14 Dec 2026, v2).
   Expressive keeps the proven 1.4 s portico (athenaeum-threshold.mjs). Immersive is a three-act journey:
   I   Threshold — a pearl portico; the colonnade parts around a seam of illuminated-manuscript gold. Your pointer (or the
       phone's tilt) is a carried lantern: the flutes of the columns catch it as you move.
   II  Passage — a barrel-vaulted gallery of shelving in one-point perspective; the lantern wakes gold-leaf marginal
       ornament (pure ornament, no letters, no invented history) on the shelves nearest it as you walk forward.
   III Interior preview — the domed reading room seen from beneath its oculus. A constellation of knowledge forms in the
       dome, and the stars nearest your lantern link to it. Athenaeum is V4.1's first interior pilot, but it is NOT built or
       approved yet: this is labelled on screen as a planned placeholder.
   Then the oculus opens onto the Athenaeum page, which is already there beneath. */
import * as threshold from "./athenaeum-threshold.mjs";
import { seg, easeInOut, easeOut, easeIn, rng, stage, drawCover, mediaOpacity, MIDNIGHT, input, caption, interiorLabel, glow, acts, lerp, clamp } from "./kit.mjs";

const GOLD = "236,200,130", PEARL = "233,236,243";
export function mount(env) {
  if (env.level !== "immersive") return threshold.mount(env);
  const ctx = stage(env), inp = input(env), rand = rng(4);
  const cap = caption(env, interiorLabel(((env.style || {}).params || {}).interior || "planned", "Reading room") + " · first interior pilot, awaiting approval");
  const A = { threshold: [0, 0.3], passage: [0.26, 0.6], interior: [0.56, 0.9], open: [0.86, 1] };
  const N = 72, stars = Array.from({ length: N }, () => { const a = rand() * Math.PI * 2, r = Math.sqrt(rand()); return { a, r, b: rand(), z: rand() }; });
  const links = [];
  for (let i = 0; i < N; i++) { const p = stars[i], d = stars.map((q, j) => [j, Math.hypot(Math.cos(p.a) * p.r - Math.cos(q.a) * q.r, Math.sin(p.a) * p.r - Math.sin(q.a) * q.r)]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]); for (const [j, dd] of d.slice(0, 2)) if (i < j && dd < 0.35) links.push([i, j, rand()]); }

  function portico(W, H, part, lamp, a) {
    const cols = env.aspect === "portrait" ? 4 : env.aspect === "ultrawide" ? 12 : 8, cw = W / cols, gap = part * W * 0.6;
    ctx.save(); ctx.globalAlpha = a;
    // pediment and entablature
    ctx.fillStyle = "#cfd2da"; ctx.fillRect(0, H * 0.06, W, H * 0.045);
    ctx.fillStyle = "#0b1222"; ctx.beginPath(); ctx.moveTo(W * 0.04, H * 0.06); ctx.lineTo(W / 2, -H * 0.06); ctx.lineTo(W * 0.96, H * 0.06); ctx.fill();
    ctx.strokeStyle = "rgba(" + PEARL + ",0.5)"; ctx.lineWidth = Math.max(1, H * 0.004); ctx.stroke();
    for (let i = 0; i < cols; i++) {
      const side = i < cols / 2 ? -1 : 1, x = i * cw + cw * 0.2 + side * gap, w = cw * 0.6;
      if (x + w < 0 || x > W) continue;
      const lit = Math.max(0, 1 - Math.abs((x + w / 2) / W * 2 - 1 - lamp) * 1.4);
      const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "#4b5160"); g.addColorStop(0.3 + 0.3 * (lamp + 1) / 2, "rgb(" + (205 + 40 * lit | 0) + "," + (204 + 30 * lit | 0) + "," + (200 + 10 * lit | 0) + ")"); g.addColorStop(1, "#3c414e");
      ctx.fillStyle = g; ctx.fillRect(x, H * 0.12, w, H * 0.8);
      ctx.strokeStyle = "rgba(30,34,46,0.4)"; ctx.lineWidth = Math.max(1, w * 0.02); ctx.beginPath(); for (let f = 1; f < 7; f++) { ctx.moveTo(x + w * f / 7, H * 0.14); ctx.lineTo(x + w * f / 7, H * 0.9); } ctx.stroke();
      ctx.fillStyle = "#dcd9d2"; ctx.fillRect(x - w * 0.12, H * 0.105, w * 1.24, H * 0.03); ctx.fillRect(x - w * 0.14, H * 0.9, w * 1.28, H * 0.04);
    }
    // the gold seam with climbing leaf scroll (ornament only, no letters)
    const sx = W / 2, top = H * (1 - Math.min(1, part * 2.2 + 0.2));
    glow(ctx, GOLD, sx, H * 0.5, H * 0.5 * (0.3 + part), 0.5);
    ctx.strokeStyle = "rgba(" + GOLD + ",0.95)"; ctx.lineWidth = Math.max(1.5, H * 0.004);
    for (const side of [-1, 1]) { ctx.beginPath(); for (let y = H; y > top; y -= 6) { const x = sx + side * (gap * 0.25 + (12 + Math.sin(y * 0.025) * 9) * env.dpr); y === H ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.restore();
  }

  function gallery(W, H, b, lamp, a) {
    // receding vaulted bays of shelving; camera walks forward (bays loop toward you)
    const vx = W / 2 + lamp.x * W * 0.02, vy = H * 0.5, u = Math.min(W, H);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "#070b16"; ctx.fillRect(0, 0, W, H);
    glow(ctx, GOLD, vx, vy, u * 0.25, 0.8);
    const lx = (lamp.x + 1) / 2 * W, ly = (lamp.y + 1) / 2 * H;
    for (let i = 9; i >= 0; i--) {
      const k = ((i / 10) + b * 1.8) % 1, s = 0.04 + Math.pow(k, 2.2) * 1.4, w = W * s * (W > H ? 0.9 : 1.6), h = H * s * 1.05;
      const x0 = vx - w / 2, y0 = vy - h / 2, fade = Math.min(1, k * 4) * (k > 0.92 ? (1 - k) / 0.08 : 1);
      // the bay arch
      ctx.strokeStyle = "rgba(" + PEARL + "," + 0.32 * fade + ")"; ctx.lineWidth = 1 + s * 6;
      ctx.beginPath(); ctx.moveTo(x0, y0 + h); ctx.lineTo(x0, y0 + h * 0.3); ctx.quadraticCurveTo(vx, y0 - h * 0.25, x0 + w, y0 + h * 0.3); ctx.lineTo(x0 + w, y0 + h); ctx.stroke();
      // shelves on both walls; gold-leaf ornament wakes near the lantern
      for (const side of [-1, 1]) for (let sh = 0; sh < 5; sh++) {
        const y = y0 + h * (0.38 + sh * 0.12), x = side < 0 ? x0 : x0 + w, len = w * 0.12;
        ctx.strokeStyle = "rgba(120,96,64," + 0.6 * fade + ")"; ctx.lineWidth = 1 + s * 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - side * len, y); ctx.stroke();
        const near = Math.max(0, 1 - Math.hypot(x - lx, y - ly) / (u * 0.3));
        if (near > 0.05) { glow(ctx, GOLD, x - side * len / 2, y - h * 0.03, len * 0.7, near * fade); ctx.strokeStyle = "rgba(" + GOLD + "," + near * fade + ")"; ctx.lineWidth = 1 + s * 2; ctx.beginPath(); ctx.arc(x - side * len * 0.5, y - h * 0.03, h * 0.02, 0, Math.PI * 1.6); ctx.stroke(); }
      }
    }
    ctx.restore();
  }

  function dome(W, H, c, lamp, o, a) {
    // the reading room's dome from below: coffered ribs, an oculus, and the constellation of knowledge
    const cx = W / 2, cy = H * 0.5, R = Math.hypot(W, H) * 0.55 * (1 + c * 0.15), oc = R * (0.16 + easeIn(o) * 2.4);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "#080d1a"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(" + PEARL + ",0.12)"; ctx.lineWidth = Math.max(1, R * 0.004);
    for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2 + c * 0.25; ctx.beginPath(); ctx.moveTo(cx + Math.cos(t) * oc, cy + Math.sin(t) * oc); ctx.lineTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R); ctx.stroke(); }
    for (let j = 1; j < 6; j++) { ctx.beginPath(); ctx.arc(cx, cy, lerp(oc, R, Math.pow(j / 6, 1.3)), 0, 7); ctx.stroke(); }
    // coffers catch warm light falling from the oculus
    for (let j = 1; j < 4; j++) for (let i = 0; i < 24; i += 2) { const t = (i + 0.5) / 24 * Math.PI * 2 + c * 0.25, r = lerp(oc, R, Math.pow((j + 0.5) / 6, 1.3)); glow(ctx, GOLD, cx + Math.cos(t) * r, cy + Math.sin(t) * r, R * 0.035 * (1 - j * 0.12), 0.16 + 0.1 * Math.cos(t + 1)); }
    glow(ctx, "255,236,200", cx, cy, oc * 2.2, 0.5);
    const lx = cx + lamp.x * W * 0.5, ly = cy + lamp.y * H * 0.5, form = easeOut(seg(c, 0.05, 0.75));
    const P = (s) => [cx + Math.cos(s.a + c * 0.3) * (oc + s.r * (R * 0.8 - oc)), cy + Math.sin(s.a + c * 0.3) * (oc + s.r * (R * 0.8 - oc))];
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(" + GOLD + ",0.42)"; ctx.lineWidth = Math.max(1, env.dpr); ctx.beginPath();
    for (const [i, j, r] of links) { const k = seg(form, r * 0.6, r * 0.6 + 0.4); if (k <= 0) continue; const [x1, y1] = P(stars[i]), [x2, y2] = P(stars[j]); ctx.moveTo(x1, y1); ctx.lineTo(lerp(x1, x2, k), lerp(y1, y2, k)); } ctx.stroke();
    // your lantern: the three nearest stars reach for it
    const near = []; for (let i = 0; i < N; i++) { const [x, y] = P(stars[i]), d = Math.hypot(x - lx, y - ly); if (near.length < 3 || d < near[2][1]) { near.push([i, d, x, y]); near.sort((m, n) => m[1] - n[1]); if (near.length > 3) near.pop(); } } // top-3 without sorting all 72
    ctx.strokeStyle = "rgba(" + PEARL + "," + 0.5 * form + ")"; ctx.beginPath(); for (const [, , x, y] of near) { ctx.moveTo(x, y); ctx.lineTo(lx, ly); } ctx.stroke();
    const sr = Math.min(W, H) * 0.012; for (const s of stars) { const [x, y] = P(s), k = 0.3 + 0.7 * seg(form, s.b * 0.5, s.b * 0.5 + 0.3); glow(ctx, GOLD, x, y, sr * (1.5 + 2.5 * s.z), k); glow(ctx, "255,248,230", x, y, sr * 0.5, k); }
    glow(ctx, PEARL, lx, ly, Math.min(W, H) * 0.05, 0.5 * form);
    ctx.globalCompositeOperation = "source-over";
    // the oculus: a pearl ring that will open onto the destination
    ctx.strokeStyle = "rgba(" + PEARL + ",0.85)"; ctx.lineWidth = Math.max(2, R * 0.01); ctx.beginPath(); ctx.arc(cx, cy, oc, 0, 7); ctx.stroke();
    ctx.restore();
    return { cx, cy, oc };
  }

  return {
    frame(p, tms) {
      const W = env.w(), H = env.h(), s = inp.update(tms || performance.now()), { a, b, c, o } = acts(p, A);
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
      if (env.plate && a < 1) { ctx.save(); ctx.globalAlpha = 0.35 * (1 - seg(p, 0.2, 0.3)); drawCover(ctx, env.plate, W, H, env.variant.focal || { x: 0.5, y: 0.5 }, 1.04 + 0.06 * a); ctx.restore(); }
      if (b < 1) portico(W, H, easeInOut(seg(a, 0.35, 1)), s.x, 1 - seg(b, 0.05, 0.3));
      // the recovered portico clip, when it plays, carries the first half of the walk
      const videoA = env.video ? seg(b, 0.05, 0.15) * (1 - seg(b, 0.5, 0.62)) : 0;
      if (b > 0 && c < 1) gallery(W, H, b, s, seg(b, 0, 0.3) * (1 - seg(c, 0, 0.3)));
      mediaOpacity(env, videoA);
      if (videoA > 0) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = videoA; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      if (c > 0) { const d = dome(W, H, easeInOut(c), s, o, seg(c, 0, 0.3)); if (o > 0) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(d.cx, d.cy, d.oc * 0.97, 0, 7); ctx.fill(); ctx.restore(); } }
      cap.show(c > 0.15 && o < 0.5 ? 1 : 0);
    },
    onPlate() {}, onVideo() {},
    dispose() { inp.dispose(); ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
