/* Apollo's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is a colonnade at sunrise over a reflecting pool, a kettlebell and
   a rolled mat on the marble. The three open arches are today against your own targets: sleep, training and steps. Each fills with
   sunlight from the floor up as far as today's line reaches its target, and says how far it has come. On the pool, the last seven days
   float as seven lights, lit for each day you logged. Tap an arch to see that measure, the kettlebell to log training, the mat for the
   recovery breath, the pool for your history. Reads Apollo's own days and targets; writes nothing. */
(function () {
  "use strict";
  const PK = window.PK, A = window.APOLLO; if (!PK || !PK.place || !A) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif';
  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search);
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const d12 = (s) => new Date(s + "T12:00:00"), back = (s, n) => { const d = d12(s); d.setDate(d.getDate() - n); return PK.day(d); };
  const fmt = (k, v) => (v == null ? "—" : k === "steps" ? Math.round(v).toLocaleString("en-US") : k === "sleep" ? (Math.round(v * 10) / 10).toString() : String(Math.round(v)));
  const reveal = (sel, focus) => { const el = document.querySelector(sel); if (!el) return; if (PK.reveal) PK.reveal(el); else el.scrollIntoView({ block: "start" }); if (focus) setTimeout(() => { const f = document.querySelector(focus); if (f) f.focus({ preventScroll: true }); }, 400); };
  const tab = (id) => { const b = document.getElementById(id); if (b && b.getAttribute("aria-selected") !== "true") b.click(); };

  /* ---------- the painted arches, the kettlebell, the mat and the pool (painting px, traced 22 Dec 2026 on world_apollo.webp) ---------- */
  const ARCHES = [
    { k: "sleep", name: "Sleep", unit: "h", x0: 150, x1: 312 },
    { k: "train", name: "Training", unit: "min", x0: 412, x1: 650 },
    { k: "steps", name: "Steps", unit: "", x0: 760, x1: 920 },
  ];
  const SPRING = 560, FLOOR = 990;
  const BELL = [uv(432, 974), uv(498, 974), uv(498, 1070), uv(432, 1070)];
  const MAT = [uv(520, 988), uv(766, 988), uv(766, 1080), uv(520, 1080)];
  const POOL = [uv(40, 1110), uv(1040, 1110), uv(1040, 1470), uv(40, 1470)];
  const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const scr = (S, P) => P.map((p) => S.at(p[0], p[1]));
  function archPath(g, S, a) {
    const l = S.at(a.x0 / W, SPRING / HT), r = S.at(a.x1 / W, SPRING / HT), f = S.at(a.x0 / W, FLOOR / HT), rad = (r[0] - l[0]) / 2;
    g.beginPath(); g.moveTo(l[0], f[1]); g.lineTo(l[0], l[1]); g.arc(l[0] + rad, l[1], rad, Math.PI, 0); g.lineTo(r[0], f[1]); g.closePath();
    return { l, r, f, rad };
  }
  const archAt = (x, y, S) => ARCHES.find((a) => { const l = S.at(a.x0 / W, (SPRING - 80) / HT), r = S.at(a.x1 / W, FLOOR / HT); return x > l[0] && x < r[0] && y > l[1] && y < r[1]; }) || null;

  /* ---------- what Apollo knows ---------- */
  const data = () => { try { return A.data(); } catch (_) { return { days: {}, goals: {}, streak: 0 }; } };
  const today = () => PK.day();
  function fill(D, k) { const t = D.days[today()] || {}, g = D.goals[k]; return t[k] == null || !g ? null : clamp(t[k] / g, 0, 1); }

  let sel = null, PL = null, swing = -9;
  const scene = {
    label: "A colonnade at sunrise. The three arches fill with light as today reaches your sleep, training and steps targets; the lights on the pool are the last seven days. Tap an arch, the kettlebell, the mat or the pool.",
    hover(x, y, S) { S.canvas.style.cursor = archAt(x, y, S) || inside(x, y, scr(S, BELL)) || inside(x, y, scr(S, MAT)) || inside(x, y, scr(S, POOL)) ? "pointer" : "default"; },
    tap(x, y, S) {
      if (inside(x, y, scr(S, BELL))) { swing = S.t; return reveal("#a-form", "#a-form input[name=train]"); }
      if (inside(x, y, scr(S, MAT))) { const p = document.querySelector(".pk-cockpit-deck"); return p ? (PK.reveal ? PK.reveal(p) : p.scrollIntoView()) : reveal("#a-form", "#a-form input[name=sleep]"); }
      const a = archAt(x, y, S); if (a) { sel = sel === a.k ? null : a.k; if (PL) PL.refresh(); return; }
      if (inside(x, y, scr(S, POOL))) { tab("t-hist"); return reveal("#p-hist"); }
      if (sel) { sel = null; if (PL) PL.refresh(); }
    },
    draw(g, S) {
      const D = data(), t = S.t;
      /* each arch: sunlight from the floor up as far as today has come */
      for (const a of ARCHES) {
        const f = fill(D, a.k), on = sel === a.k;
        g.save(); const geo = archPath(g, S, a); g.clip();
        const top = geo.l[1] - geo.rad, full = geo.f[1] - top, lvl = f == null ? 0 : f, y = geo.f[1] - full * lvl;
        g.globalCompositeOperation = "lighter";
        if (lvl > 0) {
          /* light pooled from the floor up to today's level, soft at its top and at the sides, motes rising in it */
          const wdt = geo.r[0] - geo.l[0], soft = Math.min(60, full * 0.12), k = on ? 1.25 : 1;
          const gr = g.createLinearGradient(0, y - soft, 0, geo.f[1]); gr.addColorStop(0, "rgba(255,214,140,0)"); gr.addColorStop(Math.min(0.5, soft * 2 / (geo.f[1] - y + soft)), `rgba(255,214,140,${0.32 * k * S.fade})`); gr.addColorStop(1, `rgba(255,186,92,${0.22 * k * S.fade})`);
          g.fillStyle = gr; g.fillRect(geo.l[0], y - soft, wdt, geo.f[1] - y + soft);
          const side = g.createLinearGradient(geo.l[0], 0, geo.r[0], 0); side.addColorStop(0, "rgba(0,0,0,.55)"); side.addColorStop(0.2, "rgba(0,0,0,0)"); side.addColorStop(0.8, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(0,0,0,.55)");
          g.globalCompositeOperation = "destination-out"; g.fillStyle = side; g.fillRect(geo.l[0], y - soft, wdt, geo.f[1] - y + soft); g.globalCompositeOperation = "lighter";
          const sh = S.still ? 0.8 : 0.65 + 0.35 * Math.sin(t * 2 + a.x0), bl = g.createLinearGradient(geo.l[0], 0, geo.r[0], 0); bl.addColorStop(0, "rgba(255,246,220,0)"); bl.addColorStop(0.5, `rgba(255,246,220,${0.55 * sh * S.fade})`); bl.addColorStop(1, "rgba(255,246,220,0)");
          g.fillStyle = bl; g.fillRect(geo.l[0], y - 1, wdt, 2);
          if (!S.still) for (let m = 0; m < 9; m++) { const ph = ((t * 0.05 + m * 0.111 + a.x0 * 0.001) % 1), mx = geo.l[0] + wdt * (0.15 + 0.7 * ((m * 0.618 + a.x0) % 1)), my = geo.f[1] - (geo.f[1] - y) * ph; g.fillStyle = `rgba(255,236,190,${0.7 * Math.sin(ph * Math.PI) * S.fade})`; g.beginPath(); g.arc(mx, my, 1.3, 0, 7); g.fill(); }
        } else {
          const p = S.still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.6 + a.x0); g.fillStyle = `rgba(255,214,140,${0.05 * p * S.fade})`; g.fill();
        }
        g.restore();
        if (on) { g.save(); archPath(g, S, a); g.shadowColor = "rgba(255,206,130,.9)"; g.shadowBlur = 14; g.strokeStyle = `rgba(244,212,148,${0.9 * S.fade})`; g.lineWidth = 2; g.stroke(); g.restore(); }
        /* its name and how far today has come, at its foot */
        const t0 = (D.days[today()] || {})[a.k], goal = D.goals[a.k], l1 = a.name, l2 = t0 == null ? "not logged today" : `${fmt(a.k, t0)}${goal ? " of " + fmt(a.k, goal) : ""}${a.unit ? " " + a.unit : ""}`;
        const cx = (geo.l[0] + geo.r[0]) / 2, w = Math.min(190, Math.max(geo.r[0] - geo.l[0] + 30, 130)); pill(g, clamp(cx, w / 2 + 6, S.w - w / 2 - 6), geo.l[1] + (geo.f[1] - geo.l[1]) * 0.5, w, l1, l2, on);   // mid-arch: at the floor they sat on the page's title on a phone (probe ade052a)
      }
      /* the last seven days on the pool */
      const P = scr(S, POOL), y0 = (P[0][1] + P[2][1]) / 2 - (P[2][1] - P[0][1]) * 0.15, xs = P[0][0] + (P[1][0] - P[0][0]) * 0.12, xe = P[1][0] - (P[1][0] - P[0][0]) * 0.12;
      g.save(); g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 7; i++) {
        const dt = back(today(), 6 - i), on = !!D.days[dt], x = xs + (xe - xs) * i / 6, isT = i === 6, bob = S.still ? 0 : Math.sin(t * 1.2 + i) * 2, r = (isT ? 16 : 11) * (S.w > 700 ? 1.4 : 1);
        const gr = g.createRadialGradient(x, y0 + bob, 0, x, y0 + bob, r * 2.4); gr.addColorStop(0, on ? `rgba(255,220,140,${0.9 * S.fade})` : `rgba(180,200,230,${0.16 * S.fade})`); gr.addColorStop(1, "rgba(255,220,140,0)");
        g.fillStyle = gr; g.fillRect(x - r * 2.4, y0 + bob - r * 2.4, r * 4.8, r * 4.8);
        g.fillStyle = on ? `rgba(255,236,190,${0.25 * S.fade})` : "rgba(0,0,0,0)"; g.fillRect(x - 1, y0 + bob + r, 2, r * 2.4);
      }
      g.restore();
      g.textAlign = "center"; g.font = "500 13px system-ui, -apple-system, Segoe UI, sans-serif";
      for (let i = 0; i < 7; i++) { const dt = back(today(), 6 - i), x = xs + (xe - xs) * i / 6; g.fillStyle = D.days[dt] ? "rgba(251,241,221,.92)" : "rgba(207,198,180,.6)"; g.fillText(i === 6 ? "Today" : WD[d12(dt).getDay()], x, y0 + 40 * (S.w > 700 ? 1.3 : 1)); }
      /* a glint on the kettlebell when you reach for it */
      const sw = t - swing; if (sw < 1) { const b = scr(S, BELL), cx = (b[0][0] + b[1][0]) / 2, cy = (b[0][1] + b[2][1]) / 2, r = (b[1][0] - b[0][0]) * 1.4; g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(255,230,170,${0.6 * (1 - sw)})`); gr.addColorStop(1, "rgba(255,230,170,0)"); g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.restore(); }
    },
  };
  function pill(g, cx, y, w, l1, l2, on) {
    g.font = `600 14px ${SERIF}`; const w1 = g.measureText(l1).width; g.font = "500 13px system-ui, -apple-system, Segoe UI, sans-serif"; const w2 = g.measureText(l2).width; const bw = Math.min(w, Math.max(w1, w2) + 20);
    g.fillStyle = on ? "rgba(30,20,8,.85)" : "rgba(14,12,10,.62)"; g.beginPath(); g.roundRect(cx - bw / 2, y, bw, 42, 10); g.fill(); if (on) { g.strokeStyle = "rgba(244,212,148,.7)"; g.lineWidth = 1; g.stroke(); }
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fbf1dd"; g.font = `600 14px ${SERIF}`; g.fillText(l1, cx, y + 14);
    g.fillStyle = "#f4d494"; g.font = "500 13px system-ui, -apple-system, Segoe UI, sans-serif"; let s = l2; while (s.length > 3 && g.measureText(s).width > bw - 12) s = s.slice(0, -1); g.fillText(s, cx, y + 30);
  }

  /* ---------- the next thing ---------- */
  const KEYS = [["sleep", "sleep", "h"], ["steps", "steps", ""], ["train", "training", "min"], ["protein", "protein", "g"], ["water", "water", "cups"]];
  function now() {
    const D = data(), t = D.days[today()], g = D.goals;
    const log = { label: "Log today", go: () => reveal("#a-form", "#a-form input[name=sleep]") };
    if (sel) { const a = ARCHES.find((x) => x.k === sel), v = t && t[sel], goal = g[sel], days7 = Array.from({ length: 7 }, (_, n) => (D.days[back(today(), n)] || {})[sel]).filter((x) => x != null), avg = days7.length ? days7.reduce((s, x) => s + x, 0) / days7.length : null;
      return { kicker: "Today · " + a.name, title: v == null ? `${a.name} isn't logged today` : `${fmt(sel, v)}${goal ? " of " + fmt(sel, goal) : ""}${a.unit ? " " + a.unit : ""}`, sub: avg == null ? "No days logged this week" : `This week's average: ${fmt(sel, avg)}${a.unit ? " " + a.unit : ""} over ${days7.length} day${days7.length === 1 ? "" : "s"}`, progress: v != null && goal ? clamp(v / goal, 0, 1) : 0, action: v == null ? "Log it" : "Change today", go: () => reveal("#a-form", `#a-form input[name=${sel}]`), also: { label: "Trends", go: () => { tab("t-trend"); reveal("#p-trend"); } } }; }
    if (!t) { const y = D.days[back(today(), 1)];
      return { kicker: D.streak ? `A ${D.streak}-day streak` : "Today", title: "Log today's line", sub: y ? `Yesterday: ${KEYS.filter(([k]) => y[k] != null).slice(0, 3).map(([k, n, u]) => `${fmt(k, y[k])}${u ? " " + u : ""} ${n}`).join(", ")}` : "Sleep, steps, training and food, against your own targets.", action: "Log today", go: log.go, also: y ? { label: "Same as yesterday", go: () => { const b = document.getElementById("aq-copy"); if (b) b.click(); } } : undefined }; }
    const met = KEYS.filter(([k]) => g[k] && t[k] >= g[k]), left = KEYS.filter(([k]) => g[k] && !(t[k] >= g[k]));
    return { kicker: "Today", title: `${met.length} of ${KEYS.filter(([k]) => g[k]).length} targets met`, sub: left.length ? "Still to go: " + left.slice(0, 3).map(([k, n, u]) => `${fmt(k, Math.max(0, g[k] - (t[k] || 0)))}${u ? " " + u : ""} ${n}`).join(", ") : "Every target met today.", progress: met.length / Math.max(1, KEYS.filter(([k]) => g[k]).length), action: "Add to today", go: log.go, also: { label: "+2 cups water", go: () => { const b = document.getElementById("aq-water"); if (b) b.click(); } } };
  }

  /* ---------- the shelves ---------- */
  function dayCard(g, w, ht, dt, r, goals) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, r ? "#3a2c14" : "#1c1e24"); bg.addColorStop(1, "#0c0b09"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const d = d12(dt); g.fillStyle = r ? "#f4d494" : "#9a96a6"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `600 ${Math.round(w / 3.2)}px ${SERIF}`; g.fillText(String(d.getDate()), 18, ht * 0.38);
    g.font = `italic 500 ${Math.round(w / 10)}px ${SERIF}`; g.fillStyle = "#fbf1dd"; g.fillText(`${WD[d.getDay()]} · ${MON[d.getMonth()]}`, 20, ht * 0.38 + w / 7.5);
    KEYS.forEach(([k], i) => { const y = ht * 0.62 + i * (ht * 0.07), f = r && goals[k] && r[k] != null ? clamp(r[k] / goals[k], 0, 1) : 0; g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(18, y, w - 36, ht * 0.035); g.fillStyle = f >= 1 ? "#f4d494" : "#c9a45e"; g.fillRect(18, y, (w - 36) * f, ht * 0.035); });
  }
  function trend(g, w, ht, k, name, pts, unit) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#2a2112"); bg.addColorStop(1, "#0b0a08"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const ys = pts.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1, x = (i) => 24 + (w - 48) * (i / Math.max(1, pts.length - 1)), y = (v) => ht * 0.82 - (ht * 0.42) * ((v - lo) / span);
    g.strokeStyle = "#f4d494"; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(x(i), y(p.y)) : g.moveTo(x(i), y(p.y)))); g.stroke();
    g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.font = `600 ${Math.round(ht / 5)}px ${SERIF}`; g.fillText(fmt(k, pts[pts.length - 1].y) + (unit ? " " + unit : ""), 22, ht * 0.28);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#2c2414"); bg.addColorStop(1, "#0b0a08"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#f4d494"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["log", "Log a day", "Sleep, steps, training, food, mood", () => reveal("#a-form", "#a-form input[name=sleep]"), "M-26 -30h52v60h-52z M-14 -14h28 M-14 0h28 M-14 14h16"],
    ["trend", "Review and trends", "This week against the last thirty days", () => { tab("t-trend"); reveal("#p-trend"); }, "M-34 26l20 -22 16 12 32 -36"],
    ["data", "Foods and labs", "900 foods and 40 lab markers", () => { tab("t-data"); reveal("#p-data"); }, "M-24 -28h48l-6 58h-36z M-24 -12h48"],
    ["hist", "History and targets", "Every day you logged, your targets", () => { tab("t-hist"); reveal("#p-hist"); }, "M0 0m-30 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0 M0 -18v18l12 10"],
    ["import", "Import from Health Connect", "Steps and sleep from your phone's file", () => { tab("t-trend"); reveal("#a-hc-form"); }, "M0 -30v40 M-14 -4l14 14 14 -14 M-28 30h56"],
    ["rings", "Today's rings", "Five targets and the last thirty days", () => reveal("#a-rings"), "M0 0m-30 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0 M0 0m-16 0a16 16 0 1 0 32 0a16 16 0 1 0 -32 0"],
  ];
  function shelves() {
    const D = data(), wk = Array.from({ length: 7 }, (_, n) => back(today(), n));
    const series = (k) => Array.from({ length: 30 }, (_, n) => back(today(), 29 - n)).map((d) => ({ d, y: (D.days[d] || {})[k] })).filter((p) => p.y != null);
    const trends = [["weight", "Weight", "lb"], ["sleep", "Sleep", "h"], ["steps", "Steps", ""], ["train", "Training", "min"]].map(([k, n, u]) => ({ k, n, u, pts: series(k) })).filter((x) => x.pts.length >= 2);
    return [
      { id: "week", title: "This week", note: "Each day against your five targets", shape: "square", items: wk.map((dt, i) => { const r = D.days[dt]; return { id: dt, title: i === 0 ? "Today" : i === 1 ? "Yesterday" : WD[d12(dt).getDay()], sub: r ? (r.what || "Logged") : "Not logged", art: { sig: "d" + dt + JSON.stringify(r || 0), draw: (g, w, ht) => dayCard(g, w, ht, dt, r, D.goals) }, open: () => { const f = document.querySelector("#a-form input[name=date]"); if (f) { f.value = dt; f.dispatchEvent(new Event("change")); } reveal("#a-form", "#a-form input[name=sleep]"); } }; }) },
      trends.length ? { id: "trends", title: "The last thirty days", shape: "wide", items: trends.map((x) => ({ id: x.k, title: x.n, sub: `${x.pts.length} days logged`, art: { sig: "t" + x.k + x.pts.map((p) => p.y).join(","), draw: (g, w, ht) => trend(g, w, ht, x.k, x.n, x.pts, x.u) }, open: () => { tab("t-trend"); reveal("#p-trend"); } })) } : null,
      { id: "tools", title: "In the temple", shape: "square", items: TOOLS.map(([id, t, s, go, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: go })) },
    ];
  }

  /* the rings (stage.js) live with the tools now */
  const box = PK.h("section.glass.span-12.a-rings", { id: "a-rings", "aria-label": "Today's rings" }, PK.h("h2", null, "Today's rings"), PK.h("p.stat-s", null, "Your five targets as rings that fill as you log, and the last thirty days around them."), PK.h("div.a-rings-frame"));
  const grid = document.querySelector("#p-today"); if (grid) grid.insertBefore(box, grid.children[0] || null);
  window.APOLLO_RINGS_MOUNT = (o) => PK.inset(box.querySelector(".a-rings-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The temple's tools", note: "Your daily log, trends, foods and labs, history and targets" } });
  window.__apolloRoom = { sel: () => sel, choose: (k) => { sel = k; if (PL) PL.refresh(); }, at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), arches: ARCHES, bell: BELL, mat: MAT, pool: POOL };
})();
