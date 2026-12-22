/* Foundry's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the workshop at night: an arched window full of stars, a
   projector throwing a blueprint of light onto a tilted drafting table, a robot arm on the bench below, gears and lit bell jars on the
   shelves. The blueprint is the invention on the table, its own concept sketch drawn line by line by the projector's light (the same
   sketch as the table below, from blueprints.js); the bell jars burn for builds on the bench, brighter the further along; the gears
   turn while anything is being built; the stars in the window are the ideas still on the wall. Tap the blueprint's left or right edge
   to turn the sheet, its middle to read it, the arm for the bench, the window for the wall. Reads window.FOUNDRY; every change goes
   through the page's own buttons. */
(function () {
  "use strict";
  const PK = window.PK, F = window.FOUNDRY; if (!PK || !PK.place || !F) return;
  const W = 1080, HT = 1935, SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

  /* ---------- the workshop (painting px, traced 22 Dec 2026 on world_foundry.webp) ---------- */
  const SHEET = [[287, 660], [727, 653], [793, 840], [347, 849]].map(([x, y]) => uv(x, y));   /* tl tr br bl, the lit blueprint */
  const LENS = uv(297, 577);
  const GEARS = [{ c: uv(787, 607), r: 40 }, { c: uv(880, 600), r: 44 }];
  const JARS = [uv(133, 809), uv(983, 809), uv(94, 464), uv(926, 464)];
  const ARM = [[500, 847], [927, 847], [1073, 1100], [367, 1100]].map(([x, y]) => uv(x, y));
  const WINDOW = { c: uv(540, 300), rx: 400 / W, top: 60 / HT, bot: 470 / HT };
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const reveal = (sel) => requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); });
  /* a point of the sketch (x -1..1, y -0.62..0.62) on the painted sheet */
  function onSheet(q, x, y) { const u = clamp((x + 1.06) / 2.12, 0, 1), v = clamp((y + 0.66) / 1.32, 0, 1), top = [q[0][0] + (q[1][0] - q[0][0]) * u, q[0][1] + (q[1][1] - q[0][1]) * u], bot = [q[3][0] + (q[2][0] - q[3][0]) * u, q[3][1] + (q[2][1] - q[3][1]) * u]; return [top[0] + (bot[0] - top[0]) * v, top[1] + (bot[1] - top[1]) * v]; }
  const len = (pts) => { let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); return L; };

  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  function pill(g, S, x, y, txt, col) { g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = Math.min(S.w - 12, g.measureText(txt).width + 18), X = clamp(x - w / 2, 6, S.w - w - 6); if (!covered(S, X, y, w, 26)) { g.fillStyle = "rgba(6,12,20,.86)"; g.beginPath(); g.roundRect(X, y, w, 26, 13); g.fill(); g.fillStyle = col || "#cdf3ff"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, X + 9, y + 13.5, w - 18); } g.restore(); }

  function read() { const D = F.data(), T = F.table(), i = F.focus(), it = T[i] || null; return { D, T, i, it, since: F.since() }; }
  let PL = null, flash = -9;
  const scene = {
    label: "The workshop at night. The blueprint on the drafting table is the invention on the table, its concept sketch drawn by the projector's light; the bell jars burn for builds on the bench; the gears turn while anything is being built; the stars in the window are the ideas still on the wall. Tap the blueprint's edges to turn the sheet, its middle to read it, the arm for the bench, the window for the wall.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) return; flash = S.t;
      if (h.sheet) { if (h.sheet === "prev") F.focus(F.focus() - 1, true); else if (h.sheet === "next") F.focus(F.focus() + 1, true); else reveal("#y-table"); PL.refresh(); return; }
      if (h === "arm") return reveal("#y-bench");
      if (h === "window") return reveal("#y-board");
    },
    draw(g, S) {
      const X = read(), t = S.t, k = S.per(1 / W), q = SHEET.map((p) => scr(S, p));
      /* the stars in the window: one for each idea still on the wall */
      const wc = scr(S, WINDOW.c), n = X.D.board.length;
      for (let j = 0; j < n; j++) { const a = (j * 2.399963) % (Math.PI * 2), r = Math.sqrt((j + 0.5) / Math.max(1, n)) * 0.85, px = wc[0] + Math.cos(a) * r * S.per(WINDOW.rx), py = wc[1] - Math.abs(Math.sin(a)) * r * S.per(0.18) + S.per(0.04), tw = S.still ? 1 : 0.55 + 0.45 * Math.sin(t * (0.8 + (j % 5) * 0.3) + j);
        g.save(); g.globalCompositeOperation = "lighter"; const rr = Math.max(4, 9 * k); const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(210,235,255,${0.85 * tw * S.fade})`); gr.addColorStop(1, "rgba(190,220,255,0)"); g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr * 2, rr * 2); g.restore(); }
      /* the projector's beam onto the sheet */
      { const L = scr(S, LENS); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createLinearGradient(L[0], L[1], (q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2); gr.addColorStop(0, `rgba(170,235,255,${0.22 * S.fade})`); gr.addColorStop(1, "rgba(150,220,255,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(L[0], L[1]); g.lineTo(q[1][0], q[1][1]); g.lineTo(q[2][0], q[2][1]); g.lineTo(q[3][0], q[3][1]); g.closePath(); g.fill(); g.restore(); }
      /* the sketch of the invention on the table, drawn line by line */
      const dw = X.it && window.FOUNDRY_DWG ? FOUNDRY_DWG.forTitle(X.it.t) : null;
      if (dw) {
        if (!dw.L) { dw.L = dw.P.map((p) => len(p.pts)); dw.total = dw.L.reduce((a, b) => a + b, 0) || 1; }
        g.save(); g.globalAlpha = 0.62 * S.fade; g.fillStyle = "#06121c"; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); g.restore();
        const age = S.still ? 99 : (Date.now() - (X.since || 0)) / 1000, e = 1 - Math.pow(1 - Math.min(1, age / 2.6), 2.2), drawn = dw.total * e;
        g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round"; g.shadowColor = "#7fe4ff"; g.shadowBlur = 6;
        let acc = 0, tip = null;
        for (let pi = 0; pi < dw.P.length; pi++) {
          const p = dw.P[pi], L = dw.L[pi]; if (acc >= drawn) break; const take = Math.min(1, (drawn - acc) / (L || 1)); acc += L;
          g.strokeStyle = p.tone ? `rgba(150,220,255,${0.55 * S.fade})` : `rgba(190,245,255,${0.9 * S.fade})`; g.lineWidth = Math.max(1, (p.w || 1.2) * k * 1.6); if (p.dash) g.setLineDash([4, 4]); else g.setLineDash([]);
          g.beginPath(); let left = take * L; const pts = p.pts; let a = onSheet(q, pts[0][0], pts[0][1]); g.moveTo(a[0], a[1]);
          for (let k2 = 1; k2 < pts.length && left > 0; k2++) { const seg = Math.hypot(pts[k2][0] - pts[k2 - 1][0], pts[k2][1] - pts[k2 - 1][1]), f = Math.min(1, left / (seg || 1)), x = pts[k2 - 1][0] + (pts[k2][0] - pts[k2 - 1][0]) * f, y = pts[k2 - 1][1] + (pts[k2][1] - pts[k2 - 1][1]) * f, b = onSheet(q, x, y); g.lineTo(b[0], b[1]); left -= seg; tip = b; }
          g.stroke();
        }
        g.restore();
        if (tip && e < 1) { g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], 10); gr.addColorStop(0, `rgba(255,255,255,${0.95 * S.fade})`); gr.addColorStop(1, "rgba(160,230,255,0)"); g.fillStyle = gr; g.fillRect(tip[0] - 10, tip[1] - 10, 20, 20); g.restore(); }
        /* its name and place, over the sheet */
        const top = [(q[0][0] + q[1][0]) / 2, Math.min(q[0][1], q[1][1])];
        pill(g, S, top[0], top[1] - 36, `${String(X.i + 1).padStart(2, "0")} of ${X.T.length} · ${X.it.t}`, X.it.project ? "#ffd9a0" : "#cdf3ff");
        /* the turn marks at the sheet's edges */
        if (X.T.length > 1) for (const [p0, p1, ch] of [[q[0], q[3], "‹"], [q[1], q[2], "›"]]) { const m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; g.save(); g.globalAlpha = 0.75 * S.fade; g.fillStyle = "rgba(6,12,20,.7)"; g.beginPath(); g.arc(m[0], m[1], 16, 0, Math.PI * 2); g.fill(); g.fillStyle = "#cdf3ff"; g.font = `600 20px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, m[0], m[1] + 1); g.restore(); }
      }
      /* the bell jars: one per build on the bench, brighter the further along */
      const P = X.D.projects.slice().sort((a, b) => b.stage - a.stage);
      P.slice(0, JARS.length).forEach((p, j) => { const c = scr(S, JARS[j]), f = p.stage / (F.STAGES.length - 1), r = S.per(0.03 + 0.05 * f) * (S.still ? 1 : 0.9 + 0.1 * Math.sin(t * 2 + j)); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(255,${210 - 40 * f},${150 - 60 * f},${(0.5 + 0.4 * f) * S.fade})`); gr.addColorStop(1, "rgba(255,180,110,0)"); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore(); });
      /* the gears turn while anything is being built */
      if (P.some((p) => p.stage < F.STAGES.length - 1)) GEARS.forEach((G2, j) => { const c = scr(S, G2.c), r = S.per(G2.r / W), a = (S.still ? 0.3 : t * (j ? -0.6 : 0.6)); g.save(); g.globalCompositeOperation = "lighter"; for (let m = 0; m < 3; m++) { const b = a + (m * Math.PI * 2) / 3, px = c[0] + Math.cos(b) * r * 0.8, py = c[1] + Math.sin(b) * r * 0.8, rr = Math.max(3, 6 * k); const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(255,225,170,${0.75 * S.fade})`); gr.addColorStop(1, "rgba(255,210,150,0)"); g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr * 2, rr * 2); } g.restore(); });
      /* the bench under the arm */
      if (P.length) { const c = scr(S, uv(700, 1040)); pill(g, S, c[0], c[1], `${P.length} on the bench · parts ${usd(X.D.cost)}`, "#ffd9a0"); }
    },
  };
  function hit(x, y, S) {
    const q = SHEET.map((p) => scr(S, p));
    if (inside(x, y, q)) { const left = (q[0][0] + q[3][0]) / 2, right = (q[1][0] + q[2][0]) / 2, f = (x - left) / ((right - left) || 1); return { sheet: f < 0.22 ? "prev" : f > 0.78 ? "next" : "read" }; }
    if (inside(x, y, ARM.map((p) => scr(S, p)))) return "arm";
    const wc = scr(S, WINDOW.c); if (Math.abs(x - wc[0]) < S.per(WINDOW.rx) && y > scr(S, [0, WINDOW.top])[1] && y < scr(S, [0, WINDOW.bot])[1]) return "window";
    return null;
  }

  /* ---------- the next thing ---------- */
  function now() {
    const X = read(), it = X.it;
    if (!it) return { kicker: "The workshop", title: "Nothing on the drafting table yet", sub: "Tag an idea as an invention in Athenaeum and it lands on the wall here, or start a build from scratch.", action: "Start from scratch", go: () => reveal("#y-form"), also: { label: "Athenaeum", go: () => { location.href = "../athenaeum/"; } } };
    if (it.project) { const p = it.project, parts = p.parts || [], have = parts.filter((x) => x.have).length; return { kicker: `On the bench · ${F.STAGES[p.stage]}`, title: it.t, sub: [p.next ? `Next: ${p.next}` : "No next step written yet.", parts.length ? `${have} of ${parts.length} parts in hand` : null].filter(Boolean).join(" · "), progress: p.stage / (F.STAGES.length - 1), action: p.stage < F.STAGES.length - 1 ? `On to ${F.STAGES[p.stage + 1]}` : "The bench", go: () => (p.stage < F.STAGES.length - 1 ? F.step(p.id, 1) : reveal("#y-bench")), also: { label: "Its build card", go: () => { const el = document.querySelector(`[data-project-id="${p.id}"]`); if (el && PK.reveal) PK.reveal(el); } } }; }
    const i = it.idea, body = /^Example note\b/.test(String(i.body || "")) ? "" : String(i.body || ""); return { kicker: `On the drafting table · ${String(X.i + 1).padStart(2, "0")} of ${X.T.length}`, title: it.t, sub: [String(i.buildState || "concept"), body ? body.slice(0, 140) + (body.length > 140 ? "…" : "") : null].filter(Boolean).join(" · "), action: "Start the build", go: () => F.start(i.id), also: { label: "Next drawing", go: () => { F.focus(X.i + 1, true); PL.refresh(); } } };
  }

  /* ---------- the shelves ---------- */
  function sheet(g, w, ht, title, built) {
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#0c1e2c"); bg.addColorStop(1, "#040a10"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const dw = window.FOUNDRY_DWG ? FOUNDRY_DWG.forTitle(title) : null; if (!dw) return;
    g.save(); g.strokeStyle = built ? "#ffd9a0" : "#9fe6ff"; g.lineWidth = Math.max(1, w / 130); g.lineCap = "round"; const sc = w / 2.3, cx = w / 2, cy = ht * 0.46;
    for (const p of dw.P) { g.globalAlpha = p.tone ? 0.5 : 0.9; g.beginPath(); p.pts.forEach(([x, y], i) => (i ? g.lineTo(cx + x * sc, cy + y * sc) : g.moveTo(cx + x * sc, cy + y * sc))); g.stroke(); }
    g.restore();
  }
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const X = read(), P = X.D.projects.slice().sort((a, b) => b.stage - a.stage), B = X.D.board.slice(0, 14);
    const pick = (match) => { const ix = F.table().findIndex(match); if (ix >= 0) { F.focus(ix, true); PL.refresh(); window.scrollTo({ top: 0, behavior: "smooth" }); } };
    return [
      P.length ? { id: "bench", title: "On the bench", note: "Builds, furthest along first", shape: "square", items: P.map((p) => ({ id: p.id, title: p.title, sub: `${F.STAGES[p.stage]}${p.next ? " · next: " + p.next : ""}`, art: { sig: "p" + p.id + p.stage, draw: (g, w, ht) => sheet(g, w, ht, p.title, true) }, open: () => pick((x) => x.project && x.project.id === p.id) })) } : null,
      B.length ? { id: "wall", title: "The wall", note: "Inventions not yet started", shape: "square", items: B.map((i) => ({ id: i.id, title: i.title, sub: String(i.buildState || "concept"), art: { sig: "i" + i.id, draw: (g, w, ht) => sheet(g, w, ht, i.title, false) }, open: () => pick((x) => x.idea && x.idea.id === i.id) })) } : null,
      refShelf(),
    ];
  }

  /* the drafting table (stage.js) is drawn in the panel that reads the sheet */
  const holder = PK.h("div.y-stage-frame", { "aria-label": "The drafting table" });
  const tp = document.querySelector(".table-panel"); if (tp) tp.prepend(holder);
  window.FOUNDRY_STAGE_MOUNT = (o) => PK.inset(holder, o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The workshop's tools", note: "The drafting table, the bench, the wall and a build from scratch" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__foundryRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), sheet: SHEET };
})();
