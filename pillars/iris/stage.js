/* Iris signature (2026-12-17): the easel. Two canvases overlap under a wipe that drifts across them; each recorded decision
   is a small framed study on the wall, lit where the kept version stands. Drawn only from Iris's own decisions. */
(function () {
  const list = () => { try { const v = JSON.parse(localStorage.getItem("prometheus.iris.decisions") || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  PK.stage({
    label: "The easel: two versions under a wipe, and a framed study on the wall for every decision kept",
    height: [140, 160],
    data() { const d = list(); return { d, a: d.filter((x) => x.choice === "a").length, b: d.filter((x) => x.choice === "b").length, both: d.filter((x) => x.choice === "both").length }; },
    readouts(D) {
      return [{ v: String(D.d.length), k: D.d.length === 1 ? "Decision recorded" : "Decisions recorded" },
        { v: D.d.length ? `${D.a} · ${D.b}` : "—", k: "Kept A · kept B" },
        { v: D.d.length ? new Date(D.d[D.d.length - 1].at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—", k: "Latest" }];
    },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent, green = "#8ce6a0";
      const fw = Math.min(w * 0.46, 260), fh = h - 40, x0 = w * 0.3 - fw / 2, y0 = 14;
      const t = S.still ? 0.5 : 0.5 + 0.32 * Math.sin(S.t * 0.6);
      const paint = (x, y, ww, hh, hue, a) => { const gr = g.createLinearGradient(x, y, x + ww, y + hh); gr.addColorStop(0, `hsla(${hue},55%,62%,${a})`); gr.addColorStop(1, `hsla(${hue + 40},45%,32%,${a})`); g.fillStyle = gr; g.fillRect(x, y, ww, hh); };
      paint(x0, y0, fw, fh, 200, 0.55);
      g.save(); g.beginPath(); g.rect(x0 + fw * t, y0, fw * (1 - t), fh); g.clip(); paint(x0, y0, fw, fh, 28, 0.6); g.restore();
      g.strokeStyle = I.rgba("#f6efe2", 0.85); g.lineWidth = 1.4; g.strokeRect(x0, y0, fw, fh);
      I.line(g, x0 + fw * t, y0 - 4, x0 + fw * t, y0 + fh + 4, "#f6efe2", 2, 0.95); I.dot(g, x0 + fw * t, y0 + fh / 2, 7, "#f6efe2", 0.95);
      I.text(g, "A", x0 + 8, y0 + 12, { size: 10, weight: 700, color: "#ffffff" }); I.text(g, "B", x0 + fw - 8, y0 + 12, { size: 10, weight: 700, color: "#ffffff", align: "right" });
      /* the wall of decisions */
      const wx = x0 + fw + 28, room = w - wx - 12, n = D.d.length, s = Math.max(14, Math.min(34, Math.sqrt((room * fh) / Math.max(1, n)) - 6)), cols = Math.max(1, Math.floor(room / (s + 6)));
      if (!n) I.text(g, "Each decision you record hangs here", wx + room / 2, y0 + fh / 2, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.8 });
      D.d.slice(-cols * Math.floor(fh / (s + 6))).forEach((d, i) => {
        const x = wx + (i % cols) * (s + 6), y = y0 + Math.floor(i / cols) * (s + 6);
        g.fillStyle = I.rgba(A, 0.14); g.fillRect(x, y, s, s);
        const k = d.choice === "a" ? [0, 0.5] : d.choice === "b" ? [0.5, 1] : d.choice === "both" ? [0, 1] : null;
        if (k) { g.fillStyle = I.rgba(green, 0.7); g.fillRect(x + s * k[0], y, s * (k[1] - k[0]), s); }
        g.strokeStyle = I.rgba("#f6efe2", 0.5); g.lineWidth = 1; g.strokeRect(x, y, s, s);
      });
    },
  });
})();
