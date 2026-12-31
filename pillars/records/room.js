/* Records's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the archive at night: two walls of filing cabinets, a
   scanner glowing between them and one page floating over it, threads of light running from the open drawers to the page. Each open
   drawer is one kind of paper (school, warranty, vehicle, home, financial, medical, identity, other) and glows in the colour of the
   worst date in it; light runs down the threads from a drawer with something overdue or due soon. The page is the paper that needs you
   next. Tap a drawer to open that kind in the register, the page to open the paper, the scanner to file a new one. Reads
   window.RECORDS_APP and window.RECORDS; every change goes through the page's own forms and dialogs. */
(function () {
  "use strict";
  const PK = window.PK, A = window.RECORDS_APP, R = window.RECORDS; if (!PK || !PK.place || !A || !R) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const box = (x0, y0, x1, y1) => [uv(x0, y0), uv(x1, y0), uv(x1, y1), uv(x0, y1)];

  /* ---------- the drawers, the page and the scanner (painting px, traced 22 Dec 2026 on world_records.webp) ---------- */
  const DRAWERS = [
    { cat: "school", q: box(120, 560, 205, 615), mouth: uv(205, 590), side: -1 },
    { cat: "warranty", q: box(120, 755, 210, 810), mouth: uv(210, 782), side: -1 },
    { cat: "vehicle", q: box(175, 905, 275, 960), mouth: uv(275, 930), side: -1 },
    { cat: "home", q: box(100, 1030, 220, 1110), mouth: uv(220, 1068), side: -1 },
    { cat: "financial", q: box(875, 545, 970, 620), mouth: uv(875, 585), side: 1 },
    { cat: "medical", q: box(880, 750, 980, 820), mouth: uv(880, 785), side: 1 },
    { cat: "identity", q: box(875, 900, 920, 960), mouth: uv(875, 930), side: 1 },
    { cat: "other", q: box(860, 1030, 960, 1110), mouth: uv(860, 1068), side: 1 },
  ];
  const PAGE = [uv(478, 870), uv(575, 857), uv(610, 978), uv(515, 997)], PAGE_C = uv(545, 925);
  const SCANNER = box(390, 1060, 695, 1150), GLASS = uv(540, 1100);
  const TONE = { overdue: [255, 110, 120], urgent: [255, 150, 90], soon: [255, 205, 120], ok: [120, 220, 235], none: [150, 165, 190], empty: [90, 100, 120] };
  const RANK = { overdue: 0, urgent: 1, soon: 2, ok: 3, none: 4 };
  const ARCHIVE_MOTES = Array.from({ length: 18 }, (_, i) => ({ u: 0.14 + ((i * 0.23) % 0.72), v: 0.24 + ((i * 0.19) % 0.36), r: 1.2 + (i % 3) * 0.65, sp: 0.008 + (i % 5) * 0.0028, ph: i * 1.4, gold: i % 4 === 0 }));
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const grow = (Q, k) => { const cx = Q.reduce((a, p) => a + p[0], 0) / Q.length, cy = Q.reduce((a, p) => a + p[1], 0) / Q.length; return Q.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]); };
  const reveal = (sel) => requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); });
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const nice = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(String(iso || "")) ? `${MON[+iso.slice(5, 7) - 1]} ${+iso.slice(8, 10)}, ${iso.slice(0, 4)}` : String(iso || ""));
  const when = (c) => (c.flag === "none" ? "no date filed" : c.days < 0 ? `${-c.days} day${c.days === -1 ? "" : "s"} overdue` : c.days === 0 ? "due today" : c.days === 1 ? "due tomorrow" : `due in ${c.days} days`);

  /* the page's own words sit over the bottom of the painting on a phone; nothing is drawn under them (checked twice a second) */
  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }

  /* ---------- the papers, by drawer ---------- */
  function read() {
    const D = A.data(), t = D.today, docs = D.docs.map((d) => ({ d, c: R.classify(d, t) }));
    const by = {}; for (const dr of DRAWERS) by[dr.cat] = [];
    for (const x of docs) (by[x.d.category] || by.other).push(x);
    const ord = (a, b) => RANK[a.c.flag] - RANK[b.c.flag] || (a.c.days ?? 1e9) - (b.c.days ?? 1e9);
    for (const k in by) by[k].sort(ord);
    const worst = (k) => (by[k].length ? by[k][0].c.flag : "empty");
    return { t, docs: docs.sort(ord), by, worst };
  }
  let PL = null, sel = null, flash = -9;
  /* the last change made here (a paper filed or renewed), shown on the card with Undo until you move on: { kind, id, prev?, linkId? } */
  let just = null;
  function justDoc(X) {
    if (!just) return null;
    const x = X.docs.find((y) => y.d.id === just.id);
    /* undone from a toast or elsewhere: the paper is gone, or its date is back where it was */
    if (!x || (just.kind === "renewed" && just.prev && x.d.due === just.prev.due)) { just = null; return null; }
    return x;
  }
  function shown(X) {
    const j = justDoc(X); if (j) return j;
    const pool = sel ? X.by[sel] : X.docs;
    return pool.find((x) => ["overdue", "urgent", "soon"].includes(x.c.flag)) || pool.find((x) => x.c.flag === "ok") || pool[0] || null;
  }

  const scene = {
    label: "The archive at night. Each open drawer is one kind of paper and glows in the colour of its most pressing date; light runs to the floating page from a drawer with something overdue or due soon. Tap a drawer to open that kind in the register, the page to open the paper that needs you next, the scanner to file a new one.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) { if (sel) { sel = null; just = null; A.search(""); if (PL) PL.refresh(); } return; }
      flash = S.t;
      if (h.cat) { just = null; sel = sel === h.cat ? null : h.cat; A.search(sel || ""); if (PL) PL.refresh(); return; }
      if (h.what === "page") { const s = shown(read()); if (s) A.open(s.d.id); else fileOne(); return; }
      if (h.what === "scanner") fileOne();
    },
    draw(g, S) {
      const X = read(), t = S.t, top = shown(X), pc = scr(S, PAGE_C);
      /* on a phone the paper's name sits on a tag over the page; the drawer names it would cover step aside for it */
      const pq0 = PAGE.map((p) => scr(S, p)), pw0 = Math.hypot(pq0[1][0] - pq0[0][0], pq0[1][1] - pq0[0][1]);
      let tagBox = null;
      if (top && pw0 < 110) { g.save(); g.font = `600 13px ${SANS}`; const w = Math.min(S.w - 16, g.measureText(`${top.d.title} · ${when(top.c)}`).width + 20); g.restore(); const x = clamp(pc[0] - w / 2, 8, S.w - w - 8), y = Math.min(pq0[0][1], pq0[1][1]) - 40; tagBox = [x - 4, y - 8, x + w + 4, y + 36]; }
      /* archive air: slow-drifting steel-cyan and archival-gold motes through the aisle (skipped under reduced motion) */
      if (!S.still) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (const m of ARCHIVE_MOTES) {
          const mv = 0.22 + ((m.v - t * m.sp) % 0.38 + 0.38) % 0.38, mu = m.u + Math.sin(t * 0.45 + m.ph) * 0.012;
          const p = scr(S, [mu, mv]), a = (0.14 + 0.18 * (0.5 + 0.5 * Math.sin(t * 1.1 + m.ph))) * S.fade;
          const col = m.gold ? "244,212,148" : "159,212,230", rr = m.r * 3.2;
          const mg = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr); mg.addColorStop(0, `rgba(${col},${a})`); mg.addColorStop(1, `rgba(${col},0)`);
          g.fillStyle = mg; g.fillRect(p[0] - rr, p[1] - rr, rr * 2, rr * 2);
        }
        g.restore();
      }
      /* the threads: light runs from a drawer that holds something pressing to the page */
      DRAWERS.forEach((dr, i) => {
        const f = X.worst(dr.cat), hot = f === "overdue" || f === "urgent" || f === "soon", on = sel === dr.cat; if (!hot && !on) return;
        const m = scr(S, dr.mouth), c = TONE[f] || TONE.ok, mid = [(m[0] + pc[0]) / 2, Math.min(m[1], pc[1]) - S.per(0.06)], n = f === "overdue" ? 4 : 3;
        g.save(); g.globalCompositeOperation = "lighter"; g.lineWidth = 1.4; g.strokeStyle = `rgba(${c.join(",")},${(on ? 0.5 : 0.22) * S.fade})`;
        g.beginPath(); g.moveTo(m[0], m[1]); g.quadraticCurveTo(mid[0], mid[1], pc[0], pc[1]); g.stroke();
        for (let k = 0; k < n; k++) {
          const u = S.still ? (k + 0.5) / n : ((t * (f === "overdue" ? 0.45 : 0.3) + k / n + i * 0.13) % 1), a = 1 - u;
          const px = a * a * m[0] + 2 * a * u * mid[0] + u * u * pc[0], py = a * a * m[1] + 2 * a * u * mid[1] + u * u * pc[1], r = 7;
          const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(${c.join(",")},${0.9 * Math.sin(Math.PI * u) * S.fade})`); gr.addColorStop(1, `rgba(${c.join(",")},0)`); g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2);
        }
        g.restore();
      });
      /* the drawers glow in the colour of their most pressing paper */
      DRAWERS.forEach((dr) => {
        const f = X.worst(dr.cat), c = TONE[f] || TONE.empty, q = dr.q.map((p) => scr(S, p)), on = sel === dr.cat, n = X.by[dr.cat].length;
        const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, rr = Math.max(q[1][0] - q[0][0], q[2][1] - q[1][1]) * (on ? 1.3 : 0.95);
        const pulse = S.still ? 1 : f === "overdue" ? 0.7 + 0.3 * Math.sin(t * 3.2) : 0.85 + 0.15 * Math.sin(t * 1.2);
        if (n || on) { g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, `rgba(${c.join(",")},${(on ? 0.55 : 0.32) * pulse * S.fade})`); gr.addColorStop(1, `rgba(${c.join(",")},0)`); g.fillStyle = gr; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); g.restore(); }
        if (on) { g.save(); g.strokeStyle = `rgba(255,214,150,${0.9 * S.fade})`; g.lineWidth = 2; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.stroke(); g.restore(); }
        /* its name and count, set toward the aisle */
        const lab = n ? `${dr.cat} · ${n}` : dr.cat;
        g.save(); g.globalAlpha = S.fade; g.font = `${on ? 600 : 500} 13px ${SANS}`; const w = g.measureText(lab).width + 16, hgt = 24;
        const x = clamp(dr.side < 0 ? Math.max(q[1][0], q[2][0]) + 6 : Math.min(q[0][0], q[3][0]) - w - 6, 4, S.w - w - 4), y = cy - hgt / 2;
        const underTag = tagBox && x < tagBox[2] && x + w > tagBox[0] && y < tagBox[3] && y + hgt > tagBox[1];
        if (!covered(S, x, y, w, hgt) && !underTag) { g.fillStyle = on ? "rgba(40,30,14,.92)" : "rgba(6,12,20,.82)"; g.beginPath(); g.roundRect(x, y, w, hgt, 12); g.fill(); g.strokeStyle = on ? "rgba(255,214,150,.7)" : n ? `rgba(${c.join(",")},.52)` : "rgba(159,212,230,.34)"; g.lineWidth = 1; g.stroke(); g.fillStyle = n ? `rgb(${c.join(",")})` : "#bdd2e2"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(lab, x + 8, y + hgt / 2 + 0.5); }
        g.restore();
      });
      /* the page: it lifts and glows in the colour of the paper on it, and carries that paper's name */
      const pq = PAGE.map((p) => scr(S, p)), lift = S.still ? 0 : Math.sin(t * 0.9) * S.per(0.004), f = top ? top.c.flag : "none", c = top ? TONE[f] : TONE.ok;
      g.save(); g.globalCompositeOperation = "lighter"; const pr = Math.hypot(pq[2][0] - pq[0][0], pq[2][1] - pq[0][1]) * 1.1; const gr = g.createRadialGradient(pc[0], pc[1] + lift, 0, pc[0], pc[1] + lift, pr); gr.addColorStop(0, `rgba(${c.join(",")},${(0.28 + 0.3 * Math.exp(-(t - flash) * 2)) * S.fade})`); gr.addColorStop(1, `rgba(${c.join(",")},0)`); g.fillStyle = gr; g.fillRect(pc[0] - pr, pc[1] - pr + lift, pr * 2, pr * 2); g.restore();
      g.save(); g.globalCompositeOperation = "lighter";
      g.beginPath(); pq.forEach((p, i) => (i ? g.lineTo(p[0], p[1] + lift) : g.moveTo(p[0], p[1] + lift))); g.closePath();
      g.strokeStyle = `rgba(${c.join(",")},${0.42 * S.fade})`; g.lineWidth = 1.2; g.stroke();
      if (!S.still) {
        g.clip();
        const u = (t * 0.24) % 1, lx0 = pq[0][0] + (pq[3][0] - pq[0][0]) * u, ly0 = pq[0][1] + (pq[3][1] - pq[0][1]) * u + lift;
        const lx1 = pq[1][0] + (pq[2][0] - pq[1][0]) * u, ly1 = pq[1][1] + (pq[2][1] - pq[1][1]) * u + lift;
        const sg2 = g.createLinearGradient(lx0, ly0 - 10, lx0, ly0 + 10); sg2.addColorStop(0, `rgba(${c.join(",")},0)`); sg2.addColorStop(0.5, `rgba(${c.join(",")},${0.45 * S.fade})`); sg2.addColorStop(1, `rgba(${c.join(",")},0)`);
        g.strokeStyle = sg2; g.lineWidth = 9; g.beginPath(); g.moveTo(lx0, ly0); g.lineTo(lx1, ly1); g.stroke();
      }
      g.restore();
      const pw = Math.hypot(pq[1][0] - pq[0][0], pq[1][1] - pq[0][1]);
      if (top && pw >= 110) {   /* wide enough to write on: the name on the paper itself, in its tilt */
        const ang = Math.atan2(pq[1][1] - pq[0][1], pq[1][0] - pq[0][0]);
        g.save(); g.globalAlpha = S.fade; g.translate(pq[0][0], pq[0][1] + lift); g.rotate(ang); g.fillStyle = "rgba(20,28,40,.92)"; g.font = `600 ${clamp(pw / 9, 12, 17)}px ${SERIF}`; g.textBaseline = "top";
        const words = top.d.title.split(/\s+/), lines = []; let cur = ""; for (const wd of words) { const tt = cur ? cur + " " + wd : wd; if (g.measureText(tt).width > pw * 0.82 && cur) { lines.push(cur); cur = wd; } else cur = tt; } if (cur) lines.push(cur);
        const fs = clamp(pw / 9, 12, 17); lines.slice(0, 3).forEach((l, i) => g.fillText(i === 2 && lines.length > 3 ? l + "…" : l, pw * 0.09, pw * 0.12 + i * fs * 1.15, pw * 0.82));
        g.font = `700 ${clamp(pw / 12, 11, 14)}px ${SANS}`; g.fillStyle = `rgb(${c.map((v) => Math.round(v * 0.55)).join(",")})`; g.fillText(when(top.c).toUpperCase(), pw * 0.09, pw * 0.12 + Math.min(3, lines.length) * fs * 1.15 + 6, pw * 0.82);
        g.restore();
      } else if (top) {   /* a phone: the paper's name on a tag above it */
        const txt = `${top.d.title} · ${when(top.c)}`;
        g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = Math.min(S.w - 16, g.measureText(txt).width + 20), x = clamp(pc[0] - w / 2, 8, S.w - w - 8), y = Math.min(pq[0][1], pq[1][1]) - 40 + lift;
        if (!covered(S, x, y, w, 28)) { g.fillStyle = "rgba(6,10,18,.86)"; g.beginPath(); g.roundRect(x, y, w, 28, 14); g.fill(); g.strokeStyle = `rgba(${c.join(",")},.9)`; g.lineWidth = 1.5; g.stroke(); g.fillStyle = "#eef4fb"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, x + 10, y + 14.5, w - 20); }
        g.restore();
      }
      /* the scanner breathes; brighter while the register is empty, to say where a first paper goes */
      const gl = scr(S, GLASS), gw = S.per(0.16), k = S.still ? 1 : 0.8 + 0.2 * Math.sin(t * 1.6);
      g.save(); g.globalCompositeOperation = "lighter"; const sg = g.createRadialGradient(gl[0], gl[1], 0, gl[0], gl[1], gw); sg.addColorStop(0, `rgba(170,230,255,${(X.docs.length ? 0.12 : 0.3) * k * S.fade})`); sg.addColorStop(1, "rgba(150,220,255,0)"); g.fillStyle = sg; g.fillRect(gl[0] - gw, gl[1] - gw, gw * 2, gw * 2); g.restore();
    },
  };
  function hit(x, y, S) {
    for (const dr of DRAWERS) if (inside(x, y, grow(dr.q.map((p) => scr(S, p)), 1.5))) return { cat: dr.cat };
    if (inside(x, y, grow(PAGE.map((p) => scr(S, p)), 1.4))) return { what: "page" };
    if (inside(x, y, SCANNER.map((p) => scr(S, p)))) return { what: "scanner" };
    return null;
  }

  /* ---------- the next thing ---------- */
  /* filing goes to the short form with its first box ready; the drawer you are looking at is chosen for you */
  function fileOne(cat) {
    just = null; const f = document.getElementById("r-form");
    if (f && cat && f.elements.category) f.elements.category.value = cat;
    reveal("#r-form");
    setTimeout(() => { try { f.elements.title.focus({ preventScroll: true }); } catch (_) {} }, 450);
  }
  const up = () => { try { scrollTo({ top: 0, behavior: "smooth" }); } catch (_) { scrollTo(0, 0); } };
  /* a paper just filed or renewed: its drawer lights, the page over the scanner carries it, the card says what changed (app.js events) */
  addEventListener("records:filed", (e) => { const d = e.detail; if (!d || !d.id) return; const x = read().docs.find((y) => y.d.id === d.id); if (!x) return; d.shown = true; just = { kind: "filed", id: d.id, linkId: d.linkId }; sel = DRAWERS.some((r) => r.cat === x.d.category) ? x.d.category : "other"; A.search(""); flash = PL && PL.scene ? PL.scene.S.t : flash; if (PL) PL.refresh(); up(); });
  addEventListener("records:renewed", (e) => { const d = e.detail; if (!d || !d.id || !d.prev) return; d.shown = true; just = { kind: "renewed", id: d.id, prev: d.prev }; flash = PL && PL.scene ? PL.scene.S.t : flash; if (PL) PL.refresh(); up(); });
  const sayWhen = (c, due) => (due ? `${when(c)} (${nice(due)})` : "no date filed");
  function now() {
    const X = read(), j = justDoc(X);
    if (j && just.kind === "filed") {
      const d = j.d, id = d.id, linkId = just.linkId;
      return { kicker: `Filed in the ${d.category || "other"} drawer`, title: d.title, sub: [sayWhen(j.c, d.due), d.where ? `original: ${d.where}` : null].filter(Boolean).join(" · "), action: "File another", go: () => { sel = null; fileOne(); if (PL) PL.refresh(); },
        also: { label: "Undo", go: () => { just = null; sel = null; A.unfile(id, linkId); if (PL) PL.refresh(); } } };
    }
    if (j && just.kind === "renewed") {
      const d = j.d, prev = just.prev;
      return { kicker: "Renewed", title: d.title, sub: `Next due ${nice(d.due)} (${when(j.c)}), a year on. It was ${nice(prev.due)}.`, action: "Change the date", go: () => { just = null; A.renew(d.id); if (PL) PL.refresh(); },
        also: { label: "Undo", go: () => { just = null; A.restore(prev); if (PL) PL.refresh(); } } };
    }
    const s = shown(X), drawer = sel ? `${sel[0].toUpperCase() + sel.slice(1)} drawer` : null;
    if (!X.docs.length) return { kicker: "The archive", title: "File your first paper", sub: "What it is, which drawer, and the date that matters. The paper itself stays with you; only its details are kept here.", action: "File a paper", go: () => fileOne(), also: { label: "Ready-made dates", go: () => reveal("#r-tpls") } };
    if (!s) return { kicker: drawer || "The archive", title: `Nothing filed under ${sel}`, sub: `${X.docs.length} paper${X.docs.length === 1 ? "" : "s"} in the other drawers.`, action: "File one here", go: () => fileOne(sel), also: { label: "All drawers", go: () => { sel = null; A.search(""); PL.refresh(); } } };
    const d = s.d, c = s.c, pressing = ["overdue", "urgent", "soon"].includes(c.flag), more = X.docs.filter((x) => ["overdue", "urgent", "soon"].includes(x.c.flag)).length - (pressing ? 1 : 0);
    const sub = [d.due ? sayWhen(c, d.due) : "no date filed", d.where ? `original: ${d.where}` : null, !sel && more > 0 ? `${more} more need${more === 1 ? "s" : ""} you` : null].filter(Boolean).join(" · ");
    const kick = [drawer || (c.flag === "overdue" ? "Overdue" : c.flag === "urgent" ? "School, this week" : c.flag === "soon" ? "Due within 30 days" : "Next on file"), d.category].filter((v, i, a) => v && a.indexOf(v) === i).join(" · ");
    if (pressing && d.due) return { kicker: kick, title: d.title, sub, action: "I renewed it", go: () => A.renewNow(d.id), also: { label: "Open it", go: () => A.open(d.id) } };
    return { kicker: kick, title: d.title, sub, action: "File a paper", go: () => fileOne(sel), also: { label: "Open it", go: () => A.open(d.id) } };
  }

  /* ---------- the shelves ---------- */
  function paper(g, w, ht, x) {
    const c = TONE[x.c.flag] || TONE.ok, bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#14202e"); bg.addColorStop(1, "#060a12"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.save(); g.translate(w / 2, ht * 0.42); g.rotate(-0.08); g.fillStyle = "rgba(236,242,250,.92)"; g.fillRect(-w * 0.26, -ht * 0.26, w * 0.52, ht * 0.44); g.fillStyle = `rgb(${c.join(",")})`; g.fillRect(-w * 0.26, -ht * 0.26, w * 0.52, ht * 0.07);
    g.fillStyle = "rgba(40,52,70,.5)"; for (let i = 0; i < 4; i++) g.fillRect(-w * 0.2, -ht * 0.12 + i * ht * 0.06, w * (i === 3 ? 0.24 : 0.4), ht * 0.018); g.restore();
    g.fillStyle = `rgb(${c.join(",")})`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `600 ${Math.round(w / 9)}px ${SERIF}`;
    g.fillText(x.c.flag === "none" ? "no date" : x.c.days < 0 ? `${-x.c.days}d over` : x.c.days === 0 ? "today" : `${x.c.days}d`, w / 2, ht * 0.86);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#14202e"); bg.addColorStop(1, "#060a12"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#9fd4e6"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["file", "File a paper", "What it is, its drawer, its date", "#r-form", "M-22 -30h32l12 12v48h-44z M10 -30v12h12 M-10 6h22 M-10 18h16"],
    ["find", "Find a paper", "By name, number or place", "#r-q", "M-8 -8m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0 M6 6l20 20"],
    ["tpl", "Ready-made dates", "Taxes, property tax, school", "#r-tpls", "M-26 -24h52v48h-52z M-26 -10h52 M-14 -34v14 M14 -34v14"],
    ["register", "Every paper", "Drawer by drawer", "#r-list", "M-26 -28h52v56h-52z M-26 -8h52 M-26 12h52 M-6 -18h12 M-6 2h12 M-6 22h12"],
    ["passport", "Passport validity", "The six-month mark", "#r-pass-v2", "M-20 -30h40v60h-40z M0 -4m-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0 M-10 20h20"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const X = read(), pressing = X.docs.filter((x) => ["overdue", "urgent", "soon"].includes(x.c.flag)), dated = X.docs.filter((x) => x.c.flag === "ok").slice(0, 8);
    const item = (x) => ({ id: x.d.id, title: x.d.title, sub: [x.d.category, when(x.c)].filter(Boolean).join(" · "), art: { sig: "p" + x.d.id + x.d.due + x.c.flag + x.c.days, draw: (g, w, ht) => paper(g, w, ht, x) }, open: () => A.open(x.d.id) });
    return [
      pressing.length ? { id: "due", title: "Needs you", note: "Overdue and due soon", shape: "square", items: pressing.map(item) } : null,
      dated.length ? { id: "ahead", title: "Further out", note: "The next dates on file", shape: "square", items: dated.map(item) } : null,
      refShelf(),
      { id: "tools", title: "The archive", shape: "square", items: TOOLS.map(([id, t, sb, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => (id === "file" ? fileOne() : reveal(q)) })) },
    ];
  }

  /* the old picture (stage.js) sits with the docket now */
  const holder = PK.h("section.glass.span-12.r-stagebox", { id: "r-stagebox", "aria-label": "The year ahead" }, PK.h("h2", null, "The year ahead"), PK.h("p.sub", null, "Every paper's next date over the coming twelve months."), PK.h("div.r-stage-frame"));
  const docket = document.querySelector(".docket-panel"); if (docket) docket.after(holder);
  window.RECORDS_STAGE_MOUNT = (o) => PK.inset(holder.querySelector(".r-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "Your papers", note: "What needs you, filing, every paper and the dates that come round each year" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__recordsRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), drawers: DRAWERS, page: PAGE, sel: () => sel, shown: () => { const s = shown(read()); return s ? s.d.id : null; } };
})();
