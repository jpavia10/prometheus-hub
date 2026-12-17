/* Chronicle signature (2026-12-17): the stair of hours. A step for each decade your memories touch, lit by how many it holds;
   the drafts wait as candles at the foot. Private: drawn only from Chronicle's own memories, in this browser. */
(function () {
  const C = window.CHRONICLE_MEMORIES;
  const read = () => { try { const v = JSON.parse(localStorage.getItem("prometheus.chronicle.memories") || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  PK.stage({
    label: "The stair of hours: a step for each decade your memories touch; drafts wait as candles at the foot",
    height: [140, 160],
    data() { const ms = read(), P = C ? C.periods(ms) : []; return { P, kept: ms.filter((m) => !m.draft).length, drafts: ms.filter((m) => m.draft && (m.title || m.text)).length, sources: ms.reduce((s, m) => s + ((m.sources || []).length), 0) }; },
    readouts(D) { return [{ v: String(D.kept), k: D.kept === 1 ? "Memory kept" : "Memories kept" }, { v: String(D.drafts), k: D.drafts === 1 ? "Draft" : "Drafts" }, { v: D.P.length ? `${D.P[0].decade}s–${D.P[D.P.length - 1].decade}s` : "—", k: "Spanning" }]; },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent, n = Math.min(10, D.P.length), max = Math.max(1, ...D.P.map((d) => d.count));
      if (!n) I.text(g, "Keep a memory and its decade becomes a step", w / 2, h * 0.4, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.85 });
      const sw = Math.min(70, (w * 0.8) / Math.max(1, n)), sh = Math.min(16, (h - 30) / Math.max(1, n)), x0 = w * 0.12;
      D.P.slice(-n).forEach((d, i) => {
        const x = x0 + i * sw, y = h - 14 - (i + 1) * sh, a = 0.25 + 0.65 * (d.count / max);
        g.fillStyle = I.rgba(A, a * 0.6); g.fillRect(x, y, sw - 2, (i + 1) * sh); g.fillStyle = I.rgba("#f6efe2", a); g.fillRect(x, y, sw - 2, 2);
        I.text(g, `${d.decade}s`, x + 4, y - 7, { size: 9, color: "#e7ecf5", alpha: 0.8 });
      });
      for (let k = 0; k < Math.min(8, D.drafts); k++) { const x = w * 0.88 + (k % 4) * 9, y = h - 16 - Math.floor(k / 4) * 12; g.fillStyle = I.rgba("#f3e7c9", 0.85); g.fillRect(x - 1.5, y - 6, 3, 8); I.halo(g, x, y - 9, 6, "#ffd58a", S.still ? 0.6 : 0.45 + 0.25 * Math.sin(S.t * 3 + k)); }
    },
  });
})();
