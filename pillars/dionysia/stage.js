/* Dionysia signature (2026-12-17): the velvet circle. Curtains frame the screen; along its foot the program runs as a filmstrip,
   one frame per clip, each filled as far as you have watched it, the one you are in lit. Drawn only from Dionysia's program. */
(function () {
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem("prometheus.dionysia." + k) || "null"); return v == null ? d : v; } catch (_) { return d; } };
  PK.stage({
    label: "The velvet circle: the program as a filmstrip under the screen, each frame filled as far as you have watched",
    height: [140, 160],
    data() {
      const clips = read("clips", []), order = read("order", []), heads = read("playheads", {}), last = read("last", null);
      const list = (Array.isArray(order) ? order : []).map((id) => (Array.isArray(clips) ? clips : []).find((c) => c.id === id)).filter(Boolean);
      const total = list.reduce((s, c) => s + (c.duration || 0), 0);
      return { list, heads: heads || {}, now: last && last.id, total, title: (list.find((c) => last && c.id === last.id) || {}).title };
    },
    readouts(D) {
      const fmt = (s) => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; };
      return [{ v: String(D.list.length), k: D.list.length === 1 ? "Clip in the program" : "Clips in the program" }, { v: D.total ? fmt(D.total) : "—", k: "Running time" }, { v: D.title || "—", k: "Last watched" }];
    },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent;
      const sx = w * 0.18, sw = w * 0.64, sy = 10, sh = h * 0.5;
      g.fillStyle = I.rgba("#5a0f1c", 0.75); g.fillRect(0, 0, sx, h); g.fillRect(sx + sw, 0, w - sx - sw, h);
      for (let x = 6; x < sx; x += 14) I.line(g, x, 0, x + (S.still ? 0 : Math.sin(S.t * 0.4 + x) * 1.5), h, "#2a0509", 2, 0.5);
      for (let x = sx + sw + 6; x < w; x += 14) I.line(g, x, 0, x + (S.still ? 0 : Math.sin(S.t * 0.4 + x) * 1.5), h, "#2a0509", 2, 0.5);
      const gr = g.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, I.rgba("#e8eefc", 0.18)); gr.addColorStop(1, I.rgba("#e8eefc", 0.05)); g.fillStyle = gr; g.fillRect(sx, sy, sw, sh);
      if (!D.list.length) { I.text(g, "Open a video and the program runs here", w / 2, sy + sh / 2, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.85 }); return; }
      const n = D.list.length, fy = sy + sh + 12, fh = Math.min(28, h - fy - 8), fw = Math.min(46, (sw - (n - 1) * 4) / n), x0 = w / 2 - (n * fw + (n - 1) * 4) / 2;
      D.list.forEach((c, i) => {
        const x = x0 + i * (fw + 4), t = D.heads[c.id] || 0, p = c.duration ? Math.min(1, t / c.duration) : 0, on = c.id === D.now;
        g.fillStyle = I.rgba("#11151f", 0.9); g.fillRect(x, fy, fw, fh);
        g.fillStyle = I.rgba(A, on ? 0.75 : 0.4); g.fillRect(x, fy, fw * p, fh);
        g.strokeStyle = I.rgba("#f6efe2", on ? 0.95 : 0.4); g.lineWidth = on ? 1.6 : 1; g.strokeRect(x, fy, fw, fh);
      });
      if (D.title) I.text(g, D.title.length > 40 ? D.title.slice(0, 39) + "…" : D.title, w / 2, sy + sh / 2, { size: 11, align: "center", color: "#ffffff", alpha: 0.9 });
    },
  });
})();
