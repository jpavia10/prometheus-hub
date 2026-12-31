/* Kairos's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the great clock in the hall, twelve lamps round its rim,
   standing over still water. Here the clock is the year: the twelve lamps are the twelve months, January at the top, each burning
   brighter the more is due in it over the coming year, this month's ringed in gold, and red if something is overdue. A gold hand
   points at today. Every deadline from every pillar is a small light on the inner ring at its date, nearest first. While a focus block
   runs, the inner ring drains like a clock face. Tap a lamp for that month, a light for its deadline, the hub to start or stop a
   focus block. Reads window.KAIROS; every change goes through the page's own buttons. */
(function () {
  "use strict";
  const PK = window.PK, K = window.KAIROS; if (!PK || !PK.place || !K || !K.rows) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* ---------- the clock (painting px, traced 22 Dec 2026 on world_kairos.webp): the hub, the lamp ring and the inner ring ---------- */
  const HUB = uv(540, 697), LAMP_R = 315, INNER_R = 285;
  const LAMPS = [[540, 392], [699, 432], [814, 548], [857, 702], [816, 855], [699, 974], [540, 1017], [380, 974], [264, 855], [223, 702], [266, 548], [380, 432]].map(([x, y]) => uv(x, y));
  const at = (S, p) => S.at(p[0], p[1]);
  const pol = (S, ang, r) => { const c = at(S, HUB), k = S.per(r / W); return [c[0] + Math.cos(ang) * k, c[1] + Math.sin(ang) * k]; };
  const yearAng = (iso) => { const d = new Date(iso + "T12:00:00"), y0 = new Date(d.getFullYear(), 0, 1), y1 = new Date(d.getFullYear() + 1, 0, 1); return -Math.PI / 2 + ((d - y0) / (y1 - y0)) * Math.PI * 2; };
  const clock = (hm) => { const m = /^(\d{1,2}):(\d{2})/.exec(hm || ""); if (!m) return hm; const h = +m[1]; return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`; };   // his clock is 12-hour
  const nice = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const reveal = (tab, sel) => { const b = tab && document.getElementById(tab); if (b && b.getAttribute("aria-selected") !== "true") b.click(); requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); }); };
  const when = (n) => (n === 0 ? "today" : n === 1 ? "tomorrow" : n < 0 ? `${-n} day${n === -1 ? "" : "s"} late` : `in ${n} days`);

  /* the coming year: the next twelve months, each lamp the month it names */
  function year() {
    const t = K.today(), rows = K.rows().filter((r) => r.date >= t), until = (() => { const d = new Date(t + "T12:00:00"); d.setFullYear(d.getFullYear() + 1); return d.toISOString().slice(0, 10); })();
    const ahead = rows.filter((r) => r.date < until), by = Array.from({ length: 12 }, () => []);
    for (const r of ahead) by[+r.date.slice(5, 7) - 1].push(r);
    return { t, ahead, by, month: +t.slice(5, 7) - 1, over: K.overdue() };
  }
  const mine = (r) => !r.fixed;   // deadlines from his pillars and his own events, as against holidays and reference dates
  const owes = (r) => r.fixed && r.repeats && r.penalty;   // a tax, renewal or enrolment date with a penalty: something to do, not just a date
  const land = (r) => (K.land ? K.land(r || null) : reveal("t-due", "#k-all"));

  let PL = null, selMonth = null, selRow = null, flash = -9;
  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  const scene = {
    label: "The great clock as your year. The twelve lamps are the months, January at the top, brighter the more is due in them; a gold hand points at today and every deadline is a light on the inner ring. Tap a lamp for its month, a light for its deadline, the hub for a focus block.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) { if (selMonth != null || selRow) { selMonth = null; selRow = null; if (PL) PL.refresh(); } return; }
      flash = S.t; justDone = null;
      if (h.hub) { const f = K.focus(); if (f.end) return reveal("t-now", "#k-focus-panel"); K.startFocus(); if (PL) PL.refresh(); return; }
      if (h.row) { if (selRow && selRow.id === h.row.id) { const own = K.owner(h.row); if (own) location.href = own; else land(h.row); return; }   /* a second tap opens it; marking it done is the gold button's */
        selRow = h.row; selMonth = +h.row.date.slice(5, 7) - 1; if (PL) PL.refresh(); return; }
      if (h.month != null) { if (selMonth === h.month && !selRow) { const l = year().by[h.month]; return land(l.find(mine) || l[0]); } selMonth = h.month; selRow = null; if (PL) PL.refresh(); }
    },
    draw(g, S) {
      const Y = year(), t = S.t, max = Math.max(1, ...Y.by.map((l) => l.filter(mine).length));
      /* ambient meridian ring sheen & gentle clock-hall stardust (skipped under reduced motion) */
      {
        const hc = at(S, HUB), ir = S.per(INNER_R / W);
        g.save(); g.globalCompositeOperation = "lighter";
        g.strokeStyle = `rgba(191,168,255,${0.14 * S.fade})`; g.lineWidth = 1.2; g.beginPath(); g.arc(hc[0], hc[1], ir, 0, Math.PI * 2); g.stroke();
        if (!S.still) {
          for (let k = 0; k < 20; k++) {
            const u = ((k * 0.6180339887 + 0.06 + t * 0.002 * (k % 2 ? 1 : -1)) % 0.88 + 0.88) % 0.88 + 0.06;
            const v = ((k * 0.3819660113 + 0.14 - t * 0.004) % 0.42 + 0.42) % 0.42 + 0.06;
            const q = at(S, [u, v]), tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.85 + (k % 4) * 0.25) + k * 1.9), 2);
            g.fillStyle = k % 3 === 0 ? `rgba(244,212,148,${0.28 * tw * S.fade})` : `rgba(191,168,255,${0.32 * tw * S.fade})`;
            g.beginPath(); g.arc(q[0], q[1], 0.9 + (k % 3) * 0.45, 0, Math.PI * 2); g.fill();
          }
        }
        g.restore();
      }
      /* the lamps */
      LAMPS.forEach((p, m) => {
        const q = at(S, p), n = Y.by[m].filter(mine).length, ref = Y.by[m].length - n, now = m === Y.month, on = m === selMonth, over = now && Y.over.length;
        const k = n ? 0.35 + 0.65 * (n / max) : ref ? 0.18 : 0.06, r = S.per(0.03 + 0.03 * k) * (on ? 1.3 : 1), tw = S.still ? 1 : 0.85 + 0.15 * Math.sin(t * 1.2 + m);
        const col = over ? [255, 110, 100] : n ? [255, 214, 140] : [190, 160, 255];
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * 2.4); gr.addColorStop(0, `rgba(${col.join(",")},${0.8 * k * tw * S.fade})`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(q[0] - r * 2.4, q[1] - r * 2.4, r * 4.8, r * 4.8); g.restore();
        if (now || on) { g.save(); g.globalAlpha = S.fade; g.strokeStyle = on ? "#fbf1dd" : "rgba(244,212,148,.95)"; g.lineWidth = 2; g.beginPath(); g.arc(q[0], q[1], Math.max(14, r * 0.9), 0, Math.PI * 2); g.stroke(); g.restore(); }
        /* the month's initial and its count beside the lamp, outward */
        const c = at(S, HUB), dx = q[0] - c[0], dy = q[1] - c[1], L = Math.hypot(dx, dy) || 1, ox = q[0] + (dx / L) * Math.max(26, r * 1.3), oy = q[1] + (dy / L) * Math.max(26, r * 1.3);
        g.save(); g.globalAlpha = S.fade * (n || now || on ? 1 : 0.6); g.font = `${now || on ? 700 : 600} 13px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle";
        const lab = MON[m].slice(0, 3) + (n ? " " + n : ""), w = g.measureText(lab).width + 12, lx = clamp(ox, w / 2 + 4, S.w - w / 2 - 4);
        if (covered(S, lx - w / 2, oy - 11, w, 22)) { g.restore(); } else {   /* never under the headline or the card */
        g.fillStyle = "rgba(10,8,24,.66)"; g.beginPath(); g.roundRect(lx - w / 2, oy - 11, w, 22, 11); g.fill(); g.fillStyle = now ? "#f4d494" : n ? "#fbf1dd" : "#cbbcf5"; g.fillText(lab, lx, oy + 0.5); g.restore(); }
      });
      /* every deadline of the coming year, a light on the inner ring at its date; his own brighter than reference dates */
      for (const r of Y.ahead) {
        const p = pol(S, yearAng(r.date), INNER_R), on = selRow && selRow.id === r.id, m = mine(r), rr = (on ? 6 : m ? 3.6 : 2.2) * (S.w > 700 ? 1.2 : 1);
        g.save(); g.globalAlpha = S.fade * (m ? 0.95 : 0.55); g.fillStyle = on ? "#fbf1dd" : m ? "#f4d494" : "#bfa8ff"; g.shadowColor = g.fillStyle; g.shadowBlur = on ? 14 : 6; g.beginPath(); g.arc(p[0], p[1], rr, 0, Math.PI * 2); g.fill(); g.restore();
      }
      /* the focus block drains the inner ring */
      const f = K.focus();
      if (f.end && f.len) { const frac = clamp(f.left / (f.len * 60), 0, 1), c = at(S, HUB), R = S.per(INNER_R / W) - 10; g.save(); g.globalAlpha = S.fade; g.strokeStyle = "rgba(120,230,255,.85)"; g.lineWidth = 5; g.lineCap = "round"; g.shadowColor = "#78e6ff"; g.shadowBlur = 12; g.beginPath(); g.arc(c[0], c[1], R, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); g.stroke(); g.restore(); }
      /* today's hand */
      { const c = at(S, HUB), a = yearAng(Y.t), tip = pol(S, a, INNER_R * 0.93), k = S.still ? 1 : 0.85 + 0.15 * Math.sin(t * 2);
        g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = `rgba(255,214,140,${0.9 * k * S.fade})`; g.lineWidth = 3; g.lineCap = "round"; g.shadowColor = "#ffd68c"; g.shadowBlur = 16; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(tip[0], tip[1]); g.stroke(); g.restore();
        const hr = S.per(0.022) * (1 + (S.still ? 0 : 0.5 * Math.exp(-(t - flash) * 3))); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], hr * 2.5); gr.addColorStop(0, `rgba(${f.end ? "120,230,255" : "255,230,180"},${0.7 * S.fade})`); gr.addColorStop(1, "rgba(255,230,180,0)"); g.fillStyle = gr; g.fillRect(c[0] - hr * 2.5, c[1] - hr * 2.5, hr * 5, hr * 5); g.restore();
        /* today, written under the hub */
        const lab = f.end ? `Focus · ${Math.floor(f.left / 60)}:${String(f.left % 60).padStart(2, "0")} left` : new Date(Y.t + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
        g.save(); g.globalAlpha = S.fade; g.font = `500 ${S.w > 700 ? 18 : 15}px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "top"; const w = g.measureText(lab).width + 20; let ly = c[1] + S.per(0.05); if (covered(S, c[0] - w / 2, ly, w, 28)) ly = Math.max(66, c[1] - S.per(0.085) - 28); g.fillStyle = "rgba(10,8,24,.74)"; g.beginPath(); g.roundRect(c[0] - w / 2, ly, w, 28, 14); g.fill(); g.strokeStyle = f.end ? "rgba(120,230,255,.45)" : "rgba(244,212,148,.34)"; g.lineWidth = 1; g.stroke(); g.fillStyle = f.end ? "#9fefff" : "#fbf1dd"; g.fillText(lab, c[0], ly + 5); g.restore(); }
    },
  };
  function hit(x, y, S) {
    const c = at(S, HUB); if (Math.hypot(x - c[0], y - c[1]) < Math.max(28, S.per(0.05))) return { hub: true };
    const Y = year(), tol = Math.max(16, S.per(0.02));
    let best = null, bd = tol; for (const r of Y.ahead) { const p = pol(S, yearAng(r.date), INNER_R), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = r; } }
    let m = null, md = Math.max(30, S.per(0.05)); LAMPS.forEach((p, i) => { const q = at(S, p), d = Math.hypot(q[0] - x, q[1] - y); if (d < md) { md = d; m = i; } });
    /* the lamps sit just outside the inner ring: whichever is nearer the finger wins */
    if (best && (m == null || bd < md)) return { row: best };
    return m != null ? { month: m } : null;
  }

  /* ---------- the next thing ---------- */
  /* The gold button does the thing itself: open it where it lives, mark it done (with Undo, and the card moves on to the next), or, for a
     date there is nothing to do about, land on it in the list with what follows it (22 Dec 2026: it used to land months ahead). */
  function go(r) {
    const own = K.owner(r); if (own) { location.href = own; return; }
    if (canDo(r)) { done(r); return; }
    toSoon();
  }
  const canDo = (r) => r.source === "kairos" || !!(r.fixed && r.repeats && K.completeCycle);
  /* Mark it done, quietly: the card says what changed and carries the Undo (23 Dec 2026: no toast on top of it) */
  function done(r) {
    const res = r.source === "kairos" ? K.markDone(r, true) : K.completeCycle(r, true);
    selRow = null; selMonth = null; justAdded = null;
    justDone = res && res.undo ? { ...res, title: res.title || r.title } : null; if (PL) PL.refresh();
  }
  /* the short list under the card: bring it into view */
  function toSoon() { const el = document.querySelector("[data-k-soon]"); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); }
  function act(r) { const own = K.owner(r); return own ? "Open it" : canDo(r) ? "Mark it done" : "What's next"; }
  function rowCard(r, kicker) {
    const n = K.diffDays(K.today(), r.date), src = K.srcName ? K.srcName(r) : r.fixed ? r.kind : r.source;
    return { kicker, title: r.title, sub: [nice(r.date) + (r.time ? " at " + clock(r.time) : ""), when(n), src, r.penalty ? "If it's late: " + r.penalty : null].filter(Boolean).join(" · "), action: act(r), go: () => go(r) };
  }
  let justAdded = null, justDone = null;
  /* a saved event shows here at once: its light on the ring, its month lit, the card naming it with Undo (app.js "kairos:saved") */
  addEventListener("kairos:saved", (e) => {
    const id = e.detail && e.detail.id, r = id && K.rows().find((x) => x.ref === id || x.id === id); if (!r) return;
    e.detail.shown = true; justAdded = id; selRow = r; selMonth = +r.date.slice(5, 7) - 1; if (PL) PL.refresh();
    try { scrollTo({ top: 0, behavior: "smooth" }); } catch (_) { scrollTo(0, 0); }
  });
  function now() {
    try { paintSoon(); } catch (_) {}
    const Y = year(), f = K.focus();
    if (f.end) return { kicker: `Focus block · ${f.method.name}`, title: `${Math.ceil(f.left / 60)} min left of ${f.len}`, sub: `${K.focusToday()} minutes logged today so far.`, progress: 1 - f.left / (f.len * 60), action: "Focus clock", go: () => reveal("t-now", "#k-focus-panel"), also: { label: "Stop it", go: () => { K.stopFocus(); if (PL) PL.refresh(); } } };
    if (justDone) {
      const d = justDone;
      return { kicker: "Marked done", title: d.title, sub: d.next ? `The next one is ${K.niceDate ? K.niceDate(d.next) : nice(d.next)}. It's on the clock now.` : "Off your list. The clock has moved on.",
        action: "What's next", go: () => { justDone = null; if (PL) PL.refresh(); },
        also: { label: "Undo", go: () => { justDone = null; d.undo(); if (PL) PL.refresh(); } } };
    }
    if (selRow && justAdded && !K.rows().some((x) => x.ref === justAdded || x.id === justAdded)) { justAdded = null; selRow = null; selMonth = null; }   // undone from the toast
    if (selRow && justAdded && (selRow.ref === justAdded || selRow.id === justAdded)) {
      const r = K.rows().find((x) => x.ref === justAdded || x.id === justAdded) || selRow, id = justAdded;
      return { ...rowCard(r, "Added to your year"), action: "Add another", go: () => { justAdded = null; selRow = null; selMonth = null; reveal("t-now", "#k-nl-form"); requestAnimationFrame(() => { const i = document.getElementById("k-nl"); if (i) i.focus({ preventScroll: true }); }); if (PL) PL.refresh(); },
        also: { label: "Undo", go: () => { justAdded = null; selRow = null; selMonth = null; if (K.removeEvent) K.removeEvent(id); if (PL) PL.refresh(); } } };
    }
    if (selRow) return { ...rowCard(selRow, MON[+selRow.date.slice(5, 7) - 1]), also: { label: "Whole year", go: () => { selRow = null; selMonth = null; justAdded = null; if (PL) PL.refresh(); } } };
    if (selMonth != null) {
      const l = Y.by[selMonth], m = l.filter(mine), first = m[0] || l[0];
      if (!first) return { kicker: MON[selMonth], title: "Nothing due this month", sub: "Within the coming year.", action: "Add an event", go: () => reveal("t-now", "#k-nl-form"), also: { label: "Whole year", go: () => { selMonth = null; if (PL) PL.refresh(); } } };
      return { ...rowCard(first, `${MON[selMonth]} · ${m.length} of yours${l.length > m.length ? `, ${l.length - m.length} other date${l.length - m.length === 1 ? "" : "s"}` : ""}`), also: { label: "Whole year", go: () => { selMonth = null; if (PL) PL.refresh(); } } };
    }
    if (Y.over.length) { const o = Y.over[0]; return { kicker: `${Y.over.length} overdue`, title: o.title, sub: `Was due ${nice(o.date)} · ${o.source === "kairos-fixed" ? "a reference date" : o.source === "kairos" ? "your calendar" : o.source}`, action: "See what's late", go: () => reveal("t-risk", "#k-risk-out"), also: { label: "What's next", go: toSoon } }; }
    /* the next thing you have to do (yours, or a tax or renewal with a late penalty), ahead of a holiday that only needs knowing */
    const nx = Y.ahead.find((r) => mine(r) || owes(r)) || Y.ahead[0];
    const focusBtn = { label: "Focus block", go: () => { K.startFocus(); if (PL) PL.refresh(); } };
    if (!nx) return { kicker: "The coming year", title: "Nothing due ahead", sub: "Deadlines from every app land here.", action: "Add an event", go: () => reveal("t-now", "#k-nl-form"), also: focusBtn };
    const card = rowCard(nx, mine(nx) || owes(nx) ? "Next to do" : "Next up");
    /* the official page (how to pay, where to file) is the second button when there is one; the short list is right under the card */
    return { ...card, also: nx.fixed && nx.url && /^https:\/\//.test(nx.url) ? { label: "Official page", go: () => window.open(nx.url, "_blank", "noopener") } : focusBtn };
  }

  /* ---------- what's coming: the short list under the gold card (23 Dec 2026, fresh-eyes review) ----------
     The next few dates, nearest first, in the room's own colours: a date like a dial, the title said plainly, how long is left, and the
     one thing to do (mark it done, with Undo on the card, or open it where it lives). The whole year is one button away. */
  const SOON = document.querySelector("[data-k-soon]"), hh = PK.h;
  const soonRows = (Y) => { const lim = K.diffDays ? (r) => K.diffDays(Y.t, r.date) <= 45 : () => true, l = Y.ahead.filter(lim).slice(0, 6); return l.length >= 3 ? l : Y.ahead.slice(0, 3); };
  let soonSig = "";
  function paintSoon() {
    if (!SOON) return;
    const Y = year(), rows = soonRows(Y), sig = Y.t + "|" + rows.map((r) => (K.key ? K.key(r) : r.id) + r.date).join(",");
    if (sig === soonSig) return; soonSig = sig;
    const item = (r) => {
      const d = new Date(r.date + "T12:00:00"), n = K.diffDays(Y.t, r.date), own = K.owner(r), m = mine(r) || owes(r);
      const src = K.srcName ? K.srcName(r) : r.kind;
      const btn = own ? hh("a.k-s-act", { href: own }, "Open it") : canDo(r) ? hh("button.k-s-act", { type: "button", onclick: () => { done(r); const c = document.querySelector("[data-place-now]"); if (c && c.getBoundingClientRect().top < 60) (PK.reveal ? PK.reveal(c) : c.scrollIntoView({ block: "start" })); } }, "Mark it done") : null;
      return hh("li.k-s-row", { "data-mine": m ? "1" : null },
        hh("span.k-s-dial", { "aria-hidden": "true" }, hh("b", null, String(d.getDate())), hh("small", null, d.toLocaleDateString("en-US", { month: "short" }))),
        hh("div.k-s-body", null,
          hh("b.k-s-title", null, r.title),
          hh("span.k-s-meta", null, [when(n).replace(/^in /, "In ").replace(/^today$/, "Today").replace(/^tomorrow$/, "Tomorrow"), nice(r.date).split(",")[0], src].filter(Boolean).join(" · ")),
          r.penalty && m ? hh("span.k-s-pen", null, "If it's late: " + r.penalty) : null,
          btn));
    };
    SOON.replaceChildren(hh("div.k-soon-in", null,
      hh("header.k-s-head", null, hh("h2", null, "What's coming"), hh("p", null, rows.length ? "The next few weeks, nearest first." : "Nothing in the next few weeks.")),
      rows.length ? hh("ol.k-s-list", null, ...rows.map(item)) : null,
      hh("div.k-s-foot", null,
        hh("button.k-s-all", { type: "button", onclick: () => land(rows[0] || null) }, "See the whole year"),
        hh("button.k-s-add", { type: "button", onclick: () => { reveal("t-now", "#k-nl-form"); requestAnimationFrame(() => { const i = document.getElementById("k-nl"); if (i) i.focus({ preventScroll: true }); }); } }, "Add something"))));
  }

  /* ---------- the shelves ---------- */
  function dayCard(g, w, ht, r) {
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, mine(r) ? "#2a2040" : "#1a1830"); bg.addColorStop(1, "#08070f"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const d = new Date(r.date + "T12:00:00"); g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.fillStyle = mine(r) ? "#f4d494" : "#bfa8ff"; g.font = `600 ${Math.round(w / 2.6)}px ${SERIF}`; g.fillText(String(d.getDate()), w / 2, ht * 0.58);
    g.fillStyle = "#fbf1dd"; g.font = `500 ${Math.round(w / 9)}px ${SANS}`; g.fillText(d.toLocaleDateString("en-US", { month: "short", weekday: "short" }), w / 2, ht * 0.78);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#241c40"); bg.addColorStop(1, "#08070f"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#d9c7ff"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["quick", "Add something", "Type it the way you'd say it", "t-now", "#k-nl-form", "M0 -30v60 M-30 0h60"],
    ["focus", "Focus clock", "Work in rounds, then rest", "t-now", "#k-focus-panel", "M0 0m-30 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0 M0 0v-20 M0 0l14 10"],
    ["week", "The next 14 days", "Day by day", "t-week", "#k-week", "M-34 -24h68v52h-68z M-34 -10h68 M-16 -32v14 M16 -32v14"],
    ["risk", "Risks", "Overdue, crowded days, holidays", "t-risk", "#k-risk-out", "M0 -30l30 52h-60z M0 -8v14 M0 14v2"],
    ["all", "Everything coming up", "From every app, nearest first", "t-due", "#k-all", "M-30 -24h60 M-30 -8h60 M-30 8h60 M-30 24h40"],
    ["add", "Add an event", "Title, date, time", "t-add", "#k-form", "M-30 -24h60v52h-60z M0 -8v24 M-12 4h24"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    /* yours first; then the tax, renewal and enrolment dates that carry a penalty, so the shelf is useful before you add anything */
    const Y = year(), near = new Set(soonRows(Y)), soon = Y.ahead.filter((r) => !near.has(r) && (mine(r) || owes(r))).slice(0, 12);
    return [
      soon.length ? { id: "soon", title: "Later this year", note: Y.ahead.some(mine) ? "Yours from every app, and the tax and renewal dates" : "Tax, renewal and enrolment dates with a late penalty", shape: "square", items: soon.map((r) => ({ id: String(r.id || r.ref || r.title + r.date), title: r.title, sub: when(K.diffDays(Y.t, r.date)), art: { sig: "d" + r.date + (r.id || r.title), draw: (g, w, ht) => dayCard(g, w, ht, r) }, open: () => { selRow = r; selMonth = +r.date.slice(5, 7) - 1; if (PL) PL.refresh(); scrollTo({ top: 0, behavior: "smooth" }); } })) } : null,
      refShelf(),
      { id: "tools", title: "The clock's tools", shape: "square", items: TOOLS.map(([id, t, s, tab, q, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => (id === "all" ? land(null) : reveal(tab, q)) })) },
    ];
  }

  /* the old picture (stage.js) lives with the day's tools now */
  const box = PK.h("section.glass.span-12.k-stagebox", { id: "k-stagebox", "aria-label": "The day at a glance" }, PK.h("h2", null, "The day at a glance"), PK.h("div.k-stage-frame"));
  const pane = document.getElementById("p-now"); if (pane) pane.append(box);
  window.KAIROS_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".k-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The whole year", note: "Every date, the next 14 days, what could trip you up, and adding your own" } });
  addEventListener("pk:store", () => PL && PL.refresh()); addEventListener("kairos:painted", () => PL && PL.refresh());
  /* the focus block counts down outside the store: refresh the card once a second while one runs */
  let ran = false; setInterval(() => { const f = K.focus(); if (f.end || ran) { const ended = ran && !f.end; ran = !!f.end; if (PL) (ended ? PL.refresh() : PL.now()); } }, 1000);
  window.__kairosRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), lamps: LAMPS, hub: HUB, year, sel: () => ({ month: selMonth, row: selRow && selRow.title }) };
})();
