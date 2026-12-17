/* Academia signature (2026-12-17): the bridge lesson. An arch of voussoirs spans the teaching floor; each word you have learned
   sets a stone, each word still missed is a stone held up on the centring until it is answered right. Drawn only from Academia's
   own exercises and attempts. */
(function () {
  const list = (k) => { try { const v = JSON.parse(localStorage.getItem("prometheus.academia." + k) || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  const P = window.ACADEMIA_PRACTICE;
  PK.stage({
    label: "The bridge lesson: an arch whose stones are the words you have learned; the missed ones wait on the centring",
    height: [140, 160],
    data() {
      const ex = list("exercises"), at = list("attempts");
      const st = P ? P.state(ex, at) : new Map();
      let known = 0, missed = 0, fresh = 0;
      for (const m of st.values()) for (const v of m.values()) v === "known" ? known++ : v === "missed" ? missed++ : fresh++;
      return { ex: ex.length, known, missed, fresh, last: at.length ? at[at.length - 1].at : null };
    },
    readouts(D) {
      return [{ v: String(D.known), k: D.known === 1 ? "Word learned" : "Words learned" },
        { v: String(D.missed), k: "Still missed" },
        { v: D.last ? new Date(D.last).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—", k: "Last practice" }];
    },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent, green = "#8ce6a0", rose = "#ffb0a8";
      const cx = w / 2, base = h - 18, R = Math.min(w * 0.36, h - 34), r = R * 0.74;
      const total = D.known + D.missed + D.fresh, n = Math.max(9, Math.min(31, total || 13));
      /* abutments */
      g.fillStyle = I.rgba("#f6efe2", 0.12); g.fillRect(cx - R - 18, base - 14, 20, 14); g.fillRect(cx + R - 2, base - 14, 20, 14);
      I.line(g, 10, base, w - 10, base, "#f6efe2", 1, 0.35);
      /* the centring under the arch: where missed stones wait */
      g.strokeStyle = I.rgba(A, 0.35); g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.arc(cx, base, r - 4, Math.PI, 0); g.stroke(); g.setLineDash([]);
      const sway = S.still ? 0 : Math.sin(S.t * 1.4) * 1.6;
      for (let i = 0; i < n; i++) {
        const a0 = Math.PI + (i / n) * Math.PI, a1 = Math.PI + ((i + 1) / n) * Math.PI, gap = 0.012;
        const k = total ? Math.floor((i / n) * total) : -1;
        const kind = k < 0 ? "empty" : k < D.known ? "known" : k < D.known + D.missed ? "missed" : "new";
        const drop = kind === "missed" ? 7 + sway : 0;
        g.save(); g.translate(0, drop);
        g.beginPath(); g.arc(cx, base, R, a0 + gap, a1 - gap); g.arc(cx, base, r, a1 - gap, a0 + gap, true); g.closePath();
        g.fillStyle = kind === "known" ? I.rgba(green, 0.62) : kind === "missed" ? I.rgba(rose, 0.5) : kind === "new" ? I.rgba(A, 0.22) : I.rgba("#f6efe2", 0.08);
        g.fill(); g.strokeStyle = I.rgba("#f6efe2", kind === "empty" ? 0.18 : 0.55); g.lineWidth = 1; g.stroke();
        g.restore();
      }
      if (!total) I.text(g, "Each word you learn sets a stone", cx, base - r * 0.45, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.8 });
      else I.text(g, `${D.ex} exercise${D.ex === 1 ? "" : "s"}`, cx, base - r * 0.4, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.85 });
    },
  });
})();
