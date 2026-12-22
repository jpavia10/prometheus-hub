/* Privacy's older picture (kept with the list, 22 Dec 2026): every company is a light on the outer ring until you ask it; then it moves
   inward, and once its removal is recorded it goes dim in the middle. The ring shrinks as the list does. */
(function () {
  "use strict";
  const S = PK.store("privacy"), RING = { "not started": 1, "opt-out sent": 0.68, "recheck due": 0.84, "confirmed removed": 0.2 }, COL = { "not started": "#b9b2ff", "opt-out sent": "#f4d494", "recheck due": "#f0b07c", "confirmed removed": "#8fd8b4" }, SAY = { "not started": "not asked yet", "opt-out sent": "asked", "recheck due": "look again", "confirmed removed": "recorded as gone" };
  let pts = [], pick = null;
  (window.PRIVACY_STAGE_MOUNT || PK.stage)({
    label: "Every company on the list, from the outer ring (not asked) to the middle (recorded as gone). Tap a light for its name.",
    data() { const b = S.get("brokers", []), c = (s) => b.filter((x) => x.state === s).length; return { b, removed: c("confirmed removed"), sent: c("opt-out sent"), recheck: c("recheck due") }; },
    readouts() { return []; },
    draw(g, S, I) {
      const D = S.data, cx = S.w / 2, cy = S.h / 2, R = Math.min(S.w * 0.44, S.h * 0.42), n = Math.max(1, D.b.length), left = 1 - D.removed / n;
      I.halo(g, cx, cy, R * 1.2, "#8a86e0", 0.08 + 0.1 * left); for (const k of [1, 0.68, 0.2]) I.arc(g, cx, cy, R * k, 0, Math.PI * 2, "#dbbe83", 1, 0.16);
      I.arc(g, cx, cy, R * (0.35 + 0.65 * left) + (S.still ? 0 : Math.sin(S.t * 1.4) * 2), 0, Math.PI * 2, "#b9b2ff", 1.5, 0.45);
      pts = []; D.b.forEach((b, i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2 + (S.still ? 0 : S.t * 0.03), r = R * (RING[b.state] || 1) + (b.state === "confirmed removed" ? (i % 3) * 5 : 0), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, col = COL[b.state] || "#fbf1dd", dim = b.state === "confirmed removed"; I.halo(g, x, y, dim ? 6 : 11, col, dim ? 0.3 : 0.6); I.dot(g, x, y, dim ? 1.6 : 2.6, col, dim ? 0.6 : 1); pts.push({ x, y, b }); });
      const p = pick && pts.find((q) => q.b.id === pick); if (p) { I.arc(g, p.x, p.y, 8, 0, 7, "#fbf1dd", 1.5, 0.9); const say = I.fit(g, `${p.b.name}: ${SAY[p.b.state] || p.b.state}`, S.w - 24, 14, 500); I.text(g, say, cx, S.h - 12, { size: 14, align: "center", color: "#fbf1dd" }); }
    },
    tap(x, y) { let best = null, bd = 24 * 24; for (const p of pts) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = p; } } pick = best ? best.b.id : null; },
  });
})();
