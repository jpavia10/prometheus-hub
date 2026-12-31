/* Bastion's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the gear room at night: packs on the wall, a window onto a
   storm over the ridge, a lantern and a radio on the bench, fuel and water cans under it. The go-bag on the wall glows by its weight
   (under the 25 lb target, over it, over the 30 lb maximum); the lantern burns as bright as the 72-hour bag checklist is checked; the
   cans light amber for supplies expiring within 90 days and red for any already past; lightning crosses the window when the weather
   service has an alert out or storm words in the forecast. Tap the packs for the inventory, the lantern for the checklists, the cans
   for what expires, the window for the storm watch, the radio for the alert types. Reads window.BASTION_APP and window.BASTION; every
   change goes through the page's own forms and buttons.
   The second room (22 Dec 2026): under the gold button, a tag on the bench (app.js, #b-form) takes what an item is, how many and its
   date, with where it lives, its kind and its weight under More. Packing it makes the bag on the wall brighten and the gold card say
   what changed, with Undo. A thing past its date is replaced from the gold card: in one tap when you replaced it before (it lasts as long
   as the last one did), otherwise by giving the new date. */
(function () {
  "use strict";
  const PK = window.PK, A = window.BASTION_APP, B = window.BASTION, SC = window.BASTION_SCENARIOS; if (!PK || !PK.place || !A || !B) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const box = (x0, y0, x1, y1) => [uv(x0, y0), uv(x1, y0), uv(x1, y1), uv(x0, y1)];

  /* ---------- the room (painting px, traced 22 Dec 2026 on world_bastion.webp) ---------- */
  const WINDOW = box(420, 380, 1030, 870), PACKS = box(0, 470, 375, 1180), BAG = uv(150, 640);
  const LANTERN = uv(734, 925), RADIO = box(855, 800, 910, 965);
  const CANS = [uv(955, 880), uv(1030, 890), uv(820, 1240), uv(990, 1250), uv(670, 1250), uv(610, 1180)];
  const CAN_AREA = box(580, 790, 1080, 1390);
  const STORM_RAIN = Array.from({ length: 24 }, (_, i) => ({
    u: (i * 0.137 + 0.04) % 1,
    v: (i * 0.219 + 0.09) % 1,
    len: 14 + (i % 4) * 5,
    sp: 0.42 + (i % 5) * 0.09,
    a: 0.11 + (i % 3) * 0.045,
  }));
  const LANTERN_MOTES = Array.from({ length: 18 }, (_, i) => ({
    dx: ((i * 0.231 + 0.07) % 1 - 0.5) * 0.28,
    dy: ((i * 0.317 + 0.13) % 1) * 0.26,
    r: 0.9 + (i % 3) * 0.45,
    sp: 0.014 + (i % 4) * 0.004,
    ph: i * 1.37,
  }));
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const reveal = (sel) => requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); });
  const add = (ds, n) => { const d = new Date(ds + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  function pill(g, S, x, y, txt, col) { g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(txt).width + 18, X = clamp(x - w / 2, 6, S.w - w - 6); if (!covered(S, X, y, w, 26)) { g.fillStyle = "rgba(12,14,20,.82)"; g.beginPath(); g.roundRect(X, y, w, 26, 13); g.fill(); g.strokeStyle = "rgba(244,212,148,.34)"; g.lineWidth = 1; g.stroke(); g.fillStyle = col || "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, X + 9, y + 13.5); } g.restore(); }

  function wx() { try { const w = JSON.parse(localStorage.getItem("prometheus.shared.wx") || "null"); return w && Date.now() - Date.parse(w.fetchedAt) < 6 * 3600e3 ? w : null; } catch (_) { return null; } }
  function read() {
    const t = PK.day(), items = A.items(), w = B.totalWeight(items), bag = w.byLoc.bag || 0, checks = A.checks();
    const expired = items.filter((i) => i.expiry && i.expiry < t).sort((a, b) => a.expiry.localeCompare(b.expiry));
    const soon = items.filter((i) => i.expiry && i.expiry >= t && i.expiry <= add(t, 90)).sort((a, b) => a.expiry.localeCompare(b.expiry));
    const bagList = (SC && SC["72-hour bag"]) || [], bagDone = bagList.filter((e) => (checks["72-hour bag"] || {})[e]).length;
    const inBag = items.filter((i) => (i.location || "bag") === "bag").length;
    return { t, items, bag, inBag, expired, soon, bagList, bagDone, weather: wx(), season: A.season() };
  }
  let PL = null, flash = -9, packed = -9, Snow = 0;
  /* the tag on the bench: bring it into view with its first box ready */
  function tag() { const f = document.getElementById("b-form"); if (!f) return reveal("#b-list"); const n = f.querySelector("input[name=name]"); const r = f.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 90) f.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); try { n.focus({ preventScroll: true }); } catch (_) {} }
  const scene = {
    label: "The gear room at night. The go-bag on the wall glows by its weight; the lantern burns as bright as the 72-hour checklist is checked; the cans light amber for supplies expiring within 90 days and red for any already past; lightning crosses the window when the weather service has an alert out. Tap the packs for the inventory, the lantern for the checklists, the cans for what expires, the window for the storm watch, the radio for the alert types.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) return; flash = S.t;
      if (h === "packs") return reveal("#b-list");
      if (h === "lantern") return reveal("#b-scen");
      if (h === "cans") { const X = read(), it = X.expired[0] || X.soon[0]; if (it) return A.replace(it.id); return tag(); }
      if (h === "window") return reveal("#b-wx");
      if (h === "radio") return reveal("#b-alerts");
    },
    draw(g, S) {
      const X = read(), t = S.t, k = S.per(1 / W); Snow = t;
      /* the storm in the window: lightning when an alert is out or storm words are forecast */
      /* slanted ridge rain streaks clipped inside the storm window (skipped under reduced motion) */
      if (!S.still) {
        const wq = WINDOW.map((p) => scr(S, p));
        const wx0 = Math.min(wq[0][0], wq[3][0]), wx1 = Math.max(wq[1][0], wq[2][0]);
        const wy0 = Math.min(wq[0][1], wq[1][1]), wy1 = Math.max(wq[2][1], wq[3][1]);
        const ww = wx1 - wx0, wh = wy1 - wy0;
        if (ww > 20 && wh > 20) {
          g.save();
          g.beginPath(); wq.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip();
          g.lineCap = "round"; g.lineWidth = 1;
          for (const d of STORM_RAIN) {
            const ry = wy0 + (((d.v + t * d.sp) % 1) * (wh + d.len)) - d.len;
            const rx = wx0 + (((d.u - t * d.sp * 0.18) % 1 + 1) % 1) * ww;
            g.strokeStyle = `rgba(186,210,242,${(d.a * S.fade).toFixed(3)})`;
            g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - d.len * 0.24, ry + d.len); g.stroke();
          }
          g.restore();
        }
      }
      const storm = X.weather && ((X.weather.alerts || []).length || (X.weather.windMph || 0) >= 30);
      if (storm && !S.still) { const ph = (t * 0.37) % 1; if (ph < 0.06) { const q = WINDOW.map((p) => scr(S, p)), a = (0.06 - ph) / 0.06; g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.35 * a * S.fade; g.fillStyle = "#cfd8ff"; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); g.restore(); } }
      if (X.weather && (X.weather.alerts || []).length) { const q = scr(S, uv(725, 400)); pill(g, S, q[0], q[1] - 34, X.weather.alerts[0], "#c9d4ff"); }
      /* the lantern: as bright as the 72-hour bag is checked */
      { const c = scr(S, LANTERN), share = X.bagList.length ? X.bagDone / X.bagList.length : 0, r = S.per(0.07 + 0.14 * share) * (S.still ? 1 : 0.94 + 0.06 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 13));
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(255,205,130,${(0.25 + 0.45 * share + 0.3 * Math.exp(-(t - flash) * 2)) * S.fade})`); gr.addColorStop(1, "rgba(255,180,100,0)"); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore();
        if (!S.still) {
          g.save(); g.globalCompositeOperation = "lighter";
          for (const m of LANTERN_MOTES) {
            const rise = (m.dy + t * m.sp) % 0.26;
            const mx = c[0] + (m.dx + 0.012 * Math.sin(t * 0.8 + m.ph)) * S.w;
            const my = c[1] + S.per(0.04) - rise * S.h;
            const fadeY = Math.sin((rise / 0.26) * Math.PI);
            const a = (0.14 + 0.22 * fadeY) * (0.65 + 0.35 * share) * S.fade;
            g.fillStyle = `rgba(255,214,148,${a.toFixed(3)})`;
            g.beginPath(); g.arc(mx, my, m.r, 0, Math.PI * 2); g.fill();
          }
          g.restore();
        }
        pill(g, S, c[0], c[1] - S.per(0.06) - 30, `72-hour bag · ${X.bagDone} of ${X.bagList.length} ticked`, share >= 0.8 ? "#9ff0c0" : "#ffd9a0"); }
      /* the go-bag: under 25 lb, over it, over 30 */
      /* the go-bag: lit as soon as anything is in it, brighter for a moment when you pack something; green under 25 lb, amber over, red over 30 */
      if (X.inBag > 0) { const c = scr(S, BAG), tone = X.bag > 480 ? [255, 95, 90] : X.bag > 400 ? [255, 180, 90] : [120, 235, 170], burst = Math.max(0, 1 - Math.max(0, t - packed) / 2.4), r = S.per(0.13 + 0.05 * burst) * (S.still ? 1 : 0.95 + 0.05 * Math.sin(t * 1.4));
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(${tone.join(",")},${(0.28 + 0.4 * burst) * S.fade})`); gr.addColorStop(1, `rgba(${tone.join(",")},0)`); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore();
        pill(g, S, c[0], c[1] + S.per(0.1), `Go-bag · ${X.inBag} item${X.inBag === 1 ? "" : "s"}${X.bag ? " · " + B.fmtWeight(X.bag) : ""}${X.bag > 480 ? " · over 30 lb" : X.bag > 400 ? " · over 25 lb" : ""}`, `rgb(${tone.join(",")})`); }
      /* the cans: one light per supply expiring soon or past, red first */
      const marks = [...X.expired.map((i) => ({ i, c: [255, 90, 90] })), ...X.soon.map((i) => ({ i, c: [255, 190, 90] }))].slice(0, CANS.length);
      marks.forEach((m, n) => { const c = scr(S, CANS[n]), r = Math.max(10, 30 * k) * (S.still ? 1 : 0.85 + 0.15 * Math.sin(t * (m.c[1] < 100 ? 4 : 2) + n)); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(${m.c.join(",")},${0.7 * S.fade})`); gr.addColorStop(1, `rgba(${m.c.join(",")},0)`); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore(); });
      if (marks.length) { const c = scr(S, uv(830, 1130)); pill(g, S, c[0], c[1], X.expired.length ? `${X.expired.length} past date${X.soon.length ? ` · ${X.soon.length} within 90 days` : ""}` : `${X.soon.length} expiring within 90 days`, X.expired.length ? "#ff9a9a" : "#ffd29a"); }
    },
  };
  function hit(x, y, S) {
    const l = scr(S, LANTERN); if (Math.hypot(l[0] - x, l[1] - y) < Math.max(30, S.per(0.05))) return "lantern";
    if (inside(x, y, RADIO.map((p) => scr(S, p)))) return "radio";
    if (inside(x, y, WINDOW.map((p) => scr(S, p)))) return "window";
    if (inside(x, y, PACKS.map((p) => scr(S, p)))) return "packs";
    if (inside(x, y, CAN_AREA.map((p) => scr(S, p)))) return "cans";
    return null;
  }

  /* ---------- the next thing ---------- */
  const WH = (it) => ({ bag: "go-bag", house: "house", car: "car" })[it.location || "bag"] || "go-bag";
  const nice = (ds) => (A.nice ? A.nice(ds) : ds);
  function now() {
    const X = read(), said = A.said ? A.said() : null;
    /* what you just did, with Undo, for a minute */
    if (said) return { kicker: said.kind === "replaced" ? "Replaced" : "Packed", title: said.title, sub: said.sub, action: said.change ? "Change the date" : "Add another", go: said.change ? () => said.change() : tag, also: { label: "Undo", go: () => A.undo() } };
    if (!X.items.length) return { kicker: "The gear room", title: "Start with what is in the go-bag", sub: "Name it, say how many and when it runs out, on the tag just below. The bag on the wall glows as it fills, and every date goes on your calendar.", action: "Add an item", go: tag, also: { label: "Paste a list", go: () => reveal("#b-paste") } };
    if (X.expired.length) { const it = X.expired[0], one = A.knowsSpan && A.knowsSpan(it.id); return { kicker: `Past its date · in the ${WH(it)}`, title: `${it.name} ran out ${nice(it.expiry)}`, sub: `${X.expired.length > 1 ? `${X.expired.length - 1} more past their date. ` : ""}${one ? "Swap it for a fresh one, then tap Replaced: it will last as long as the last one did, and you can change the date." : "Swap it for a fresh one, then tap Replaced and give the new one's date."}`, action: "Replaced", go: () => A.replace(it.id), also: { label: "Add an item", go: tag } }; }
    if (X.bag > 400) return { kicker: "Go-bag", title: `${B.fmtWeight(X.bag)}, over the 25 lb target`, sub: X.bag > 480 ? "Over the 30 lb most: hard to carry far on foot. Move what you can to the car or the house." : "Under the 30 lb most, but heavy to carry far. Move what you can to the car or the house.", action: "See the bag", go: () => reveal("#b-list"), also: { label: "Add an item", go: tag } };
    if (X.soon.length) { const it = X.soon[0], d = Math.round((new Date(it.expiry + "T12:00:00") - new Date(X.t + "T12:00:00")) / 864e5); return { kicker: `Runs out in ${d} day${d === 1 ? "" : "s"} · in the ${WH(it)}`, title: it.name, sub: `${X.soon.length > 1 ? `${X.soon.length - 1} more within 90 days. ` : ""}Good until ${nice(it.expiry)}; it is on your calendar. Tap Replaced once you have a fresh one.`, action: "Replaced", go: () => A.replace(it.id), also: { label: "Add an item", go: tag } }; }
    if (X.bagDone < X.bagList.length) return { kicker: `72-hour bag · ${X.bagDone} of ${X.bagList.length} ticked`, title: "Go through the 72-hour bag", sub: "Tick each line once you have looked at the thing itself: how many, what shape it is in, its date. The lantern burns brighter as you go.", action: "The checklist", go: () => reveal("#b-scen"), also: { label: "Add an item", go: tag } };
    return { kicker: X.season === "winter" ? "Winter" : "Summer", title: "Everything ticked and in date", sub: `${X.items.length} thing${X.items.length === 1 ? "" : "s"} logged, ${X.inBag} in the go-bag${X.bag ? " at " + B.fmtWeight(X.bag) : ""}.`, action: "Storm watch", go: () => reveal("#b-wx"), also: { label: "Add an item", go: tag } };
  }

  /* ---------- the shelves ---------- */
  function door(g, w, ht, d, col) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1d26"); bg.addColorStop(1, "#07080c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = col || "#ffd9a0"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const ICON = { water: "M0 -30c14 18 20 28 20 38a20 20 0 0 1 -40 0c0 -10 6 -20 20 -38z", food: "M-24 -10h48v30h-48z M-16 -10v-12h32v12", medical: "M-8 -26h16v18h18v16h-18v18h-16v-18h-18v-16h18z", light: "M-12 -26h24l-6 30h-12z M-6 4v18h12v-18", power: "M4 -30l-22 34h16l-4 26l22 -34h-16z", default: "M-24 -20h48v44h-48z M-24 -4h48 M-8 -30h16v10" };
  const TOOLS = [
    ["add", "Add an item", "What it is, how many, its date", "#b-form", "M0 -30v60 M-30 0h60"],
    ["list", "Everything you have", "Go-bag, house and car", "#b-list", ICON.default],
    ["scen", "Checklists", "72-hour bag, car, staying in, pets", "#b-scen", "M-24 -24h48v48h-48z M-14 -4l8 8l16 -16"],
    ["wx", "Storm watch", "The forecast and any alerts", "#b-wx", "M-24 6a16 16 0 0 1 8 -30a20 20 0 0 1 36 6a14 14 0 0 1 -4 24z M-6 14l-6 14 M8 14l-6 14"],
    ["power", "Water and power", "How long yours would last", "#b-autonomy-v2", ICON.power],
    ["risk", "Local risk", "Hazards and the county's alerts", "#b-profile", "M0 -30l28 50h-56z M0 -10v14 M0 12v2"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const X = read(), dated = [...X.expired, ...X.soon].slice(0, 12), ids = new Set(dated.map((i) => i.id));
    const bag = X.items.filter((i) => (i.location || "bag") === "bag" && !ids.has(i.id)).slice(-12).reverse();
    return [
      dated.length ? { id: "dates", title: "Past or near its date", note: "Tap one once you have a fresh one", shape: "square", items: dated.map((it) => ({ id: it.id, title: it.name, sub: `${it.expiry < X.t ? "ran out" : "good until"} ${nice(it.expiry)} · ${WH(it)}`, art: { sig: "i" + it.id + it.expiry, draw: (g, w, ht) => door(g, w, ht, ICON[it.category] || ICON.default, it.expiry < X.t ? "#ff9a9a" : "#ffd29a") }, open: () => A.replace(it.id) })) } : null,
      bag.length ? { id: "bag", title: "In your go-bag", note: "Newest first", shape: "square", items: bag.map((it) => ({ id: it.id, title: `${it.name}${(it.qty || 1) > 1 ? " ×" + it.qty : ""}`, sub: it.expiry ? `good until ${nice(it.expiry)}` : (A.KIND && A.KIND[it.category]) || "no date", art: { sig: "b" + it.id + (it.qty || 1) + it.category, draw: (g, w, ht) => door(g, w, ht, ICON[it.category] || ICON.default, "#bfe8cf") }, open: () => reveal("#b-it-" + it.id) })) } : null,
      { id: "tools", title: "The gear room", shape: "square", items: TOOLS.map(([id, t, sb, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => (id === "add" ? tag() : reveal(q)) })) },
      refShelf(),
    ];
  }

  /* the old picture (stage.js) sits inside the checklists, above the lists it draws */
  const holder = PK.h("div.b-stagebox", { id: "b-stagebox", "aria-label": "Every checklist at a glance" }, PK.h("div.b-stage-frame"));
  const scen = document.getElementById("b-scen"); if (scen) scen.before(holder);
  window.BASTION_STAGE_MOUNT = (o) => PK.inset(holder.querySelector(".b-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The gear room's tools", note: "The inventory, checklists, storm watch and local risk" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  /* after you pack or replace something: the gold card comes into view, the bag brightens and the card says what changed, with Undo */
  addEventListener("bastion:said", (e) => {
    if (PL) PL.refresh(); const o = e.detail; if (!o) return;
    packed = Snow; flash = Snow;
    requestAnimationFrame(() => { const top = document.querySelector("[data-place-now]"); if (!top) return; const r = top.getBoundingClientRect(); if (r.top < 56 || r.bottom > innerHeight - 80) scrollTo({ top: Math.max(0, scrollY + r.bottom - innerHeight + 96), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
  });
  setInterval(() => { const k = document.querySelector(".place-kicker"); if (PL && A.said && !A.said() && k && /^(Packed|Replaced)$/.test(k.textContent)) PL.refresh(); }, 5000);
  window.__bastionRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), lantern: LANTERN, cans: CANS };
})();
