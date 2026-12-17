/* Artemis signature (2026-12-17): the paw prints. Each companion walks a line of prints across the courtyard, one print for each
   day of the last month it was cared for; a print turns rose when something is overdue. Words and counts only, never a score.
   Drawn only from Artemis's own private records, which never leave this browser. */
(function () {
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem("prometheus.artemis." + k) || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  PK.stage({
    label: "Paw prints: a trail for each companion, a print for each day of the last month it was cared for",
    height: [140, 160],
    data() {
      const cs = read("companions"), es = read("care"), from = new Date(Date.now() - 31 * 864e5).toISOString().slice(0, 10), day = new Date().toISOString().slice(0, 10);
      const rows = cs.slice(0, 4).map((c) => { const mine = es.filter((e) => e.companion === c.id); const days = new Set(mine.filter((e) => e.date >= from).map((e) => e.date)).size;
        const late = ["vet", "vaccine", "medicine"].some((t) => { const last = mine.filter((e) => e.type === t && e.due).sort((a, b) => b.date.localeCompare(a.date))[0]; return last && last.due < day && !mine.some((e) => e.type === t && e.date > last.date); });
        return { name: c.name, days, late }; });
      return { rows, n: cs.length, month: rows.reduce((s, r) => s + r.days, 0) };
    },
    readouts(D) { return [{ v: String(D.n), k: D.n === 1 ? "Companion" : "Companions" }, { v: String(D.month), k: "Days cared for, last month" }, { v: D.rows.some((r) => r.late) ? "Yes" : "No", k: "Anything overdue" }]; },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent;
      if (!D.rows.length) { I.text(g, "Add a companion and its trail begins here", w / 2, h / 2, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.85 }); return; }
      const rh = (h - 16) / D.rows.length;
      D.rows.forEach((r, i) => {
        const y = 10 + rh * (i + 0.5), n = Math.min(31, r.days), col = r.late ? "#ffb0a8" : A;
        I.text(g, r.name, 10, y, { size: 10, color: "#e7ecf5", alpha: 0.85 });
        for (let k = 0; k < n; k++) {
          const x = w * 0.22 + k * ((w * 0.74) / 31), yy = y + (k % 2 ? 4 : -4), a = S.still ? 0.8 : 0.45 + 0.45 * Math.max(0, Math.sin(S.t * 1.5 - k * 0.35));
          I.dot(g, x, yy, 3, col, a); for (let t = -1; t <= 1; t++) I.dot(g, x + t * 3, yy - 5, 1.3, col, a);
        }
      });
    },
  });
})();
