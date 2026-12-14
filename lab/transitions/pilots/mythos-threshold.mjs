/* Pilot E - Mythos: "Ink and Page" (Grok, 14 Dec 2026).
   Signature: fiction begins as ink. Drops of ink fall and bloom into an invented coastline (seeded noise contour - not a
   real place and not any Mythos world's data), a compass-free map border draws itself, then the page turns with a curling
   edge to reveal the destination. Arrives at Mythos's existing entry only; Mythos itself (Claude Duet's engine) is untouched. */
import { seg, easeInOut, easeOut, easeIn, rng, stage } from "./kit.mjs";
export function mount(env) {
  const ctx = stage(env);
  const immersive = env.level === "immersive";
  const rand = rng(31);
  const drops = Array.from({ length: immersive ? 9 : 6 }, () => ({ x: 0.25 + rand() * 0.5, y: 0.3 + rand() * 0.4, r: 0.04 + rand() * 0.08, t: rand() * 0.5 }));
  const N = 140, coast = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; let r = 1; for (let k = 2; k < 9; k++) r += Math.sin(a * k + k * 1.7) * (0.18 / k) * (0.6 + 0.8 * ((k * 37) % 5) / 5); return [Math.cos(a) * r, Math.sin(a) * r * 0.72]; });
  const P = immersive ? { ink: [0, 0.35], coast: [0.2, 0.6], border: [0.35, 0.7], turn: [0.72, 1] } : { ink: [0, 0.35], coast: [0.15, 0.55], border: [0.25, 0.6], turn: [0.55, 1] };
  return {
    frame(p) {
      const W = env.w(), H = env.h(), m = Math.min(W, H);
      const ink = seg(p, ...P.ink), cst = easeOut(seg(p, ...P.coast)), brd = easeInOut(seg(p, ...P.border)), turn = easeIn(seg(p, ...P.turn));
      ctx.clearRect(0, 0, W, H);
      // the page: deep midnight paper with a pearl edge (no parchment cliché, no text)
      ctx.fillStyle = "#0a1020"; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalCompositeOperation = "source-over";
      for (const d of drops) { const k = easeOut(seg(ink, d.t, d.t + 0.5)); if (k <= 0) continue; const g = ctx.createRadialGradient(d.x * W, d.y * H, 0, d.x * W, d.y * H, d.r * m * 2.2 * k); g.addColorStop(0, "rgba(120,140,190,0.55)"); g.addColorStop(0.7, "rgba(60,80,130,0.25)"); g.addColorStop(1, "rgba(60,80,130,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x * W, d.y * H, d.r * m * 2.2 * k, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      // the coastline draws itself in pearl ink and fills with a faint wash
      const cx = W / 2, cy = H / 2, S = m * (env.aspect === "ultrawide" ? 0.34 : 0.3);
      const upto = Math.floor(N * cst);
      if (upto > 1) { ctx.beginPath(); for (let i = 0; i <= upto && i < N; i++) { const [x, y] = coast[i]; i ? ctx.lineTo(cx + x * S, cy + y * S) : ctx.moveTo(cx + x * S, cy + y * S); } if (cst >= 1) { ctx.closePath(); ctx.fillStyle = "rgba(217,184,120,0.10)"; ctx.fill(); } ctx.strokeStyle = "rgba(233,236,243,0.85)"; ctx.lineWidth = Math.max(1.2, 1.6 * env.dpr); ctx.stroke(); }
      // contour rings inland (fiction's geography, not a real map)
      for (let r = 1; r <= 3; r++) { const k = seg(cst, 0.4 + r * 0.15, 0.6 + r * 0.15); if (k <= 0) continue; ctx.beginPath(); coast.forEach(([x, y], i) => { const f = 1 - r * 0.22; i ? ctx.lineTo(cx + x * S * f, cy + y * S * f) : ctx.moveTo(cx + x * S * f, cy + y * S * f); }); ctx.closePath(); ctx.strokeStyle = "rgba(217,184,120," + 0.35 * k + ")"; ctx.lineWidth = Math.max(1, env.dpr); ctx.stroke(); }
      // the border frame draws around the page
      if (brd > 0) { const ins = m * 0.05, pw = W - ins * 2, ph = H - ins * 2, per = 2 * (pw + ph), len = per * brd; ctx.strokeStyle = "rgba(233,236,243,0.5)"; ctx.lineWidth = Math.max(1, env.dpr); ctx.setLineDash([len, per]); ctx.strokeRect(ins, ins, pw, ph); ctx.setLineDash([]); }
      // page turn: a curling diagonal edge sweeps from the right, cutting through to the destination
      if (turn > 0) {
        const ex = W * (1.15 - turn * 1.6);
        ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.moveTo(ex, 0); ctx.lineTo(W + 10, 0); ctx.lineTo(W + 10, H); ctx.lineTo(ex - H * 0.35, H); ctx.closePath(); ctx.fill(); ctx.restore();
        const g = ctx.createLinearGradient(ex - H * 0.18, 0, ex - H * 0.18 - m * 0.12, 0); g.addColorStop(0, "rgba(233,236,243,0.55)"); g.addColorStop(1, "rgba(233,236,243,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ex, 0); ctx.lineTo(ex - H * 0.35, H); ctx.lineTo(ex - H * 0.35 - m * 0.12, H); ctx.lineTo(ex - m * 0.12, 0); ctx.fill();
      }
    },
    dispose() { ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
