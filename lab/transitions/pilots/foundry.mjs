/* Foundry · "Molten Mechanism" — immersive destination piece (Grok, 14 Dec 2026, v2).
   Expressive keeps the proven 1.5 s molten seam (foundry-threshold.mjs, WebGL with 2D fallback). Immersive, three acts:
   I   Threshold — a blueprint: the lofting lines of a hull's body plan draw themselves in pearl, then stand up off the
       sheet into ribs (the diagram trying to become a structure). The station nearest your pointer runs molten.
   II  Passage — a corridor of moving architecture: walls of interlocking gears and a molten channel running ahead.
       Move your pointer (or tilt the phone) and the gear train turns with you; quick movement throws sparse sparks.
   III Interior preview — the slipway workshop emerging from shadow: a half-built hull rising on its keel under a gantry.
       PLANNED placeholder, labelled on screen; the recovered workshop clip plays here when it loads.
   Then the molten seam splits the screen open onto the Foundry, already loaded beneath. Quarter identity: Carbon/Neon. */
import * as threshold from "./foundry-threshold.mjs";
import { seg, easeInOut, easeOut, easeIn, rng, stage, mediaOpacity, MIDNIGHT, input, caption, interiorLabel, glow, acts, lerp, clamp } from "./kit.mjs";

const MOLTEN = "255,150,60", HOT = "255,206,140", PEARL = "233,236,243";
function gearPath(teeth) { const p = new Path2D(), n = teeth * 2; for (let i = 0; i <= n; i++) { const t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2, r = i % 2 ? 0.84 : 1; p.lineTo(Math.cos(t0) * r, Math.sin(t0) * r); p.lineTo(Math.cos(t1 - 0.02) * r, Math.sin(t1 - 0.02) * r); } p.closePath(); p.moveTo(0.28, 0); p.arc(0, 0, 0.28, 0, Math.PI * 2, true); return p; }
export function mount(env) {
  if (env.level !== "immersive") return threshold.mount(env);
  const ctx = stage(env), inp = input(env), rand = rng(77);
  const cap = caption(env, interiorLabel(((env.style || {}).params || {}).interior || "planned", "Slipway workshop"));
  const A = { threshold: [0, 0.3], passage: [0.26, 0.6], interior: [0.56, 0.9], open: [0.86, 1] };
  const G = [gearPath(12), gearPath(18), gearPath(9)];
  const sparks = Array.from({ length: 48 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0 }));
  let gearAng = 0, lastT = 0, sparkAcc = 0;
  const stations = 11;
  const station = (k, sgn) => { // body-plan curve for station k (0..1): a round-bilged section, wider amidships
    const beam = Math.sin(Math.PI * (0.08 + k * 0.84)), pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, x = sgn * beam * Math.sin(t * Math.PI / 2) * (0.85 + 0.15 * t), y = t * (0.55 + 0.25 * beam); pts.push([x, -y]); } // keel (t=0) to sheer (t=1)
    return pts;
  };
  const curves = Array.from({ length: stations }, (_, i) => [station(i / (stations - 1), -1), station(i / (stations - 1), 1)]);

  function blueprint(W, H, a, stand, aimX, aimY) {
    const u = Math.min(W, H), cx = W / 2, cy = H * 0.66, S = u * (W > H ? 0.46 : 0.4);
    ctx.save(); ctx.globalAlpha = 1;
    ctx.fillStyle = "#08122a"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(" + PEARL + ",0.06)"; ctx.lineWidth = 1; ctx.beginPath();
    const step = u * 0.05; for (let x = (cx % step); x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = (cy % step); y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
    // waterline and centreline
    ctx.strokeStyle = "rgba(" + PEARL + ",0.25)"; ctx.setLineDash([u * 0.01, u * 0.008]); ctx.beginPath(); ctx.moveTo(cx - S * 1.4, cy - S * 0.45); ctx.lineTo(cx + S * 1.4, cy - S * 0.45); ctx.moveTo(cx, cy - S * 1.15); ctx.lineTo(cx, cy + S * 0.1); ctx.stroke(); ctx.setLineDash([]);
    const ax = cx + aimX * W * 0.5, ay = cy + aimY * H * 0.5;
    for (let i = 0; i < stations; i++) {
      const k = seg(a, i / stations * 0.6, i / stations * 0.6 + 0.4); if (k <= 0) continue;
      const depth = (i - stations / 2) / stations, rise = easeInOut(stand), ox = depth * S * 1.5 * rise, oy = -depth * S * 0.5 * rise, sc = 1 - depth * 0.35 * rise;
      for (const pts of curves[i]) {
        const n = Math.max(2, Math.round(pts.length * k));
        const near = Math.max(0, 1 - Math.hypot(cx + ox + pts[n - 1][0] * S * sc - ax, cy + oy + pts[n - 1][1] * S * sc - ay) / (u * 0.25));
        ctx.strokeStyle = near > 0.2 ? "rgba(" + MOLTEN + "," + (0.4 + 0.6 * near) + ")" : "rgba(" + PEARL + "," + (0.35 + 0.4 * rise) + ")";
        ctx.lineWidth = Math.max(1, u * (0.0025 + 0.004 * rise + 0.004 * near));
        ctx.beginPath(); for (let j = 0; j < n; j++) { const [x, y] = pts[j]; const X = cx + ox + x * S * sc, Y = cy + oy + y * S * sc; j ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke();
        if (near > 0.4) glow(ctx, MOLTEN, cx + ox, cy + oy - S * sc * 0.5, u * 0.06, near * 0.5);
      }
    }
    // the keel stands up as a line through the ribs
    if (stand > 0) { ctx.strokeStyle = "rgba(" + HOT + "," + 0.8 * stand + ")"; ctx.lineWidth = u * 0.006; ctx.beginPath(); ctx.moveTo(cx - 0.5 * S * 1.5, cy + 0.5 * S * 0.5); ctx.lineTo(cx + 0.5 * S * 1.5, cy - 0.5 * S * 0.5); ctx.stroke(); }
    ctx.restore();
  }

  function corridor(W, H, b, s, a, dt) {
    const u = Math.min(W, H), vx = W / 2, vy = H * 0.48;
    gearAng += (0.6 + Math.min(4, s.speed * 1.6)) * dt * 0.0016;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "#0a0b12"; ctx.fillRect(0, 0, W, H);
    // the molten channel: a ribbon to the vanishing point, flowing toward you
    const ch = ctx.createLinearGradient(0, vy, 0, H); ch.addColorStop(0, "rgba(" + MOLTEN + ",0.15)"); ch.addColorStop(1, "rgba(" + MOLTEN + ",0.9)");
    ctx.fillStyle = ch; ctx.beginPath(); ctx.moveTo(vx - u * 0.004, vy); ctx.lineTo(vx + u * 0.004, vy); ctx.lineTo(vx + W * 0.09, H); ctx.lineTo(vx - W * 0.09, H); ctx.fill();
    for (let i = 0; i < 7; i++) { const k = ((i / 7) + b * 2) % 1, y = lerp(vy, H, k * k), w = lerp(u * 0.004, W * 0.09, k * k); ctx.fillStyle = "rgba(" + HOT + "," + 0.5 * k + ")"; ctx.fillRect(vx - w * 0.7, y, w * 1.4, Math.max(1, k * u * 0.006)); }
    glow(ctx, MOLTEN, vx, vy, u * 0.3, 0.6);
    // gear walls: three depths of interlocking wheels on each side, meshing (adjacent wheels turn opposite ways)
    for (let d = 2; d >= 0; d--) {
      const sc = [0.42, 0.7, 1][d], off = (1 - sc) * 0.5, lit = [0.35, 0.6, 1][d];
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
        const gi = (i + d) % 3, r = u * [0.16, 0.22, 0.12][gi] * sc, x = side < 0 ? W * off * 0.6 + r * (0.9 + (i % 2) * 0.9) : W - W * off * 0.6 - r * (0.9 + (i % 2) * 0.9), y = H * (0.12 + i * 0.27) * sc + H * off * 0.4;
        const dir = (i + d) % 2 ? 1 : -1, teeth = [12, 18, 9][gi];
        ctx.save(); ctx.translate(x, y); ctx.rotate(dir * gearAng * 12 / teeth + side + i); ctx.scale(r, r);
        ctx.fillStyle = "rgb(" + (24 + 30 * lit | 0) + "," + (20 + 20 * lit | 0) + "," + (18 + 12 * lit | 0) + ")"; ctx.fill(G[gi], "evenodd");
        ctx.lineWidth = 2 / r; ctx.strokeStyle = "rgba(" + MOLTEN + "," + 0.45 * lit + ")"; ctx.stroke(G[gi]); ctx.restore();
      }
    }
    // sparks thrown by quick movement (sparse; flash-safe: no full-screen flashes)
    sparkAcc += s.speed * dt * 0.02 + dt * 0.004;
    while (sparkAcc > 1) { sparkAcc -= 1; const sp = sparks.find((q) => q.life <= 0); if (!sp) break; sp.x = vx + (rand() - 0.5) * W * 0.1; sp.y = lerp(vy, H, 0.6 + rand() * 0.4); sp.vx = (rand() - 0.5) * u * 0.0012; sp.vy = -u * (0.0008 + rand() * 0.0016); sp.life = 1; }
    for (const sp of sparks) { if (sp.life <= 0) continue; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += u * 0.0000035 * dt; sp.life -= dt * 0.0012; ctx.fillStyle = "rgba(" + HOT + "," + Math.max(0, sp.life) + ")"; ctx.fillRect(sp.x, sp.y, 2 * env.dpr, 2 * env.dpr); }
    ctx.restore();
  }

  function slipway(W, H, c, s, a) {
    const u = Math.min(W, H), vx = W / 2 + s.x * W * 0.03, vy = H * 0.42;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "#07080e"; ctx.fillRect(0, 0, W, H);
    glow(ctx, MOLTEN, vx, H * 0.95, u * 0.9, 0.35 + 0.25 * c);
    // slipway rails converging
    ctx.strokeStyle = "rgba(" + PEARL + ",0.12)"; ctx.lineWidth = 1; ctx.beginPath(); for (const k of [-1, -0.4, 0.4, 1]) { ctx.moveTo(vx + k * u * 0.05, vy + u * 0.1); ctx.lineTo(vx + k * W * 0.6, H); } ctx.stroke();
    // ribs rise one by one along the keel (half-built hull, receding)
    const n = 12;
    for (let i = n - 1; i >= 0; i--) {
      const d = i / n, k = easeOut(seg(c, d * 0.6, d * 0.6 + 0.35)); if (k <= 0) continue;
      const sc = 1 / (1 + d * 2.4), x = vx, y = lerp(H * 0.98, vy + u * 0.1, 1 - sc), w = u * 0.55 * sc, h = u * 0.5 * sc * k;
      ctx.strokeStyle = "rgba(" + (150 + 60 * (1 - d) | 0) + "," + (110 + 40 * (1 - d) | 0) + ",80," + (0.5 + 0.5 * (1 - d)) + ")"; ctx.lineWidth = Math.max(1.5, u * 0.012 * sc);
      ctx.beginPath(); ctx.moveTo(x - w / 2, y - h); ctx.quadraticCurveTo(x - w / 2, y, x, y); ctx.quadraticCurveTo(x + w / 2, y, x + w / 2, y - h); ctx.stroke();
    }
    // gantry beam and a hanging hook overhead
    ctx.fillStyle = "#151824"; ctx.fillRect(0, H * 0.08, W, u * 0.03); ctx.fillRect(W * 0.08, H * 0.08, u * 0.025, H); ctx.fillRect(W * 0.92 - u * 0.025, H * 0.08, u * 0.025, H);
    const hx = vx + Math.sin(c * 4) * u * 0.02; ctx.strokeStyle = "rgba(" + PEARL + ",0.3)"; ctx.beginPath(); ctx.moveTo(hx, H * 0.08 + u * 0.03); ctx.lineTo(hx, H * 0.3); ctx.stroke(); ctx.beginPath(); ctx.arc(hx, H * 0.3 + u * 0.02, u * 0.02, -Math.PI / 2, Math.PI); ctx.stroke();
    ctx.restore();
  }

  return {
    frame(p, tms) {
      const t = tms || performance.now(), dt = clamp(t - lastT, 0, 50); lastT = t;
      const W = env.w(), H = env.h(), s = inp.update(t), { a, b, c, o } = acts(p, A);
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
      if (b < 1) blueprint(W, H, a, seg(a, 0.55, 1) * 1, s.x, s.y);
      if (b > 0 && c < 1) corridor(W, H, b, s, seg(b, 0, 0.25) * (1 - seg(c, 0, 0.3)), dt);
      if (c > 0) slipway(W, H, easeInOut(c), s, seg(c, 0, 0.3));
      const videoA = env.video ? seg(c, 0.08, 0.18) * (1 - seg(c, 0.62, 0.78)) : 0;
      mediaOpacity(env, videoA);
      if (videoA > 0) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = videoA; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      if (o > 0) { // the molten seam splits the screen open
        const h = H * easeIn(o) * 1.05 + 2, y = H / 2 - h / 2;
        ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillRect(0, y, W, h); ctx.restore();
        ctx.fillStyle = "rgba(" + HOT + "," + (1 - o) + ")"; ctx.fillRect(0, y - 2 * env.dpr, W, 3 * env.dpr); ctx.fillRect(0, y + h - env.dpr, W, 3 * env.dpr);
      } else if (c > 0.8) { const k = seg(c, 0.8, 1); ctx.fillStyle = "rgba(" + HOT + "," + k + ")"; ctx.fillRect(0, H / 2 - env.dpr, W * k, 2 * env.dpr); }
      cap.show(c > 0.15 && o < 0.5 ? 1 : 0);
    },
    onPlate() {}, onVideo() {},
    dispose() { inp.dispose(); ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
