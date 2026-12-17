/* Demeter signature (2026-12-17): the raised bed. Each bed is a row of soil; each planting growing in it a stem, taller as it
   nears its harvest date; a bed watered in the last three days glistens. Drawn only from Demeter's own ledger. */
(function () {
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem("prometheus.demeter." + k) || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  PK.stage({
    label: "The raised bed: a row for each bed, a stem for each planting growing, the watered ones glistening",
    height: [140, 160],
    data() {
      const beds = read("beds"), ps = read("plantings"), cs = read("care"), day = new Date().toISOString().slice(0, 10), d3 = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
      const rows = beds.slice(0, 5).map((b) => ({ b, growing: ps.filter((p) => p.bed === b.id && !p.ended && p.date <= day), wet: cs.some((c) => c.bed === b.id && c.type === "water" && c.date >= d3) }));
      const growing = ps.filter((p) => !p.ended && p.date <= day).length, harvests = cs.filter((c) => c.type === "harvest").length;
      return { rows, beds: beds.length, growing, harvests, day };
    },
    readouts(D) { return [{ v: String(D.beds), k: D.beds === 1 ? "Bed" : "Beds" }, { v: String(D.growing), k: "Growing now" }, { v: String(D.harvests), k: D.harvests === 1 ? "Harvest logged" : "Harvests logged" }]; },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent;
      if (!D.rows.length) { I.text(g, "Add a bed and it is dug here", w / 2, h / 2, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.85 }); return; }
      const rh = Math.min(26, (h - 20) / D.rows.length);
      D.rows.forEach((r, i) => {
        const y = 12 + (i + 1) * rh, x0 = w * 0.1, x1 = w * 0.9;
        g.fillStyle = I.rgba(r.wet ? "#3b2a1c" : "#5a3f26", 0.85); g.fillRect(x0, y - 4, x1 - x0, 6);
        if (r.wet) for (let k = 0; k < 6; k++) I.dot(g, x0 + ((k * 97 + i * 31) % (x1 - x0)), y - 2, 1.3, "#bfe6ff", 0.7 + (S.still ? 0 : 0.3 * Math.sin(S.t * 2 + k)));
        r.growing.slice(0, 14).forEach((p, k) => {
          const x = x0 + ((k + 0.5) * (x1 - x0)) / Math.max(6, r.growing.length), age = (Date.parse(D.day) - Date.parse(p.date)) / 864e5, frac = p.days ? Math.min(1, age / p.days) : 0.5, sh = 4 + frac * (rh - 6);
          const sway = S.still ? 0 : Math.sin(S.t * 1.2 + k + i) * 1.2;
          I.line(g, x, y - 4, x + sway, y - 4 - sh, "#8ce6a0", 1.5, 0.9); I.dot(g, x + sway, y - 4 - sh, frac >= 1 ? 3 : 2, frac >= 1 ? "#ffb36b" : "#c8f5d3", 0.95);
        });
      });
    },
  });
})();
