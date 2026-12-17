/* Calliope signature (2026-12-17): the lectern. An open book in lamplight; its right page fills with lines as far as the text
   you are reading has gone, and a gold ribbon hangs from the top for every passage you marked in it. Beside the book, the desk:
   one spine per text, its height its length, lit to how much of it is read. Drawn only from Calliope's own records. */
(function () {
  const list = (k) => { try { const v = JSON.parse(localStorage.getItem("prometheus.calliope." + k) || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  PK.stage({
    label: "The lectern: the book you're reading, filled to where you are, a ribbon for each marked passage, and every text on the desk as a spine",
    height: [150, 170],
    data() {
      const shelf = list("shelf"), marks = list("marks");
      let last = null; try { last = JSON.parse(localStorage.getItem("prometheus.calliope.last") || "null"); } catch (_) { last = null; }
      const cur = (last && shelf.find((s) => s.textId === last.textId)) || shelf.slice().sort((a, b) => String(b.readAt || "").localeCompare(String(a.readAt || "")))[0] || null;
      return { shelf, marks, cur, curMarks: cur ? marks.filter((m) => m.textId === cur.textId) : [] };
    },
    readouts(D) {
      return [
        D.cur ? { v: (D.cur.pct || 0) + "%", k: D.cur.title.slice(0, 28) } : { v: "—", k: "Nothing open yet" },
        { v: String(D.shelf.length), k: D.shelf.length === 1 ? "Text on the desk" : "Texts on the desk" },
        { v: String(D.marks.length), k: D.marks.length === 1 ? "Marked passage" : "Marked passages" },
      ];
    },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent, gold = "#f0c98a";
      const bw = Math.min(w * 0.56, 300), cx = w * (D.shelf.length ? 0.4 : 0.5), top = 16, bh = h - 34, L = cx - bw / 2, R = cx + bw / 2;
      I.halo(g, cx, top + bh * 0.3, bw * 0.75, gold, S.still ? 0.16 : 0.13 + 0.03 * Math.sin(S.t * 1.3));
      /* the pages: two gently curved leaves */
      const page = (x0, x1, dir) => { g.beginPath(); g.moveTo(cx, top + 6); g.quadraticCurveTo((cx + x0) / 2, top - 2, x0, top + 4); g.lineTo(x1, top + bh - 4); g.quadraticCurveTo((cx + x1) / 2, top + bh - 10, cx, top + bh); g.closePath(); };
      g.fillStyle = I.rgba("#f3e8d0", 0.13); page(L, L, -1); g.fill(); page(R, R, 1); g.fill();
      g.strokeStyle = I.rgba(gold, 0.55); g.lineWidth = 1.2; page(L, L, -1); g.stroke(); page(R, R, 1); g.stroke();
      I.line(g, cx, top + 6, cx, top + bh, gold, 1, 0.5);
      /* lines of text: the left page is full, the right fills to the reading place */
      const rows = Math.max(6, Math.floor((bh - 20) / 9)), pct = D.cur ? Math.max(0, Math.min(100, D.cur.pct || 0)) / 100 : 0;
      const rnd = I.rand(D.cur ? D.cur.textId.length * 97 + (D.cur.blocks || 7) : 7);
      for (let i = 0; i < rows; i++) {
        const y = top + 14 + i * ((bh - 24) / rows), lw = (bw / 2 - 26) * (0.7 + 0.3 * rnd());
        I.line(g, L + 12, y, L + 12 + lw, y, "#f6efe2", 1.4, D.cur ? 0.38 : 0.12);
        const done = (i + 1) / rows <= pct + 1e-6, here = !done && i / rows < pct;
        I.line(g, cx + 12, y, cx + 12 + lw * (here ? (pct * rows - i) : 1), y, done || here ? "#f6efe2" : "#f6efe2", 1.4, done || here ? 0.42 : 0.08);
        if (here) { I.glow(g, gold, 8); I.dot(g, cx + 12 + lw * (pct * rows - i), y, 2.2, gold, 0.95); I.noGlow(g); }
      }
      /* ribbons: one per marked passage in this text, placed by where it falls */
      const n = D.curMarks.length, blocks = Math.max(1, D.cur ? D.cur.blocks || 1 : 1);
      D.curMarks.slice(0, 12).forEach((m, i) => {
        const x = cx + 10 + (bw / 2 - 20) * Math.min(1, m.b / blocks), sway = S.still ? 0 : Math.sin(S.t * 1.1 + i) * 1.5;
        g.beginPath(); g.moveTo(x, top); g.lineTo(x + sway, top + bh + 8); g.lineTo(x + 3 + sway, top + bh + 4); g.lineTo(x + 6 + sway, top + bh + 8); g.lineTo(x + 6, top); g.closePath();
        g.fillStyle = I.rgba(gold, 0.75); g.fill();
      });
      if (!D.cur) I.text(g, "Open a text and its pages fill as you read", cx, top + bh / 2, { size: 10.5, align: "center", color: "#efe6d4", alpha: 0.85 });
      else I.text(g, I.fit(g, D.cur.title, bw, 10, 600), cx, h - 8, { size: 10, weight: 600, align: "center", color: "#ffffff", alpha: 0.85 });
      /* the desk: a spine per text */
      if (D.shelf.length) {
        const x0 = R + 26, room = w - x0 - 12, sw = Math.max(6, Math.min(16, room / Math.max(1, D.shelf.length) - 4)), maxB = Math.max(...D.shelf.map((s) => s.blocks || 1));
        D.shelf.slice(0, Math.floor(room / (sw + 4))).forEach((s, i) => {
          const sh = 26 + (bh - 26) * Math.sqrt((s.blocks || 1) / maxB), x = x0 + i * (sw + 4), y = top + bh - sh;
          g.fillStyle = I.rgba(A, 0.18); g.fillRect(x, y, sw, sh);
          g.fillStyle = I.rgba(gold, 0.7); g.fillRect(x, y + sh * (1 - (s.pct || 0) / 100), sw, sh * (s.pct || 0) / 100);
          if (D.cur && s.textId === D.cur.textId) { g.strokeStyle = I.rgba("#ffffff", 0.8); g.lineWidth = 1; g.strokeRect(x - 1, y - 1, sw + 2, sh + 2); }
        });
      }
    },
  });
})();
