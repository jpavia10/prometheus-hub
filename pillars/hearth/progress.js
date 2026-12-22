/* How far a renovation project has come, 0 to 100 (22 Dec 2026). The deck refurbish counts the deck's stages; any other project
   counts its own steps. A project marked done is 100. A project marked under way with no steps listed has no measure yet: it counts
   as 0 and says "under way", where it used to claim 40% that nobody had measured. */
(function (root) {
  "use strict";
  function progress(p, deck) {
    if (deck) return { pct: deck.total ? Math.round((deck.done / deck.total) * 100) : 0, measured: true };
    const t = (p && p.tasks) || [];
    if (t.length) return { pct: Math.round((t.filter((x) => x.done).length / t.length) * 100), measured: true };
    if (p && p.status === "completed") return { pct: 100, measured: true };
    return { pct: 0, measured: false, underway: !!(p && p.status === "in-progress") };
  }
  const api = { progress };
  if (typeof module === "object" && module.exports) module.exports = api; else root.HEARTH_PROGRESS = api;
})(typeof window !== "undefined" ? window : globalThis);
