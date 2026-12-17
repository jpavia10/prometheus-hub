/* Orpheus signature (2026-12-17): the harp. One string for each track in the queue, longer for a longer track, in the queue's
   order; the selected string is lit and trembles while it plays. Drawn only from Orpheus's queue. */
(function () {
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem("prometheus.orpheus." + k) || "null"); return v == null ? d : v; } catch (_) { return d; } };
  PK.stage({
    label: "The harp: a string for each track in your queue; the one you chose is lit",
    height: [140, 160],
    data() {
      const tracks = read("tracks", []), order = read("order", []), sel = read("selected", null);
      const list = (Array.isArray(order) ? order : []).map((id) => (Array.isArray(tracks) ? tracks : []).find((c) => c.id === id)).filter(Boolean);
      return { list, sel: sel && sel.id, title: (list.find((c) => sel && c.id === sel.id) || {}).title, total: list.reduce((s, c) => s + (c.duration || 0), 0), playing: document.body.classList.contains("or-playing") };
    },
    readouts(D) {
      const m = Math.round((D.total || 0) / 60);
      return [{ v: String(D.list.length), k: D.list.length === 1 ? "Track in the queue" : "Tracks in the queue" }, { v: D.total ? (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`) : "—", k: "Listening time" }, { v: D.title || "—", k: "Selected" }];
    },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent, playing = document.body.classList.contains("or-playing");
      const x0 = w * 0.22, x1 = w * 0.78, top = 14, base = h - 12;
      g.strokeStyle = I.rgba("#d9b46a", 0.85); g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 10, base); g.quadraticCurveTo(w / 2, top - 30, x1 + 10, top + 6); g.stroke();
      I.line(g, x0 - 10, base, x0 - 10, top + 20, "#d9b46a", 4, 0.85); I.line(g, x0 - 10, base, x1 + 10, base, "#d9b46a", 3, 0.6);
      const n = Math.max(1, Math.min(32, D.list.length)), maxD = Math.max(1, ...D.list.map((c) => c.duration || 1));
      if (!D.list.length) { I.text(g, "Open music and the harp is strung", w / 2, h / 2, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.85 }); return; }
      D.list.slice(0, 32).forEach((c, i) => {
        const x = x0 + ((x1 - x0) * (i + 0.5)) / n, len = (base - top - 22) * (0.35 + 0.65 * ((c.duration || maxD * 0.5) / maxD)), on = c.id === D.sel;
        const wob = on && playing && !S.still ? Math.sin(S.t * 40) * 1.6 : 0;
        g.strokeStyle = I.rgba(on ? A : "#f3e7c9", on ? 0.95 : 0.55); g.lineWidth = on ? 2 : 1;
        g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + wob, base - len / 2, x, base - len); g.stroke();
        if (on) I.dot(g, x, base - len, 3, A, 0.9);
      });
    },
  });
})();
