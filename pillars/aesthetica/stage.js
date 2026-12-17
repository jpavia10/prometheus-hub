/* Aesthetica signature (2026-12-17): the mosaic wall. The current exhibition is laid in tesserae, one small square of colour per
   work in its order, the one the walk stopped at lit; the rest of the collection lies loose below. Drawn only from Aesthetica's
   own exhibitions. */
(function () {
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem("prometheus.aesthetica." + k) || "null"); return v == null ? d : v; } catch (_) { return d; } };
  PK.stage({
    label: "The mosaic wall: the current exhibition laid in tesserae, one for each work in order; the walk's place is lit",
    height: [140, 160],
    data() {
      const rooms = read("rooms", []), works = read("works", []), cur = read("current", null);
      const r = (Array.isArray(rooms) ? rooms : []).find((x) => x.id === cur) || (Array.isArray(rooms) ? rooms[0] : null);
      return { r, works: Array.isArray(works) ? works.length : 0, rooms: Array.isArray(rooms) ? rooms.length : 0 };
    },
    readouts(D) {
      return [{ v: D.r ? D.r.title : "—", k: "Exhibition" }, { v: D.r ? String(D.r.works.length) : "0", k: "Works hung" }, { v: String(D.works), k: "In the collection" }];
    },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent;
      const hues = [28, 205, 340, 48, 160, 265, 12, 190];
      const n = D.r ? D.r.works.length : 0, size = Math.max(8, Math.min(22, (w - 60) / Math.max(8, n) - 4)), x0 = w / 2 - (Math.max(1, n) * (size + 4)) / 2, y = h * 0.34;
      if (!n) I.text(g, "Hang pictures and the wall is laid", w / 2, y + 8, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.85 });
      for (let i = 0; i < n; i++) {
        const on = i === (D.r.walkAt || 0), x = x0 + i * (size + 4), lift = on && !S.still ? Math.sin(S.t * 2) * 1.2 : 0;
        g.fillStyle = `hsla(${hues[i % hues.length]}, 55%, ${on ? 62 : 46}%, ${on ? 0.95 : 0.7})`; g.fillRect(x, y - lift, size, size);
        if (on) { g.strokeStyle = I.rgba(A, 0.95); g.lineWidth = 1.5; g.strokeRect(x - 2, y - 2 - lift, size + 4, size + 4); }
      }
      const loose = Math.min(40, Math.max(0, D.works - n));
      for (let k = 0; k < loose; k++) { const x = 20 + ((k * 37) % (w - 40)), yy = h - 22 + ((k * 13) % 10); g.fillStyle = `hsla(${hues[k % hues.length]}, 30%, 40%, 0.45)`; g.fillRect(x, yy, 6, 6); }
    },
  });
})();
