/* Quartermaster signature visual: Mountain-to-Valley Elevation & Cargo Dispatch Profile.
   Left = 4,100+ ft mountain summit base; descending curve = Tejon/Grapevine & Santa Clarita pass grades;
   nodes = each supply corridor sized by queued stop count. Tap a node to filter stops below. */
(function () {
  if (!window.PK || !PK.stage) return;
  let hitZones = [];

  const stage = (window.QM_STAGE_MOUNT || PK.stage)({
    height: [190, 240],
    label: "Mountain-to-valley supply dispatch profile: tap any corridor node to filter open pickup stops.",
    data() { return window.QUARTERMASTER ? window.QUARTERMASTER.data() : null; },
    readouts(D) {
      const nodes = Array.isArray(D && D.nodes) ? D.nodes : [];
      const totalSaved = nodes.reduce((s, n) => s + (n.savings || 0), 0);
      return [
        { v: String((D && D.openCount) || 0), k: "Queued Stops" },
        { v: String((D && D.deficitCount) || 0), k: "Below Par" },
        { v: `${Number((D && D.mpg) || 34).toFixed(1)} MPG`, k: "Vehicle Basis" },
        { v: `$${Math.round(totalSaved)}`, k: "Bundle Savings" },
      ];
    },
    draw(g, S) {
      hitZones = [];
      const D = S.data || { nodes: [] };
      const w = Math.max(120, Number(S.w) || 320);
      const h = Math.max(120, Number(S.h) || 190);
      const t = Number(S.t) || 0;
      const padX = Math.max(24, w * 0.07);
      const topY = 34;
      const botY = Math.max(topY + 20, h - 34);

      // Subtle elevation grid lines
      g.save();
      g.strokeStyle = "rgba(180, 215, 255, 0.08)";
      g.lineWidth = 1;
      for (let i = 0; i <= 3; i++) {
        const y = topY + ((botY - topY) * i) / 3;
        g.beginPath(); g.moveTo(padX, y); g.lineTo(w - padX, y); g.stroke();
      }

      // Mountain ridge to valley grade curve
      const pts = [
        [padX, topY + 12],
        [padX + (w - 2 * padX) * 0.22, topY + (botY - topY) * 0.2],
        [padX + (w - 2 * padX) * 0.5, topY + (botY - topY) * 0.68],
        [padX + (w - 2 * padX) * 0.76, botY - 8],
        [w - padX, botY - 4],
      ];

      const grad = g.createLinearGradient(0, topY, 0, botY);
      grad.addColorStop(0, "rgba(92, 214, 184, 0.22)");
      grad.addColorStop(1, "rgba(127, 184, 255, 0.02)");
      g.beginPath();
      g.moveTo(pts[0][0], botY + 8);
      pts.forEach(([x, y]) => g.lineTo(x, y));
      g.lineTo(pts[pts.length - 1][0], botY + 8);
      g.closePath();
      g.fillStyle = grad;
      g.fill();

      g.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
      g.strokeStyle = "rgba(92, 214, 184, 0.85)";
      g.lineWidth = 2.2;
      g.stroke();

      // Animated pulse along the pass descent
      const phase = ((t * 0.28) % 1 + 1) % 1;
      const segIdx = Math.min(pts.length - 2, Math.floor(phase * (pts.length - 1)));
      const localT = phase * (pts.length - 1) - segIdx;
      const px = pts[segIdx][0] + (pts[segIdx + 1][0] - pts[segIdx][0]) * localT;
      const py = pts[segIdx][1] + (pts[segIdx + 1][1] - pts[segIdx][1]) * localT;
      g.beginPath();
      g.arc(px, py, 4.5, 0, Math.PI * 2);
      g.fillStyle = "#ffffff";
      g.fill();

      // Home Summit anchor + Corridor nodes
      const layout = [
        { id: "local", x: pts[1][0], y: pts[1][1], short: "Local Post" },
        { id: "valencia", x: pts[2][0], y: pts[2][1], short: "Valencia 74mi" },
        { id: "bakersfield", x: pts[3][0], y: pts[3][1], short: "Bakersfield 84mi" },
        { id: "ship", x: pts[4][0], y: topY + 26, short: "Shipped" },
      ];

      // Summit marker
      g.fillStyle = "rgba(235, 245, 255, 0.9)";
      g.font = "500 11px Outfit, system-ui, sans-serif";
      g.fillText("4,100 ft Base", pts[0][0], pts[0][1] - 10);
      g.beginPath(); g.arc(pts[0][0], pts[0][1], 5, 0, Math.PI * 2); g.fillStyle = "#5cd6b8"; g.fill();

      layout.forEach((L) => {
        const nd = D.nodes.find((n) => n.id === L.id) || { count: 0, active: false };
        const r = 8 + Math.min(10, nd.count * 2.6);
        hitZones.push({ id: L.id, x: L.x, y: L.y, r: Math.max(22, r + 10) });

        if (nd.count > 0 || nd.active) {
          g.beginPath();
          g.arc(L.x, L.y, r + 5, 0, Math.PI * 2);
          g.fillStyle = nd.active ? "rgba(92, 214, 184, 0.32)" : "rgba(127, 184, 255, 0.16)";
          g.fill();
        }
        g.beginPath();
        g.arc(L.x, L.y, r, 0, Math.PI * 2);
        g.fillStyle = nd.active ? "#5cd6b8" : nd.count > 0 ? "#7fb8ff" : "rgba(180, 200, 230, 0.35)";
        g.fill();

        g.fillStyle = "#06101c";
        g.font = "700 10.5px Outfit, system-ui, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(String(nd.count), L.x, L.y + 0.5);

        g.fillStyle = "rgba(230, 240, 255, 0.86)";
        g.font = "500 11px Outfit, system-ui, sans-serif";
        g.fillText(L.short, L.x, L.y + r + 13);
      });
      g.restore();
    },
    tap(x, y) {
      const hit = hitZones.find((z) => Math.hypot(z.x - x, z.y - y) <= z.r);
      if (hit && window.QUARTERMASTER) window.QUARTERMASTER.selectCorridor(hit.id);
    },
  });

  if (window.QUARTERMASTER && stage && (stage.draw || stage.refresh)) {
    window.QUARTERMASTER.onChange(() => (stage.draw ? stage.draw() : stage.refresh()));
  }
})();
