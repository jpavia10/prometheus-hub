/* Titan Reliquary · "Relief and Descent" — immersive destination piece (Grok, 14 Dec 2026, v2).
   Expressive keeps the proven 1.3 s threshold (titan-threshold.mjs). Immersive is a three-act journey:
   I   Threshold — an invented bronze coin (generic wreath and flame; never a collection item) turns face-on. Your pointer,
       or the phone's tilt, IS the raking lamp: the relief lights from wherever you aim it. Never required (a slow ghost lamp
       moves on its own), and any tap or key still skips at once.
   II  Passage — the coin's field becomes a window and a spiral stair of stone arches and bronze lamps winds down into the
       vault. The recovered coin-dive clip plays inside the rim when it loads; the procedural stair is the offline and
       failed-media path, so the act exists either way.
   III Interior preview — a neutral vault of empty niches; aim the lamp at the empty plinth and the coin's milled rim settles
       there as the threshold ring. PLANNED placeholder: no records, counts or items, labelled as such on screen.
   Then the rim opens onto the protected gateway, which the player navigated to before the first frame. Reads nothing from Titan. */
import * as threshold from "./titan-threshold.mjs";
import { seg, easeInOut, easeOut, easeIn, rng, stage, mediaOpacity, MIDNIGHT, input, caption, interiorLabel, glow, acts, lerp, clamp } from "./kit.mjs";

