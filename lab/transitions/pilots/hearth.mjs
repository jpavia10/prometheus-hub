/* Hearth · "The Lit Window" — immersive destination piece (Grok, 14 Dec 2026, v2).
   Expressive keeps the 1.3 s lit-window threshold (hearth-threshold.mjs). Immersive, three acts:
   I   Threshold — a house at night answers you: windows light one by one, and the window nearest your pointer (or the way
       you tilt the phone) lights first, showing only a GENERIC silhouette (a table, a chair, a stair). No occupancy, no
       real rooms, no home data.
   II  Passage — the front door swings in and you walk a warm hallway of sconces and a runner toward a glow.
   III Interior preview — the hearth itself: a stone fireplace, a low fire (slow flicker, flash-safe) and rising embers that
       drift the way you move. PLANNED placeholder, labelled on screen.
   Then the fire's glow widens and opens onto the Hearth app (already there beneath). The Hearth app and its 3D house are untouched. */
import * as threshold from "./hearth-threshold.mjs";
import { seg, easeInOut, easeOut, easeIn, rng, stage, drawCover, MIDNIGHT, input, caption, interiorLabel, glow, acts, lerp, clamp } from "./kit.mjs";

const WARM = "255,190,110", FIRE = "255,150,70", PEARL = "233,236,243";
export function mount(env) {
  if (env.level !== "immersive") return threshold.mount(env);
  const ctx = stage(env), inp = input(env), rand = rng(13);
  const cap = caption(env, interiorLabel(((env.style || {}).params || {}).interior || "planned", "Hearth room"));
  const A = { threshold: [0, 0.32], passage: [0.28, 0.6], interior: [0.56, 0.9], open: [0.86, 1] };
  const order = Array.from({ length: 10 }, (_, i) => i).sort(() => rand() - 0.5);
  const lit = new Float32Array(10), sil = Array.from({ length: 10 }, (_, i) => i % 3);
  const embers = Array.from({ length: 60 }, () => ({ x: rand(), y: rand(), v: 0.5 + rand(), s: rand() }));
  let lastT = 0;

  function silhouette(kind, x, y, w, h) {
    ctx.fillStyle = "rgba(60,36,18,0.75)";
    if (kind === 0) { ctx.fillRect(x + w * 0.15, y + h * 0.62, w * 0.7, h * 0.06); ctx.fillRect(x + w * 0.2, y + h * 0.68, w * 0.05, h * 0.3); ctx.fillRect(x + w * 0.75, y + h * 0.68, w * 0.05, h * 0.3); }
    else if (kind === 1) { ctx.fillRect(x + w * 0.35, y + h * 0.35, w * 0.06, h * 0.6); ctx.fillRect(x + w * 0.35, y + h * 0.62, w * 0.35, h * 0.06); ctx.fillRect(x + w * 0.64, y + h * 0.62, w * 0.06, h * 0.33); }
    else { for (let i = 0; i < 5; i++) ctx.fillRect(x + w * (0.15 + i * 0.14), y + h * (0.85 - i * 0.14), w * 0.16, h * (0.15 + i * 0.14)); }
  }
  function house(W, H, a, aim, dt) {
    const por = env.aspect === "portrait", uw = env.aspect === "ultrawide";
    const hw = Math.min(W * (por ? 0.9 : uw ? 0.5 : 0.62), H * (por ? 0.95 : 1.5)), hh = hw * (por ? 0.85 : 0.55), x0 = (W - hw) / 2, y0 = H * 0.64 - hh / 2;
    ctx.fillStyle = "#0d1426"; ctx.beginPath(); ctx.moveTo(x0, y0 + hh * 0.35); ctx.lineTo(W / 2, y0 - hh * 0.25); ctx.lineTo(x0 + hw, y0 + hh * 0.35); ctx.lineTo(x0 + hw, y0 + hh); ctx.lineTo(x0, y0 + hh); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(" + PEARL + ",0.16)"; ctx.lineWidth = Math.max(1, env.dpr); ctx.stroke();
    ctx.fillStyle = "#0b1120"; ctx.fillRect(x0 + hw * 0.72, y0 - hh * 0.1, hw * 0.06, hh * 0.3);
    const ax = (aim.x + 1) / 2 * W, ay = (aim.y + 1) / 2 * H, ww = hw * 0.1, wh = hh * 0.18;
    let n = 0, best = -1, bd = 1e9; const rects = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { if (r === 1 && (c === 2 || c === 3)) continue; const wx = x0 + hw * (0.08 + c * 0.148), wy = y0 + hh * (0.4 + r * 0.3); rects.push([wx, wy]); const d = Math.hypot(wx + ww / 2 - ax, wy + wh / 2 - ay); if (d < bd) { bd = d; best = n; } n++; }
    rects.forEach(([wx, wy], i) => {
      const k = order.indexOf(i) / 10, want = Math.max(seg(a, k * 0.7, k * 0.7 + 0.15), i === best && bd < hw * 0.4 ? 1 : 0);
      lit[i] += (want - lit[i]) * Math.min(1, dt * 0.008); const on = lit[i];
      ctx.fillStyle = "rgb(" + (20 + 235 * on | 0) + "," + (26 + 170 * on | 0) + "," + (40 + 70 * on | 0) + ")"; ctx.fillRect(wx, wy, ww, wh);
      if (on > 0.3) silhouette(sil[i], wx, wy, ww, wh);
      glow(ctx, WARM, wx + ww / 2, wy + wh / 2, ww * 2, 0.5 * on);
      ctx.strokeStyle = "rgba(10,14,26,0.9)"; ctx.lineWidth = Math.max(1, ww * 0.06); ctx.strokeRect(wx, wy, ww, wh);
    });
    return { dx: W / 2 - hw * 0.08, dy: y0 + hh - hh * 0.36, dw: hw * 0.16, dh: hh * 0.36 };
  }
  function hallway(W, H, b, s, a) {
    const u = Math.min(W, H), vx = W / 2 + s.x * W * 0.015, vy = H * 0.5;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "#1a1410"; ctx.fillRect(0, 0, W, H);
    const ew = u * 0.16, eh = u * 0.26;
    ctx.fillStyle = "#2a1e14"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(vx - ew, vy - eh); ctx.lineTo(vx - ew, vy + eh); ctx.lineTo(0, H); ctx.fill(); ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(vx + ew, vy - eh); ctx.lineTo(vx + ew, vy + eh); ctx.lineTo(W, H); ctx.fill();
    ctx.fillStyle = "#120d09"; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(vx - ew, vy + eh); ctx.lineTo(vx + ew, vy + eh); ctx.lineTo(W, H); ctx.fill();
    ctx.fillStyle = "rgba(110,40,30,0.6)"; ctx.beginPath(); ctx.moveTo(W * 0.32, H); ctx.lineTo(vx - ew * 0.4, vy + eh); ctx.lineTo(vx + ew * 0.4, vy + eh); ctx.lineTo(W * 0.68, H); ctx.fill();
    ctx.fillStyle = "rgba(" + WARM + ",0.9)"; ctx.fillRect(vx - ew, vy - eh, ew * 2, eh * 2); glow(ctx, WARM, vx, vy, u * 0.4 * (1 + b), 0.8);
    for (let i = 0; i < 5; i++) { const k = ((i / 5) + b * 1.2) % 1, d = Math.pow(k, 2); for (const side of [-1, 1]) { const x = lerp(vx + side * ew, side < 0 ? 0 : W, d), y = lerp(vy - eh * 0.3, H * 0.28, d); glow(ctx, WARM, x, y, u * (0.02 + 0.12 * d), Math.min(1, k * 3)); ctx.strokeStyle = "rgba(255,210,150," + 0.4 * k + ")"; ctx.lineWidth = 1 + 4 * d; ctx.strokeRect(x - u * 0.05 * d * side - (side < 0 ? 0 : u * 0.1 * d), y + u * 0.06 * d, u * 0.1 * d, u * 0.14 * d); } }
    ctx.restore();
  }
  function hearthRoom(W, H, c, s, a, dt, t) {
    const u = Math.min(W, H), fx = W / 2, fy = H * 0.66, fw = u * (W > H ? 0.5 : 0.62), fh = fw * 0.7;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "#140e0a"; ctx.fillRect(0, 0, W, H);
    glow(ctx, FIRE, fx, fy, u * (0.9 + 0.05 * Math.sin(t / 380)), 0.45);
    // stone surround and mantel
    ctx.fillStyle = "#2b231c"; ctx.fillRect(fx - fw / 2 - fw * 0.12, fy - fh - fw * 0.06, fw * 1.24, fh + fw * 0.06 + u * 0.06);
    ctx.fillStyle = "#3a2f25"; ctx.fillRect(fx - fw / 2 - fw * 0.18, fy - fh - fw * 0.1, fw * 1.36, fw * 0.06);
    ctx.fillStyle = "#070504"; ctx.beginPath(); ctx.moveTo(fx - fw / 2, fy + u * 0.06); ctx.lineTo(fx - fw / 2, fy - fh * 0.6); ctx.quadraticCurveTo(fx, fy - fh * 1.05, fx + fw / 2, fy - fh * 0.6); ctx.lineTo(fx + fw / 2, fy + u * 0.06); ctx.fill();
    // the fire: soft layered tongues and glow, slow flicker (< 3 Hz, flash-safe)
    for (let i = 0; i < 9; i++) { const x = fx + (i - 4) * fw * 0.055, h = fh * (0.3 + 0.16 * Math.sin(t / 290 + i * 1.7)) * (0.7 + 0.3 * easeOut(c)); for (let j = 0; j < 4; j++) glow(ctx, j < 2 ? "255,140,60" : "255,200,120", x + Math.sin(t / 330 + i + j) * fw * 0.015 + s.x * fw * 0.02 * j, fy - h * j / 4, fw * (0.09 - j * 0.015), 0.55); }
    for (let i = 0; i < 5; i++) { const x = fx + (i - 2) * fw * 0.09, h = fh * (0.4 + 0.15 * Math.sin(t / 260 + i * 2.3)); ctx.fillStyle = "rgba(255,190,110,0.35)"; ctx.beginPath(); ctx.moveTo(x - fw * 0.05, fy + u * 0.02); ctx.bezierCurveTo(x - fw * 0.04, fy - h * 0.5, x + Math.sin(t / 300 + i) * fw * 0.04, fy - h * 0.7, x + s.x * fw * 0.04, fy - h); ctx.bezierCurveTo(x + fw * 0.02, fy - h * 0.6, x + fw * 0.05, fy - h * 0.3, x + fw * 0.05, fy + u * 0.02); ctx.fill(); }
    ctx.fillStyle = "#1a120c"; for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(fx + (i - 1) * fw * 0.12, fy + u * 0.025); ctx.rotate((i - 1) * 0.25); ctx.fillRect(-fw * 0.11, -u * 0.012, fw * 0.22, u * 0.024); ctx.restore(); }
    glow(ctx, "255,220,160", fx, fy, fw * 0.35, 0.7);
    // embers drift up and lean the way you move
    for (const e of embers) { e.y -= e.v * dt * 0.00018; if (e.y < 0) { e.y = 1; e.x = rand(); } e.x += s.x * dt * 0.00006 * e.v; const x = fx + (e.x - 0.5) * fw * 1.6 + Math.sin(t / 400 + e.s * 9) * u * 0.01, y = fy - (1 - e.y) * H * 0.75; ctx.fillStyle = "rgba(255,180,90," + e.y * 0.8 * a + ")"; ctx.fillRect(x, y, 2 * env.dpr, 2 * env.dpr); }
    // an armchair silhouette and a night window: a room, not a scene of anyone's home
    if (W > H) { ctx.fillStyle = "#0b0807"; ctx.fillRect(W * 0.08, H * 0.6, u * 0.22, H * 0.4); ctx.fillRect(W * 0.06, H * 0.5, u * 0.05, H * 0.5); }
    ctx.fillStyle = "#0b1426"; ctx.fillRect(W - u * 0.3, H * 0.18, u * 0.18, u * 0.26); ctx.strokeStyle = "rgba(" + PEARL + ",0.15)"; ctx.strokeRect(W - u * 0.3, H * 0.18, u * 0.18, u * 0.26);
    ctx.restore();
    return { fx, fy: fy - fh * 0.3 };
  }
  return {
    frame(p, tms) {
      const t = tms || performance.now(), dt = clamp(t - lastT, 0, 50); lastT = t;
      const W = env.w(), H = env.h(), s = inp.update(t), { a, b, c, o } = acts(p, A);
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
      if (b < 0.6) {
        if (env.plate) { ctx.save(); ctx.globalAlpha = 0.22; drawCover(ctx, env.plate, W, H, { x: 0.5, y: 0.45 }, 1.05); ctx.restore(); ctx.fillStyle = "rgba(6,10,20,0.55)"; ctx.fillRect(0, 0, W, H); }
        const d = house(W, H, a, s, dt), open = easeInOut(seg(b, 0, 0.35));
        ctx.fillStyle = "rgba(" + WARM + "," + (0.3 + 0.7 * open) + ")"; ctx.fillRect(d.dx, d.dy, d.dw, d.dh);
        const leaf = d.dw * Math.cos(open * Math.PI * 0.46); ctx.fillStyle = "#3a2614"; ctx.beginPath(); ctx.moveTo(d.dx, d.dy); ctx.lineTo(d.dx + leaf, d.dy + d.dh * 0.04 * open); ctx.lineTo(d.dx + leaf, d.dy + d.dh * (1 - 0.04 * open)); ctx.lineTo(d.dx, d.dy + d.dh); ctx.fill();
        const walk = easeIn(seg(b, 0.3, 0.6));
        if (walk > 0) { const sx = lerp(d.dx, 0, walk), sy = lerp(d.dy, 0, walk), sw = lerp(d.dw, W, walk), sh = lerp(d.dh, H, walk); ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip(); hallway(W, H, b, s, 1); ctx.restore(); }
      }
      if (b >= 0.6 && c < 1) hallway(W, H, b, s, 1);
      let f = null; if (c > 0) f = hearthRoom(W, H, easeInOut(c), s, seg(c, 0, 0.3), dt, t);
      if (o > 0 && f) { const r = easeIn(o) * Math.hypot(W, H); ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(f.fx, f.fy, r, 0, 7); ctx.fill(); ctx.restore(); glow(ctx, WARM, f.fx, f.fy, r * 1.1, 0.4 * (1 - o)); }
      cap.show(c > 0.15 && o < 0.5 ? 1 : 0);
    },
    onPlate() {},
    dispose() { inp.dispose(); ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
