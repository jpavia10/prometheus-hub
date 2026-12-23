/* Apollo's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is a colonnade at sunrise over a reflecting pool, a kettlebell and
   a rolled mat on the marble. The three open arches are today against your own targets: sleep, training and steps. Each fills with
   sunlight from the floor up as far as today's line reaches its target, and says how far it has come. On the pool, the last seven days
   float as seven lights, lit for each day you logged. Tap an arch to see that measure, the kettlebell to log training, the mat to log
   your sleep, the pool for your history.
   Today's line (22 Dec 2026, second room): under the gold button, a marble tablet with the three things you log most (sleep, steps,
   training) and the rest under More. Saving writes your day through APOLLO.put, lights the arches that changed, and the gold card says
   what was saved with an Undo that puts the day back exactly as it was. */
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
  function fill(D, k) { const t = D.days[today()] || {}, g = D.goals[k]; return t[k] == null ? null : !g ? 1 : clamp(t[k] / g, 0, 1); }

  let sel = null, PL = null, swing = -9, lit = { t: -9, keys: [] }, said = null;
  const scene = {
    label: "A colonnade at sunrise. The three arches fill with light as today reaches your sleep, training and steps targets; the lights on the pool are the last seven days. Tap an arch, the kettlebell, the mat or the pool.",
    hover(x, y, S) { S.canvas.style.cursor = archAt(x, y, S) || inside(x, y, scr(S, BELL)) || inside(x, y, scr(S, MAT)) || inside(x, y, scr(S, POOL)) ? "pointer" : "default"; },
    tap(x, y, S) {
      if (inside(x, y, scr(S, BELL))) { swing = S.t; return openLog(null, "train"); }
      if (inside(x, y, scr(S, MAT))) return openLog(null, "sleep");   // the mat is rest: your sleep (it used to open a model with example numbers)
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
          const pulse = lit.keys.includes(a.k) ? Math.max(0, 1 - (t - lit.t) / 2.2) : 0, wdt = geo.r[0] - geo.l[0], soft = Math.min(60, full * 0.12), k = (on ? 1.25 : 1) * (D.goals[a.k] ? 1 : 0.55) + pulse * 0.9;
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
        const t0 = (D.days[today()] || {})[a.k], goal = D.goals[a.k], l1 = a.name, l2 = t0 == null ? "not logged today" : `${fmt(a.k, t0)}${goal ? " of " + fmt(a.k, goal) : ""}${a.unit ? " " + a.unit : ""}${goal ? "" : " logged"}`;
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
  const KEYS = [["sleep", "sleep", "h"], ["train", "training", "min"], ["steps", "steps", ""], ["protein", "protein", "g"], ["water", "water", "cups"]];   // the arches' order: sleep, training, steps
  const line = (r, keys) => keys.filter(([k]) => r && r[k] != null).map(([k, n, u]) => `${fmt(k, r[k])}${u ? " " + u : ""} ${n}`).join(", ");
  function now() {
    const D = data(), t = D.days[today()], g = D.goals, set = KEYS.filter(([k]) => g[k]);
    const fresh = said && !said.here && Date.now() - said.at < 30000 ? said : null, undo = fresh ? { label: "Undo", go: () => fresh.undo() } : null;
    const log = { label: "Log today", go: () => openLog(null, "sleep") };
    if (sel) { const a = ARCHES.find((x) => x.k === sel), v = t && t[sel], goal = g[sel], days7 = Array.from({ length: 7 }, (_, n) => (D.days[back(today(), n)] || {})[sel]).filter((x) => x != null), avg = days7.length ? days7.reduce((s, x) => s + x, 0) / days7.length : null;
      return { kicker: "Today · " + a.name, title: v == null ? `${a.name} isn't logged today` : `${fmt(sel, v)}${goal ? " of " + fmt(sel, goal) : ""}${a.unit ? " " + a.unit : ""}`, sub: avg == null ? "No days logged this week" : `This week's average: ${fmt(sel, avg)}${a.unit ? " " + a.unit : ""} over ${days7.length} day${days7.length === 1 ? "" : "s"}`, progress: v != null && goal ? clamp(v / goal, 0, 1) : 0, action: v == null ? "Log it" : "Change today", go: () => openLog(null, sel), also: { label: "Trends", go: () => { tab("t-trend"); reveal("#p-trend"); } } }; }
    if (!t) { const y = D.days[back(today(), 1)];
      return { kicker: D.streak ? `${D.streak} day${D.streak === 1 ? "" : "s"} in a row` : "Today", title: "Today is still open", sub: fresh ? fresh.text : y && line(y, KEYS.slice(0, 3)) ? `Yesterday: ${line(y, KEYS.slice(0, 3))}` : "Sleep, training and steps light the three arches.", action: "Log today", go: log.go, also: undo || (y ? { label: "Same as yesterday", go: () => sameAsYesterday(today(), false) } : undefined) }; }
    const sub0 = fresh ? fresh.text : null;
    if (!set.length) return { kicker: fresh ? "Saved" : "Today", title: "Today's line is in", sub: sub0 || `${line(t, KEYS) || "Logged"}. Set your targets and the arches fill toward them.`, action: "Add to today", go: log.go, also: undo || { label: "Set targets", go: () => reveal("#a-targets") } };
    const met = set.filter(([k]) => t[k] >= g[k]), left = set.filter(([k]) => !(t[k] >= g[k]));
    return { kicker: fresh ? "Saved" : "Today", title: `${met.length} of ${set.length} target${set.length === 1 ? "" : "s"} met`, sub: sub0 || (left.length ? "Still to go: " + left.slice(0, 3).map(([k, n, u]) => `${fmt(k, Math.max(0, g[k] - (t[k] || 0)))}${u ? " " + u : ""} ${n}`).join(", ") : "Every target met today."), progress: met.length / set.length, action: "Add to today", go: log.go, also: undo || { label: "+2 cups water", go: () => addWater(2, today(), false) } };
  }

  /* ---------- the shelves ---------- */
  function dayCard(g, w, ht, dt, r, goals) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, r ? "#3a2c14" : "#1c1e24"); bg.addColorStop(1, "#0c0b09"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const d = d12(dt); g.fillStyle = r ? "#f4d494" : "#9a96a6"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `600 ${Math.round(w / 3.2)}px ${SERIF}`; g.fillText(String(d.getDate()), 18, ht * 0.38);
    g.font = `italic 500 ${Math.round(w / 10)}px ${SERIF}`; g.fillStyle = "#fbf1dd"; g.fillText(`${WD[d.getDay()]} · ${MON[d.getMonth()]}`, 20, ht * 0.38 + w / 7.5);
    KEYS.forEach(([k], i) => { const y = ht * 0.62 + i * (ht * 0.07), f = r && r[k] != null ? (goals[k] ? clamp(r[k] / goals[k], 0, 1) : 1) : 0; /* logged with no target set: the bar is simply lit */ g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(18, y, w - 36, ht * 0.035); g.fillStyle = f >= 1 ? "#f4d494" : "#c9a45e"; g.fillRect(18, y, (w - 36) * f, ht * 0.035); });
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
    ["log", "Log a day", "Sleep, training, steps, food, mood", () => openLog(null, "sleep"), "M-26 -30h52v60h-52z M-14 -14h28 M-14 0h28 M-14 14h16"],
    ["trend", "Review and trends", "This week against the last thirty days", () => { tab("t-trend"); reveal("#p-trend"); }, "M-34 26l20 -22 16 12 32 -36"],
    ["data", "Foods and labs", "900 foods and 40 lab markers", () => { tab("t-data"); reveal("#p-data"); }, "M-24 -28h48l-6 58h-36z M-24 -12h48"],
    ["hist", "History and targets", "Every day you logged, and your targets", () => { tab("t-hist"); reveal("#p-hist"); }, "M0 0m-30 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0 M0 -18v18l12 10"],
    ["import", "Bring in from your phone", "Steps and sleep your phone counted", () => { tab("t-trend"); reveal("#a-hc-form"); }, "M0 -30v40 M-14 -4l14 14 14 -14 M-28 30h56"],
    ["rings", "Today's rings", "Five targets and the last thirty days", () => reveal("#a-rings"), "M0 0m-30 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0 M0 0m-16 0a16 16 0 1 0 32 0a16 16 0 1 0 -32 0"],
  ];
  function shelves() {
    const D = data(), wk = Array.from({ length: 7 }, (_, n) => back(today(), n));
    const series = (k) => Array.from({ length: 30 }, (_, n) => back(today(), 29 - n)).map((d) => ({ d, y: (D.days[d] || {})[k] })).filter((p) => p.y != null);
    const trends = [["weight", "Weight", "lb"], ["sleep", "Sleep", "h"], ["steps", "Steps", ""], ["train", "Training", "min"]].map(([k, n, u]) => ({ k, n, u, pts: series(k) })).filter((x) => x.pts.length >= 2);
    return [
      { id: "week", title: "This week", note: KEYS.some(([k]) => D.goals[k]) ? "The days you logged, against your targets" : "The days you logged",   /* only days with something in them: no row of empty tiles (round 2) */ shape: "square", items: wk.filter((dt) => D.days[dt]).map((dt) => { const r = D.days[dt], i = wk.indexOf(dt); return { id: dt, title: i === 0 ? "Today" : i === 1 ? "Yesterday" : WD[d12(dt).getDay()], sub: r.what || line(r, KEYS.slice(0, 3)) || "Logged", art: { sig: "d" + dt + JSON.stringify(r || 0), draw: (g, w, ht) => dayCard(g, w, ht, dt, r, D.goals) }, open: () => openLog(dt, "sleep") }; }) },
      trends.length ? { id: "trends", title: "The last thirty days", shape: "wide", items: trends.map((x) => ({ id: x.k, title: x.n, sub: `${x.pts.length} days logged`, art: { sig: "t" + x.k + x.pts.map((p) => p.y).join(","), draw: (g, w, ht) => trend(g, w, ht, x.k, x.n, x.pts, x.u) }, open: () => { tab("t-trend"); reveal("#p-trend"); } })) } : null,
      { id: "tools", title: "In the temple", shape: "square", items: TOOLS.map(([id, t, s, go, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: go })) },
    ];
  }

  /* ---------- today's line: the marble tablet under the gold button ---------- */
  const LOG = document.querySelector("[data-today-log]"), h = PK.h;
  const MAIN3 = [["sleep", "Sleep", "hours", "0.25", "decimal"], ["train", "Training", "minutes", "1", "numeric"], ["steps", "Steps", "steps", "1", "numeric"]];   // left to right as the arches stand
  const MORE = [["weight", "Weight", "lb", "0.1", "decimal"], ["water", "Water", "cups", "1", "numeric"], ["calories", "Calories", "kcal", "1", "numeric"], ["protein", "Protein", "grams", "1", "numeric"], ["mood", "Mood", "1 to 5", "1", "numeric"]];
  const UNIT = { weight: " lb", sleep: " h", steps: "", train: " min", calories: " kcal", protein: " g", water: " cups", mood: " of 5" };
  const NAME = { weight: "weight", sleep: "sleep", steps: "steps", train: "training", calories: "calories", protein: "protein", water: "water", mood: "mood" };
  const WDL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const longDay = (s) => { const d = d12(s); return `${WDL[d.getDay()]} ${d.getDate()} ${MONL[d.getMonth()]}`; };
  let logDay = null, dirty = false;   // null: today, and it follows the calendar past midnight
  const theDay = () => logDay || today();
  const cell = ([k, n, u, st, im]) => h("label.a-cell", null, h("span.a-cell-k", null, n), h("input", { name: k, type: "number", step: st, min: "0", max: k === "mood" ? "5" : null, inputmode: im, autocomplete: "off", placeholder: u }), h("span.a-cell-u", null, u));
  let form = null, said$ = null, title$ = null, sub$ = null, save$ = null, more$ = null;
  if (LOG) {
    title$ = h("h2.a-t-title", null, "Today's line"); sub$ = h("p.a-t-sub"); said$ = h("p.a-t-said", { role: "status", hidden: true });
    save$ = h("button.a-t-save", { type: "submit" }, "Save today");
    more$ = h("details.a-t-more", null, h("summary", null, "More: weight, water, food, mood, a note, another day"),
      h("div.a-more-grid", null, ...MORE.map(cell), h("label.a-cell.a-wide", null, h("span.a-cell-k", null, "A note"), h("input", { name: "what", type: "text", maxlength: "120", autocomplete: "off" })),
        h("label.a-cell.a-wide", null, h("span.a-cell-k", null, "Which day"), h("input", { name: "date", type: "date" }))),
      h("div.a-t-links", null,
        h("button.a-t-link", { type: "button", onclick: () => sameAsYesterday(theDay(), true) }, "Same as the day before"),
        h("button.a-t-link", { type: "button", onclick: () => reveal("#a-targets") }, "Your targets"),
        h("button.a-t-link", { type: "button", onclick: () => { tab("t-hist"); reveal("#p-hist"); } }, "Every day you logged")));
    form = h("form.a-t-form", { novalidate: true },
      h("div.a-three", null, ...MAIN3.map(cell)),
      h("div.a-t-acts", null, save$, h("button.a-t-water", { type: "button", onclick: () => addWater(2, theDay(), true) }, "+2 cups water")),
      more$);
    LOG.replaceChildren(h("div.a-tablet", null, h("header.a-t-head", null, title$, sub$), said$, form));
    form.addEventListener("input", (e) => { if (e.target.name !== "date") dirty = true; });
    form.date.addEventListener("change", () => { const v = form.date.value; logDay = !v || v === today() ? null : v; fillLog(); });
    form.addEventListener("submit", (e) => { e.preventDefault(); saveLog(); });
  }
  function fillLog() {
    if (!form) return; const dt = theDay(), r = data().days[dt] || {}, isT = dt === today();
    for (const [k] of [...MAIN3, ...MORE]) form[k].value = r[k] ?? ""; form.what.value = r.what || ""; form.date.value = dt; dirty = false;
    title$.textContent = isT ? "Today's line" : longDay(dt);
    sub$.textContent = isT ? `${longDay(dt)}. What you log lights the arches.` : "An earlier day. Change it and save; Undo puts it back.";
    save$.textContent = isT ? "Save today" : "Save " + WDL[d12(dt).getDay()];
    if (!isT) more$.open = true;
  }
  function describe(was, rec) {
    const ks = Object.keys(NAME).filter((k) => (was || {})[k] !== rec[k]), out = ks.map((k) => (rec[k] == null ? `cleared ${NAME[k]}` : k === "mood" ? `mood ${fmt(k, rec[k])} of 5` : `${fmt(k, rec[k])}${UNIT[k]} ${NAME[k]}`));
    if (((was || {}).what || "") !== (rec.what || "")) out.push(rec.what ? "a note" : "cleared the note");
    return { ks, text: out.join(", ") };
  }
  /* one place says what was saved, with one Undo: the gold card when the page went back up to it, the tablet when you stayed here */
  function paintSaid() {
    if (!said$) return; const f = said && said.here && Date.now() - said.at < 30000 ? said : null; said$.hidden = !f; if (!f) return said$.replaceChildren();
    said$.replaceChildren(...[h("span", null, f.text), f.undo ? h("button.a-t-undo", { type: "button", onclick: () => f.undo() }, "Undo") : null].filter(Boolean));
  }
  function tell(text, undo, here = true) {
    const me = { text, at: Date.now(), undo: null, here };
    if (undo) me.undo = () => { if (said !== me) return; said = null; undo(); fillLog(); paintSaid(); if (PL) PL.refresh(); };
    said = me; paintSaid(); if (PL) PL.refresh();
    setTimeout(() => { if (said === me) { said = null; paintSaid(); if (PL) PL.refresh(); } }, 30500);
  }
  /* one change to one day: write it, light the arches it touched, say what was saved, keep exactly what was there for Undo */
  function commit(dt, rec, how, here = true) {
    const D = data(), was = D.days[dt] ? { ...D.days[dt] } : null, d = describe(was, rec);
    if (!d.ks.length && d.text === "") { tell("Nothing new to save.", null, here); return false; }
    A.put(dt, rec); dirty = false; fillLog();
    lit = { t: PL && PL.scene ? PL.scene.S.t : 0, keys: d.ks };
    const when = dt === today() ? "today" : WDL[d12(dt).getDay()];
    tell(how ? how(rec) : `Saved for ${when}: ${d.text}.`, () => { A.put(dt, was); tell(`Put back ${when} as it was.`, null, here); }, here);
    return true;
  }
  function saveLog() {
    const dt = theDay(), was = data().days[dt] || {}, rec = { ...was };
    for (const [k, n] of [...MAIN3, ...MORE]) { const raw = form[k].value.trim(), v = +raw; if (raw === "") delete rec[k]; else if (!Number.isFinite(v) || v < 0 || (k === "mood" && v > 5)) { form[k].focus(); return tell(`${n} needs a number${k === "mood" ? " from 1 to 5" : ""}.`); } else rec[k] = v; }
    const w = form.what.value.trim(); if (w) rec.what = w; else delete rec.what;
    if (!commit(dt, rec, null, dt !== today())) return;
    if (document.activeElement && LOG.contains(document.activeElement)) document.activeElement.blur();
    /* the result in the room: back up to the arches, the gold card says what was saved and carries Undo */
    if (dt === today()) scrollTo({ top: 0, behavior: STILL ? "auto" : "smooth" });
  }
  function addWater(n, dt = theDay(), here = true) { const r = { ...(data().days[dt] || {}) }; r.water = (+r.water || 0) + n; commit(dt, r, () => `+${n} cups water: ${r.water} ${dt === today() ? "today" : "that day"}.`, here); }
  function sameAsYesterday(dt = theDay(), here = true) {
    const D = data(), prev = Object.keys(D.days).filter((k) => k < dt).sort().pop();
    if (!prev) return tell("No earlier day to copy.", null, here);
    const r = { ...(D.days[dt] || {}) }; for (const k of Object.keys(NAME)) if (D.days[prev][k] != null) r[k] = D.days[prev][k];
    commit(dt, r, () => `Same as ${longDay(prev)}: ${describe(D.days[dt], r).text}.`, here);
  }
  /* the gold button lands on the tablet itself, its title just under the bar, the gold card above out of sight (round 2: it used to stop
     half way, a second "Log today" card above the tablet and the page title cut under the bar) */
  function land() {
    const bar = [...document.querySelectorAll("header, .pk-bar, .bar, [class*=topbar]")].filter((e) => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return (cs.position === "fixed" || cs.position === "sticky") && r.top <= 1 && r.height < 140; }).reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), 0);
    const y = Math.max(0, Math.round(LOG.getBoundingClientRect().top + scrollY - Math.max(56, bar) - 10));
    scrollTo({ top: y, behavior: "auto" });
    setTimeout(() => { const r = LOG.getBoundingClientRect(); if (r.top < bar || r.top > bar + 40) scrollTo({ top: Math.max(0, Math.round(r.top + scrollY - Math.max(56, bar) - 10)), behavior: "auto" }); }, 450);   // a picture above may still be settling
  }
  function openLog(dt, focus) {
    if (!LOG) return reveal("#a-form", `#a-form input[name=${focus || "sleep"}]`);
    logDay = dt && dt !== today() ? dt : null; fillLog();
    land();
    const f = form[focus] || form.sleep; if (MORE.some(([k]) => k === focus)) more$.open = true;
    setTimeout(() => f.focus({ preventScroll: true }), 420);
  }
  fillLog();
  addEventListener("pk:store", () => { if (!dirty) fillLog(); paintSaid(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !dirty) fillLog(); });

  /* the rings (stage.js) live with the tools now */
  const box = PK.h("section.glass.span-12.a-rings", { id: "a-rings", "aria-label": "Today's rings" }, PK.h("h2", null, "Today's rings"), PK.h("p.stat-s", null, "Steps, sleep, training, water and protein as rings that fill toward your targets, and the last thirty days around them."), PK.h("div.a-rings-frame"));
  const grid = document.querySelector("#p-today"); if (grid) grid.insertBefore(box, grid.children[0] || null);
  window.APOLLO_RINGS_MOUNT = (o) => PK.inset(box.querySelector(".a-rings-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The temple's tools", note: "Your daily log, trends, foods and labs, history and targets" } });
  window.__apolloRoom = { sel: () => sel, log: () => ({ day: theDay(), said: said && said.text, open: !!LOG }), openLog, choose: (k) => { sel = k; if (PL) PL.refresh(); }, at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), arches: ARCHES, bell: BELL, mat: MAT, pool: POOL };
})();
