/* Continuity's older picture (kept with the list, 22 Dec 2026): a ring that fills as the list of where things are gets recorded. It
   reads window.CONTINUITY.data(), which says nothing about the list while the vault is locked, so then the ring says only that. */
(function () {
  "use strict";
  (window.CONTINUITY_STAGE_MOUNT || PK.stage)({
    label: "How much of the list of where things are is recorded, shown only while the vault is open",
    data() { return window.CONTINUITY ? window.CONTINUITY.data() : { sections: [], pct: null, vault: null, unlocked: false }; },
    readouts(D) {
      if (!D.unlocked) return []; const n = (s) => D.sections.filter((x) => x.status === s).length;
      return [{ v: n("ready"), k: "Recorded", tone: n("ready") ? "good" : "" }, { v: n("partial"), k: "Partly recorded" }, { v: n("missing"), k: "Not recorded", tone: n("missing") ? "warn" : "" }];
    },
    draw(g, S, I) {
      const D = S.data, cx = S.w / 2, cy = S.h / 2, R = Math.min(S.w * 0.42, S.h * 0.42), open = D.unlocked, gold = "#f4d494", f = open ? (D.pct || 0) / 100 : 0;
      I.arc(g, cx, cy, R, 0, Math.PI * 2, "#dbbe83", 9, 0.12); I.arc(g, cx, cy, R * 0.8, 0, Math.PI * 2, "#dbbe83", 1, 0.2);
      if (f > 0) { I.glow(g, gold, 14); I.arc(g, cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f, gold, 9, 0.95); I.noGlow(g); }
      const list = open ? D.sections.slice(0, 40) : []; list.forEach((s, i) => { const a = -Math.PI / 2 + (i + 0.5) / list.length * Math.PI * 2; I.dot(g, cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8, 3.4, s.status === "ready" ? "#8fe0b0" : s.status === "partial" ? gold : "#e88b7d", 1); });
      I.text(g, open ? (D.sections.length ? `${D.pct}%` : "Empty") : D.vault ? "Locked" : "No vault yet", cx, cy - (open && D.sections.length ? 8 : 0), { size: open ? 34 : 20, weight: 400, align: "center", color: "#fbf1dd", font: "Georgia, serif" });
      if (open && D.sections.length) I.text(g, "of the list recorded", cx, cy + 20, { size: 14, align: "center", color: "#cfc6b4" });
    },
  });
})();
