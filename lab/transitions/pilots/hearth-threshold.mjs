/* Pilot D - Hearth: "The Lit Window" (Grok, 14 Dec 2026).
   Signature: a house at night answers you. Windows light one at a time with warm lamp light (V4.1 sec 4.6 lit-window
   wayfinding, here only as a threshold gesture - it shows no real occupancy or home data), the front door swings open in
   perspective, and its warm spill widens until you are inside. Ends on the Hearth's own world painting when available. */
import { seg, easeInOut, easeOut, easeIn, rng, stage, drawCover, MIDNIGHT } from "./kit.mjs";
export function mount(env) {
  const ctx = stage(env);
  const immersive = env.level === "immersive";
  const rand = rng(13);
  const order = Array.from({ length: 12 }, (_, i) => i).sort(() => rand() - 0.5);
  const P = immersive ? { house: [0, 0.2], lights: [0.12, 0.55], door: [0.5, 0.8], spill: [0.7, 1] } : { house: [0, 0.15], lights: [0.05, 0.45], door: [0.35, 0.75], spill: [0.6, 1] };
  return {
    frame(p) {
      const W = env.w(), H = env.h(), por = env.aspect === "portrait", uw = env.aspect === "ultrawide";
      const house = easeOut(seg(p, ...P.house)), lights = seg(p, ...P.lights), door = easeInOut(seg(p, ...P.door)), spill = easeIn(seg(p, ...P.spill));
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
      if (env.plate && immersive) { ctx.save(); ctx.globalAlpha = 0.18 + 0.3 * lights; drawCover(ctx, env.plate, W, H, { x: 0.5, y: 0.45 }, 1.05); ctx.restore(); ctx.fillStyle = "rgba(6,10,20,0.55)"; ctx.fillRect(0, 0, W, H); }
      // the house: a gabled facade, wider on ultrawide (wings with more windows), taller on a phone
      const hw = Math.min(W * (por ? 0.86 : uw ? 0.62 : 0.6), H * (por ? 0.9 : 1.5)), hh = hw * (por ? 0.9 : 0.55), x0 = (W - hw) / 2, y0 = H * (por ? 0.62 : 0.66) - hh / 2 + (1 - house) * H * 0.04;
      ctx.globalAlpha = house;
      ctx.fillStyle = "#0d1426"; ctx.beginPath(); ctx.moveTo(x0, y0 + hh * 0.35); ctx.lineTo(W / 2, y0 - hh * 0.25); ctx.lineTo(x0 + hw, y0 + hh * 0.35); ctx.lineTo(x0 + hw, y0 + hh); ctx.lineTo(x0, y0 + hh); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(233,236,243,0.18)"; ctx.lineWidth = Math.max(1, env.dpr); ctx.stroke();
      // chimney with a thin line of warm smoke-light
      ctx.fillStyle = "#0b1120"; ctx.fillRect(x0 + hw * 0.72, y0 - hh * 0.12, hw * 0.06, hh * 0.3);
      // windows: 2 rows x 6 (minus the door bay), lit in a seeded order
      const cols = 6, rows = 2, ww = hw * 0.09, wh = hh * 0.17;
      let n = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (r === 1 && (c === 2 || c === 3)) continue;
        const k = order.indexOf(n++) / 12, on = seg(lights, k * 0.8, k * 0.8 + 0.15);
        const wx = x0 + hw * (0.1 + c * 0.145), wy = y0 + hh * (0.42 + r * 0.3);
        ctx.fillStyle = "rgba(" + (20 + 235 * on | 0) + "," + (26 + 170 * on | 0) + "," + (40 + 60 * on | 0) + ",1)"; ctx.fillRect(wx, wy, ww, wh);
        if (on > 0) { const g = ctx.createRadialGradient(wx + ww / 2, wy + wh / 2, 0, wx + ww / 2, wy + wh / 2, ww * 2.2); g.addColorStop(0, "rgba(255,190,110," + 0.35 * on + ")"); g.addColorStop(1, "rgba(255,190,110,0)"); ctx.fillStyle = g; ctx.fillRect(wx - ww * 2, wy - wh * 2, ww * 5, wh * 5); }
        ctx.strokeStyle = "rgba(10,14,26,0.9)"; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
      }
      // the door: swings inward in perspective; warm light pours out
      const dw = hw * 0.16, dh = hh * 0.36, dx = W / 2 - dw / 2, dy = y0 + hh - dh;
      ctx.fillStyle = "rgba(255,200,130," + (0.25 + 0.75 * door) + ")"; ctx.fillRect(dx, dy, dw, dh);
      const leaf = dw * Math.cos(door * Math.PI * 0.46);
      ctx.fillStyle = "#3a2614"; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + leaf, dy + dh * 0.04 * door); ctx.lineTo(dx + leaf, dy + dh - dh * 0.04 * door); ctx.lineTo(dx, dy + dh); ctx.fill();
      const sp = ctx.createLinearGradient(0, dy + dh, 0, H); sp.addColorStop(0, "rgba(255,200,130," + 0.45 * door + ")"); sp.addColorStop(1, "rgba(255,200,130,0)");
      ctx.fillStyle = sp; ctx.beginPath(); ctx.moveTo(dx, dy + dh); ctx.lineTo(dx + dw, dy + dh); ctx.lineTo(dx + dw + dw * 2 * door, H); ctx.lineTo(dx - dw * 2 * door, H); ctx.fill();
      ctx.globalAlpha = 1;
      // step through: the door's rectangle grows to the whole screen and is cut through to the destination
      if (spill > 0) { const sx = dx - (dx) * spill, sy = dy - dy * spill, sw = dw + (W - dw) * spill, sh = dh + (H - dh) * spill; ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillRect(sx, sy, sw, sh); ctx.restore(); ctx.strokeStyle = "rgba(255,200,130," + (1 - spill) + ")"; ctx.lineWidth = 6 * env.dpr; ctx.strokeRect(sx, sy, sw, sh); }
    },
    dispose() { ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
