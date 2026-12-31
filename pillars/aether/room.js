/* Aether's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the weather station on its ridge above the pass road, the
   sun going down on one side and the moon up on the other. The station works: the cups spin at the last wind reading, the panel
   glows by how the solar budget balances, the moon shows tonight's phase, and the sky darkens and lightens with the real twilight
   at home (the offline sun module, sun.js). The pass road is lit in three stretches, one per corridor he watches, in the colour of
   what was last logged there (teal clear, amber advisory or watch, red closed, a dim dashed line where nothing is logged). Tap a
   stretch to log it, the panel for the solar budget, the cups for the field reading. Reads window.AETHER; changes go through the
   page's own forms and buttons. */
(function () {
  "use strict";
  const PK = window.PK, A = window.AETHER; if (!PK || !PK.place || !A || !A.data) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const HOME = { lat: 34.8228, lon: -118.9445, tz: "America/Los_Angeles" };

  /* ---------- the station, the sky and the road (painting px, traced 22 Dec 2026 on world_aether.webp) ---------- */
  const CUPS = uv(704, 476), PANEL = [uv(676, 700), uv(734, 700), uv(720, 776), uv(620, 770)], SHIELD = uv(768, 630);
  const SUN = uv(176, 696), MOON = uv(910, 566), MOON_R = 34 / W;
  const ROAD = [[322, 1036], [380, 1012], [440, 1016], [500, 1040], [580, 1072], [680, 1098], [800, 1118], [930, 1138], [1080, 1160]].map(([x, y]) => uv(x, y));
  const STRETCH = [{ id: "tejon", from: 0, to: 3 }, { id: "frazier", from: 3, to: 6 }, { id: "pmc", from: 6, to: 8 }];
  const TONE = { clear: [110, 240, 220], chains: [255, 175, 80], advisory: [255, 190, 90], watch: [255, 160, 70], closed: [255, 95, 80] };
  const SAY = { clear: "open", chains: "chains", advisory: "advisory", watch: "watch", closed: "closed" };
  const say = (a) => SAY[a.status] || a.status;
  const HEIGHT = { tejon: "4,144 ft at the summit", frazier: "Home down to the valley", pmc: "5,550 ft at Pine Mountain Club" };   // from the corridor names
  const TILE = { tejon: "4,144 ft", frazier: "to the valley", pmc: "5,550 ft" };
  const NAME = { tejon: "Grapevine", frazier: "Home road", pmc: "Mil Potrero" };   // the short names on the road and the log
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const short = (c) => String(c.corridor || "").split(/ [·(]/)[0].replace(/^mountain road \/ valley$/i, "The home road");
  function show(tab, sel) {
    const b = document.querySelector(`#app .tab[data-tab="${tab}"]`); if (b) b.click();
    requestAnimationFrame(() => { const el = sel ? document.querySelector(sel) : document.getElementById("ae-pane-" + tab); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); });
  }
  /* the pass log stands right under the gold card (app.js moves it there): the button and the road scroll to it, no tab and no
     outline, with the pass already picked */
  function logCorridor(id) {
    const box = document.getElementById("ae-log");
    if (A.pickPass) A.pickPass(id, false);
    else { const f = document.getElementById("ae-alert-form"); if (f && f.id) f.id.value = id; }
    if (!box) return;
    if (!document.querySelector("[data-ae-log] #ae-log")) return show("pass", "#ae-log");
    const bar = document.querySelector(".shell > .bar, header.bar"), top = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 56;
    window.scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + scrollY - top - 8), behavior: "auto" });
    box.classList.remove("ae-glow"); void box.offsetWidth; box.classList.add("ae-glow");
  }

  /* stars over the sky above the ridge (fixed, so they stay put night to night); none on the moon or the station's mast */
  const STARS = (() => { let z = 7; const r = () => ((z = (z * 16807) % 2147483647) / 2147483647); const out = []; while (out.length < 140) { const x = r() * W, y = r() * 560; if (Math.hypot(x - 910, y - 566) < 70 || (x > 600 && x < 830 && y > 360)) continue; out.push([x / W, y / HT, 0.35 + r() * 0.65, 0.6 + r() * 2]); } return out; })();
  /* ---------- the real sky: twilight from the offline sun module, the moon's phase from the date ---------- */
  const mins = (s) => (s ? +s.slice(0, 2) * 60 + +s.slice(3, 5) : null);
  function sky() {
    const p = (PK.devicePlace && PK.devicePlace()) || HOME, tz = p.tz || Intl.DateTimeFormat().resolvedOptions().timeZone || HOME.tz, now = new Date();
    let date, m, off;
    try {
      const q = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(now).map((x) => [x.type, x.value]));
      date = `${q.year}-${q.month}-${q.day}`; m = +q.hour * 60 + +q.minute; off = Math.round((Date.UTC(+q.year, +q.month - 1, +q.day, +q.hour, +q.minute) - now.getTime()) / 36e5 * 4) / 4;
    } catch (_) { date = now.toISOString().slice(0, 10); m = now.getHours() * 60 + now.getMinutes(); off = -now.getTimezoneOffset() / 60; }
    const t = window.AETHER_SUN ? window.AETHER_SUN.times(date, p.lat, p.lon, off) : null;
    let dark = 0;
    if (t) { const rise = mins(t.sunrise), set = mins(t.sunset), dawn = mins(t.civilDawn), dusk = mins(t.civilDusk), nd = mins(t.nauticalDusk) ?? dusk + 30, na = mins(t.nauticalDawn) ?? dawn - 30;
      if (m >= rise && m <= set) dark = 0; else if (m > set && m <= dusk) dark = 0.35 * (m - set) / Math.max(1, dusk - set); else if (m > dusk && m <= nd) dark = 0.35 + 0.3 * (m - dusk) / Math.max(1, nd - dusk);
      else if (m < rise && m >= dawn) dark = 0.35 * (rise - m) / Math.max(1, rise - dawn); else if (m < dawn && m >= na) dark = 0.35 + 0.3 * (dawn - m) / Math.max(1, dawn - na); else dark = 0.65; }
    /* moon age in days since the new moon of 6 Jan 2000 18:14 UTC, mean synodic month */
    const age = (((now.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588 + 29.530588) % 29.530588;
    return { t, m, dark, age };
  }
  const clock = (s) => { if (!s) return ""; let H = +s.slice(0, 2); const ap = H >= 12 ? "pm" : "am"; H = H % 12 || 12; return `${H}:${s.slice(3, 5)} ${ap}`; };
  const phaseName = (a) => a < 1.85 ? "New moon" : a < 5.54 ? "Waxing crescent" : a < 9.23 ? "First quarter" : a < 12.92 ? "Waxing gibbous" : a < 16.61 ? "Full moon" : a < 20.3 ? "Waning gibbous" : a < 23.99 ? "Last quarter" : a < 27.68 ? "Waning crescent" : "New moon";

  let PL = null, spin = 0, flash = -9, flashId = null, flashWant = null;
  /* ridge atmospheric motes: subtle sunlit-gold and cool-mist particles drifting above the pass; skipped under reduced motion */
  const AIR_MOTES = Array.from({ length: 20 }, (_, i) => ({
    u: 0.08 + ((i * 31) % 84) / 100,
    v: 0.12 + ((i * 47) % 44) / 100,
    sp: 0.008 + (i % 4) * 0.003,
    ph: i * 1.43,
    r: 1.0 + (i % 3) * 0.45,
    warm: i % 2 === 0,
  }));
  /* the page's own words sit over the bottom of the painting on a phone; a label never goes under them (checked twice a second) */
  /* and nothing tappable is drawn below the headline's top: the page's own sections lie over the painting there and take the tap */
  let covers = [], coverAt = -9, floor = 1e9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
      floor = Math.min(1e9, ...[...document.querySelectorAll(".hero h1, [data-place-now]")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height).map((r) => r.top)); }
    return y + ht > floor - 4 || covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  const scene = {
    label: "The weather station above the pass road. The cups spin at the last wind reading, the panel glows by the solar budget, the sky follows the real twilight and the moon its phase. The road is lit in three stretches, one per corridor, in the colour of what was last logged. Tap a stretch to log it, the panel for the solar budget.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) return;
      if (h.road) { flash = S.t; flashId = h.road; return logCorridor(h.road); }
      if (h.what === "panel") return show("solar", "#ae-cfg");
      if (h.what === "cups") return show("pass", "#ae-fetch");
      if (h.what === "sun") return show("solar", ".ae-light");
      if (h.what === "moon") return show("solar", ".ae-light");
    },
    draw(g, S) {
      const D = A.data(), B = D.budget, sk = sky(), t = S.t;
      if (flashWant) { flash = t; flashId = flashWant; flashWant = null; }
      /* the sky follows the real twilight at home */
      if (sk.dark > 0) {
        /* night deepens the painting toward blue without washing it grey, and the stars come out over the ridge */
        g.save(); g.globalCompositeOperation = "multiply"; g.globalAlpha = Math.min(0.85, sk.dark * 1.1) * S.fade; const gr = g.createLinearGradient(0, 0, 0, S.h); gr.addColorStop(0, "#3a4890"); gr.addColorStop(0.65, "#4c5896"); gr.addColorStop(1, "#30395e"); g.fillStyle = gr; g.fillRect(0, 0, S.w, S.h); g.restore();
        if (sk.dark > 0.3) { const k = (sk.dark - 0.3) / 0.35; g.save(); g.globalCompositeOperation = "lighter";
          STARS.forEach(([u, v, b, f], i) => { const p = scr(S, [u, v]); if (p[1] < 0 || p[1] > S.h || covered(S, p[0] - 2, p[1] - 2, 4, 4)) return; const tw = S.still ? 1 : 0.6 + 0.4 * Math.sin(t * f + i); g.fillStyle = `rgba(225,232,255,${Math.min(1, k) * b * tw * S.fade})`; g.fillRect(p[0], p[1], b > 0.8 ? 2 : 1.3, b > 0.8 ? 2 : 1.3); });
          g.restore(); }
      }
      /* the sun breathes while it is up */
      if (sk.dark < 0.3) { const p = scr(S, SUN), r = S.per(0.12) * (S.still ? 1 : 1 + 0.05 * Math.sin(t * 0.8)); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, `rgba(255,220,150,${0.35 * (1 - sk.dark / 0.3) * S.fade})`); gr.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); g.restore(); }
      /* tonight's moon: the dark part laid over the painted full disc */
      { const c = scr(S, MOON), r = S.per(MOON_R), f = sk.age / 29.530588, lit = (1 - Math.cos(f * 2 * Math.PI)) / 2, waxing = f < 0.5;
        g.save(); g.beginPath(); g.arc(c[0], c[1], r * 1.04, 0, Math.PI * 2); g.clip(); g.globalAlpha = 0.82 * S.fade; g.fillStyle = "#1a2032";
        const k = Math.abs(1 - 2 * lit) * r; g.beginPath();
        if (waxing) { g.arc(c[0], c[1], r * 1.05, Math.PI / 2, Math.PI * 1.5, false); g.ellipse(c[0], c[1], k, r * 1.05, 0, Math.PI * 1.5, Math.PI / 2, lit > 0.5); }
        else { g.arc(c[0], c[1], r * 1.05, Math.PI * 1.5, Math.PI / 2, false); g.ellipse(c[0], c[1], k, r * 1.05, 0, Math.PI / 2, Math.PI * 1.5, lit > 0.5); }
        g.fill(); g.restore();
        if (sk.dark > 0.2) { g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], r, c[0], c[1], r * 4); gr.addColorStop(0, `rgba(200,215,255,${0.25 * lit * S.fade})`); gr.addColorStop(1, "rgba(200,215,255,0)"); g.fillStyle = gr; g.fillRect(c[0] - r * 4, c[1] - r * 4, r * 8, r * 8); g.restore(); } }
      /* the cups spin at the last wind reading (still when there is none) */
      const wind = D.wx && D.wx.windMph != null ? +D.wx.windMph : null;
      if (wind != null && !S.still) spin += S.dt * Math.min(18, 0.6 + wind * 0.35);
      { const c = scr(S, CUPS), R = S.per(0.03); g.save(); g.globalAlpha = 0.9 * S.fade; g.strokeStyle = "rgba(160,255,230,.75)"; g.lineWidth = Math.max(1.5, R * 0.08);
        for (let k = 0; k < 3; k++) { const a = spin + (k * Math.PI * 2) / 3, x = c[0] + Math.cos(a) * R, y = c[1] + Math.sin(a) * R * 0.32; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(x, y); g.stroke(); g.fillStyle = "rgba(160,255,230,.85)"; g.beginPath(); g.arc(x, y, R * 0.16, 0, Math.PI * 2); g.fill(); }
        g.restore(); }
      /* subtle sunlit-mist motes drifting across the ridge sky (never fakes wind speed on the cups) */
      if (!S.still) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (const m of AIR_MOTES) {
          const ux = (m.u + t * m.sp) % 0.92 + 0.04;
          const mx = ux * S.w;
          const my = (m.v + Math.sin(t * 0.6 + m.ph) * 0.015) * S.h;
          const al = (0.14 + 0.16 * Math.sin(t * 1.5 + m.ph)) * S.fade;
          g.fillStyle = m.warm ? `rgba(255,224,164,${Math.max(0, al)})` : `rgba(170,235,230,${Math.max(0, al)})`;
          g.beginPath(); g.arc(mx, my, m.r, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
      /* the panel glows by the budget: teal for a surplus, amber for a deficit */
      { const q = PANEL.map((p) => scr(S, p)), pos = B.netWh >= 0, k = S.still ? 0.8 : 0.65 + 0.35 * Math.sin(t * 1.6); g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.35 * k * S.fade; g.fillStyle = pos ? "#38d9a9" : "#ffb347"; g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fill(); g.restore(); }
      /* the road, one stretch per corridor */
      const pts = ROAD.map((p) => scr(S, p)), placed = []; chips = [];
      STRETCH.forEach((st) => {
        const a = D.alerts.find((x) => x.id === st.id), on = a && A.logged(a), c = on ? TONE[a.status] || TONE.clear : [190, 200, 215], seg = pts.slice(st.from, st.to + 1), hot = flashId === st.id ? Math.exp(-(t - flash) * 1.5) : 0;
        g.save(); g.lineCap = "round"; g.lineJoin = "round";
        if (!on) { g.setLineDash([6, 8]); g.strokeStyle = `rgba(${c.join(",")},${(0.45 + hot * 0.5) * S.fade})`; g.lineWidth = 2.5; }
        else { g.globalCompositeOperation = "lighter"; g.shadowColor = `rgb(${c.join(",")})`; g.shadowBlur = 14; const pulse = S.still ? 1 : 0.75 + 0.25 * Math.sin(t * (a.status === "closed" ? 4 : 1.5)); g.strokeStyle = `rgba(${c.join(",")},${(0.6 * pulse + hot * 0.4) * S.fade})`; g.lineWidth = 4; }
        g.beginPath(); seg.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore();
        /* its name beside the stretch: under the road if there is room, else above it, never over another name, the headline or the card */
        const label = NAME[st.id] + (on ? ` · ${say(a)}` : "");
        g.save(); g.globalAlpha = S.fade; g.font = `500 13px ${SANS}`; const w = g.measureText(label).width + (on ? 30 : 20);
        const tries = []; [Math.floor(seg.length / 2), 0, seg.length - 1].forEach((k) => { const p = seg[k]; if (p) tries.push([p, 14], [p, -40], [p, -74], [p, -108]); });
        let at = null;
        for (const [p, dy] of tries) {
          const x = clamp(p[0] - w / 2, 8, S.w - w - 8), y = p[1] + dy;
          if (p[0] < -20 || p[0] > S.w + 20 || y < 62 || y + 26 > S.h - 96 || covered(S, x, y, w, 26)) continue;
          if (placed.some((r) => x < r.x + r.w + 4 && x + w > r.x - 4 && y < r.y + 26 + 4 && y + 26 > r.y - 4)) continue;
          at = { x, y, p, dy }; break;
        }
        if (!at) { g.restore(); return; }   /* no clear spot: the road still taps, and the log under the card names all three */
        placed.push({ x: at.x, y: at.y, w });
        if (at.dy < -40) { const lx = clamp(at.p[0], at.x + 12, at.x + w - 12); g.strokeStyle = "rgba(232,238,250,.55)"; g.lineWidth = 1.2; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(lx, at.y + 26); g.lineTo(at.p[0], at.p[1] - 4); g.stroke(); g.setLineDash([]); }   /* a name lifted clear of the others points down to its stretch */
        g.fillStyle = "rgba(6,12,22,.86)"; g.strokeStyle = on ? `rgba(${c.join(",")},.55)` : "rgba(232,238,250,.32)"; g.lineWidth = 1; g.beginPath(); g.roundRect(at.x + 0.5, at.y + 0.5, w - 1, 25, 13); g.fill(); g.stroke();
        if (on) { g.fillStyle = `rgb(${c.join(",")})`; g.beginPath(); g.arc(at.x + 13, at.y + 13, 4, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = on ? `rgb(${c.join(",")})` : "#e8eefa"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(label, at.x + (on ? 22 : 10), at.y + 13.5); g.restore();
        chips.push({ id: st.id, x: at.x, y: at.y - 9, w, h: 44 });
      });
    },
  };
  let chips = [];
  function hit(x, y, S) {
    const inChip = chips.filter((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h).sort((a, b) => Math.abs(a.y + a.h / 2 - y) - Math.abs(b.y + b.h / 2 - y));
    if (inChip.length) return { road: inChip[0].id };
    const pts = ROAD.map((p) => scr(S, p)), tol = Math.max(22, S.per(0.03));
    for (const st of STRETCH) for (let i = st.from; i < st.to; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); if (Math.hypot(a[0] + dx * u - x, a[1] + dy * u - y) < tol) return { road: st.id }; }
    if (inside(x, y, PANEL.map((p) => scr(S, p)))) return { what: "panel" };
    const near = (p, r) => { const q = scr(S, p); return Math.hypot(q[0] - x, q[1] - y) < Math.max(26, S.per(r)); };
    if (near(CUPS, 0.05) || near(SHIELD, 0.04)) return { what: "cups" };
    if (near(SUN, 0.07)) return { what: "sun" };
    if (near(MOON, 0.05)) return { what: "moon" };
    return null;
  }

  /* ---------- the next thing ---------- */
  /* The passes first: logging them before a drive is the job. A log from an earlier day is not today's road, so the card asks again
     each day; once you log one it says what you logged, offers the next pass and keeps Undo in reach for a few minutes. */
  function now() {
    const D = A.data(), B = D.budget, sk = sky(), al = D.alerts, today = (a) => A.today && A.today(a);
    const sun = sk.t ? (sk.m < mins(sk.t.sunrise) ? `Sunrise ${clock(sk.t.sunrise)}` : sk.m < mins(sk.t.sunset) ? `Sunset ${clock(sk.t.sunset)}` : `Last light ${clock(sk.t.civilDusk)} · ${phaseName(sk.age).toLowerCase()}`) : "";
    const rank = (a) => ["closed", "chains", "watch", "advisory"].indexOf(a.status), warn = al.filter((a) => today(a) && rank(a) >= 0).sort((a, b) => rank(a) - rank(b));
    const list = (xs) => { const n = xs.map((a) => (NAME[a.id] === "Home road" ? "the home road" : NAME[a.id] === "Grapevine" ? "the Grapevine" : NAME[a.id] || short(a))); return n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n[n.length - 1] : n[0] || ""; };
    const left = al.filter((a) => !today(a)), when = (a) => (A.seen ? A.seen(a) : a.updated || "");
    const last = A.last && Date.now() - A.last.t < 10 * 60 * 1000 ? A.last : null, lp = last && al.find((a) => a.id === last.id);
    if (lp && A.logged(lp)) {
      const nx = left[0];
      return { kicker: `Logged ${when(lp)}${sun ? " · " + sun : ""}`, title: `${short(lp)}: ${say(lp) === "chains" ? "chains required" : say(lp)}`,
        sub: nx ? `Still to check today: ${list(left)}. The log is just below.` : warn.length ? `All three are logged today. ${short(warn[0])} is ${say(warn[0])}.` : "All three are logged today and open.",
        progress: (al.length - left.length) / al.length, action: nx ? `Log ${NAME[nx.id]}` : "Log again", go: () => logCorridor(nx ? nx.id : lp.id), also: { label: "Undo", go: () => last.undo() } };
    }
    if (warn.length) { const a = warn[0]; return { kicker: `${short(a)} · ${say(a)} · ${when(a)}${sun ? " · " + sun : ""}`, title: a.note || `${short(a)}: ${say(a) === "chains" ? "chains required" : say(a)}`, sub: [a.windMph != null ? `Wind ${a.windMph} mph` : null, warn.length > 1 ? `${warn.length - 1} more not clear` : null, left.length ? `still to check today: ${list(left)}` : null].filter(Boolean).join(" · "), action: left[0] ? `Log ${NAME[left[0].id]}` : "Log again", go: () => logCorridor(left[0] ? left[0].id : a.id), also: { label: "Weather", go: () => show("pass", "#ae-fetch") } }; }
    if (left.length) {
      const ever = al.filter((a) => A.logged(a)).sort((a, b) => String(b.seenAt || b.updated).localeCompare(String(a.seenAt || a.updated)))[0];
      return { kicker: `The passes${sun ? " · " + sun : ""}`, title: "Log the passes before you drive",
        sub: left.length === al.length ? (ever ? `Last time: ${NAME[ever.id]}, ${say(ever)}, ${when(ever)}. ` : "") + `Check ${list(al)}: tap one on the road, or log it just below.` : `Still to check today: ${list(left)}.`,
        progress: (al.length - left.length) / al.length, action: `Log ${NAME[left[0].id]}`, go: () => logCorridor(left[0].id), also: { label: "Weather", go: () => show("pass", "#ae-fetch") } };
    }
    const pos = B.netWh >= 0;
    return { kicker: `All three passes open today${sun ? " · " + sun : ""}`, title: pos ? `${B.netWh} Wh a day to spare on ${B.season.peakSunH} h of sun` : `${-B.netWh} Wh a day short on ${B.season.peakSunH} h of sun`, sub: `The battery runs what you have on for ${B.autonomyDays >= 99 ? "as long as you like" : B.autonomyH + " h"} with no sun at all.`, progress: clamp(B.yieldWh / Math.max(1, B.loadWh), 0, 1), action: "Change what you run", go: () => show("solar", "#ae-loads"), also: { label: "Log a pass", go: () => logCorridor(al[0].id) } };
  }

  /* ---------- the shelves ---------- */
  function corCard(g, w, ht, a) {
    const on = A.logged(a), c = on ? TONE[a.status] || TONE.clear : [150, 160, 175], bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#1a2233"); bg.addColorStop(1, "#06080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = `rgb(${c.join(",")})`; g.lineWidth = w / 22; g.lineCap = "round"; if (!on) g.setLineDash([w / 18, w / 14]); g.beginPath(); g.moveTo(w * 0.08, ht * 0.75); g.bezierCurveTo(w * 0.35, ht * 0.5, w * 0.6, ht * 0.85, w * 0.92, ht * 0.55); g.stroke(); g.setLineDash([]);
    g.fillStyle = `rgb(${c.join(",")})`; g.font = `600 ${Math.round(w / 7)}px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; if (on) g.fillText(say(a), w / 2, ht * 0.36);
    else { g.fillStyle = "rgba(251,241,221,.72)"; g.font = `400 ${Math.round(w / 8)}px ${SERIF}`; g.fillText(TILE[a.id] || "", w / 2, ht * 0.36); }   /* the pass's height until it is logged */
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1d2a3a"); bg.addColorStop(1, "#06080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#9fe6d2"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["ice", "Black ice", "Air, dew point and height", "pass", "#ae-ice-inputs", "M0 -30v60 M-26 -15l52 30 M-26 15l52 -30"],
    ["solar", "Your power", "Panels, battery and the day", "solar", "#ae-summary", "M-30 10l10 -30h40l10 30z M-20 -5h40 M0 -20v30 M0 10v16"],
    ["loads", "What you run", "Each thing and its hours", "solar", "#ae-loads", "M-10 -30l-10 30h14l-6 30l24 -38h-14l8 -22z"],
    ["light", "Light today", "Dawn, sunset, twilight", "solar", ".ae-light", "M0 0m-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0 M0 -30v-6 M0 30v6 M-30 0h-6 M30 0h6"],
    ["psps", "Outages", "When the power went out", "psps", "#ae-outage-form", "M-24 -30h48v60h-48z M-8 -14l-6 14h12l-6 14"],
    ["pass", "Weather now", "A reading for home", "pass", "#ae-fetch", "M-36 26c18 -10 18 -40 36 -40s18 30 36 20"],
  ];
  function shelves() {
    const D = A.data();
    return [
      { id: "passes", title: "The passes", note: "Tap one to log what you see", shape: "square", items: D.alerts.map((a) => ({ id: a.id, title: short(a), sub: A.logged(a) ? [A.seen ? A.seen(a) : a.updated, a.windMph != null ? a.windMph + " mph" : null].filter(Boolean).join(" · ") : HEIGHT[a.id] || "", art: { sig: "c" + a.id + a.status + a.updated, draw: (g, w, ht) => corCard(g, w, ht, a) }, open: () => logCorridor(a.id) })) },
      { id: "tools", title: "Power, light and the road", shape: "square", items: TOOLS.map(([id, t, s, tab, q, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => show(tab, q) })) },
    ];
  }

  /* the old picture (stage.js: the solar arc and the battery ring) lives with the solar tools now */
  const box = PK.h("section.glass.span-12.ae-stagebox", { id: "ae-stagebox", "aria-label": "Solar and battery at a glance" }, PK.h("h2", null, "Solar and battery at a glance"), PK.h("p.sub", null, "Tap it to try the next season."), PK.h("div.ae-stage-frame"));
  box.classList.remove("glass");
  const pane = document.getElementById("ae-fold-curve") || document.getElementById("ae-pane-solar"); if (pane) pane.append(box);
  window.AETHER_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".ae-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "Your log", note: "The passes, your power and the outages" } });
  addEventListener("pk:store", (e) => { const d = e.detail || {}; if (d.pillar === "aether" && d.k === "alerts" && d.id) flashWant = d.id; if (PL) PL.refresh(); });

  /* The older panels other scripts add (light, stations, normals, shut-offs) each go where they belong, under a plain fold, so no tab is
     longer than a few screens; the painting's weather note goes after your tools. They run on DOMContentLoaded, so this runs after. */
  function fold(where, id, title, sub, nodes, before) {
    if (!where || !nodes.length) return null;
    let d = document.getElementById(id);
    if (!d) { d = PK.h("details.place-more.span-12.ae-fold", { id }, PK.h("summary", null, PK.h("b", null, title), PK.h("span", null, sub))); if (before) where.insertBefore(d, before); else where.append(d); }
    nodes.forEach((n) => { n.classList.remove("span-12"); d.append(n); });
    return d;
  }
  function tidy() {
    const pass = document.getElementById("ae-pane-pass"), solar = document.getElementById("ae-pane-solar"), psps = document.getElementById("ae-pane-psps"), main = document.getElementById("app");
    const light = solar && solar.querySelector(":scope > .ae-light");
    if (light) { light.classList.remove("glass", "lit"); light.classList.add("ae-room"); const curve = document.getElementById("ae-fold-curve"); solar.insertBefore(light, curve); }
    const normals = solar && solar.querySelector(":scope > .ae-normals");
    if (normals) fold(solar, "ae-fold-year", "The mountain's year", "Thirty-year averages: highs, lows, rain, snow and frost nights", [normals]);
    if (pass) { const st = [...pass.querySelectorAll(":scope > .glass")]; if (st.length) fold(pass, "ae-fold-stations", "Weather stations near you", "The 12 nearest, closest first, each with its live page", st); }
    if (psps) { const ps = [...psps.querySelectorAll(":scope > .glass")]; if (ps.length) fold(psps, "ae-fold-shutoffs", "Shut-offs that reached the mountain", "Every SCE safety shut-off on our circuits since 2019", ps); }
    const world = document.getElementById("ae-world-status"); if (world && main) main.after(world);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tidy); else tidy();
  window.__aetherRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), road: ROAD, stretch: STRETCH, sky, chips: () => chips.map((c) => ({ ...c })) };
})();
