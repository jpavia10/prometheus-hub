/* Generic fallback: the Ember Iris - a pearl ring closes over the old place and opens on the new one. Used for any
   destination without a pilot, or when a pilot module fails to load in time. */
import { seg, easeInOut, stage } from "./kit.mjs";
export function mount(env) {
  const ctx = stage(env);
  return { frame(p) { const W = env.w(), H = env.h(), cx = W / 2, cy = H / 2, D = Math.hypot(W, H) / 2;
    const close = easeInOut(seg(p, 0, 0.45)), open = easeInOut(seg(p, 0.55, 1));
    const r = D * (1 - close) + D * open + 2;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#060a14"; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.08); g.addColorStop(0, "rgba(255,180,90,0)"); g.addColorStop(0.5, "rgba(244,236,222,0.85)"); g.addColorStop(1, "rgba(255,180,90,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.1, 0, Math.PI * 2); ctx.fill();
    if (p > 0.5) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } },
    dispose() {} };
}