const BRONZE = "255,196,110";
export function mount(env) {
  if (env.level !== "immersive") return threshold.mount(env);
  const ctx = stage(env), inp = input(env), rand = rng(38);
  const cap = caption(env, interiorLabel(((env.style || {}).params || {}).interior || "planned", "Vault"));
  const A = { threshold: [0, 0.3], passage: [0.26, 0.62], interior: [0.58, 0.9], open: [0.88, 1] };
  const motes = Array.from({ length: 64 }, () => ({ x: rand(), y: rand(), z: 0.2 + rand() * 0.8, s: rand() }));

  function coin(cx, cy, R, squash, light, a) {
    if (a <= 0 || R <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(squash, 1);
    if (squash < 0.97) { ctx.fillStyle = "#3a2810"; ctx.beginPath(); ctx.ellipse(R * 0.07, 0, R, R, 0, 0, 7); ctx.fill(); }
    const lx = Math.cos(light), ly = Math.sin(light);
    const g = ctx.createRadialGradient(lx * R * 0.35, ly * R * 0.35, R * 0.08, 0, 0, R);
    g.addColorStop(0, "#d9b77a"); g.addColorStop(0.5, "#8a6630"); g.addColorStop(1, "#2e2010");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    // milled rim: each tooth lit by how much it faces the lamp
    ctx.lineWidth = Math.max(1, R * 0.014);
    // (bucketed into 6 light levels: 6 strokes per frame instead of 120, for the S24 Ultra frame floor)
    for (let b = 0; b < 6; b++) { const l = (b + 0.5) / 6; ctx.strokeStyle = "rgba(" + (120 + 135 * l | 0) + "," + (86 + 120 * l | 0) + "," + (44 + 90 * l | 0) + ",0.95)"; ctx.beginPath();
      for (let i = 0; i < 120; i++) { const t = (i / 120) * Math.PI * 2; if (Math.min(5, Math.max(0, Math.cos(t - light)) * 6 | 0) !== b) continue; ctx.moveTo(Math.cos(t) * R * 0.92, Math.sin(t) * R * 0.92); ctx.lineTo(Math.cos(t) * R, Math.sin(t) * R); } ctx.stroke(); }
    // beaded border and wreath relief: highlight on the lamp side, shadow on the far side (true raking light)
    for (let b = 0; b < 4; b++) { const l = (b + 0.5) / 4; ctx.fillStyle = "rgba(255,226,170," + (0.12 + 0.8 * l * l) + ")"; ctx.beginPath();
      for (let i = 0; i < 72; i++) { const t = (i / 72) * Math.PI * 2; if (Math.min(3, Math.max(0, Math.cos(t - light)) * 4 | 0) !== b) continue; const x = Math.cos(t) * R * 0.85, y = Math.sin(t) * R * 0.85; ctx.moveTo(x + R * 0.02, y); ctx.arc(x, y, R * 0.02, 0, 7); } ctx.fill(); }
    for (let i = 0; i < 26; i++) {
      const t = (i / 26) * Math.PI * 2, r = R * 0.64, l = Math.max(0, Math.cos(t + 0.6 - light));
      ctx.save(); ctx.translate(Math.cos(t) * r, Math.sin(t) * r); ctx.rotate(t + 0.6);
      ctx.fillStyle = "rgba(30,20,8,0.6)"; ctx.beginPath(); ctx.ellipse(-lx * R * 0.014, -ly * R * 0.014, R * 0.1, R * 0.034, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(" + (150 + 105 * l | 0) + "," + (110 + 110 * l | 0) + "," + (60 + 90 * l | 0) + ",1)"; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.1, R * 0.033, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    // abstract flame emblem (Prometheus), lit from the lamp side
    const fl = 0.45 + 0.55 * Math.max(0, Math.cos(-Math.PI / 2 - light));
    ctx.fillStyle = "rgba(" + (150 + 100 * fl | 0) + "," + (110 + 100 * fl | 0) + "," + (60 + 80 * fl | 0) + ",1)";
    ctx.beginPath(); ctx.moveTo(0, -R * 0.42); ctx.bezierCurveTo(R * 0.26, -R * 0.12, R * 0.2, R * 0.2, 0, R * 0.3); ctx.bezierCurveTo(-R * 0.2, R * 0.2, -R * 0.26, -R * 0.12, 0, -R * 0.42); ctx.fill();
    ctx.strokeStyle = "rgba(30,20,8,0.45)"; ctx.lineWidth = R * 0.012; ctx.stroke();
    // specular sweep: a narrow band of light crossing the field from the lamp
    ctx.beginPath(); ctx.arc(0, 0, R * 0.99, 0, 7); ctx.clip();
    const s = ctx.createLinearGradient(lx * R, ly * R, -lx * R, -ly * R); s.addColorStop(0, "rgba(255,240,205,0.34)"); s.addColorStop(0.35, "rgba(255,240,205,0)"); s.addColorStop(1, "rgba(0,0,0,0.32)");
    ctx.fillStyle = s; ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.restore();
  }

  function stair(W, H, cx, cy, b, sway, a) {
    // spiral stair: rings of voussoirs rush outward; one bronze lamp per ring, each a step further round the spiral
    const D = Math.hypot(W, H) * 0.62, N = 14;
    ctx.save(); ctx.globalAlpha = a;
    for (let i = N - 1; i >= 0; i--) {
      const k = ((i / N) + b * 2.4) % 1, r = Math.pow(k, 2.3) * D + 2, rot = i * 0.55 - b * 5 + sway * 0.6;
      const lw = 2 + r * 0.09;
      for (let v = 0; v < 14; v++) { const t0 = rot + (v / 14) * Math.PI * 2, t1 = t0 + (Math.PI * 2) / 14 - 0.05; const lit = 0.25 + 0.75 * Math.max(0, Math.cos(t0 - rot)); ctx.strokeStyle = "rgba(" + (22 + 40 * lit | 0) + "," + (26 + 34 * lit | 0) + "," + (40 + 26 * lit | 0) + "," + (0.95 * Math.min(1, k * 3)) + ")"; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(cx, cy, r, t0, t1); ctx.stroke(); }
      glow(ctx, BRONZE, cx + Math.cos(rot) * r, cy + Math.sin(rot) * r, lw * 2.6, Math.min(1, k * 2.5) * 0.9);
      // treads: short radial lines on the inside of each ring, so the rings read as a stair going down
      ctx.strokeStyle = "rgba(233,236,243," + 0.08 * k + ")"; ctx.lineWidth = 1;
      ctx.beginPath(); for (let s = 0; s < 6; s++) { const t = rot + 0.4 + s * 0.22; ctx.moveTo(cx + Math.cos(t) * r * 0.82, cy + Math.sin(t) * r * 0.82); ctx.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); } ctx.stroke();
    }
    ctx.restore();
  }

  function vault(W, H, c, aim, a) {
    // a neutral archival vault in one-point perspective: empty niches, a floor of stone courses, one empty plinth
    const u = Math.min(W, H), vx = W / 2, vy = H * 0.46, z = 1 + c * 0.22;
    const bw = (W > H ? u * 0.62 : u * 0.72), bh = bw * 0.66, bx0 = vx - bw / 2, bx1 = vx + bw / 2, by0 = vy - bh / 2, by1 = vy + bh / 2;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(vx, vy); ctx.scale(z, z); ctx.translate(-vx, -vy);
    ctx.fillStyle = "#0a0f1c"; ctx.fillRect(-W, -H, W * 3, H * 3);
    const fl = ctx.createLinearGradient(0, by1, 0, H); fl.addColorStop(0, "#151a26"); fl.addColorStop(1, "#06080f");
    ctx.fillStyle = fl; ctx.beginPath(); ctx.moveTo(-W * 0.2, H * 1.2); ctx.lineTo(W * 1.2, H * 1.2); ctx.lineTo(bx1, by1); ctx.lineTo(bx0, by1); ctx.fill();
    ctx.strokeStyle = "rgba(233,236,243,0.05)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = -8; i <= 8; i++) { ctx.moveTo(vx + i * bw * 0.0625, by1); ctx.lineTo(vx + i * W * 0.16, H * 1.2); }
    for (let j = 1; j < 7; j++) { const d = Math.pow(j / 7, 1.8), y = lerp(by1, H * 1.2, d); ctx.moveTo(-W, y); ctx.lineTo(W * 2, y); } ctx.stroke();
    ctx.fillStyle = "#0e1424"; ctx.fillRect(bx0, by0, bw, bh);
    // side walls of arched niches receding to the back wall
    for (const side of [-1, 1]) {
      const ex = side < 0 ? bx0 : bx1, fx = side < 0 ? -W * 0.15 : W * 1.15;
      for (let n = 0; n < 6; n++) for (let r = 0; r < 3; r++) {
        const d0 = n / 6 + 0.03, d1 = (n + 1) / 6 - 0.03, x0 = lerp(fx, ex, d0), x1 = lerp(fx, ex, d1);
        const top0 = lerp(-H * 0.2, by0, d0), bot0 = lerp(H * 1.2, by1, d0), hh = (bot0 - top0) / 3, y = top0 + hh * (r + 0.18), h = hh * 0.66;
        const w = Math.abs(x1 - x0) * 0.7, x = (x0 + x1) / 2;
        ctx.fillStyle = "#05070d"; ctx.beginPath(); ctx.moveTo(x - w / 2, y + h); ctx.lineTo(x - w / 2, y + w / 2); ctx.arc(x, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, y + h); ctx.fill();
        ctx.strokeStyle = "rgba(" + BRONZE + "," + (0.1 + 0.25 * (1 - d0)) + ")"; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    // back wall: a tall empty arch and the plinth before it
    const aw = bw * 0.3, ah = bh * 0.82;
    ctx.fillStyle = "#04060b"; ctx.beginPath(); ctx.moveTo(vx - aw / 2, by1); ctx.lineTo(vx - aw / 2, by1 - ah + aw / 2); ctx.arc(vx, by1 - ah + aw / 2, aw / 2, Math.PI, 0); ctx.lineTo(vx + aw / 2, by1); ctx.fill();
    const pw = bw * 0.16, ph = bh * 0.3, py = by1 + bh * 0.06;
    ctx.fillStyle = "#1b2130"; ctx.fillRect(vx - pw / 2, py - ph, pw, ph); ctx.fillStyle = "#283043"; ctx.fillRect(vx - pw * 0.62, py - ph - bh * 0.035, pw * 1.24, bh * 0.035);
    // the lamp beam you aim: from the vault's ceiling to wherever the pointer points
    const bx = vx + aim * bw * 0.6, hit = 1 - clamp(Math.abs(aim) / 0.35);
    const beam = ctx.createLinearGradient(0, -H * 0.1, 0, py); beam.addColorStop(0, "rgba(" + BRONZE + ",0)"); beam.addColorStop(1, "rgba(" + BRONZE + "," + (0.16 + 0.12 * hit) + ")");
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(bx - bw * 0.02, -H * 0.1); ctx.lineTo(bx + bw * 0.02, -H * 0.1); ctx.lineTo(bx + pw * 0.9, py - ph); ctx.lineTo(bx - pw * 0.9, py - ph); ctx.fill();
    glow(ctx, BRONZE, bx, py - ph, pw * 1.4, 0.5 + 0.4 * hit);
    ctx.restore();
    return { ringX: vx, ringY: lerp(vy, py - ph - bh * 0.22, 1) , ringR: pw * 0.7 * z, hit };
  }

  let ringHeat = 0;
  return {
    frame(p, tms) {
      const W = env.w(), H = env.h(), u = Math.min(W, H), por = env.aspect === "portrait";
      const s = inp.update(tms || performance.now()), { a, b, c, o } = acts(p, A);
      const cx = W / 2, cy = H * (por ? 0.44 : 0.5), R0 = u * (por ? 0.34 : 0.27);
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
      const light = Math.atan2(s.y * H - (cy - H / 2) * 0.0, s.x * W) || -1.1;
      // Act I: the coin turns face-on under your lamp; it swells as the passage begins
      const turn = easeOut(seg(a, 0, 0.75)), squash = Math.max(0.05, Math.abs(Math.cos(Math.PI * 1.35 * (1 - turn))));
      const grow = easeIn(seg(p, A.passage[0], A.passage[0] + 0.12));
      let R = R0 * (1 + grow * 2.4);
      // Act II: the field becomes a window onto the stair (or the recovered clip)
      if (b > 0 && c < 1) {
        const winA = seg(b, 0, 0.15) * (1 - seg(c, 0, 0.3));
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R * 0.86, 0, 7); ctx.clip();
        ctx.fillStyle = "#04060c"; ctx.fillRect(0, 0, W, H);
        stair(W, H, cx, cy, b, s.x, winA); ctx.restore();
      }
      const videoA = env.video ? seg(b, 0.18, 0.3) * (1 - seg(b, 0.82, 0.98)) : 0;
      mediaOpacity(env, videoA);
      if (videoA > 0) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = videoA; ctx.beginPath(); ctx.arc(cx, cy, R * 0.86, 0, 7); ctx.fill(); ctx.restore(); }
      // Act III: the vault, revealed as the window grows past the screen
      let ring = null;
      if (c > 0) { ring = vault(W, H, easeInOut(c), s.x, seg(c, 0, 0.25)); ringHeat += ((ring.hit > 0.5 ? 1 : 0) - ringHeat) * 0.06; }
      if (b < 0.98) {
        const fieldA = b > 0 ? 1 - seg(b, 0.05, 0.2) : 1;
        if (fieldA > 0) coin(cx, cy, R, squash, light, fieldA);
        else { ctx.strokeStyle = "rgba(" + BRONZE + ",0.8)"; ctx.lineWidth = Math.max(2, R * 0.08); ctx.beginPath(); ctx.arc(cx, cy, R * 0.93, 0, 7); ctx.stroke(); }
      }
      // the milled rim comes to rest above the plinth as the threshold ring; it burns brighter when your lamp finds it
      if (ring) {
        const k = easeInOut(seg(c, 0.25, 0.85)), rx = lerp(cx, ring.ringX, k), ry = lerp(cy, ring.ringY, k), rr = lerp(u * 0.9, ring.ringR, k) * (1 + easeIn(o) * Math.hypot(W, H) / Math.max(1, ring.ringR));
        ctx.strokeStyle = "rgba(" + BRONZE + "," + (0.55 + 0.4 * ringHeat) + ")"; ctx.lineWidth = Math.max(2, u * (0.006 + 0.006 * ringHeat));
        ctx.beginPath(); ctx.arc(rx, ry, rr, 0, 7); ctx.stroke(); glow(ctx, BRONZE, rx, ry - rr, u * 0.03, 0.4 + 0.5 * ringHeat);
        if (o > 0) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(rx, ry, rr * 0.97, 0, 7); ctx.fill(); ctx.restore(); }
      }
      // dust motes drifting through the raking light
      const moteA = (1 - o) * 0.9;
      for (const m of motes) { const y = ((m.y + p * 0.1 * m.z) % 1) * H, x = (m.x + Math.sin(p * 6 + m.s * 9) * 0.004) * W, l = 0.5 + 0.5 * Math.cos(Math.atan2(y - cy, x - cx) - light); ctx.fillStyle = "rgba(255,226,170," + (0.06 + 0.4 * m.z * l) * moteA + ")"; ctx.fillRect(x, y, (1 + 1.8 * m.z) * env.dpr, (1 + 1.8 * m.z) * env.dpr); }
      cap.show(c > 0.2 && o < 0.5 ? 1 : 0);
    },
    onPlate() {}, onVideo() {},
    dispose() { inp.dispose(); ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
