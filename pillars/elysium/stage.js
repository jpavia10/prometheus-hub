/* Elysium signature (2026-12-17): the reflecting basin. Rings open on still water, one for each sound you chose, slower when the
   view is still; lemons hang over it. Words only: the view, the motion, what you hear. Never a number. */
(function () {
  const R = window.ELYSIUM_RETREAT;
  const get = () => { try { return JSON.parse(localStorage.getItem("prometheus.elysium.prefs") || "null"); } catch (_) { return null; } };
  PK.stage({
    label: "The reflecting basin: a ring on the water for each sound you chose",
    height: [140, 160],
    data() { const p = R.clamp(get(), false), d = R.describe(p); return { p, d, n: Object.keys(p.layers).length }; },
    readouts(D) { return [{ v: D.d.view, k: "View" }, { v: D.d.motion, k: "Motion" }, { v: D.p.sound ? (D.n ? "On" : "Silence") : "Off", k: "Sound" }]; },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, cx = w / 2, cy = h * 0.62, A = S.accent;
      g.fillStyle = I.rgba("#0e1a2a", 0.55); g.beginPath(); g.ellipse(cx, cy, w * 0.42, h * 0.26, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = I.rgba("#e8dcc0", 0.35); g.lineWidth = 1; g.stroke();
      const sp = R.motionSpeed(D.p.motion), rings = Math.max(1, D.n);
      for (let k = 0; k < rings; k++) {
        const ph = ((S.still ? 0.4 : S.t * (0.08 + 0.12 * sp)) + k / rings) % 1, ox = cx + Math.cos(k * 2.4) * w * 0.16, oy = cy + Math.sin(k * 2.4) * h * 0.08;
        g.strokeStyle = I.rgba(A, (1 - ph) * 0.6); g.beginPath(); g.ellipse(ox, oy, 6 + ph * w * 0.12, 2 + ph * h * 0.07, 0, 0, Math.PI * 2); g.stroke();
      }
      for (let k = 0; k < 5; k++) I.dot(g, w * (0.18 + k * 0.16), h * (0.14 + 0.06 * Math.sin(k * 1.7)) + (S.still ? 0 : Math.sin(S.t * 0.6 + k) * 1.2), 4, "#f3d36b", 0.85);
    },
  });
})();
