/* Atlas's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the mill at night: a brass armillary sphere held up by
   figures on a plinth, a waterfall turning the mill wheel, lanterns along a wet stone path to the mill door. The sphere's flat ring
   carries the next four months of paydays, each a bead at its day with the next one burning gold; light runs round the wheel's rim,
   faster as payday comes near; a lantern along the path is lit for each work date ahead, brighter inside two weeks; the mill's windows
   glow with this year's stubs, and the mist at the falls with the time off banked. Tap the sphere for the next pay, the wheel for the
   schedule, a lantern for its date, the mill for the stubs, the falls for time off. Reads window.ATLAS and window.ATLAS_PAY.
   The pay book (22 Dec 2026, second room): under the gold button, a page of the mill's wage book. With no schedule it asks how often you
   are paid, your last payday and your take-home (gross, weekends and holidays, employer under More); once set it lists the paydays ahead
   and takes a stub in three lines (taxes and hours under More), checked against your usual take-home. Every save writes the same records
   the tools below write (prometheus.atlas.pay, .stubs), lights the sphere's ring, and the gold card and the book say what changed, with an
   Undo that puts back exactly what was there. */
(function () {
  "use strict";
  const PK = window.PK, A = window.ATLAS, P = window.ATLAS_PAY; if (!PK || !PK.place || !A || !P) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const usd = (n) => (n == null ? "" : "$" + Math.round(n).toLocaleString("en-US"));
  const nice = (s) => new Date(s + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  /* ---------- the sphere, the wheel, the lanterns (painting px, traced 22 Dec 2026 on world_atlas.webp) ---------- */
  const RING = { c: [273, 957], rx: 155, ry: 30 }, SPHERE = { c: [273, 953], r: 135 };
  const WHEEL = { c: [627, 1033], r: 122 };
  const FALLS = [[447, 927], [547, 927], [547, 1180], [447, 1180]].map(([x, y]) => uv(x, y));
  const MILL = [[733, 780], [1080, 780], [1080, 1190], [790, 1190], [790, 1000], [733, 1000]].map(([x, y]) => uv(x, y));
  const WINDOWS = [[760, 840], [855, 840], [950, 840], [1045, 840]].map(([x, y]) => uv(x, y));
  const LANTERNS = [[613, 1307], [693, 1244], [927, 1220], [944, 1273], [980, 1387], [77, 1123]].map(([x, y]) => uv(x, y));
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const reveal = (sel) => requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); });

  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  function pill(g, S, x, y, txt, col, bg) { g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(txt).width + 18, X = clamp(x - w / 2, 6, S.w - w - 6); if (!covered(S, X, y, w, 26)) { g.fillStyle = bg || "rgba(10,10,22,.82)"; g.beginPath(); g.roundRect(X, y, w, 26, 13); g.fill(); g.fillStyle = col || "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, X + 9, y + 13.5); } g.restore(); }

  function read() {
    const D = A.data(), t = D.today, ahead = D.dates.filter((x) => x.date >= t).sort((a, b) => a.date.localeCompare(b.date));
    const pto = D.pto ? P.ptoOn(D.pto, D.pay, t) : null, nx = D.next[0] || null;
    return { D, t, nx, toNext: nx ? P.diffDays(t, nx.date) : null, ahead, pto, yStubs: D.ytd.n };
  }
  let PL = null, sel = null, flash = -9, said = null;   // said: what the pay book just saved, with its Undo, for 30 s
  /* a payday's place on the ring: today at the front, the next 120 days round it */
  const ringAt = (S, d) => { const a = Math.PI / 2 - (d / 120) * Math.PI * 2, c = uv(RING.c[0] + Math.cos(a) * RING.rx, RING.c[1] + Math.sin(a) * RING.ry); return { q: scr(S, c), front: Math.sin(a) > -0.2 }; };

  const scene = {
    label: "The mill at night. The sphere's flat ring carries the next four months of paydays, the next one burning gold; light runs round the mill wheel, faster as payday comes near; a lantern on the path is lit for each work date ahead; the mill's windows glow with this year's stubs and the mist at the falls with your time off. Tap the sphere for the next pay, the wheel for the schedule, a lantern for its date, the mill for stubs, the falls for time off.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) { if (sel) { sel = null; PL.refresh(); } return; }
      flash = S.t;
      if (h.lantern != null) { const X = read(), x2 = X.ahead[h.lantern]; if (x2) { sel = sel === "d" + x2.id ? null : "d" + x2.id; PL.refresh(); } else reveal("#a-date"); return; }
      if (h.what === "sphere") { sel = sel === "pay" ? null : "pay"; PL.refresh(); return; }
      if (h.what === "wheel") return openBook(read().D.pay ? "view" : "sched");
      if (h.what === "mill") return reveal("#a-stubs");
      if (h.what === "falls") return reveal("#a-pto");
    },
    draw(g, S) {
      const X = read(), t = S.t, k = S.per(1 / W);
      /* the mist at the falls: time off banked */
      if (X.pto != null) { const c = scr(S, uv(497, 1120)), r = S.per(0.12) * (0.7 + Math.min(1, X.pto / 120) * 0.6); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(170,220,255,${0.32 * S.fade})`); gr.addColorStop(1, "rgba(150,200,255,0)"); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore(); }
      /* the mill's windows: this year's stubs */
      WINDOWS.forEach((w0, i) => { const on = i < Math.min(4, Math.ceil(X.yStubs / 6)); if (!on) return; const c = scr(S, w0), r = S.per(0.06) * (S.still ? 1 : 0.92 + 0.08 * Math.sin(t * 0.7 + i)); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(255,190,110,${0.28 * S.fade})`); gr.addColorStop(1, "rgba(255,170,90,0)"); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore(); });
      /* the wheel: light runs round the rim, faster as payday comes near */
      { const c = scr(S, uv(...WHEEL.c)), r = S.per(WHEEL.r / W), speed = X.toNext == null ? 0.15 : 0.15 + 0.9 * Math.max(0, 1 - X.toNext / 14), n = 6;
        g.save(); g.globalCompositeOperation = "lighter";
        for (let i = 0; i < n; i++) { const a = (S.still ? 0 : t * speed) + (i / n) * Math.PI * 2, px = c[0] + Math.cos(a) * r, py = c[1] + Math.sin(a) * r, rr = Math.max(4, 9 * k); const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(190,230,255,${0.75 * S.fade})`); gr.addColorStop(1, "rgba(170,220,255,0)"); g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
        g.restore(); }
      /* the ring: paydays at their days, back half first so the front half sits over it */
      const pays = X.D.next.map((p) => ({ p, d: P.diffDays(X.t, p.date) })).filter((x) => x.d <= 120);
      const draws = pays.map((x, i) => ({ ...x, i, ...ringAt(S, x.d) })).sort((a, b) => a.q[1] - b.q[1]);
      { const c = scr(S, uv(...RING.c)); g.save(); g.globalAlpha = 0.5 * S.fade; g.strokeStyle = "rgba(255,214,140,.55)"; g.lineWidth = Math.max(1, 1.6 * k); g.beginPath(); g.ellipse(c[0], c[1], S.per(RING.rx / W), S.per(RING.ry / W), 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
      for (const b of draws) {
        const first = b.i === 0, on = first && sel === "pay", r = Math.max(3.5, (first ? 9 : 5.5) * k) * (b.front ? 1 : 0.7), a = (b.front ? 1 : 0.45) * S.fade;
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(b.q[0], b.q[1], 0, b.q[0], b.q[1], r * 3.2); gr.addColorStop(0, `rgba(255,${first ? 210 : 190},${first ? 120 : 150},${(first ? 0.95 : 0.6) * a})`); gr.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = gr; g.fillRect(b.q[0] - r * 3.2, b.q[1] - r * 3.2, r * 6.4, r * 6.4); g.restore();
        if (first && (on || !S.still)) { const pulse = S.still ? 1 : 0.6 + 0.4 * Math.sin(t * 2.4); g.save(); g.globalAlpha = (on ? 1 : 0.6 * pulse) * S.fade; g.strokeStyle = "#ffe3a8"; g.lineWidth = 1.6; g.beginPath(); g.arc(b.q[0], b.q[1], r * 1.6, 0, Math.PI * 2); g.stroke(); g.restore(); }
      }
      /* the next pay, named above the sphere */
      const top = scr(S, uv(SPHERE.c[0], SPHERE.c[1] - SPHERE.r - 30));
      if (X.nx) pill(g, S, top[0], top[1] - 6, `${X.toNext === 0 ? "Payday today" : X.toNext === 1 ? "Payday tomorrow" : `Payday in ${X.toNext} days`}${X.nx.net != null ? " · " + usd(X.nx.net) : ""}`, "#ffe3a8");
      else pill(g, S, top[0], top[1] - 6, "Set your paydays", "#ffe3a8");
      /* the lanterns: one for each work date ahead */
      LANTERNS.forEach((l0, i) => {
        const x2 = X.ahead[i], c = scr(S, l0); if (!x2) return;
        const d = P.diffDays(X.t, x2.date), near = d <= 14, on = sel === "d" + x2.id, r = Math.max(12, (near ? 34 : 22) * k) * (S.still ? 1 : 0.9 + 0.1 * Math.sin(t * 3 + i * 1.7));
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(255,${near ? 200 : 180},${near ? 110 : 140},${(near ? 0.8 : 0.45) * S.fade})`); gr.addColorStop(1, "rgba(255,180,100,0)"); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore();
        if (on) pill(g, S, c[0], c[1] - 44, `${x2.title} · ${d === 0 ? "today" : `in ${d} days`}`, "#ffe3a8", "rgba(30,20,8,.9)");
      });
    },
  };
  function hit(x, y, S) {
    const X = read();
    for (let i = 0; i < LANTERNS.length; i++) { const c = scr(S, LANTERNS[i]); if (Math.hypot(c[0] - x, c[1] - y) < Math.max(26, S.per(0.03))) return { lantern: i }; }
    const sc = scr(S, uv(...SPHERE.c)); if (Math.hypot(sc[0] - x, sc[1] - y) < Math.max(40, S.per(SPHERE.r / W) * 1.15)) return { what: "sphere" };
    const wc = scr(S, uv(...WHEEL.c)); if (Math.hypot(wc[0] - x, wc[1] - y) < Math.max(36, S.per(WHEEL.r / W))) return { what: "wheel" };
    if (inside(x, y, FALLS.map((p) => scr(S, p)))) return { what: "falls" };
    if (inside(x, y, MILL.map((p) => scr(S, p)))) return { what: "mill" };
    return X ? null : null;
  }

  /* ---------- the next thing ---------- */
  function now() {
    const X = read(), D = X.D;
    if (sel && sel.startsWith("d")) { const x2 = X.ahead.find((d) => "d" + d.id === sel); if (x2) { const d = P.diffDays(X.t, x2.date); return { kicker: `Work date · ${x2.kind}`, title: x2.title, sub: `${nice(x2.date)}, ${d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`}. It is on the shared calendar.`, action: "All work dates", go: () => reveal("#a-dates"), also: { label: "Add a date", go: () => reveal("#a-date") } }; } }
    const fresh = said && Date.now() - said.at < 30000 ? said : null;
    if (fresh) return { kicker: "Saved", title: fresh.title, sub: fresh.text, action: fresh.next ? fresh.next.label : "The pay book", go: fresh.next ? fresh.next.go : () => openBook(), also: { label: "Undo", go: () => fresh.undo() } };
    if (!D.pay) return { kicker: "Work & pay", title: "When are you paid?", sub: "How often, and your last payday. Every payday after it is worked out for you, moved off weekends and bank holidays the way the bank pays.", action: "Set your paydays", go: () => openBook("sched"), also: { label: "Add a stub", go: () => openBook("stub") } };
    const nx = X.nx, rest = D.next.slice(1, 3).map((p) => nice(p.date)).join(", ");
    const soon = X.ahead.find((x2) => P.diffDays(X.t, x2.date) <= 7);
    if (soon && sel !== "pay") { const d = P.diffDays(X.t, soon.date); return { kicker: `Work date · ${soon.kind}`, title: `${soon.title} ${d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`}`, sub: `${nice(soon.date)}.${nx ? ` Next pay ${nice(nx.date)}${nx.net != null ? ", " + usd(nx.net) : ""}.` : ""}`, action: "All work dates", go: () => reveal("#a-dates"), also: { label: "The next pay", go: () => { sel = "pay"; PL.refresh(); } } }; }
    if (!nx) return { kicker: "Pay schedule", title: "No payday in the next four months", sub: "Check the schedule: the last payday may be missing.", action: "Check the schedule", go: () => openBook("sched") };
    const lastStub = D.stubs[0], stubDue = lastStub ? P.diffDays(lastStub.date, X.t) > 20 : true;
    return { kicker: `Next pay${nx.moved ? ` · moved from ${nice(nx.scheduled)} (${nx.why})` : ""}`, title: `${nice(nx.date)}${nx.net != null ? ` · ${usd(nx.net)}` : ""}`, sub: [X.toNext === 0 ? "Today." : X.toNext === 1 ? "Tomorrow." : `In ${X.toNext} days.`, rest ? `Then ${rest}.` : null, X.pto != null ? `${X.pto} h of time off banked.` : null].filter(Boolean).join(" "), progress: D.pay.every ? clamp(1 - X.toNext / (P.PER_YEAR[D.pay.every] ? 365 / P.PER_YEAR[D.pay.every] : 14), 0, 1) : undefined, action: stubDue ? "Add the stub" : "Paydays ahead", go: () => openBook(stubDue ? "stub" : "view"), also: stubDue ? { label: "Paydays ahead", go: () => openBook("view") } : { label: "Add a stub", go: () => openBook("stub") } };
  }

  /* ---------- the shelves ---------- */
  function payCard(g, w, ht, p, first) {
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#1a1a30"); bg.addColorStop(1, "#07070f"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.fillStyle = first ? "#ffd27a" : "#d8c8a0"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = `600 ${Math.round(w / 3.4)}px ${SERIF}`; g.fillText(String(+p.date.slice(8)), w / 2, ht * 0.56);
    g.font = `600 ${Math.round(w / 9)}px ${SANS}`; g.fillText(new Date(p.date + "T12:00:00").toLocaleDateString("en-US", { month: "short" }).toUpperCase(), w / 2, ht * 0.24);
    if (p.net != null) { g.font = `500 ${Math.round(w / 10)}px ${SANS}`; g.fillStyle = "#cfe3ff"; g.fillText(usd(p.net), w / 2, ht * 0.84); }
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1a1a30"); bg.addColorStop(1, "#07070f"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#ffd9a0"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["sched", "Pay schedule", "How often, and your last payday", () => openBook("sched"), "M-26 -24h52v50h-52z M-26 -10h52 M-14 -32v14 M14 -32v14"],
    ["stubs", "Pay stubs", "Add one, or see the year", () => openBook("stub"), "M-22 -30h44v60h-44z M-12 -14h24 M-12 0h24 M-12 14h14"],
    ["pto", "Time off", "Banked, and on any day", "#a-pto", "M0 -6m-24 0a24 24 0 1 0 48 0a24 24 0 1 0 -48 0 M0 -6v-14 M0 -6l12 8"],
    ["dates", "Work dates", "Enrollment, reviews, the W-2", "#a-dates", "M-6 -30h12v8h-12z M-14 -22h28v40h-28z M-14 30h28"],
    ["share", "What others see", "Midas and the calendar", "#a-share", "M-24 0h48 M10 -14l14 14l-14 14"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const X = read(), pays = X.D.next.slice(5, 13);   // the first five are on the pay book's page just above
    return [
      pays.length ? { id: "pays", title: "Further ahead", note: "The paydays after the five in your pay book, weekends and bank holidays already moved", shape: "square", items: pays.map((p, i) => ({ id: p.date, title: nice(p.date), sub: [p.net != null ? usd(p.net) : null, p.moved ? `moved from ${nice(p.scheduled)}` : null].filter(Boolean).join(" · ") || "take-home not set", art: { sig: "p" + p.date + p.net + i, draw: (g, w, ht) => payCard(g, w, ht, p, false) }, open: () => openBook("view") })) } : null,
      refShelf(),
      { id: "tools", title: "The mill", shape: "square", items: TOOLS.map(([id, t, sb, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => (typeof q === "function" ? q() : reveal(q)) })) },
    ];
  }


  /* ---------- the pay book: a page of the mill's wage book, under the gold button ---------- */
  const BOOK = document.querySelector("[data-pay-book]"), h = PK.h, ST = PK.store("atlas");
  const OFTEN = [["weekly", "Every week"], ["biweekly", "Every two weeks"], ["semimonthly", "Twice a month"], ["monthly", "Once a month"]];
  const SEMI = [["15,last", "15th and last day"], ["1,15", "1st and 15th"], ["5,20", "5th and 20th"], ["10,25", "10th and 25th"]];
  const num = (v) => (v === "" || v == null || !Number.isFinite(+v) ? null : +v);
  const cents = (n) => "$" + (+n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  let mode = null, lastSaid = null;
  const autoMode = () => { const D = A.data(); return !D.pay ? "sched" : "view"; };
  /* the payday a stub is most likely for: the last one on or before today */
  function lastPayday(D) { if (!D.pay) return D.today; const L = P.paydays(D.pay, P.addDays(D.today, -40), 40).filter((p) => p.date <= D.today); return L.length ? L[L.length - 1].date : D.today; }
  const cell = (label, input, unit, cls) => h("label.a-cell" + (cls || ""), null, h("span.a-cell-k", null, label), input, unit ? h("span.a-cell-u", null, unit) : null);
  const money = (name, v) => h("input", { name, type: "number", min: "0", step: "0.01", inputmode: "decimal", autocomplete: "off", value: v ?? "" });
  const sel$ = (name, opts, v) => { const x = h("select", { name }, ...opts.map(([k, t]) => h("option", { value: k }, t))); if (v != null) x.value = v; return x; };
  const link = (label, go) => h("button.a-b-link", { type: "button", onclick: go }, label);

  function saidLine() {
    const f = lastSaid && Date.now() - lastSaid.at < 120000 ? lastSaid : null; if (!f) return null;
    return h("p.a-b-said", { role: "status" }, h("span", null, f.line), h("button.a-b-undo", { type: "button", onclick: () => f.undo() }, "Undo"));
  }
  function aheadList(D, n) {
    const L = D.next.slice(0, n); if (!L.length) return h("p.a-b-sub", null, "No payday in the next four months: check your last payday.");
    return h("ol.a-b-ledger", null, ...L.map((p, i) => h("li" + (i === 0 ? ".first" : ""), null,
      h("span.a-b-d", null, nice(p.date)), h("span.a-b-why", null, p.moved ? `from ${nice(p.scheduled)}, ${p.why}` : i === 0 ? (() => { const k = P.diffDays(D.today, p.date); return k === 0 ? "today" : k === 1 ? "tomorrow" : `in ${k} days`; })() : ""),
      h("b.a-b-amt", null, p.net != null ? usd(p.net) : ""))));
  }

  function renderSched(D) {
    const pay = D.pay || {}, every = pay.every || "biweekly";
    const often = h("fieldset.a-often", null, h("legend", null, "How often"),
      ...OFTEN.map(([k, t]) => h("label.a-chip", null, h("input", { type: "radio", name: "every", value: k, checked: k === every ? true : null }), h("span", null, t))));
    const anchor = cell("Your last payday", h("input", { name: "anchor", type: "date", value: pay.anchor || "" }), "any recent one", ".a-for-anchor");
    const days = cell("Which days", sel$("days", SEMI, (pay.days || [15, "last"]).join(",")), null, ".a-for-days");
    const day = cell("Which day", sel$("day", [["last", "last day"], ...Array.from({ length: 28 }, (_, i) => [String(i + 1), String(i + 1)])], String(pay.day || "last")), "of the month", ".a-for-day");
    const net = cell("Take-home", money("net", pay.net), "what lands in the bank");
    const form = h("form.a-b-form", { novalidate: true },
      often, h("div.a-b-cells", null, anchor, days, day, net),
      h("div.a-b-acts", null, h("button.a-b-save", { type: "submit" }, D.pay ? "Save the change" : "Save my paydays"), D.pay ? link("Cancel", () => openBook("view", true)) : null),
      h("details.a-b-more", null, h("summary", null, "More: gross pay, weekends and holidays, employer"),
        h("div.a-b-cells", null, cell("Gross pay", money("gross", pay.gross), "before anything comes out"),
          cell("Weekend or holiday", sel$("move", [["before", "paid the business day before"], ["after", "paid the business day after"]], pay.move || "before"), null, ".a-wide"),
          cell("Employer", h("input", { name: "employer", maxlength: "60", autocomplete: "off", value: pay.employer || "" }), "a short name, if you like", ".a-wide"))));
    const show = () => { const e = form.querySelector("input[name=every]:checked").value; anchor.hidden = !(e === "weekly" || e === "biweekly"); days.hidden = e !== "semimonthly"; day.hidden = e !== "monthly"; };
    form.addEventListener("change", (e) => { if (e.target.name === "every") show(); }); show();
    form.addEventListener("submit", (e) => { e.preventDefault(); saveSched(form); });
    return [h("header.a-b-head", null, h("h2.a-b-title", null, D.pay ? "Change your paydays" : "When are you paid?"),
      h("p.a-b-sub", null, "Every payday after this is worked out for you, moved off weekends and bank holidays.")), saidLine(), form];
  }
  function saveSched(form) {
    const D = A.data(), prev = D.pay ? JSON.parse(JSON.stringify(D.pay)) : null, e = form.querySelector("input[name=every]:checked").value;
    if ((e === "weekly" || e === "biweekly") && !form.anchor.value) { PK.toast("Pick your last payday, so the paydays after it line up."); form.anchor.focus(); return; }
    const next = { ...(prev || {}), every: e, anchor: form.anchor.value || (prev && prev.anchor) || null, days: form.days.value.split(",").map((x) => (x === "last" ? "last" : +x)), day: form.day.value === "last" ? "last" : +form.day.value,
      net: num(form.net.value), gross: num(form.gross.value), move: form.move.value, employer: form.employer.value.trim() };
    ST.set("pay", next);
    const D2 = A.data(), nx = D2.next[0], then = D2.next.slice(1, 3).map((p) => nice(p.date)).join(" and ");
    const undo = () => { if (prev) ST.set("pay", prev); else { try { localStorage.removeItem("prometheus.atlas.pay"); } catch (_) { /* blocked storage */ } dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "atlas", k: "pay" } })); }
      said = null; lastSaid = null; PK.toast(prev ? "Your schedule is back as it was" : "Schedule taken back"); openBook(prev ? "view" : "sched", true); PL.refresh(); };
    const title = nx ? `Next pay ${nice(nx.date)}${nx.net != null ? " · " + usd(nx.net) : ""}` : "Your schedule is saved";
    const text = nx ? `${OFTEN.find(([k]) => k === e)[1]}.${nx.moved ? ` Moved from ${nice(nx.scheduled)} (${nx.why}).` : ""}${then ? ` Then ${then}.` : ""} The gold bead on the sphere's ring is that day.` : "No payday falls in the next four months: check your last payday.";
    said = { at: Date.now(), title, text, undo, next: { label: "Add a stub", go: () => openBook("stub") } };
    lastSaid = { at: Date.now(), line: prev ? "Your schedule is changed." : "Saved. These are your paydays ahead.", undo };
    openBook("view", true); PL.refresh(); toTop();
  }

  function renderStub(D) {
    const usual = D.pay ? num(D.pay.net) : null;
    const form = h("form.a-b-form", { novalidate: true },
      h("div.a-b-cells", null, cell("Pay date", h("input", { name: "date", type: "date", value: lastPayday(D) }), null, ".a-wide"),
        cell("Take-home", money("net"), usual != null ? `usually ${usd(usual)}` : "what landed"), cell("Gross pay", money("gross"), "before anything came out")),
      h("div.a-b-acts", null, h("button.a-b-save", { type: "submit" }, "Add the stub"), link("Cancel", () => openBook(autoMode(), true))),
      h("details.a-b-more", null, h("summary", null, "More: taxes, pre-tax savings, hours"),
        h("div.a-b-cells", null, cell("Federal tax", money("fed")), cell("State tax and SDI", money("state")), cell("Social Security and Medicare", money("fica"), null, ".a-wide"),
          cell("Pre-tax", money("pretax"), "401(k), health"), cell("Hours", h("input", { name: "hours", type: "number", min: "0", step: "0.25", inputmode: "decimal", autocomplete: "off" })))));
    form.addEventListener("submit", (e) => { e.preventDefault(); saveStub(form); });
    return [h("header.a-b-head", null, h("h2.a-b-title", null, "Your latest pay stub"),
      h("p.a-b-sub", null, usual != null ? `Take-home is enough; each stub is checked against your usual ${cents(usual)}.` : "Take-home is enough; the year's totals add up below.")), saidLine(), form];
  }
  function saveStub(form) {
    const net = num(form.net.value);
    if (!form.date.value) { PK.toast("Pick the pay date."); form.date.focus(); return; }
    if (net == null) { PK.toast("Type the take-home from the stub."); form.net.focus(); return; }
    const rec = { date: form.date.value, gross: num(form.gross.value), fed: num(form.fed.value), state: num(form.state.value), fica: num(form.fica.value), pretax: num(form.pretax.value), net, hours: num(form.hours.value) };
    const r = ST.add("stubs", rec), D = A.data(), usual = D.pay ? num(D.pay.net) : null, c = P.stubCheck(r, usual);
    const check = c.off == null ? "" : c.flag ? ` That is ${c.off > 0 ? "+" : "−"}${Math.abs(c.off * 100).toFixed(1)}% from your usual ${usd(usual)}: check overtime, a bonus or a new deduction.` : " Right on your usual take-home.";
    const undo = () => { ST.remove("stubs", r.id); said = null; lastSaid = null; PK.toast("Stub taken back"); openBook("stub", true); PL.refresh(); };
    said = { at: Date.now(), title: `Stub for ${nice(rec.date)} · ${cents(net)}`, text: `${D.ytd.n} stub${D.ytd.n === 1 ? "" : "s"} this year, ${usd(D.ytd.net)} take-home so far.${check}`, undo, next: { label: "Every stub", go: () => reveal("#a-stubs") } };
    lastSaid = { at: Date.now(), line: `Stub added: ${cents(net)} on ${nice(rec.date)}.${check}`, undo };
    openBook("view", true); PL.refresh(); toTop();
  }

  function renderView(D) {
    const P0 = D.pay, three = D.three.length ? h("p.a-b-sub", null, `Three paydays in ${D.three.map((m) => new Date(m + "-15T12:00:00").toLocaleDateString("en-US", { month: "long" })).join(" and ")}: a month with one more pay than usual.`) : null;
    return [h("header.a-b-head", null, h("h2.a-b-title", null, "Your paydays ahead"),
      h("p.a-b-sub", null, [OFTEN.find(([k]) => k === P0.every)[1], P0.employer, D.perMonth != null ? `about ${usd(D.perMonth)} a month take‑home` : null].filter(Boolean).join(" · "))),
      saidLine(), aheadList(D, 5), three,
      h("div.a-b-links", null, h("button.a-b-save", { type: "button", onclick: () => openBook("stub") }, "Add a stub"), link("Change the schedule", () => openBook("sched")), link("Time off", () => reveal("#a-pto")))];
  }

  function paintBook() {
    if (!BOOK) return; const D = A.data(); let m = mode || autoMode(); if (m === "view" && !D.pay) m = "sched";
    BOOK.replaceChildren(h("div.a-book", { "data-mode": m }, ...(m === "sched" ? renderSched(D) : m === "stub" ? renderStub(D) : renderView(D)).filter(Boolean)));
  }
  /* open a page of the book and bring its title and first line into view, under the bar */
  function openBook(m, stay) {
    if (m) mode = m; paintBook(); if (stay || !BOOK) return;
    requestAnimationFrame(() => BOOK.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  }
  /* after a save: back up to the sphere, where the gold card says what changed */
  const toTop = () => requestAnimationFrame(() => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  window.ATLAS.openBook = openBook;
  /* an import, a save in the tools below or another tab: repaint the book unless you are typing in it */
  const quiet = () => !BOOK || !BOOK.contains(document.activeElement) || !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
  addEventListener("pk:store", () => { if (quiet()) paintBook(); });
  addEventListener("storage", (e) => { if (e.key && e.key.startsWith("prometheus.atlas.") && quiet()) paintBook(); });
  setInterval(() => { if (said && Date.now() - said.at >= 30000) { said = null; PL && PL.refresh(); } }, 5000);
  paintBook();

  /* the old picture (stage.js) sits with the next pay now */
  const holder = PK.h("div.glass.span-12.a-stagebox", { id: "a-stagebox", "aria-label": "The pay track" }, PK.h("h2", null, "The pay track"), PK.h("p.sub", null, "Every payday in the next four months, as tall as what it brings."), PK.h("div.a-stage-frame"));
  const nextBox = document.getElementById("a-next"); if (nextBox && nextBox.parentElement) nextBox.parentElement.after(holder);
  window.ATLAS_STAGE_MOUNT = (o) => PK.inset(holder.querySelector(".a-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The mill's tools", note: "The schedule, stubs, time off, work dates and what other rooms see" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__atlasRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), sphere: SPHERE, lanterns: LANTERNS, sel: () => sel, mode: () => (BOOK && BOOK.firstChild ? BOOK.firstChild.dataset.mode : null) };
})();
