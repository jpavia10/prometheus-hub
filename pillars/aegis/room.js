/* Aegis's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the old stone bridge at dusk: a great bronze shield on its
   middle pier, lamps along the parapet, a village lit under the far arch and the river holding the shield's reflection. The shield is
   the cover: a ring of light round its rim, one arc for each policy as wide as its share of the premiums, amber when it renews within
   a month; its face glows green while Hearth's contents sit inside the personal-property limit and red when they do not. The lamps on
   the parapet are the policies, one each, pulsing as a renewal comes near; the village's windows are the warranties ending within 90
   days; the reflection ripples for each open claim. Tap the shield for the cover, a lamp for its policy, the village for the
   warranties, the water for the claims. Reads window.AEGIS and window.AEGIS_COVER; every change goes through the page's own forms. */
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

  function read() { const D = A.data(), R = D.R, list = R.list.slice().sort((a, b) => ((a.r && a.r.date) || "9").localeCompare((b.r && b.r.date) || "9")); return { D, R, list, war90: D.war.filter((w) => w.days >= 0 && w.days <= 90), open: D.claims.filter((c) => c.status === "open" || c.status === "filed") }; }
  let PL = null, sel = null, flash = -9;
  const scene = {
    label: "The old bridge at dusk. The ring of light round the shield is your policies, one arc each as wide as its share of the premiums, amber when it renews within a month; the shield's face glows green while Hearth's contents fit inside the personal-property limit and red when they do not. The lamps are the policies, the village windows the warranties ending within 90 days, and the reflection ripples for each open claim. Tap the shield, a lamp, the village or the water.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) { if (sel) { sel = null; PL.refresh(); } return; }
      flash = S.t;
      if (h.lamp != null) { const X = read(), x2 = X.list[h.lamp]; if (x2) { sel = sel === x2.p.id ? null : x2.p.id; PL.refresh(); } else reveal("#g-pol"); return; }
      if (h === "shield") return reveal("#g-cover");
      if (h === "village") return reveal("#g-war");
      if (h === "water") return reveal("#g-claims");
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
  function now() {
    const X = read(), R = X.R;
    if (sel) { const x = X.list.find((y) => y.p.id === sel); if (x) return { kicker: `${name(x.p)}${x.p.covers ? " · " + x.p.covers : ""}`, title: x.r ? `Renews ${x.r.date}, in ${x.r.days} days` : "No renewal date on file", sub: [x.c.month != null ? `${usd(x.c.month, 2)} a month` : null, x.p.deductible != null ? `deductible ${usd(x.p.deductible)}` : null, x.p.where ? `declarations: ${x.p.where}` : null].filter(Boolean).join(" · "), action: "Renewed", go: () => A.renewed(x.p.id), also: { label: "All policies", go: () => reveal("#g-pols") } }; }
    if (!X.list.length) return { kicker: "Your cover", title: "Add your first policy", sub: "From its declarations page: the premium, deductible, limits and renewal date. Renewals go on the shared calendar, and the home policy is checked against what Hearth says the house holds.", action: "Add a policy", go: () => reveal("#g-pol"), also: { label: "Warranties", go: () => reveal("#g-war") } };
    const ct = R.contents;
    if (ct.gap) return { kicker: "Contents cover", title: `${usd(ct.gap)} of contents past the limit`, sub: `Hearth records ${usd(ct.worth)} of contents; the personal-property limit is ${usd(ct.limit)}. Raise the limit, or check whether the policy pays replacement cost.`, action: "The cover", go: () => reveal("#g-cover"), also: { label: "Hearth", go: () => { location.href = "../hearth/"; } } };
    if (R.next && R.next.r.days <= 30) return { kicker: `Renews in ${R.next.r.days} days`, title: name(R.next.p), sub: `On ${R.next.r.date}. Compare quotes before then; when the renewal notice comes, enter its premium here.`, action: "Renewed", go: () => A.renewed(R.next.p.id), also: { label: "All policies", go: () => reveal("#g-pols") } };
    if (X.open.length) { const c2 = X.open[0]; return { kicker: `Open claim${X.open.length > 1 ? `s · ${X.open.length}` : ""}`, title: c2.what, sub: `Since ${c2.date}${c2.amount != null ? ` · claimed ${usd(c2.amount, 2)}` : ""}. Move it along as it changes.`, action: "The claims", go: () => reveal("#g-claims"), also: { label: "Add a claim", go: () => reveal("#g-claim") } }; }
    if (X.war90.length) { const w = X.war90[0]; return { kicker: `Warranty ends in ${w.days} days`, title: w.name, sub: `${w.from}${w.room ? " · " + w.room : ""} · ends ${w.end}.`, action: "The warranties", go: () => reveal("#g-war"), also: { label: "The cover", go: () => reveal("#g-cover") } }; }
    return { kicker: `${X.list.length} polic${X.list.length === 1 ? "y" : "ies"} · ${usd(R.month, 2)} a month`, title: R.next ? `Next renewal: ${name(R.next.p)}` : "Cover on file", sub: R.next ? `On ${R.next.r.date}, in ${R.next.r.days} days.` : "Add the renewal dates and they go on the shared calendar.", action: "The cover", go: () => reveal("#g-cover"), also: { label: "Add a policy", go: () => reveal("#g-pol") } };
  }

  /* ---------- the shelves ---------- */
  function door(g, w, ht, d, col) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#132226"); bg.addColorStop(1, "#05090b"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = col || "#9fe6d8"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const SH = "M0 -30l26 10v14c0 20 -12 32 -26 38c-14 -6 -26 -18 -26 -38v-14z";
  const TOOLS = [
    ["add", "Add a policy", "From its declarations page", "#g-pol", "M0 -30v60 M-30 0h60"],
    ["pols", "Policies", "Premiums, limits, renewals", "#g-pols", SH],
    ["claims", "Claims", "Filed to paid", "#g-claims", "M-24 -24h48v48h-48z M-12 -8h24 M-12 6h24"],
    ["war", "Warranties", "From Hearth and Records", "#g-war", "M-22 -28h44v56h-44z M-10 0l6 6l12 -12"],
    ["fair", "FAIR Plan split", "Wildfire cover gap", "#ag-fair-v2", "M0 -30c14 18 20 28 20 38a20 20 0 0 1 -40 0c0 -10 6 -20 20 -38z"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const X = read();
    return [
      X.list.length ? { id: "pols", title: "Your policies", note: "Soonest renewal first", shape: "square", items: X.list.map((x) => ({ id: x.p.id, title: name(x.p), sub: [x.c.month != null ? `${usd(x.c.month, 2)}/mo` : null, x.r ? `renews in ${x.r.days} d` : null].filter(Boolean).join(" · "), art: { sig: "p" + x.p.id + x.p.premium + (x.r && x.r.date), draw: (g, w, ht) => door(g, w, ht, SH, x.r && x.r.days <= 30 ? "#ffd08a" : "#9fe6d8") }, open: () => { sel = x.p.id; PL.refresh(); window.scrollTo({ top: 0, behavior: "smooth" }); } })) } : null,
      refShelf(),
      { id: "tools", title: "The bridge", shape: "square", items: TOOLS.map(([id, t, sb, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => reveal(q) })) },
    ];
  }

  /* the old picture (stage.js) sits with the cover now */
  const holder = PK.h("div.glass.span-12.g-stagebox", { id: "g-stagebox", "aria-label": "The year's cover" }, PK.h("h2", null, "The year's cover"), PK.h("div.g-stage-frame"));
  const cov = document.getElementById("g-cover"); if (cov && cov.parentElement) cov.parentElement.after(holder);
  window.AEGIS_STAGE_MOUNT = (o) => PK.inset(holder.querySelector(".g-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The bridge's tools", note: "Policies, claims, warranties and the wildfire cover split" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__aegisRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), shield: SHIELD, lamps: LAMPS, sel: () => sel };
})();
