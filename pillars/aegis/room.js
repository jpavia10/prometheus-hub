/* Aegis's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the old stone bridge at dusk: a great bronze shield on its
   middle pier, lamps along the parapet, a village lit under the far arch and the river holding the shield's reflection. The shield is
   the cover: a ring of light round its rim, one arc for each policy as wide as its share of the premiums, amber when it renews within
   a month; its face glows green while Hearth's contents sit inside the personal-property limit and red when they do not. The lamps on
   the parapet are the policies, one each, pulsing as a renewal comes near; the village's windows are the warranties ending within 90
   days; the reflection ripples for each open claim. Tap the shield for the cover, a lamp for its policy, the village for the
   warranties, the water for the claims. Reads window.AEGIS and window.AEGIS_COVER; every change goes through the page's own forms.
   The desk (22 Dec 2026, second room): under the gold button, a bronze plaque with the four things a policy needs to start (what it
   covers, the insurer, the renewal date, the premium) and the rest under More; a claim is three (which policy, what happened, when).
   Saving puts it on the bridge: its lamp and arc light, the gold card says what changed and carries Undo, which puts back exactly what
   was there before. A policy's Change opens the same plaque filled in. */
(function () {
  "use strict";
  const PK = window.PK, A = window.AEGIS, C = window.AEGIS_COVER; if (!PK || !PK.place || !A || !C) return;
  const W = 1080, HT = 1935, SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const usd = (n, d = 0) => (n == null ? "—" : "$" + Math.abs(+n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));

  /* ---------- the bridge (painting px, traced 22 Dec 2026 on world_aegis.webp) ---------- */
  const SHIELD = { c: uv(524, 864), r: 77 };
  const LAMPS = [[249, 691], [360, 717], [543, 651], [629, 697], [899, 624], [959, 664], [53, 753]].map(([x, y]) => uv(x, y));
  const VILLAGE = [[807, 944], [843, 963], [933, 984], [957, 984], [727, 989], [800, 989], [899, 904]].map(([x, y]) => uv(x, y));
  const VILLAGE_HIT = [[690, 860], [1080, 860], [1080, 1020], [690, 1020]].map(([x, y]) => uv(x, y));
  const WATER = { c: uv(530, 1380), r: 110 };
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const reveal = (sel) => requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); });
  const KIND = { home: "Home", renters: "Renters", condo: "Condo", auto: "Auto", motorcycle: "Motorcycle", umbrella: "Umbrella", health: "Health", dental: "Dental", vision: "Vision", life: "Life", disability: "Disability", pet: "Pet", travel: "Travel", other: "Other" };
  const name = (p) => (KIND[p.kind] || "Policy") + (p.carrier ? " · " + p.carrier : "");

  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  function pill(g, S, x, y, txt, col) { g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = Math.min(S.w - 12, g.measureText(txt).width + 18), X = clamp(x - w / 2, 6, S.w - w - 6); if (!covered(S, X, y, w, 26)) { g.fillStyle = "rgba(8,12,20,.86)"; g.beginPath(); g.roundRect(X, y, w, 26, 13); g.fill(); g.fillStyle = col || "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, X + 9, y + 13.5, w - 18); } g.restore(); }

  function read() { const D = A.data(), R = D.R, list = R.list.slice().sort((a, b) => ((a.r && a.r.date) || "9").localeCompare((b.r && b.r.date) || "9")); return { D, R, list, war: D.war, war90: D.war.filter((w) => w.days >= 0 && w.days <= 90), open: D.claims.filter((c) => c.status === "open" || c.status === "filed") }; }
  let PL = null, sel = null, flash = -9, said = null;
  const X0 = () => read();
  const fresh = () => (said && Date.now() - said.at < 30000 ? said : null);
  const scene = {
    label: "The old bridge at dusk. The ring of light round the shield is your policies, one arc each as wide as its share of the premiums, amber when it renews within a month; the shield's face glows green while Hearth's contents fit inside the personal-property limit and red when they do not. The lamps are the policies, the village windows the warranties ending within 90 days, and the reflection ripples for each open claim. Tap the shield, a lamp, the village or the water.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) { if (sel) { sel = null; PL.refresh(); } return; }
      flash = S.t;
      if (h.lamp != null) { const X = read(), x2 = X.list[h.lamp]; if (x2) { sel = sel === x2.p.id ? null : x2.p.id; PL.refresh(); } else reveal("#g-pol"); return; }
      if (h === "shield") return reveal("#g-cover");
      if (h === "village") return reveal("#g-war");
      if (h === "water") return X0().open.length ? reveal("#g-claims") : openDesk("claim");
    },
    draw(g, S) {
      const X = read(), t = S.t, k = S.per(1 / W), c = scr(S, SHIELD.c), r = S.per(SHIELD.r / W);
      /* the shield's face: contents inside the limit, or not */
      const ct = X.R.contents, tone = ct.limit != null && ct.worth != null ? (ct.gap ? [255, 95, 90] : [110, 235, 170]) : !ct.policy && ct.worth ? [255, 95, 90] : [150, 220, 210];
      { const rr = r * (1.25 + (S.still ? 0 : 0.05 * Math.sin(t * 1.1))) + 30 * Math.exp(-(t - flash) * 3) * k; g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], r * 0.2, c[0], c[1], rr); gr.addColorStop(0, `rgba(${tone.join(",")},${0.18 * S.fade})`); gr.addColorStop(1, `rgba(${tone.join(",")},0)`); g.fillStyle = gr; g.fillRect(c[0] - rr, c[1] - rr, rr * 2, rr * 2); g.restore(); }
      /* the ring: one arc per policy, as wide as its share of the premiums */
      const tot = X.list.reduce((s, x) => s + (x.c.year || 0), 0);
      if (X.list.length) {
        let a0 = -Math.PI / 2; const gap = X.list.length > 1 ? 0.06 : 0;
        X.list.forEach((x) => {
          const share = tot > 0 ? (x.c.year || 0) / tot : 1 / X.list.length, a1 = a0 + Math.max(0.12, share * Math.PI * 2) - gap, soon = x.r && x.r.days <= 30, on = sel === x.p.id;
          const col = soon ? [255, 190, 90] : [130, 230, 220], pulse = S.still ? 1 : soon ? 0.7 + 0.3 * Math.sin(t * 3) : 0.85 + 0.15 * Math.sin(t * 0.9);
          g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.shadowColor = `rgb(${col.join(",")})`; g.shadowBlur = 10; g.strokeStyle = `rgba(${col.join(",")},${(on ? 1 : 0.75) * pulse * S.fade})`; g.lineWidth = Math.max(3, (on ? 9 : 6) * k);
          g.beginPath(); g.arc(c[0], c[1], r * 1.08, a0, a1); g.stroke(); g.restore();
          a0 = a1 + gap;
        });
        pill(g, S, c[0], c[1] + r * 1.3, `${X.list.length} polic${X.list.length === 1 ? "y" : "ies"} · ${usd(X.R.month, 2)} a month`, "#cdeee8");
      } else pill(g, S, c[0], c[1] + r * 1.3, "No policies on it yet", "#cdeee8");
      /* the lamps: one per policy, pulsing as a renewal nears */
      X.list.slice(0, LAMPS.length).forEach((x, i) => {
        const q = scr(S, LAMPS[i]), soon = x.r && x.r.days <= 30, on = sel === x.p.id, rr = Math.max(10, (soon ? 34 : 24) * k) * (S.still ? 1 : soon ? 0.75 + 0.25 * Math.sin(t * 3 + i) : 0.92 + 0.08 * Math.sin(t + i));
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], rr); gr.addColorStop(0, `rgba(255,${soon ? 190 : 215},${soon ? 100 : 150},${(on ? 0.95 : 0.6) * S.fade})`); gr.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gr; g.fillRect(q[0] - rr, q[1] - rr, rr * 2, rr * 2); g.restore();
        if (on) pill(g, S, q[0], q[1] - 44, `${name(x.p)} · ${x.r ? (x.r.days === 0 ? "renews today" : `renews in ${x.r.days} days`) : "no renewal date"}`, "#ffe0b0");
      });
      /* the village: warranties ending within 90 days */
      X.war90.slice(0, VILLAGE.length).forEach((w, i) => { const q = scr(S, VILLAGE[i]), rr = Math.max(8, 20 * k) * (S.still ? 1 : 0.8 + 0.2 * Math.sin(t * 2.2 + i)); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], rr); gr.addColorStop(0, `rgba(255,${w.days <= 30 ? 170 : 210},${w.days <= 30 ? 90 : 140},${0.85 * S.fade})`); gr.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = gr; g.fillRect(q[0] - rr, q[1] - rr, rr * 2, rr * 2); g.restore(); });
      if (X.war90.length) { const q = scr(S, uv(880, 1020)); pill(g, S, q[0], q[1], `${X.war90.length} warrant${X.war90.length === 1 ? "y ends" : "ies end"} within 90 days`, "#ffe0b0"); }
      /* the water: a ripple for each open claim */
      if (X.open.length && !S.still) { const wc = scr(S, WATER.c), wr = S.per(WATER.r / W); for (let i = 0; i < X.open.length && i < 4; i++) { const ph = ((t * 0.35 + i / X.open.length) % 1); g.save(); g.globalAlpha = (1 - ph) * 0.6 * S.fade; g.strokeStyle = "#9fe6d8"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(wc[0], wc[1], wr * ph * 1.4, wr * ph * 0.35, 0, 0, Math.PI * 2); g.stroke(); g.restore(); } }
    },
  };
  function hit(x, y, S) {
    for (let i = 0; i < LAMPS.length; i++) { const q = scr(S, LAMPS[i]); if (Math.hypot(q[0] - x, q[1] - y) < Math.max(24, S.per(0.03))) return { lamp: i }; }
    const c = scr(S, SHIELD.c); if (Math.hypot(c[0] - x, c[1] - y) < Math.max(36, S.per(SHIELD.r / W) * 1.2)) return "shield";
    if (inside(x, y, VILLAGE_HIT.map((p) => scr(S, p)))) return "village";
    const w = scr(S, WATER.c); if (Math.hypot(w[0] - x, w[1] - y) < Math.max(40, S.per(WATER.r / W))) return "water";
    return null;
  }

  /* ---------- the next thing ---------- */
  const nice = (s) => (s ? new Date(s + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
  const renewWords = (r) => (r ? (r.days === 0 ? `Renews today, ${nice(r.date)}` : `Renews ${nice(r.date)}, in ${r.days} day${r.days === 1 ? "" : "s"}`) : "No renewal date yet");
  function now() {
    const X = read(), R = X.R, f = fresh(), undo = f && f.undo ? { label: "Undo", go: () => f.undo() } : null;
    if (f && f.card) return { ...f.card(X), also: undo || f.card(X).also };
    if (sel) { const x = X.list.find((y) => y.p.id === sel); if (x) return { kicker: `${name(x.p)}${x.p.covers ? " · " + x.p.covers : ""}`, title: renewWords(x.r), sub: [x.c.month != null ? `${usd(x.c.month, 2)} a month` : null, x.p.deductible != null ? `deductible ${usd(x.p.deductible)}` : null, x.p.where ? `papers: ${x.p.where}` : null].filter(Boolean).join(" · "), action: "Renewed", go: () => A.renewed(x.p.id), also: { label: "Change it", go: () => openDesk("policy", x.p.id) } }; }
    if (!X.list.length) return { kicker: "Your cover", title: "Add your first policy", sub: "Four things from its declarations page: what it covers, the insurer, when it renews and the premium. The renewal goes on your calendar, and your home policy is checked against what Hearth says the house holds.", action: "Add a policy", go: () => openDesk("policy"), also: X.war.length ? { label: "Warranties", go: () => reveal("#g-war") } : undefined };
    const ct = R.contents;
    if (ct.gap) return { kicker: "Contents cover", title: `${usd(ct.gap)} of contents past the limit`, sub: `Hearth records ${usd(ct.worth)} of contents; the personal-property limit is ${usd(ct.limit)}. Raise the limit, or check whether the policy pays replacement cost.`, action: "The cover", go: () => reveal("#g-cover"), also: { label: "Hearth", go: () => { location.href = "../hearth/"; } } };
    if (R.next && R.next.r.days <= 30) return { kicker: `Renews in ${R.next.r.days} days`, title: name(R.next.p), sub: `On ${nice(R.next.r.date)}. Compare quotes before then; when the renewal notice comes, press Renewed and put in the new premium.`, action: "Renewed", go: () => A.renewed(R.next.p.id), also: { label: "All policies", go: () => reveal("#g-pols") } };
    if (X.open.length) { const c2 = X.open[0]; return { kicker: `Open claim${X.open.length > 1 ? `s · ${X.open.length}` : ""}`, title: c2.what, sub: `Since ${nice(c2.date)}${c2.amount != null ? ` · claimed ${usd(c2.amount, 2)}` : ""}. Move it along as it changes.`, action: "The claims", go: () => reveal("#g-claims"), also: { label: "Log a claim", go: () => openDesk("claim") } }; }
    if (X.war90.length) { const w = X.war90[0]; return { kicker: `Warranty ends in ${w.days} days`, title: w.name, sub: `${w.from}${w.room ? " · " + w.room : ""} · ends ${nice(w.end)}.`, action: "The warranties", go: () => reveal("#g-war"), also: { label: "The cover", go: () => reveal("#g-cover") } }; }
    return { kicker: `${X.list.length} polic${X.list.length === 1 ? "y" : "ies"} · ${usd(R.month, 2)} a month`, title: R.next ? `Next renewal: ${name(R.next.p)}` : "Cover on file", sub: R.next ? `On ${nice(R.next.r.date)}, in ${R.next.r.days} days.` : "Add the renewal dates and they go on your calendar.", action: "The cover", go: () => reveal("#g-cover"), also: { label: "Add a policy", go: () => openDesk("policy") } };
  }

  /* ---------- the shelves ---------- */
  function door(g, w, ht, d, col) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#132226"); bg.addColorStop(1, "#05090b"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = col || "#9fe6d8"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const SH = "M0 -30l26 10v14c0 20 -12 32 -26 38c-14 -6 -26 -18 -26 -38v-14z";
  const TOOLS = [
    ["add", "Add a policy", "Four things from its declarations page", () => openDesk("policy"), "M0 -30v60 M-30 0h60"],
    ["claim", "Log a claim", "What happened, and when", () => openDesk("claim"), "M-24 -24h48v48h-48z M-12 -8h24 M-12 6h24"],
    ["pols", "Policies", "Premiums, limits, renewals", () => reveal("#g-pols"), SH],
    ["claims", "Claims", "From filed to paid", () => reveal("#g-claims"), "M-26 10c8 -8 18 -8 26 0s18 8 26 0 M-26 -6c8 -8 18 -8 26 0s18 8 26 0"],
    ["war", "Warranties", "From Hearth and Records", () => reveal("#g-war"), "M-22 -28h44v56h-44z M-10 0l6 6l12 -12"],
    ["fair", "Wildfire cover", "The FAIR Plan and its wraparound", () => reveal("#ag-fair-v2"), "M0 -30c14 18 20 28 20 38a20 20 0 0 1 -40 0c0 -10 6 -20 20 -38z"],
  ];
  /* a picture for each kind of cover, for the first shelf on an empty bridge */
  const KIND_ART = {
    home: "M-30 4l30 -28 30 28 M-22 -2v30h44v-30 M-6 28v-16h12v16",
    auto: "M-32 10v-10l10 -16h40l12 16v10z M-20 10a6 6 0 1 0 0.1 0 M20 10a6 6 0 1 0 0.1 0",
    health: "M0 28c-24 -16 -32 -30 -24 -42c8 -10 20 -6 24 4c4 -10 16 -14 24 -4c8 12 0 26 -24 42z",
    life: "M0 -30v60 M-20 -10h40",
    renters: "M-24 -26h48v54h-48z M-10 -12h20 M-10 2h20 M8 14a2 2 0 1 0 0.1 0",
    umbrella: "M-32 0a32 32 0 0 1 64 0z M0 0v24a6 6 0 0 1 -12 0",
  };
  const START = [["home", "The house", "Home insurance"], ["auto", "The car", "Auto insurance"], ["health", "Health", "Medical, dental, vision"], ["life", "Life", "Term or whole life"], ["renters", "Renting", "Renters insurance"], ["umbrella", "Umbrella", "Liability over the rest"]];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const X = read();
    return [
      X.list.length ? { id: "pols", title: "Your policies", note: "Soonest renewal first. Tap one to light its lamp.", shape: "square", items: [...X.list.map((x) => ({ id: x.p.id, title: name(x.p), sub: [x.c.month != null ? `${usd(x.c.month, 2)} a month` : null, x.r ? `renews in ${x.r.days} days` : "no renewal date"].filter(Boolean).join(" · "), on: sel === x.p.id, art: { sig: "p" + x.p.id + x.p.kind + x.p.premium + (x.r && x.r.date), draw: (g, w, ht) => door(g, w, ht, KIND_ART[x.p.kind] || SH, x.r && x.r.days <= 30 ? "#ffd08a" : "#9fe6d8") }, open: () => { sel = x.p.id; PL.refresh(); window.scrollTo({ top: 0, behavior: "smooth" }); } })),
        { id: "add", title: "Add another", sub: "Four things from its declarations page", art: { sig: "add", draw: (g, w, ht) => door(g, w, ht, "M0 -30v60 M-30 0h60", "#f4d494") }, open: () => openDesk("policy") }] }
        : { id: "start", title: "Start with what you have", note: "One tap each, from its declarations page", shape: "square", items: START.map(([k, t, sb]) => ({ id: k, title: t, sub: sb, art: { sig: "k" + k, draw: (g, w, ht) => door(g, w, ht, KIND_ART[k], "#f4d494") }, open: () => openDesk("policy", null, k) })) },
      X.open.length ? { id: "claims", title: "Open claims", note: "Move each one along as it changes", shape: "square", items: X.open.map((c) => ({ id: c.id, title: c.what, sub: `${c.status} since ${nice(c.date)}`, art: { sig: "c" + c.id + c.status, draw: (g, w, ht) => door(g, w, ht, "M-26 10c8 -8 18 -8 26 0s18 8 26 0 M-26 -6c8 -8 18 -8 26 0s18 8 26 0", "#9fe6d8") }, open: () => reveal("#g-claims") })) } : null,
      X.war90.length ? { id: "war", title: "Warranties ending soon", note: "From Hearth and Records", shape: "square", items: X.war90.map((w, i) => ({ id: "w" + i + w.end, title: w.name, sub: `${w.days === 0 ? "ends today" : `ends in ${w.days} days`} · ${w.from}`, art: { sig: "w" + w.name + w.end, draw: (g, w2, ht) => door(g, w2, ht, "M-22 -28h44v56h-44z M-10 0l6 6l12 -12", w.days <= 30 ? "#ffd08a" : "#9fe6d8") }, open: () => reveal("#g-war") })) } : null,
      { id: "tools", title: "On the bridge", shape: "square", items: TOOLS.map(([id, t, sb, go, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: go })) },
      refShelf(),
    ];
  }

  /* ---------- the desk: a bronze plaque under the gold button ---------- */
  const DESK = document.querySelector("[data-aegis-desk]"), h = PK.h, STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1/.test(location.search);
  const CHIPS = ["home", "renters", "auto", "health", "life", "umbrella"], OTHER = Object.keys(KIND).filter((k) => !CHIPS.includes(k));
  const BILL = { month: "a month", quarter: "a quarter", half: "every 6 months", year: "a year" };
  const todayIs = () => A.data().today;
  let mode = "policy", editing = null, dirty = false, open = false;   // shut: just the two doors, once you have policies
  let plaque = null, seg = null, title$ = null, sub$ = null, said$ = null, pf = null, cf = null, pmore = null, cmore = null, psave = null;
  const fieldRow = (label, input, cls) => h("label.g-cell" + (cls || ""), null, h("span.g-cell-k", null, label), input);
  const numIn = (n, step, ph) => h("input", { name: n, type: "number", min: "0", step: step || "1", inputmode: "decimal", autocomplete: "off", placeholder: ph || null });
  if (DESK) {
    title$ = h("h2.g-p-title"); sub$ = h("p.g-p-sub"); said$ = h("p.g-said", { role: "status", hidden: true });
    seg = h("div.g-seg", { role: "group", "aria-label": "What to add" },
      h("button", { type: "button", "data-mode": "policy", onclick: () => (open ? setMode("policy") : openDesk("policy")) }, "A policy"),
      h("button", { type: "button", "data-mode": "claim", onclick: () => (open ? setMode("claim") : openDesk("claim")) }, "A claim"));
    /* a policy: what it covers, the insurer, when it renews, the premium; the rest under More */
    const chips = h("div.g-chips", { role: "radiogroup", "aria-label": "What it covers" },
      ...CHIPS.map((k) => h("label.g-chip", null, h("input", { type: "radio", name: "kind", value: k }), h("span", null, KIND[k]))),
      h("label.g-chip", null, h("input", { type: "radio", name: "kind", value: "_other" }), h("span", null, "Other")));
    const otherSel = h("select", { name: "otherKind", "aria-label": "Which kind" }, ...OTHER.map((k) => h("option", { value: k }, KIND[k])));
    const otherRow = h("div.g-other", { hidden: true }, fieldRow("Which kind", otherSel));
    const every = h("select", { name: "every", "aria-label": "How often you pay it" }, ...Object.entries(BILL).map(([k, v]) => h("option", { value: k }, v)));
    psave = h("button.g-save", { type: "submit" }, "Put it on the bridge");
    pmore = h("details.g-more", null, h("summary", null, "More: deductible, limits, papers"),
      h("div.g-more-grid", null,
        fieldRow("Which one, in your words", h("input", { name: "covers", maxlength: "80", autocomplete: "off", placeholder: "the house, the Sorento, the family" }), ".g-wide"),
        fieldRow("Deductible $", numIn("deductible")),
        fieldRow("Term", h("select", { name: "term" }, h("option", { value: "12" }, "12 months"), h("option", { value: "6" }, "6 months"))),
        fieldRow("Personal property limit $", numIn("contents", "1", "Coverage C"), ".g-home"),
        fieldRow("Dwelling limit $", numIn("dwelling", "1", "Coverage A"), ".g-home.g-dwell"),
        fieldRow("Liability limit $", numIn("liability")),
        fieldRow("Where the papers are", h("input", { name: "where", maxlength: "60", autocomplete: "off", placeholder: "Records, Drive, the file box" })),
        h("label.g-chip.g-tick.g-wide", null, h("input", { type: "checkbox", name: "autopay" }), h("span", null, "Paid automatically"))));
    pf = h("form.g-form", { novalidate: true, "data-form": "policy" },
      h("fieldset.g-kinds", null, h("legend.g-cell-k", null, "What it covers"), chips), otherRow,
      fieldRow("Insurer", h("input", { name: "carrier", maxlength: "40", autocomplete: "off", placeholder: "the company on the page" })),
      fieldRow("Renews on", h("input", { name: "renews", type: "date" })),
      h("div.g-prem", null, fieldRow("Premium $", numIn("premium", "0.01", "as billed")), fieldRow("Billed", every)),
      h("div.g-acts", null, psave, h("button.g-cancel", { type: "button", onclick: () => cancel() }, "Cancel")),
      pmore);
    pf.addEventListener("change", (e) => { if (e.target.name === "kind") kindShown(); });
    pf.addEventListener("input", () => { dirty = true; });
    pf.addEventListener("submit", (e) => { e.preventDefault(); savePolicy(); });
    /* a claim: which policy, what happened, when; the amount and its state under More */
    cmore = h("details.g-more", null, h("summary", null, "More: the amount claimed, where it stands"),
      h("div.g-more-grid", null, fieldRow("Claimed $", numIn("amount", "0.01")), fieldRow("Where it stands", h("select", { name: "status" }, ...A.states.map((x) => h("option", { value: x }, x))))));
    cf = h("form.g-form", { novalidate: true, "data-form": "claim", hidden: true },
      fieldRow("Which policy", h("select", { name: "policy" })),
      fieldRow("What happened", h("input", { name: "what", maxlength: "120", autocomplete: "off", placeholder: "a cracked windshield, water in the crawlspace" })),
      fieldRow("When it happened", h("input", { name: "date", type: "date" })),
      h("div.g-acts", null, h("button.g-save", { type: "submit" }, "Log the claim"), h("button.g-cancel", { type: "button", onclick: () => cancel() }, "Cancel")),
      cmore);
    cf.addEventListener("input", () => { dirty = true; });
    cf.addEventListener("submit", (e) => { e.preventDefault(); saveClaim(); });
    plaque = h("div.g-plaque", null, seg, h("header.g-p-head", null, title$, sub$), said$, pf, cf);
    DESK.replaceChildren(plaque);
    function kindShown() { const v = (pf.querySelector("input[name=kind]:checked") || {}).value, k = v === "_other" ? otherSel.value : v; otherRow.hidden = v !== "_other"; const home = ["home", "renters", "condo"].includes(k); pf.querySelectorAll(".g-home").forEach((x) => { x.hidden = !home; }); pf.querySelector(".g-dwell").hidden = !(home && k !== "renters"); }
    otherSel.addEventListener("change", kindShown);
    pf.__kindShown = kindShown;
  }
  const kindOf = () => { const v = (pf.querySelector("input[name=kind]:checked") || {}).value; return v === "_other" ? pf.otherKind.value : v || ""; };
  function setKind(k) { const chip = CHIPS.includes(k) ? k : k ? "_other" : null; pf.querySelectorAll("input[name=kind]").forEach((r) => { r.checked = r.value === chip; }); if (chip === "_other") pf.otherKind.value = k; pf.__kindShown(); }
  function firstMissing() { const have = new Set(A.data().policies.map((p) => p.kind)); return ["home", "auto", "health"].find((k) => !have.has(k) && !(k === "home" && (have.has("renters") || have.has("condo")))) || ""; }
  function fillPolicy(p, kind) {
    pf.reset(); setKind(p ? p.kind : kind != null ? kind : firstMissing());
    if (p) { for (const k of ["carrier", "covers", "where"]) pf[k].value = p[k] || ""; for (const k of ["premium", "deductible", "dwelling", "contents", "liability"]) pf[k].value = p[k] ?? ""; pf.renews.value = p.renews || ""; pf.every.value = p.every || "year"; pf.term.value = String(+p.term === 6 ? 6 : 12); pf.autopay.checked = !!p.autopay; }
    else pf.every.value = "month";
    pmore.open = !!(p && ["deductible", "dwelling", "contents", "liability", "where", "covers"].some((k) => p[k] != null && p[k] !== ""));
    dirty = false;
  }
  function fillClaim() {
    const pols = A.data().policies; cf.reset();
    cf.policy.replaceChildren(...pols.map((p) => h("option", { value: p.id }, name(p))), h("option", { value: "" }, pols.length ? "Not listed here" : "No policy here yet"));
    if (sel && pols.some((p) => p.id === sel)) cf.policy.value = sel;
    cf.date.value = todayIs(); cf.status.value = "filed"; cmore.open = false; dirty = false;
  }
  function paintHead() {
    if (!DESK) return;
    const shut = !open && A.data().policies.length > 0; plaque.classList.toggle("g-shut", shut);
    seg.querySelectorAll("button").forEach((b) => { b.setAttribute("aria-pressed", shut ? "false" : String(b.dataset.mode === mode)); b.textContent = b.dataset.mode === "policy" ? (shut ? "Add a policy" : "A policy") : shut ? "Log a claim" : "A claim"; });
    pf.hidden = mode !== "policy"; cf.hidden = mode !== "claim";
    if (mode === "policy") { const p = editing && A.policy(editing); title$.textContent = p ? "Change: " + name(p) : "Add a policy"; sub$.textContent = p ? "Change what the papers say; Undo puts it back." : "Four things from its declarations page. The rest can wait."; psave.textContent = p ? "Save the changes" : "Put it on the bridge"; seg.hidden = !!p; }
    else { title$.textContent = "Log a claim"; sub$.textContent = "Three things to start. Move it along to paid as it changes."; seg.hidden = false; }
  }
  function setMode(m, id, kind) { mode = m; editing = m === "policy" ? id || null : null; if (m === "policy") fillPolicy(editing && A.policy(editing), kind); else fillClaim(); paintHead(); paintSaid(); }
  function openDesk(m, id, kind) {
    if (!DESK) return reveal("#g-pols");
    open = true; setMode(m || "policy", id, kind);
    const top = DESK.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.body).getPropertyValue("--pk-bar")) || 52) - 10;
    scrollTo({ top: Math.max(0, top), behavior: "auto" });
    const first = mode === "claim" ? (A.data().policies.length ? cf.what : cf.what) : editing ? pf.carrier : pf.querySelector("input[name=kind]:checked") ? pf.carrier : pf.querySelector("input[name=kind]");
    setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (_) {} }, 380);
  }
  A.openDesk = openDesk;
  function cancel() { const was = dirty; editing = null; open = false; if (mode === "policy") fillPolicy(null); else fillClaim(); paintHead(); if (was) tell("Nothing saved; the plaque is clear again."); scrollTo({ top: 0, behavior: STILL ? "auto" : "smooth" }); }
  function paintSaid() {
    if (!said$) return; const f = fresh(); said$.hidden = !f; if (!f) return said$.replaceChildren();
    said$.replaceChildren(...[h("span", null, f.text), f.undo ? h("button.g-undo", { type: "button", onclick: () => f.undo() }, "Undo") : null].filter(Boolean));
  }
  function tell(text, undo, card) {
    const me = { text, at: Date.now(), undo: null, card: card || null };
    if (undo) me.undo = () => { if (said !== me) return; said = null; undo(); paintSaid(); if (PL) PL.refresh(); };
    said = me; paintSaid(); if (PL) PL.refresh();
    setTimeout(() => { if (said === me) { said = null; paintSaid(); if (PL) PL.refresh(); } }, 30500);
  }
  const bad = (el, msg) => { tell(msg); try { el.focus(); } catch (_) {} return false; };
  function savePolicy() {
    const k = kindOf(); if (!k) return bad(pf.querySelector("input[name=kind]"), "Pick what it covers first.");
    const prem = pf.premium.value.trim(); if (prem === "" || !(+prem >= 0)) return bad(pf.premium, "Put in the premium, as it's billed.");
    if (pf.renews.value && !/^\d{4}-\d{2}-\d{2}$/.test(pf.renews.value)) return bad(pf.renews, "The renewal needs a whole date.");
    const n = (x) => (x.value.trim() === "" || !Number.isFinite(+x.value) ? null : +x.value);
    const rec = { kind: k, carrier: pf.carrier.value.trim(), covers: pf.covers.value.trim(), premium: +prem, every: pf.every.value, deductible: n(pf.deductible), renews: pf.renews.value || null, term: +pf.term.value,
      dwelling: ["home", "condo"].includes(k) ? n(pf.dwelling) : null, contents: ["home", "renters", "condo"].includes(k) ? n(pf.contents) : null, liability: n(pf.liability), where: pf.where.value.trim(), autopay: pf.autopay.checked };
    let id, undo, verb;
    if (editing && A.policy(editing)) { id = editing; const was = A.putPolicy(id, rec); verb = "Changed"; undo = () => A.restorePolicy(id, was); }
    else { const r = A.addPolicy(rec); id = r.id; verb = "On the bridge"; undo = () => { A.dropPolicy(id); if (sel === id) sel = null; }; }
    editing = null; open = false; fillPolicy(null); paintHead();
    sel = id; flash = PL && PL.scene ? PL.scene.S.t : 0;
    const X = read(), x = X.list.find((y) => y.p.id === id), cost = x && x.c.month != null ? `${usd(x.c.month, 2)} a month` : "";
    const text = `${verb}: ${name(rec)}. ${renewWords(x && x.r)}${cost ? " · " + cost : ""}.`;
    tell(text, undo, () => ({ kicker: verb === "Changed" ? "Saved" : "On the bridge", title: name(rec) + (rec.covers ? " · " + rec.covers : ""), sub: `${renewWords(x && x.r)}${cost ? ". " + cost : ""}. Its lamp is lit${x && x.r ? " and the renewal is on your calendar" : ""}.`, action: "Add another", go: () => openDesk("policy") }));
    if (document.activeElement && DESK.contains(document.activeElement)) document.activeElement.blur();
    scrollTo({ top: 0, behavior: STILL ? "auto" : "smooth" });
  }
  function saveClaim() {
    const what = cf.what.value.trim(); if (!what) return bad(cf.what, "Say what happened, in a few words.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cf.date.value)) return bad(cf.date, "Put in the day it happened.");
    const amt = cf.amount.value.trim(), rec = { policy: cf.policy.value, date: cf.date.value, what, amount: amt === "" || !Number.isFinite(+amt) ? null : +amt, status: cf.status.value };
    const r = A.addClaim(rec), pol = rec.policy && A.policy(rec.policy);
    open = false; fillClaim(); paintHead();
    const text = `Claim logged: ${what}${pol ? " · " + name(pol) : ""}.`;
    tell(text, () => A.dropClaim(r.id), () => ({ kicker: "Claim logged", title: what, sub: `${nice(rec.date)}${pol ? " · " + name(pol) : ""}${rec.amount != null ? ` · claimed ${usd(rec.amount, 2)}` : ""}. The water ripples while it's open.`, action: "Move it along", go: () => reveal("#g-claims") }));
    if (document.activeElement && DESK.contains(document.activeElement)) document.activeElement.blur();
    scrollTo({ top: 0, behavior: STILL ? "auto" : "smooth" });
  }
  if (DESK) { setMode("policy"); addEventListener("pk:store", () => { if (!dirty && mode === "claim") fillClaim(); paintHead(); }); }

  /* the old picture (stage.js) sits with the cover now */
  const holder = PK.h("div.glass.span-12.g-stagebox", { id: "g-stagebox", "aria-label": "The year's cover" }, PK.h("h2", null, "The year's cover"), PK.h("div.g-stage-frame"));
  const cov = document.getElementById("g-cover"); if (cov && cov.parentElement) cov.parentElement.after(holder);
  window.AEGIS_STAGE_MOUNT = (o) => PK.inset(holder.querySelector(".g-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The bridge's tools", note: "Policies, claims, warranties and the wildfire cover split" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__aegisRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), shield: SHIELD, lamps: LAMPS, sel: () => sel, said: () => (fresh() ? fresh().text : null), openDesk, mode: () => mode };
})();
