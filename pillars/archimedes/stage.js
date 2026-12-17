/* Archimedes signature (2026-12-17): the lifting mill. The screw climbs from the pool to the trough, its pockets of water as full
   as the latest screw trial's buckets; beside it the balance rests where the latest balance trial left it. Drawn only from
   Archimedes's own trials. */
(function () {
  const list = () => { try { const v = JSON.parse(localStorage.getItem("prometheus.archimedes.trials") || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  PK.stage({
    label: "The lifting mill: a screw whose pockets fill as your latest screw trial, and a balance tilted as your latest balance trial",
    height: [140, 160],
    data() {
      const t = list(), sc = t.filter((x) => x.model === "screw"), lv = t.filter((x) => x.model === "lever");
      return { n: t.length, screw: sc[sc.length - 1] || null, lever: lv[lv.length - 1] || null, best: sc.reduce((m, x) => Math.max(m, x.measures.flowLmin || 0), 0) };
    },
    readouts(D) {
      return [{ v: String(D.n), k: D.n === 1 ? "Trial recorded" : "Trials recorded" },
        { v: D.best ? Math.round(D.best).toLocaleString() : "—", k: "L/min, best screw" },
        { v: D.lever ? (D.lever.measures.tips === "balanced" ? "Level" : D.lever.measures.tips === "left" ? "Left" : "Right") : "—", k: "Balance: side down" }];
    },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent;
      const th = ((D.screw ? D.screw.settings.angle : 30) * Math.PI) / 180, fill = D.screw ? Math.min(1, D.screw.measures.fill * 1.6) : 0.3;
      const ox = 16, oy = h - 14, len = Math.min(w * 0.55, (h - 30) / Math.sin(th)), R = 11;
      g.fillStyle = I.rgba("#6eb4f0", 0.3); g.fillRect(0, oy - 4, ox + 40, 18);
      g.save(); g.translate(ox, oy); g.rotate(-th);
      g.strokeStyle = I.rgba("#e8dcc0", 0.7); g.lineWidth = 1.2; g.strokeRect(0, -R, len, 2 * R);
      const step = 16, ph = S.still ? 0 : (S.t * 10) % step;
      for (let x = ph - step; x < len; x += step) {
        if (D.screw && !D.screw.measures.steep || !D.screw) { g.fillStyle = I.rgba("#6eb4f0", 0.7); g.fillRect(Math.max(0, x + 3), R - 2 * R * fill * 0.5, Math.max(0, Math.min(step - 6, len - x - 3)), 2 * R * fill * 0.5); }
        I.line(g, Math.max(0, Math.min(len, x)), -R, Math.max(0, Math.min(len, x + 8)), R, "#e8dcc0", 1.4, 0.9);
      }
      g.restore();
      /* the balance */
      const cx = w * 0.8, cy = h * 0.48, half = Math.min(w * 0.15, 110), ang = D.lever ? (D.lever.response[D.lever.response.length - 1] * Math.PI) / 180 : 0;
      g.fillStyle = I.rgba("#c9b48a", 0.8); g.beginPath(); g.moveTo(cx, cy + 3); g.lineTo(cx - 12, h - 14); g.lineTo(cx + 12, h - 14); g.closePath(); g.fill();
      const dx = Math.cos(ang) * half, dy = Math.sin(ang) * half;
      I.line(g, cx - dx, cy - dy, cx + dx, cy + dy, "#e8dcc0", 4, 0.95);
      I.dot(g, cx - dx, cy - dy + 10, 6, "#ffb36b", 0.9); I.dot(g, cx + dx, cy + dy + 10, 5, A, 0.9);
      if (!D.n) I.text(g, "Record a trial and the mill shows it", w * 0.5, 14, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.8 });
    },
  });
})();
