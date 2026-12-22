/* Icarus's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is a winged statue on a cliff above the clouds at sunset, a red
   line of light running across the cloud tops toward the sun. The line becomes his equity: each closed trade is a point on it, risen or
   fallen by its result, gold where the rules held, amber where a check flagged it, red where he says he broke one. The wings glow gold
   while the rules hold and burn red as broken rules cost him; the sun flares when the risk he takes runs past his 1% cap. Tap a point
   for that trade, the wings for the rules and their cost, the sun for the risk of ruin, the cliff to log a trade. A journal only: it
   never places a trade, connects to no broker and gives no advice. Reads window.ICARUS; every change goes through the page's forms. */
(function () {
  "use strict";
  const PK = window.PK, I = window.ICARUS; if (!PK || !PK.place || !I) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const money = (n) => (n < 0 ? "-" : "+") + "$" + Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0 });

  /* ---------- the statue, the sun and the painted line (painting px, traced 22 Dec 2026 on world_icarus.webp) ---------- */
  const LINE = [[80, 1157], [227, 1123], [320, 1110], [400, 1077], [440, 1030], [533, 1003], [613, 1010], [667, 1030], [720, 997], [813, 977], [853, 937], [933, 930], [1013, 897], [1070, 876]];
  const SUN = uv(847, 823), RING = uv(360, 623);
  const WING_L = [[180, 420], [330, 470], [380, 600], [330, 700], [250, 720], [180, 640]].map(([x, y]) => uv(x, y));
  const WING_R = [[390, 520], [560, 440], [840, 470], [800, 560], [560, 690], [420, 700]].map(([x, y]) => uv(x, y));
  const GLOW_L = uv(250, 560), GLOW_R = uv(600, 560);
  const CLIFF = [[0, 790], [513, 820], [500, 905], [0, 900]].map(([x, y]) => uv(x, y));
  const PEDESTAL = [[310, 700], [450, 700], [450, 840], [310, 840]].map(([x, y]) => uv(x, y));
  const baseAt = (x) => { if (x <= LINE[0][0]) return LINE[0][1]; for (let i = 1; i < LINE.length; i++) if (x <= LINE[i][0]) { const a = LINE[i - 1], b = LINE[i], k = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return LINE[LINE.length - 1][1]; };
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const tab = (id, sel) => { const b = document.getElementById(id); if (b) b.click(); requestAnimationFrame(() => { const el = sel && document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); }); };

  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }

  /* ---------- his ledger, read ---------- */
  function read() {
    const all = I.getTrades(), bank = I.getBankroll(), closed = all.filter((t) => I.pl(t) != null), open = all.filter((t) => I.pl(t) == null);
    const hist = [], pts = []; let eq = 0;
    for (const t of closed) { const hits = I.evalTradeRules(t, hist, bank), p = I.pl(t); eq += p; pts.push({ t, p, eq, hits, tone: t.kept === "no" ? "broke" : hits.length ? "flag" : "kept" }); hist.push(t); }
    const broke = pts.filter((x) => x.tone === "broke"), cost = broke.reduce((a, x) => a + x.p, 0);
    const risks = all.map((t) => I.riskOf(t)).filter((r) => r != null), avgRiskPct = bank > 0 && risks.length ? (risks.reduce((a, b) => a + b, 0) / risks.length / bank) * 100 : null;
    const noStop = open.filter((t) => I.riskOf(t) == null);
    return { all, bank, closed, open, pts, eq, broke, cost, avgRiskPct, noStop, samples: all.filter((t) => t.sample).length };
  }
  const TONE = { kept: [255, 214, 140], flag: [255, 170, 90], broke: [255, 90, 100] };
  let PL = null, sel = null, flash = -9;

  function geo(X) {   /* where each closed trade sits on the line: spread along it, risen or fallen by the running result */
    const n = X.pts.length, x0 = 110, x1 = 1050, maxAbs = Math.max(1, ...X.pts.map((p) => Math.abs(p.eq)));
    return X.pts.map((p, i) => { const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1); return { ...p, x, y: baseAt(x) - (p.eq / maxAbs) * 110 }; });
  }

  const scene = {
    label: "A winged statue above the clouds. The line of light across the clouds is your record: each closed trade a point on it, gold where the rules held, amber where a check flagged it, red where you broke one. The wings burn red as broken rules cost you; the sun flares when your risk runs past 1%. Tap a point for that trade, the wings for the rules, the sun for the risk of ruin, the cliff to log a trade.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) { if (sel) { sel = null; PL.refresh(); } return; }
      flash = S.t;
      if (h.trade) { sel = sel === h.trade ? null : h.trade; PL.refresh(); return; }
      if (h.what === "wings") return tab("t-rules", "#i-rule-ledger");
      if (h.what === "sun") return tab("t-ruin", "#i-ruin-box");
      if (h.what === "cliff") return tab("t-log", "#i-form");
    },
    draw(g, S) {
      const X = read(), G = geo(X), t = S.t, k = S.per(1 / W);
      /* the sun: calm inside the 1% cap, flaring past it */
      const sp = scr(S, SUN), over = X.avgRiskPct != null ? clamp((X.avgRiskPct - 1) / 2, 0, 1) : 0, sr = S.per(0.11) * (1 + over * 0.9) * (S.still ? 1 : 1 + 0.05 * Math.sin(t * (1 + over * 4)));
      g.save(); g.globalCompositeOperation = "lighter"; const sg = g.createRadialGradient(sp[0], sp[1], 0, sp[0], sp[1], sr); sg.addColorStop(0, `rgba(255,${Math.round(220 - 90 * over)},${Math.round(160 - 90 * over)},${(0.35 + 0.35 * over) * S.fade})`); sg.addColorStop(1, "rgba(255,140,90,0)"); g.fillStyle = sg; g.fillRect(sp[0] - sr, sp[1] - sr, sr * 2, sr * 2); g.restore();
      /* the wings: gold while the rules hold, red as broken rules cost */
      const share = X.pts.length ? X.broke.length / X.pts.length : 0, wc = X.pts.length ? (share > 0.25 ? [255, 80, 90] : share > 0 ? [255, 150, 90] : [255, 210, 130]) : [200, 190, 220];
      for (const c0 of [GLOW_L, GLOW_R]) { const c = scr(S, c0), r = S.per(0.19) * (S.still ? 1 : 1 + 0.04 * Math.sin(t * 0.8 + c0[0] * 9)); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(${wc.join(",")},${(0.14 + 0.18 * share + (sel === "wings" ? 0.1 : 0)) * S.fade})`); gr.addColorStop(1, `rgba(${wc.join(",")},0)`); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore(); }
      /* the line of record across the clouds */
      if (G.length) {
        g.save(); g.globalCompositeOperation = "lighter"; g.lineJoin = "round"; g.lineCap = "round";
        const path = () => { g.beginPath(); const a = scr(S, uv(80, baseAt(80))); g.moveTo(a[0], a[1]); G.forEach((p) => { const q = scr(S, uv(p.x, p.y)); g.lineTo(q[0], q[1]); }); };
        path(); g.strokeStyle = `rgba(255,200,140,${0.25 * S.fade})`; g.lineWidth = Math.max(4, 9 * k); g.stroke();
        path(); g.strokeStyle = `rgba(255,236,200,${0.85 * S.fade})`; g.lineWidth = Math.max(1.5, 2.6 * k); g.stroke();
        /* light runs along it toward the newest trade */
        if (!S.still) { const u = (t * 0.18) % 1, i = Math.min(G.length - 1, Math.floor(u * G.length)), q = scr(S, uv(G[i].x, G[i].y)), r = 12; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); gr.addColorStop(0, `rgba(255,240,210,${0.7 * S.fade})`); gr.addColorStop(1, "rgba(255,220,170,0)"); g.fillStyle = gr; g.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); }
        g.restore();
        G.forEach((p) => {
          const q = scr(S, uv(p.x, p.y)), c = TONE[p.tone], on = sel === p.t.id, r = Math.max(4, 6 * k) * (on ? 1.6 : 1);
          g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * 3); gr.addColorStop(0, `rgba(${c.join(",")},${0.8 * S.fade})`); gr.addColorStop(1, `rgba(${c.join(",")},0)`); g.fillStyle = gr; g.fillRect(q[0] - r * 3, q[1] - r * 3, r * 6, r * 6); g.restore();
          g.save(); g.globalAlpha = S.fade; g.fillStyle = `rgb(${c.join(",")})`; g.beginPath(); g.arc(q[0], q[1], r * 0.55, 0, Math.PI * 2); g.fill(); if (on) { g.strokeStyle = "#fff4dc"; g.lineWidth = 2; g.beginPath(); g.arc(q[0], q[1], r * 1.1, 0, Math.PI * 2); g.stroke(); } g.restore();
        });
        /* the running result, at the end of the line */
        const last = G[G.length - 1], q = scr(S, uv(last.x, last.y)), lab = `${money(X.eq)} over ${X.pts.length} trade${X.pts.length === 1 ? "" : "s"}${X.samples ? " · samples" : ""}`;
        g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(lab).width + 18, x = clamp(q[0] - w + 10, 6, S.w - w - 6), y = q[1] - 40;
        if (!covered(S, x, y, w, 26)) { g.fillStyle = "rgba(10,8,20,.8)"; g.beginPath(); g.roundRect(x, y, w, 26, 13); g.fill(); g.fillStyle = X.eq >= 0 ? "#ffe2b0" : "#ff9aa2"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(lab, x + 9, y + 13.5); }
        g.restore();
      } else {
        /* no closed trade yet: the painted line only breathes */
        g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = `rgba(255,120,130,${(S.still ? 0.25 : 0.15 + 0.12 * Math.sin(t * 1.2)) * S.fade})`; g.lineWidth = Math.max(2, 5 * k); g.lineJoin = "round"; g.beginPath(); LINE.forEach(([x, y], i) => { const q = scr(S, uv(x, y)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); g.restore();
      }
      /* the chosen trade, named over its point */
      const s = sel && G.find((p) => p.t.id === sel);
      if (s) {
        const q = scr(S, uv(s.x, s.y)), lab = `${s.t.sym} ${s.t.side} · ${money(s.p)} · ${s.tone === "broke" ? "rule broken" : s.tone === "flag" ? s.hits.length + " check" + (s.hits.length === 1 ? "" : "s") : "rules kept"}`;
        g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(lab).width + 18, x = clamp(q[0] - w / 2, 6, S.w - w - 6), y = q[1] - 44;
        g.fillStyle = "rgba(10,8,20,.9)"; g.beginPath(); g.roundRect(x, y, w, 28, 14); g.fill(); g.strokeStyle = `rgba(${TONE[s.tone].join(",")},.9)`; g.lineWidth = 1.5; g.stroke(); g.fillStyle = "#fff4dc"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(lab, x + 9, y + 14.5); g.restore();
      }
    },
  };
  function hit(x, y, S) {
    const G = geo(read()); let best = null, bd = 26;
    for (const p of G) { const q = scr(S, uv(p.x, p.y)), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = p; } }
    if (best) return { trade: best.t.id };
    const sp = scr(S, SUN); if (Math.hypot(sp[0] - x, sp[1] - y) < Math.max(36, S.per(0.07))) return { what: "sun" };
    if (inside(x, y, WING_L.map((p) => scr(S, p))) || inside(x, y, WING_R.map((p) => scr(S, p))) || inside(x, y, PEDESTAL.map((p) => scr(S, p)))) return { what: "wings" };
    if (inside(x, y, CLIFF.map((p) => scr(S, p)))) return { what: "cliff" };
    return null;
  }

  /* ---------- the next thing ---------- */
  function now() {
    const X = read(), G = geo(X), s = sel && G.find((p) => p.t.id === sel);
    if (s) { const r = I.riskOf(s.t); return { kicker: `${s.t.date} · ${s.t.sym} ${s.t.side}${s.t.sample ? " · sample" : ""}`, title: `${money(s.p)}${r ? ` · ${(s.p / r).toFixed(1)}R` : ""}, ${s.tone === "broke" ? "a rule broken" : s.tone === "flag" ? "flagged by a check" : "rules kept"}`, sub: [s.hits.length ? s.hits.slice(0, 3).map((h) => `#${h.n} ${h.name}`).join(" · ") : null, s.t.why || null].filter(Boolean).join(" · ") || "No reason written.", action: "Open the ledger", go: () => tab("t-market", "#i-rows"), also: { label: "The rules and their cost", go: () => tab("t-rules", "#i-rule-ledger") } }; }
    if (!(X.bank > 0)) return { kicker: "Before the first trade", title: "Set the bankroll you trade from", sub: "Your 1% risk cap, the 2%, 6% and 25% checks and every percentage here are worked from it. Nothing is filled in for you.", action: "Set the bankroll", go: () => tab("t-rules", "#i-bank"), also: { label: "Log a trade", go: () => tab("t-log", "#i-form") } };
    if (X.noStop.length) { const t = X.noStop[0]; return { kicker: `Open · no stop`, title: `${t.sym} ${t.side} has no stop`, sub: "Your first rule: every trade has a stop before it is entered. The risk on it cannot be worked out until it has one.", action: "Open the ledger", go: () => tab("t-market", "#i-rows"), also: { label: "Log a trade", go: () => tab("t-log", "#i-form") } }; }
    if (X.broke.length && X.cost < 0) return { kicker: `${X.broke.length} of ${X.pts.length} trades broke a rule`, title: `Breaking the rules cost ${money(X.cost).slice(1)}`, sub: `The trades where you kept them made ${money(X.pts.filter((p) => p.tone !== "broke").reduce((a, p) => a + p.p, 0))}.${X.samples ? ` ${X.samples} of these are sample trades.` : ""}`, action: "See what each rule cost", go: () => tab("t-rules", "#i-rule-ledger"), also: { label: "Log a trade", go: () => tab("t-log", "#i-form") } };
    if (X.pts.length) return { kicker: `${X.pts.length} closed · ${X.open.length} open`, title: `${money(X.eq)} so far, rules held`, sub: X.avgRiskPct != null ? `Average risk ${X.avgRiskPct.toFixed(2)}% of the bankroll a trade${X.avgRiskPct > 1 ? ", over your 1% cap" : ""}.` : "Log the stop with each trade to see the risk it carries.", action: "Log a trade", go: () => tab("t-log", "#i-form"), also: { label: "Risk of ruin", go: () => tab("t-ruin", "#i-ruin-box") } };
    return { kicker: "The journal", title: "Log your first trade", sub: "Write the reason before the entry and set the stop. The 30 checks read it as you type. It never places a trade.", action: "Log a trade", go: () => tab("t-log", "#i-form"), also: { label: "Your rules", go: () => tab("t-rules", "#i-rules") } };
  }

  /* ---------- the shelves ---------- */
  function card(g, w, ht, p) {
    const c = TONE[p.tone], bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#22142e"); bg.addColorStop(1, "#08060f"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = `rgb(${c.join(",")})`; g.lineWidth = w / 30; g.lineCap = "round"; g.beginPath(); g.moveTo(w * 0.15, ht * 0.5); g.lineTo(w * 0.5, ht * (p.p >= 0 ? 0.3 : 0.62)); g.lineTo(w * 0.85, ht * (p.p >= 0 ? 0.22 : 0.7)); g.stroke();
    g.fillStyle = `rgb(${c.join(",")})`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `600 ${Math.round(w / 9)}px ${SERIF}`; g.fillText(money(p.p), w / 2, ht * 0.88);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#22142e"); bg.addColorStop(1, "#08060f"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#ffcf9a"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["log", "Log a trade", "Checked as you type", "t-log", "#i-form", "M0 -30v60 M-30 0h60"],
    ["rules", "Rules & their cost", "What breaking each one cost", "t-rules", "#i-rule-ledger", "M-24 -30h48v60h-48z M-14 -12h28 M-14 2h28 M-14 16h18"],
    ["ruin", "Risk of ruin", "Win rate against risk a trade", "t-ruin", "#i-ruin-box", "M-30 30h60 M-30 30v-60 M-30 20c20 0 30 -30 60 -46"],
    ["ledger", "The ledger", "Every trade, with its flags", "t-market", "#i-rows", "M-28 -24h56 M-28 -8h56 M-28 8h56 M-28 24h40"],
    ["sum", "Summary", "Net, win rate, expectancy", "t-sum", "#i-curve", "M-30 20l18 -16l14 10l28 -30"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const X = read(), G = geo(X).slice(-10).reverse();
    return [
      G.length ? { id: "recent", title: "Latest trades", note: "Newest first", shape: "square", items: G.map((p) => ({ id: p.t.id, title: `${p.t.sym} ${p.t.side}`, sub: [p.t.date, p.tone === "broke" ? "rule broken" : p.tone === "flag" ? `${p.hits.length} check${p.hits.length === 1 ? "" : "s"}` : "rules kept", p.t.sample ? "sample" : null].filter(Boolean).join(" · "), art: { sig: "t" + p.t.id + p.p + p.tone, draw: (g, w, ht) => card(g, w, ht, p) }, open: () => { sel = p.t.id; PL.refresh(); window.scrollTo({ top: 0, behavior: "smooth" }); } })) } : null,
      refShelf(),
      { id: "tools", title: "The journal", shape: "square", items: TOOLS.map(([id, t, sb, tb, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => tab(tb, q) })) },
    ];
  }

  /* the old picture (stage.js) sits on the summary now */
  const holder = PK.h("section.glass.span-12.ic-stagebox", { id: "ic-stagebox", "aria-label": "The flight" }, PK.h("h2", null, "The flight"), PK.h("p.sub", null, "Your closed trades as one line from your bankroll."), PK.h("div.ic-stage-frame"));
  const sum = document.getElementById("p-sum"); if (sum) sum.append(holder);
  window.ICARUS_STAGE_MOUNT = (o) => PK.inset(holder.querySelector(".ic-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The journal's tools", note: "Logging, the rules and their cost, risk of ruin, the ledger and the summary" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  addEventListener("icarus:updated", () => PL && PL.refresh());
  window.__icarusRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), geo: () => geo(read()).map((p) => ({ id: p.t.id, x: p.x / W, y: p.y / HT, tone: p.tone })), sel: () => sel, sun: SUN };
})();
