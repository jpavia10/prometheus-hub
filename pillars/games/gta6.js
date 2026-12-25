/* Games: Grand Theft Auto VI on the record (2026-11-19), from window.GAMES_GTA6 (gta6-facts.js). Folded under the GTA VI card since
   22 Dec 2026 (second room): twenty rows were a wall in the middle of your arcade. */
(function () {
  const F = window.GAMES_GTA6, PK = window.PK; if (!F || !PK || !PK.ref) return;
  function start() {
    const app = document.getElementById("app"); if (!app) return;
    const grid = PK.h("section.grid.g-facts"), count = app.querySelector(".g-count");
    const fold = PK.h("details.place-more.g-facts-fold", { id: "g-facts" }, PK.h("summary", null, PK.h("b", null, "GTA VI, from Rockstar"), PK.h("span", null, "Twenty facts from Rockstar's pages and the PlayStation and Xbox stores")), grid);
    if (count) count.after(fold); else app.append(fold);
    PK.ref(PK.refPanel(grid, { title: "Grand Theft Auto VI, from Rockstar", sub: "What each page says, word for word, with a link to it." }), {
      rows: F, title: (r) => r.topic, value: (r) => r.fact, meta: (r) => [r.posted ? "posted " + r.posted : null], url: (r) => r.url, quote: (r) => r.quote,
      note: "Pages opened 19 Nov 2026. Where Rockstar doesn't say (GTA Online's date, photo mode, cross-progression), the row says so.",
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
