/* Pilot A - Titan Reliquary: "Relief and Descent" (Grok, 14 Dec 2026).
   Signature: rotation and raking light. An invented, generic bronze coin turns face-on while a low light rakes across its
   relief; the coin swells until its field becomes a round window into a vault; the camera descends; the milled rim becomes
   the threshold ring that opens onto the destination. Nothing here reads, names or depicts Titan collection items. */
import { seg, easeInOut, easeOut, easeIn, rng, stage, drawCover, drawContain, mediaOpacity, MIDNIGHT } from "./kit.mjs";

export function mount(env) {
  const ctx = stage(env);
  const oc = document.createElement("canvas"), octx = oc.getContext("2d");
  const immersive = env.level === "immersive";
  const rand = rng(38);
  const motes = Array.from({ length: immersive ? 70 : 26 }, () => ({ x: rand(), y: rand(), z: 0.2 + rand() * 0.8, s: rand() }));
  const leaves = Array.from({ length: 22 }, (_, i) => i);
  const P = immersive ? { turn: [0, 0.2], grow: [0.16, 0.34], descend: [0.3, 0.84], open: [0.82, 1] } : { turn: [0, 0.5], grow: [0.4, 0.75], descend: [2, 3], open: [0.68, 1] };

  function coin(cx, cy, R, rot, light, fieldAlpha) {
    if (oc.width !== env.w() || oc.height !== env.h()) { oc.width = env.w(); oc.height = env.h(); }
    const C = octx; C.setTransform(1, 0, 0, 1, 0, 0); C.clearRect(0, 0, oc.width, oc.height);
    const sx = Math.max(0.04, Math.abs(Math.cos(rot)));
    C.save(); C.translate(cx, cy); C.scale(sx, 1);
    // edge thickness when turned
    if (sx < 0.98) { C.fillStyle = "#3a2810"; C.beginPath(); C.ellipse(R * 0.06 * Math.sign(Math.sin(rot)), 0, R, R, 0, 0, Math.PI * 2); C.fill(); }
    const g = C.createRadialGradient(-R * 0.3 * Math.cos(light), -R * 0.3 * Math.sin(light), R * 0.1, 0, 0, R);
    g.addColorStop(0, "#c9a467"); g.addColorStop(0.55, "#8a6630"); g.addColorStop(1, "#3c2a12");
    C.fillStyle = g; C.beginPath(); C.arc(0, 0, R, 0, Math.PI * 2); C.fill();
    // milled rim
    C.lineWidth = Math.max(1, R * 0.012);
    for (let b = 0; b < 6; b++) { const lit = (b + 0.5) / 6; C.strokeStyle = "rgba(" + (150 + 100 * lit | 0) + "," + (110 + 80 * lit | 0) + "," + (60 + 40 * lit | 0) + ",0.9)"; C.beginPath();
      for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2, l = 0.5 + 0.5 * Math.cos(a - light); if (Math.min(5, l * 6 | 0) !== b) continue; C.moveTo(Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93); C.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
      C.stroke(); }
    // beaded border
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, lit = Math.max(0, Math.cos(a - light)); C.fillStyle = "rgba(255,226,170," + (0.15 + 0.75 * lit * lit) + ")"; C.beginPath(); C.arc(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86, R * 0.022, 0, Math.PI * 2); C.fill(); }
    // raised relief: a wreath of leaves, each lit by the raking light according to its facing
    for (const i of leaves) { const a = (i / leaves.length) * Math.PI * 2, r = R * 0.66, lit = Math.max(0, Math.cos(a + 0.6 - light));
      C.save(); C.translate(Math.cos(a) * r, Math.sin(a) * r); C.rotate(a + 0.6);
      C.fillStyle = "rgba(40,26,10,0.55)"; C.beginPath(); C.ellipse(R * 0.012, R * 0.012, R * 0.1, R * 0.034, 0, 0, Math.PI * 2); C.fill();
      C.fillStyle = "rgba(" + (170 + 85 * lit | 0) + "," + (128 + 90 * lit | 0) + "," + (70 + 70 * lit | 0) + ",1)"; C.beginPath(); C.ellipse(0, 0, R * 0.1, R * 0.034, 0, 0, Math.PI * 2); C.fill(); C.restore(); }
    // central emblem: an abstract flame (Prometheus), generic
    const lit = 0.5 + 0.5 * Math.cos(-Math.PI / 2 - light);
    C.fillStyle = "rgba(" + (160 + 90 * lit | 0) + "," + (120 + 90 * lit | 0) + "," + (60 + 60 * lit | 0) + ",1)";
    C.beginPath(); C.moveTo(0, -R * 0.36); C.bezierCurveTo(R * 0.22, -R * 0.08, R * 0.16, R * 0.24, 0, R * 0.3); C.bezierCurveTo(-R * 0.16, R * 0.24, -R * 0.22, -R * 0.08, 0, -R * 0.36); C.fill();
    // field becoming a window
    if (fieldAlpha > 0) { C.globalCompositeOperation = "destination-out"; C.fillStyle = "rgba(0,0,0," + fieldAlpha + ")"; C.beginPath(); C.arc(0, 0, R * 0.8, 0, Math.PI * 2); C.fill(); C.globalCompositeOperation = "source-over"; }
    // raking-light sheen
    const sh = C.createLinearGradient(-R * Math.cos(light), -R * Math.sin(light), R * Math.cos(light), R * Math.sin(light));
    sh.addColorStop(0, "rgba(255,240,200,0.28)"); sh.addColorStop(0.45, "rgba(255,240,200,0)"); sh.addColorStop(1, "rgba(0,0,0,0.25)");
    C.fillStyle = sh; C.globalCompositeOperation = "source-atop"; C.beginPath(); C.arc(0, 0, R, 0, Math.PI * 2); C.fill(); C.globalCompositeOperation = "source-over";
    C.restore();
    ctx.drawImage(oc, 0, 0);
  }
  function arcades(W, H, cx, a) {
    // ultrawide wings: receding stone arches with lamps, filling the periphery instead of stretching the centre
    const n = 5; ctx.save(); ctx.globalAlpha = a;
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const k = i / n, x = cx + side * (H * 0.95 + i * H * 0.42 * (1 - k * 0.3)), h = H * (0.82 - k * 0.3), w = h * 0.45, y = H * 0.5 + h * 0.5;
      ctx.fillStyle = "#0b1120"; ctx.fillRect(x - w * 0.62, y - h, w * 1.24, h);
      ctx.fillStyle = "#04070e"; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h * 0.62); ctx.arc(x, y - h * 0.62, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, y); ctx.fill();
      const lg = ctx.createRadialGradient(x, y - h * 0.55, 0, x, y - h * 0.55, w * 0.9); lg.addColorStop(0, "rgba(255,196,110,0.55)"); lg.addColorStop(1, "rgba(255,196,110,0)");
      ctx.fillStyle = lg; ctx.fillRect(x - w, y - h, w * 2, h);
    }
    ctx.restore();
  }
  return {
    frame(p) {
      const W = env.w(), H = env.h(), por = env.aspect === "portrait", uw = env.aspect === "ultrawide";
      const cx = W / 2, cy = H * (por ? 0.44 : 0.5);
      const R0 = Math.min(W, H) * (por ? 0.36 : 0.27);
      const turn = easeOut(seg(p, ...P.turn)), grow = easeInOut(seg(p, ...P.grow)), open = easeIn(seg(p, ...P.open)), desc = seg(p, ...P.descend);
      ctx.clearRect(0, 0, W, H);
      // backdrop (or the vault plate) until the threshold opens
      ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
      if (env.plate && immersive && grow > 0) {
        ctx.save(); ctx.globalAlpha = Math.min(1, grow * 1.4);
        if (uw) { drawContain(ctx, env.plate, W, H, 1 + desc * 0.25); } else drawCover(ctx, env.plate, W, H, env.variant.focal, 1 + desc * 0.35);
        ctx.restore();
      } else if (immersive && grow > 0) {
        // procedural descent: lamp rings rushing outward (works offline, no media)
        for (let i = 0; i < 9; i++) { const k = ((i / 9) + desc * 1.6) % 1, r = Math.pow(k, 2.2) * Math.hypot(W, H) * 0.7; ctx.strokeStyle = "rgba(220,170,96," + (0.5 * (1 - k) * grow) + ")"; ctx.lineWidth = 2 + 10 * k; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
      }
      if (uw) arcades(W, H, cx, 1 - open);
      // video shows through only during the descent; the canvas keeps the rim and motes
      const videoA = immersive && env.video ? seg(p, P.grow[1] - 0.04, P.grow[1] + 0.04) * (1 - seg(p, P.open[0] - 0.04, P.open[0] + 0.06)) : 0;
      mediaOpacity(env, videoA);
      if (videoA > 0) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0," + videoA + ")"; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      const R = R0 * (1 + grow * (immersive ? 1.9 : 2.6) + open * 3);
      const rot = Math.PI * 1.35 * (1 - turn);
      const light = -1.1 + turn * 2.4 + desc * 1.2;
      coin(cx, cy, R, rot, light, Math.min(1, grow * 1.6));
      // dust motes in the raking light
      for (const m of motes) { const y = ((m.y + p * 0.12 * m.z) % 1) * H, x = (m.x + Math.sin(p * 6 + m.s * 9) * 0.004) * W; ctx.fillStyle = "rgba(255,226,170," + (0.12 + 0.35 * m.z) * (1 - open) + ")"; ctx.beginPath(); ctx.arc(x, y, (0.6 + 1.6 * m.z) * env.dpr, 0, Math.PI * 2); ctx.fill(); }
      // the threshold opens: everything inside the rim is cut away to the destination
      if (open > 0) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(cx, cy, R * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    },
    onPlate() {}, onVideo() {}, dispose() { ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
