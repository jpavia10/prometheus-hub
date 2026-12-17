/* Ambrosia signature (2026-12-17): the bread oven. A loaf for each original recipe on the board; a scaled copy is a smaller or
   larger loaf beside its original; while you are cooking, the oven glows and the step you are on is marked on its door.
   Drawn only from Ambrosia's own recipes. */
(function () {
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem("prometheus.ambrosia." + k) || "null"); return v == null ? d : v; } catch (_) { return d; } };
  PK.stage({
    label: "The bread oven: a loaf for each recipe, scaled copies beside their originals; the oven glows while you cook",
    height: [140, 160],
    data() {
      const rs = read("recipes", []), c = read("cooking", null), list = Array.isArray(rs) ? rs : [];
      const r = c && list.find((x) => x.id === c.id);
      return { originals: list.filter((x) => !x.scaledFrom), copies: list.filter((x) => x.scaledFrom), cooking: r ? { title: r.title, step: c.step + 1, of: r.steps.length } : null };
    },
    readouts(D) { return [{ v: String(D.originals.length), k: D.originals.length === 1 ? "Recipe" : "Recipes" }, { v: String(D.copies.length), k: D.copies.length === 1 ? "Scaled copy" : "Scaled copies" }, { v: D.cooking ? `${D.cooking.step} of ${D.cooking.of}` : "—", k: "Cooking, step" }]; },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, ox = w * 0.78, oy = h * 0.55;
      g.fillStyle = I.rgba("#5a3b22", 0.85); g.beginPath(); g.arc(ox, oy, Math.min(56, h * 0.42), Math.PI, 0); g.lineTo(ox + Math.min(56, h * 0.42), oy + 30); g.lineTo(ox - Math.min(56, h * 0.42), oy + 30); g.closePath(); g.fill();
      const glow = D.cooking ? 0.55 + (S.still ? 0 : 0.2 * Math.sin(S.t * 2.4)) : 0.12;
      I.halo(g, ox, oy + 6, 34, "#ffb35a", glow); g.fillStyle = I.rgba("#140c06", 0.9); g.beginPath(); g.arc(ox, oy + 12, 18, Math.PI, 0); g.lineTo(ox + 18, oy + 22); g.lineTo(ox - 18, oy + 22); g.closePath(); g.fill();
      if (D.cooking) I.text(g, `step ${D.cooking.step}`, ox, oy + 40, { size: 10, align: "center", color: "#ffe2b3", alpha: 0.9 });
      let x = w * 0.08; const by = h * 0.72;
      I.line(g, w * 0.05, by + 10, w * 0.62, by + 10, "#c9a879", 3, 0.6);
      if (!D.originals.length) I.text(g, "Write a recipe and its loaf comes out of the oven", w * 0.33, by - 16, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.85 });
      D.originals.slice(0, 8).forEach((r) => {
        const loaf = (cx, s, a) => { g.fillStyle = I.rgba("#d79a4e", a); g.beginPath(); g.ellipse(cx, by, 14 * s, 9 * s, 0, Math.PI, 0); g.fill(); g.strokeStyle = I.rgba("#7a4a1c", a); g.lineWidth = 1; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(cx + k * 6 * s - 3 * s, by - 6 * s); g.lineTo(cx + k * 6 * s + 3 * s, by - 2 * s); g.stroke(); } };
        loaf(x, 1, 0.95); x += 32;
        D.copies.filter((c) => c.scaledFrom === r.id).slice(0, 2).forEach((c) => { const s = Math.max(0.5, Math.min(1.6, Math.sqrt(c.factor || 1))); loaf(x, s, 0.7); x += 30 * s + 4; });
      });
    },
  });
})();
