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
  /* the sketch's space (x -1.06..1.06, y -0.66..0.66) onto the painted sheet as one transform, from its top left, top right and bottom left */
  function affine(q) { const a = (q[1][0] - q[0][0]) / 2.12, b = (q[1][1] - q[0][1]) / 2.12, c = (q[3][0] - q[0][0]) / 1.32, d = (q[3][1] - q[0][1]) / 1.32, e = q[0][0] + 1.06 * a + 0.66 * c, f = q[0][1] + 1.06 * b + 0.66 * d;
    return { a, b, c, d, e, f, s: Math.sqrt(Math.abs(a * d - b * c)) || 1, map: (x, y) => [a * x + c * y + e, b * x + d * y + f] }; }
  /* the finished sketch, drawn once (with its glow) at the sheet's size on screen and kept until the drawing or that size changes */
  const PIC = { key: "", cv: null };
  function sketchPic(dw, title, q, S, k) {
    if (typeof document === "undefined") return null;
    const dpr = S.dpr || 1, W2 = Math.max(64, Math.round((Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) * dpr) / 16) * 16), H2 = Math.max(40, Math.round((Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) * dpr) / 16) * 16), key = `${title}|${W2}|${H2}|${Math.round(k * 100)}`;
    if (PIC.key === key && PIC.cv) return PIC.cv;
    const cv = PIC.cv || document.createElement("canvas"); cv.width = W2; cv.height = H2; const c = cv.getContext("2d"); if (!c) return null;
    const sx = W2 / 2.12, sy = H2 / 1.32, unit = Math.sqrt(sx * sy); c.setTransform(sx, 0, 0, sy, 1.06 * sx, 0.66 * sy); c.lineCap = "round"; c.lineJoin = "round"; c.shadowColor = "#7fe4ff"; c.shadowBlur = 6 * dpr;
    for (const p of dw.P) { c.strokeStyle = p.tone ? "rgba(150,220,255,0.55)" : "rgba(190,245,255,0.9)"; c.lineWidth = (Math.max(1, (p.w || 1.2) * k * 1.6) * dpr) / unit; c.setLineDash(p.dash ? [(4 * dpr) / unit, (4 * dpr) / unit] : []);
      c.beginPath(); p.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
    PIC.key = key; PIC.cv = cv; return cv;
  }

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
        /* Speed (23 Dec 2026, round 2): the sketch is laid on the sheet with one transform, not point by point; while the pen draws it,
           a wide faint stroke stands in for the blur (a canvas blur on every line, every frame, was most of the page's work at open);
           once it is drawn, it is kept as one picture and laid on the sheet each frame. */
        const A2 = affine(q), lw = (p) => Math.max(1, (p.w || 1.2) * k * 1.6);
        if (e >= 1) { const c = sketchPic(dw, X.it.t, q, S, k); if (c) { g.save(); g.globalAlpha = S.fade; g.globalCompositeOperation = "lighter"; const ux = [(q[1][0] - q[0][0]) / c.width, (q[1][1] - q[0][1]) / c.width], vy = [(q[3][0] - q[0][0]) / c.height, (q[3][1] - q[0][1]) / c.height]; g.transform(ux[0], ux[1], vy[0], vy[1], q[0][0], q[0][1]); g.drawImage(c, 0, 0); g.restore(); } }
        else {
          let acc = 0, tip = null; g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round"; g.transform(A2.a, A2.b, A2.c, A2.d, A2.e, A2.f);
          for (let pi = 0; pi < dw.P.length; pi++) {
            const p = dw.P[pi], L = dw.L[pi]; if (acc >= drawn) break; let left = Math.min(1, (drawn - acc) / (L || 1)) * L; acc += L;
            const pts = p.pts; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
            for (let k2 = 1; k2 < pts.length && left > 0; k2++) { const seg = Math.hypot(pts[k2][0] - pts[k2 - 1][0], pts[k2][1] - pts[k2 - 1][1]), f = Math.min(1, left / (seg || 1)), x = pts[k2 - 1][0] + (pts[k2][0] - pts[k2 - 1][0]) * f, y = pts[k2 - 1][1] + (pts[k2][1] - pts[k2 - 1][1]) * f; g.lineTo(x, y); left -= seg; tip = [x, y]; }
            g.setLineDash(p.dash ? [4 / A2.s, 4 / A2.s] : []);
            if (!p.tone) { g.strokeStyle = `rgba(127,228,255,${0.16 * S.fade})`; g.lineWidth = (lw(p) * 3.4) / A2.s; g.stroke(); }
            g.strokeStyle = p.tone ? `rgba(150,220,255,${0.55 * S.fade})` : `rgba(190,245,255,${0.9 * S.fade})`; g.lineWidth = lw(p) / A2.s; g.stroke();
          }
          g.restore();
          if (tip) { const T2 = A2.map(tip[0], tip[1]); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(T2[0], T2[1], 0, T2[0], T2[1], 10); gr.addColorStop(0, `rgba(255,255,255,${0.95 * S.fade})`); gr.addColorStop(1, "rgba(160,230,255,0)"); g.fillStyle = gr; g.fillRect(T2[0] - 10, T2[1] - 10, 20, 20); g.restore(); }
        }
        /* its name and place, over the sheet */
        const top = [(q[0][0] + q[1][0]) / 2, Math.min(q[0][1], q[1][1])];
        pill(g, S, top[0], top[1] - 36, `${String(X.i + 1).padStart(2, "0")} of ${X.T.length} · ${X.it.t}`, X.it.project ? "#ffd9a0" : "#cdf3ff");
        /* the turn marks at the sheet's edges */
        if (X.T.length > 1) for (const [p0, p1, ch] of [[q[0], q[3], "‹"], [q[1], q[2], "›"]]) { const m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; g.save(); g.globalAlpha = 0.75 * S.fade; g.fillStyle = "rgba(6,12,20,.7)"; g.beginPath(); g.arc(m[0], m[1], 16, 0, Math.PI * 2); g.fill(); g.fillStyle = "#cdf3ff"; g.font = `600 20px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, m[0], m[1] + 1); g.restore(); }
      }
      /* a build on the table: its six stages as lamps along the sheet's foot, lit as far as it has come, and a flash of the projector
         when something on its sheet just changed (the build sheet under the gold button) */
      if (X.it && X.it.project) { const st = X.it.project.stage, N = F.STAGES.length;
        for (let j = 0; j < N; j++) { const c = onSheet(q, -0.75 + (1.5 * j) / (N - 1), 0.56), on = j <= st, rr = Math.max(3, (j === st ? 7 : 5) * k * 2);
          g.save(); g.globalAlpha = S.fade; g.fillStyle = on ? (j === st ? "#ffe2a8" : "rgba(255,217,160,.8)") : "rgba(160,220,255,.28)"; g.beginPath(); g.arc(c[0], c[1], rr, 0, Math.PI * 2); g.fill();
          if (j === st && !S.still) { g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], rr * 3); gr.addColorStop(0, `rgba(255,220,160,${(0.45 + 0.25 * Math.sin(t * 2.4)) * S.fade})`); gr.addColorStop(1, "rgba(255,200,140,0)"); g.fillStyle = gr; g.fillRect(c[0] - rr * 3, c[1] - rr * 3, rr * 6, rr * 6); }
          g.restore(); }
        const bl = [(q[2][0] + q[3][0]) / 2, Math.max(q[2][1], q[3][1])]; const nx = X.it.project.next;
        pill(g, S, bl[0], bl[1] + 10, `${F.STAGES[st]}${nx ? " · next: " + nx : " · no next step yet"}`, "#ffd9a0"); }
      { const m = F.said && F.said(), age = m ? (Date.now() - m.at) / 1000 : 9; if (age < 2.4 && !S.still) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = (1 - age / 2.4) * 0.35 * S.fade; g.fillStyle = "#bff0ff"; g.beginPath(); q.forEach((pt, ii) => (ii ? g.lineTo(pt[0], pt[1]) : g.moveTo(pt[0], pt[1]))); g.closePath(); g.fill(); g.restore(); } }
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
  const fresh = () => { const m = F.said && F.said(); return m && Date.now() - m.at < 45000 ? m : null; };
  function now() {
    /* Round 2 (23 Dec 2026): what just changed, and its Undo, are said once, on the build sheet under this card; the card says where
       things stand ("Saved" in its kicker) and carries the one next move. */
    const X = read(), it = X.it, m = fresh();
    if (!it) return { kicker: "The workshop", title: "Nothing on the drafting table yet", sub: "Tag an idea as an invention in Athenaeum and it lands on the wall here, or start a build from scratch.", action: "Start from scratch", go: () => openSheet("input[name=title]", true), also: { label: "Athenaeum", go: () => { location.href = "../athenaeum/"; } } };
    if (it.project) {
      const p = it.project, parts = p.parts || [], have = parts.filter((x) => x.have).length, last = p.stage >= F.STAGES.length - 1;
      const sub = [last ? "Built." : p.next ? `Next: ${p.next}` : "No next step written yet.", parts.length ? `${have} of ${parts.length} parts in hand` : null].filter(Boolean).join(" · ");
      return { kicker: `${m ? "Saved · " : "On the bench · "}${F.STAGES[p.stage]}`, title: it.t, sub, progress: p.stage / (F.STAGES.length - 1),
        action: p.next ? "Step done" : last ? "The build sheet" : "Write the next step",
        go: () => { if (p.next) F.doneNext(p.id); openSheet(last && !p.next ? null : "input[name=next]", !last || !!p.next); },
        also: X.T.length > 1 ? { label: "Next drawing", go: () => { F.focus(X.i + 1, true); PL.refresh(); } } : null };
    }
    const i = it.idea, body = /^Example note\b/.test(String(i.body || "")) ? "" : String(i.body || "");
    return { kicker: `On the drafting table · ${String(X.i + 1).padStart(2, "0")} of ${X.T.length}`, title: it.t, sub: [String(i.buildState || "concept"), body ? body.slice(0, 140) + (body.length > 140 ? "…" : "") : null].filter(Boolean).join(" · "), action: "Start the build", go: () => { const f = SH && SH.querySelector("input[name=next]"); if (F.start(i.id, f ? f.value : "")) openSheet("input[name=next]"); }, also: X.T.length > 1 ? { label: "Next drawing", go: () => { F.focus(X.i + 1, true); PL.refresh(); } } : null };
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

  /* ---------- the build sheet (22 Dec 2026, second room) ----------
     Under the gold button, a sheet of the same blueprint as the painted one: the drawing on the table as a build you can work. An idea
     shows its words and starts with one tap (the first step is optional). A build shows its stage, the one next step (write it, mark it
     done), its parts (add one with a name and, if you know it, a cost; tick what's in hand) and the button that moves it to the next
     stage. Everything else (the log, the design journal, Forge, back a stage, off the bench, a build from scratch) is under More. Every
     change says what changed, here and on the gold card, with an Undo that puts the build back exactly (FOUNDRY.said). */
  const SH = document.querySelector("[data-build-sheet]"), h = PK.h;
  let shSig = "", shKey = "";
  const keyOf = (it) => (it ? (it.project ? "p:" + it.project.id : "i:" + ((it.idea && it.idea.id) || it.t)) : "none");
  function openSheet(sel, focusIt) {
    paintSheet(true); if (!SH) return;
    requestAnimationFrame(() => { SH.scrollIntoView({ block: "start" });   /* a jump: the repaint after a save would cut a smooth scroll short */ if (sel && focusIt) { const f = SH.querySelector(sel); if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (_) { f.focus(); } }, 380); } });
  }
  const STAGE_WORD = ["Drawing board", "Research", "Design", "Prototype", "Test", "Built"];
  function said$() {
    const m = fresh(); if (!m) return null;
    return h("p.f-said", { role: "status" }, h("span", null, m.text), h("button.f-undo", { type: "button", onclick: () => m.undo() }, "Undo"));
  }
  const kf = (t) => h("span.f-k", null, t);
  function ideaSheet(X) {
    const i = X.it.idea, body = /^Example note\b/.test(String(i.body || "")) ? "" : String(i.body || "");
    const next = h("input", { name: "next", maxlength: "160", autocomplete: "off", placeholder: "If you know it", "aria-label": "The first step" });
    return [
      body ? h("p.f-body", null, body) : null,
      h("form.f-row", { onsubmit: (e) => { e.preventDefault(); if (F.start(i.id, next.value)) openSheet("input[name=next]"); } },
        h("label.f-field", null, kf("The first step"), next), h("button.f-go", { type: "submit" }, "Start the build")),
      more("More: the record, Athenaeum, a build from scratch", [
        i.buildEvidence ? h("div.f-note", null, kf("What the record shows"), h("p", null, i.buildEvidence)) : null,
        i.id ? h("a.f-link", { href: `../athenaeum/#idea/${encodeURIComponent(i.id)}` }, "The idea in Athenaeum") : null,
        scratch(),
      ]),
    ];
  }
  function scratch() {
    const t = h("input", { name: "title", maxlength: "120", autocomplete: "off", required: "", "aria-label": "What it is" }), n = h("input", { name: "first", maxlength: "160", autocomplete: "off", "aria-label": "The first step" });
    return h("form.f-scratch", { onsubmit: (e) => { e.preventDefault(); if (!t.value.trim()) return PK.need ? PK.need(t, "Name the build first") : t.focus(); F.fresh(t.value, n.value); openSheet("input[name=next]"); } },
      h("span.f-sub-t", null, "A build that isn't on the wall"), h("label.f-field", null, kf("What it is"), t), h("label.f-field", null, kf("The first step, if you know it"), n), h("button.f-ghost", { type: "submit" }, "Start from scratch"));
  }
  function more(label, kids) { return h("details.f-more", null, h("summary", null, label), h("div.f-more-in", null, ...kids.filter(Boolean))); }
  function buildSheet(X) {
    const p = X.it.project, parts = p.parts || [], have = parts.filter((x) => x.have).length, last = p.stage >= F.STAGES.length - 1, tot = F.cost(p);
    const stages = h("ol.f-stages", { "aria-label": `Stage ${p.stage + 1} of ${F.STAGES.length}: ${F.STAGES[p.stage]}` }, ...F.STAGES.map((st, k) => h("li" + (k < p.stage ? ".done" : k === p.stage ? ".on" : ""), { title: st }, h("i"))));
    const nextIn = h("input", { name: "next", maxlength: "160", autocomplete: "off", value: "", placeholder: "What moves it forward", "aria-label": "The next step" });
    const nextBox = p.next
      ? h("div.f-next", null, kf("Next step"), h("p.f-next-v", null, p.next),
          h("div.f-acts", null, h("button.f-ghost", { type: "button", onclick: (e) => { const box = e.target.closest(".f-next"); box.replaceWith(nextForm(p.next)); const f = SH.querySelector("input[name=next]"); if (f) f.focus(); } }, "Change it"),
            h("span.f-hint", null, "Done? The gold button above marks it.")))
      : nextForm("");
    function nextForm(v) { nextIn.value = v; return h("form.f-row.f-next", { onsubmit: (e) => { e.preventDefault(); if (!nextIn.value.trim()) return PK.need ? PK.need(nextIn, "Write the next step first") : nextIn.focus(); F.setNext(p.id, nextIn.value); } }, h("label.f-field", null, kf(p.next ? "Change the next step" : "The next step"), nextIn), h("button.f-go", { type: "submit" }, "Save")); }
    const pn = h("input", { name: "part", maxlength: "80", autocomplete: "off", placeholder: "A part or material", "aria-label": "Part or material" });
    const pc = h("input", { name: "cost", type: "number", min: "0", step: "0.01", inputmode: "decimal", placeholder: "$", "aria-label": "What it costs, in dollars" });
    const partForm = h("form.f-part-form", { onsubmit: (e) => { e.preventDefault(); if (!pn.value.trim()) return PK.need ? PK.need(pn, "Name the part or material first") : pn.focus(); const c = pc.value === "" ? 0 : +pc.value; if (!Number.isFinite(c) || c < 0) return PK.need ? PK.need(pc, "A cost is $0 or more") : pc.focus(); if (c > 100000) return PK.need ? PK.need(pc, "Over 100,000 for one part: check the amount") : pc.focus(); F.addPart(p.id, pn.value, c); const f = SH.querySelector("input[name=part]"); if (f) f.focus({ preventScroll: true }); } },
      pn, pc, h("button.f-ghost", { type: "submit" }, "Add"));
    const partList = parts.length ? h("ul.f-parts", null, ...parts.map((x, k) => h("li" + (x.have ? ".have" : ""), null,
      h("label.f-part", null, h("input", { type: "checkbox", ...(x.have ? { checked: "" } : {}), onchange: (e) => F.havePart(p.id, k, e.target.checked) }), h("span", null, x.name)),
      h("span.f-cost", null, x.cost ? F.usd(+x.cost) : ""),
      h("button.f-x", { type: "button", "aria-label": "Take " + x.name + " off the parts", onclick: () => F.dropPart(p.id, k) }, "×")))) : null;
    const lg = (p.log || []).slice(-6).reverse();
    return [
      h("div.f-stage-row", null, stages, h("span.f-stage-w", null, `${F.STAGES[p.stage]} · ${p.stage + 1} of ${F.STAGES.length}`)),
      nextBox,
      h("div.f-parts-box", null, kf(parts.length ? `Parts · ${have} of ${parts.length} in hand${tot ? " · " + F.usd(tot) : ""}` : "Parts"), partList, partForm),
      last ? h("p.f-built", null, "Built. It stays on the bench as a record of how it was made.") : h("button.f-stage-go", { type: "button", onclick: () => F.step(p.id, 1) }, `${F.STAGES[p.stage]} done: on to ${F.STAGES[p.stage + 1]}`),
      more("More: what happened, the design journal, back a stage", [
        lg.length ? h("div.f-note", null, kf("What happened"), h("ul.f-log", null, ...lg.map((r) => h("li", null, h("span.f-when", null, r.date || ""), " ", r.text)))) : null,
        h("div.f-links", null,
          p.stage > 0 ? h("button.f-link", { type: "button", onclick: () => F.step(p.id, -1) }, `Back to ${F.STAGES[p.stage - 1]}`) : null,
          h("a.f-link", { href: "design/?project=" + encodeURIComponent(p.id) }, "The design journal"),
          p.ideaId ? h("a.f-link", { href: `../athenaeum/#idea/${encodeURIComponent(p.ideaId)}` }, "The idea in Athenaeum") : null,
          h("button.f-link", { type: "button", onclick: () => { const b = document.querySelector(`[data-project-id="${p.id}"] [data-action="send-forge"]`); if (b) b.click(); } }, "Put it on the team's work board"),
          h("button.f-link", { type: "button", onclick: () => F.shelve(p.id) }, "Take it off the bench")),
        scratch(),
      ]),
    ];
  }
  function paintSheet(force) {
    if (!SH) return; const X = read(), it = X.it, m = fresh(), key = keyOf(it);
    const sig = JSON.stringify([key, it && it.project ? [it.project.stage, it.project.next, it.project.parts, (it.project.log || []).length] : it && it.t, X.T.length, m && [m.text, m.at]]);
    if (sig === shSig && !force) return;
    /* what you were typing stays when the sheet is redrawn for the same drawing (a save elsewhere, a focus refresh) */
    const typed = shKey === key ? [...SH.querySelectorAll("input[name]:not([type=checkbox])")].filter((f) => f.value).map((f) => [f.name, f.value]) : [];
    const openMore = shKey === key && !!SH.querySelector("details.f-more[open]");
    const was = document.activeElement && SH.contains(document.activeElement) ? document.activeElement.name : null;
    shSig = sig; shKey = key;
    if (!it) { SH.replaceChildren(h("div.f-sheet", null, h("header.f-head", null, h("span.f-dwg", null, "The workshop"), h("h2.f-title", null, "Start a build")), said$(), scratch())); return; }
    const n = X.i + 1, dwg = `DWG-${String(n).padStart(2, "0")}`;
    SH.replaceChildren(h("div.f-sheet" + (it.project ? ".is-build" : ""), null,
      h("header.f-head", null, h("span.f-dwg", null, it.project ? `${dwg} · on the bench` : `${dwg} · ${String(it.idea.buildState || "concept")}`), h("h2.f-title", null, it.t)),
      said$(), ...(it.project ? buildSheet(X) : ideaSheet(X))));
    if (openMore) { const d = SH.querySelector("details.f-more"); if (d) d.open = true; }
    /* a value just saved is not put back (the save consumed it): only fields the save did not touch */
    const consumed = m && Date.now() - m.at < 1500 ? new Set(["next", "part", "cost", "title", "first"]) : new Set();
    for (const [nm, v] of typed) { const f = SH.querySelector(`input[name="${nm}"]`); if (f && !consumed.has(nm) && !f.value) f.value = v; }
    if (was) { const f = SH.querySelector(`input[name="${was}"]`); if (f) try { f.focus({ preventScroll: true }); } catch (_) { /* old browser */ } }
  }
  let expire = 0; setInterval(() => { const m = F.said && F.said(); const on = !!(m && Date.now() - m.at < 45000); if (on !== !!expire) { expire = on ? 1 : 0; if (!on) { paintSheet(); if (PL) PL.refresh(); } } }, 1000);

  /* the drafting table (stage.js) is drawn in the panel that reads the sheet */
  const holder = PK.h("div.y-stage-frame", { "aria-label": "The drafting table" });
  const tp = document.querySelector(".table-panel"); if (tp) tp.prepend(holder);
  window.FOUNDRY_STAGE_MOUNT = (o) => PK.inset(holder, o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The workshop's tools", note: "The drafting table, the bench, the wall and a build from scratch" } });
  addEventListener("pk:store", () => { if (PL) PL.refresh(); paintSheet(); });
  addEventListener("pk:bus", () => paintSheet());
  paintSheet();
  window.__foundryRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), sheet: SHEET };
})();
