/* Daedalus signature (2026-12-17): the gear train. One cog for each device in use, sized by how much has been done to it; the
   retired ones lie still at the side. The train turns slowly; a cog serviced in the last month carries a brass light. Drawn
   only from Daedalus's own ledger. */
(function () {
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem("prometheus.daedalus." + k) || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  PK.stage({
    label: "The gear train: a cog for each device in use, larger for a longer history; retired ones rest at the side",
    height: [140, 160],
    data() {
      const ds = read("devices"), ev = read("events"), month = new Date(Date.now() - 31 * 864e5).toISOString().slice(0, 10);
      const live = ds.filter((d) => !d.retired).map((d) => ({ d, n: ev.filter((e) => e.device === d.id).length, fresh: ev.some((e) => e.device === d.id && e.date >= month) }));
      return { live, retired: ds.length - live.length, events: ev.length, warranty: ds.filter((d) => !d.retired && d.warranty && d.warranty >= new Date().toISOString().slice(0, 10)).length };
    },
    readouts(D) { return [{ v: String(D.live.length), k: D.live.length === 1 ? "Device in use" : "Devices in use" }, { v: String(D.events), k: D.events === 1 ? "Service logged" : "Services logged" }, { v: String(D.warranty), k: "Under warranty" }]; },
    draw(g, S, I) {
      const D = S.data, w = S.w, h = S.h, A = S.accent, n = Math.min(10, D.live.length);
      const cog = (x, y, r, ang, col, a) => { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); const t = Math.max(6, Math.round(r / 3)); for (let i = 0; i < t * 2; i++) { const rr = i % 2 ? r : r * 0.82, an = (i / (t * 2)) * Math.PI * 2; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fillStyle = I.rgba(col, a); g.fill(); g.beginPath(); g.arc(0, 0, r * 0.28, 0, Math.PI * 2); g.fillStyle = I.rgba("#0b0f18", 0.9); g.fill(); g.restore(); };
      if (!n) { I.text(g, "Add a device and its cog joins the train", w / 2, h / 2, { size: 10, align: "center", color: "#e7ecf5", alpha: 0.85 }); }
      let x = w * 0.14; const y = h * 0.52, t = S.still ? 0 : S.t * 0.35;
      D.live.slice(0, n).forEach((o, i) => { const r = Math.min(h * 0.36, 12 + Math.sqrt(o.n) * 6); cog(x, y + (i % 2 ? 6 : -6), r, (i % 2 ? -t : t) * (20 / r), o.fresh ? "#d9b46a" : "#c9cfdb", o.fresh ? 0.9 : 0.55); if (o.fresh) I.dot(g, x, y + (i % 2 ? 6 : -6), 3, A, 0.95); x += r * 1.75; });
      for (let k = 0; k < Math.min(6, D.retired); k++) cog(w - 18 - k * 16, h - 16, 7, 0.3 * k, "#8a8f99", 0.45);
    },
  });
})();
