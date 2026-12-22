/* Atlas's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the mill at night: a brass armillary sphere held up by
   figures on a plinth, a waterfall turning the mill wheel, lanterns along a wet stone path to the mill door. The sphere's flat ring
   carries the next four months of paydays, each a bead at its day with the next one burning gold; light runs round the wheel's rim,
   faster as payday comes near; a lantern along the path is lit for each work date ahead, brighter inside two weeks; the mill's windows
   glow with this year's stubs, and the mist at the falls with the time off banked. Tap the sphere for the next pay, the wheel for the
   schedule, a lantern for its date, the mill for the stubs, the falls for time off. Reads window.ATLAS and window.ATLAS_PAY; every
   change goes through the page's own forms. */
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
  let PL = null, sel = null, flash = -9;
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
      if (h.what === "wheel") return reveal("#a-pay");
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
      else pill(g, S, top[0], top[1] - 6, "Set the pay schedule", "#ffe3a8");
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
    if (!D.pay) return { kicker: "Work & pay", title: "Set the pay schedule", sub: "How often you are paid and one recent payday. Every payday after it is worked out, moved off weekends and bank holidays the way the bank pays it.", action: "Set the schedule", go: () => reveal("#a-pay"), also: { label: "Add a stub", go: () => reveal("#a-stub") } };
    const nx = X.nx, rest = D.next.slice(1, 3).map((p) => nice(p.date)).join(", ");
    const soon = X.ahead.find((x2) => P.diffDays(X.t, x2.date) <= 7);
    if (soon && sel !== "pay") { const d = P.diffDays(X.t, soon.date); return { kicker: `Work date · ${soon.kind}`, title: `${soon.title} ${d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`}`, sub: `${nice(soon.date)}.${nx ? ` Next pay ${nice(nx.date)}${nx.net != null ? ", " + usd(nx.net) : ""}.` : ""}`, action: "All work dates", go: () => reveal("#a-dates"), also: { label: "The next pay", go: () => { sel = "pay"; PL.refresh(); } } }; }
    if (!nx) return { kicker: "Pay schedule", title: "No payday in the next four months", sub: "Check the schedule: the recent payday may be missing.", action: "Check the schedule", go: () => reveal("#a-pay") };
    const lastStub = D.stubs[0], stubDue = lastStub ? P.diffDays(lastStub.date, X.t) > 20 : true;
    return { kicker: `Next pay${nx.moved ? ` · moved from ${nice(nx.scheduled)} (${nx.why})` : ""}`, title: `${nice(nx.date)}${nx.net != null ? ` · ${usd(nx.net)}` : ""}`, sub: [X.toNext === 0 ? "Today." : X.toNext === 1 ? "Tomorrow." : `In ${X.toNext} days.`, rest ? `Then ${rest}.` : null, X.pto != null ? `${X.pto} h of time off banked.` : null].filter(Boolean).join(" "), progress: D.pay.every ? clamp(1 - X.toNext / (P.PER_YEAR[D.pay.every] ? 365 / P.PER_YEAR[D.pay.every] : 14), 0, 1) : undefined, action: stubDue ? "Add the latest stub" : "The stubs", go: () => reveal(stubDue ? "#a-stub" : "#a-stubs"), also: { label: "Time off", go: () => reveal("#a-pto") } };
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
    ["sched", "Pay schedule", "How often, and one payday", "#a-pay", "M-26 -24h52v50h-52z M-26 -10h52 M-14 -32v14 M14 -32v14"],
    ["stubs", "Pay stubs", "The year's totals and checks", "#a-stub", "M-22 -30h44v60h-44z M-12 -14h24 M-12 0h24 M-12 14h14"],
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
    const X = read(), pays = X.D.next.slice(0, 8);
    return [
      pays.length ? { id: "pays", title: "Paydays ahead", note: "As the bank will pay them", shape: "square", items: pays.map((p, i) => ({ id: p.date, title: nice(p.date), sub: [p.net != null ? usd(p.net) : null, p.moved ? `moved from ${nice(p.scheduled)}` : null].filter(Boolean).join(" · ") || "amount not set", art: { sig: "p" + p.date + p.net + i, draw: (g, w, ht) => payCard(g, w, ht, p, i === 0) }, open: () => reveal("#a-next") })) } : null,
      refShelf(),
      { id: "tools", title: "The mill", shape: "square", items: TOOLS.map(([id, t, sb, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => reveal(q) })) },
    ];
  }

  /* the old picture (stage.js) sits with the next pay now */
  const holder = PK.h("div.glass.span-12.a-stagebox", { id: "a-stagebox", "aria-label": "The pay track" }, PK.h("h2", null, "The pay track"), PK.h("p.sub", null, "Every payday in the next four months, as tall as what it brings."), PK.h("div.a-stage-frame"));
  const nextBox = document.getElementById("a-next"); if (nextBox && nextBox.parentElement) nextBox.parentElement.after(holder);
  window.ATLAS_STAGE_MOUNT = (o) => PK.inset(holder.querySelector(".a-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The mill's tools", note: "The schedule, stubs, time off, work dates and what other rooms see" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__atlasRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), sphere: SPHERE, lanterns: LANTERNS, sel: () => sel };
})();
