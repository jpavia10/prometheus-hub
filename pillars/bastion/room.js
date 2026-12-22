/* Bastion's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the gear room at night: packs on the wall, a window onto a
   storm over the ridge, a lantern and a radio on the bench, fuel and water cans under it. The go-bag on the wall glows by its weight
   (under the 25 lb target, over it, over the 30 lb maximum); the lantern burns as bright as the 72-hour bag checklist is checked; the
   cans light amber for supplies expiring within 90 days and red for any already past; lightning crosses the window when the weather
   service has an alert out or storm words in the forecast. Tap the packs for the inventory, the lantern for the checklists, the cans
   for what expires, the window for the storm watch, the radio for the alert types. Reads window.BASTION_APP and window.BASTION; every
   change goes through the page's own forms and buttons. */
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
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const reveal = (sel) => requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); });
  const add = (ds, n) => { const d = new Date(ds + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  function pill(g, S, x, y, txt, col) { g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(txt).width + 18, X = clamp(x - w / 2, 6, S.w - w - 6); if (!covered(S, X, y, w, 26)) { g.fillStyle = "rgba(10,10,16,.84)"; g.beginPath(); g.roundRect(X, y, w, 26, 13); g.fill(); g.fillStyle = col || "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, X + 9, y + 13.5); } g.restore(); }

  function wx() { try { const w = JSON.parse(localStorage.getItem("prometheus.shared.wx") || "null"); return w && Date.now() - Date.parse(w.fetchedAt) < 6 * 3600e3 ? w : null; } catch (_) { return null; } }
  function read() {
    const t = PK.day(), items = A.items(), w = B.totalWeight(items), bag = w.byLoc.bag || 0, checks = A.checks();
    const expired = items.filter((i) => i.expiry && i.expiry < t).sort((a, b) => a.expiry.localeCompare(b.expiry));
    const soon = items.filter((i) => i.expiry && i.expiry >= t && i.expiry <= add(t, 90)).sort((a, b) => a.expiry.localeCompare(b.expiry));
    const bagList = (SC && SC["72-hour bag"]) || [], bagDone = bagList.filter((e) => (checks["72-hour bag"] || {})[e]).length;
    return { t, items, bag, expired, soon, bagList, bagDone, weather: wx(), season: A.season() };
  }
  let PL = null, flash = -9;
  const scene = {
    label: "The gear room at night. The go-bag on the wall glows by its weight; the lantern burns as bright as the 72-hour checklist is checked; the cans light amber for supplies expiring within 90 days and red for any already past; lightning crosses the window when the weather service has an alert out. Tap the packs for the inventory, the lantern for the checklists, the cans for what expires, the window for the storm watch, the radio for the alert types.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) return; flash = S.t;
      if (h === "packs") return reveal("#b-list");
      if (h === "lantern") return reveal("#b-scen");
      if (h === "cans") { const X = read(), it = X.expired[0] || X.soon[0]; if (it) return A.restock(it.id); return reveal("#b-form"); }
      if (h === "window") return reveal("#b-wx");
      if (h === "radio") return reveal("#b-alerts");
    },
    draw(g, S) {
      const X = read(), t = S.t, k = S.per(1 / W);
      /* the storm in the window: lightning when an alert is out or storm words are forecast */
      const storm = X.weather && ((X.weather.alerts || []).length || (X.weather.windMph || 0) >= 30);
      if (storm && !S.still) { const ph = (t * 0.37) % 1; if (ph < 0.06) { const q = WINDOW.map((p) => scr(S, p)), a = (0.06 - ph) / 0.06; g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.35 * a * S.fade; g.fillStyle = "#cfd8ff"; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); g.restore(); } }
      if (X.weather && (X.weather.alerts || []).length) { const q = scr(S, uv(725, 400)); pill(g, S, q[0], q[1] - 34, X.weather.alerts[0], "#c9d4ff"); }
      /* the lantern: as bright as the 72-hour bag is checked */
      { const c = scr(S, LANTERN), share = X.bagList.length ? X.bagDone / X.bagList.length : 0, r = S.per(0.07 + 0.14 * share) * (S.still ? 1 : 0.94 + 0.06 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 13));
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(255,205,130,${(0.25 + 0.45 * share + 0.3 * Math.exp(-(t - flash) * 2)) * S.fade})`); gr.addColorStop(1, "rgba(255,180,100,0)"); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore();
        pill(g, S, c[0], c[1] - S.per(0.06) - 30, `72-hour bag · ${X.bagDone} of ${X.bagList.length} checked`, share >= 0.8 ? "#9ff0c0" : "#ffd9a0"); }
      /* the go-bag: under 25 lb, over it, over 30 */
      if (X.bag > 0) { const c = scr(S, BAG), tone = X.bag > 480 ? [255, 95, 90] : X.bag > 400 ? [255, 180, 90] : [120, 235, 170], r = S.per(0.13) * (S.still ? 1 : 0.95 + 0.05 * Math.sin(t * 1.4));
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(${tone.join(",")},${0.28 * S.fade})`); gr.addColorStop(1, `rgba(${tone.join(",")},0)`); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore();
        pill(g, S, c[0], c[1] + S.per(0.1), `Go-bag ${B.fmtWeight(X.bag)}${X.bag > 480 ? " · over 30 lb" : X.bag > 400 ? " · over 25 lb" : ""}`, `rgb(${tone.join(",")})`); }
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
  function now() {
    const X = read();
    if (!X.items.length) return { kicker: "The gear room", title: "Start with what is in the go-bag", sub: "Add each item with its weight and expiry, or paste a list. The bag's weight is kept against a 25 lb target, and every expiry goes on the shared calendar.", action: "Add an item", go: () => reveal("#b-form"), also: { label: "Paste a list", go: () => reveal("#b-paste") } };
    if (X.expired.length) { const it = X.expired[0]; return { kicker: `Past its date · ${it.location || "bag"}`, title: `${it.name} expired ${it.expiry}`, sub: `${X.expired.length > 1 ? `${X.expired.length - 1} more past their date. ` : ""}Swap it out, then mark it restocked with the new date.`, action: "Restocked", go: () => A.restock(it.id), also: { label: "The inventory", go: () => reveal("#b-list") } }; }
    if (X.bag > 400) return { kicker: "Go-bag", title: `${B.fmtWeight(X.bag)}, over the 25 lb target`, sub: X.bag > 480 ? "Over the 30 lb maximum: hard to carry far on foot. Move what you can to the car or the house." : "Under the 30 lb maximum, but heavy to carry far. Move what you can to the car or the house.", action: "The inventory", go: () => reveal("#b-list"), also: { label: "The checklists", go: () => reveal("#b-scen") } };
    if (X.soon.length) { const it = X.soon[0], d = Math.round((new Date(it.expiry + "T12:00:00") - new Date(X.t + "T12:00:00")) / 864e5); return { kicker: `Expires in ${d} days · ${it.location || "bag"}`, title: it.name, sub: `${X.soon.length > 1 ? `${X.soon.length - 1} more within 90 days. ` : ""}On the shared calendar for ${it.expiry}.`, action: "Restocked", go: () => A.restock(it.id), also: { label: "The inventory", go: () => reveal("#b-list") } }; }
    if (X.bagDone < X.bagList.length) return { kicker: `72-hour bag · ${X.bagDone} of ${X.bagList.length} checked`, title: "Finish checking the 72-hour bag", sub: "Tick each line once you have looked at the item itself: its count, its condition and its date.", action: "The checklists", go: () => reveal("#b-scen"), also: { label: "Storm watch", go: () => reveal("#b-wx") } };
    return { kicker: `${X.season === "winter" ? "Winter" : "Summer"} mode`, title: "Everything checked and in date", sub: `${X.items.length} item${X.items.length === 1 ? "" : "s"} on hand, the go-bag at ${B.fmtWeight(X.bag)}.`, action: "Storm watch", go: () => reveal("#b-wx"), also: { label: "Add an item", go: () => reveal("#b-form") } };
  }

  /* ---------- the shelves ---------- */
  function door(g, w, ht, d, col) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1d26"); bg.addColorStop(1, "#07080c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = col || "#ffd9a0"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const ICON = { water: "M0 -30c14 18 20 28 20 38a20 20 0 0 1 -40 0c0 -10 6 -20 20 -38z", food: "M-24 -10h48v30h-48z M-16 -10v-12h32v12", medical: "M-8 -26h16v18h18v16h-18v18h-16v-18h-18v-16h18z", light: "M-12 -26h24l-6 30h-12z M-6 4v18h12v-18", power: "M4 -30l-22 34h16l-4 26l22 -34h-16z", default: "M-24 -20h48v44h-48z M-24 -4h48 M-8 -30h16v10" };
  const TOOLS = [
    ["add", "Add an item", "With its weight and expiry", "#b-form", "M0 -30v60 M-30 0h60"],
    ["list", "The inventory", "Bag, house and car", "#b-list", ICON.default],
    ["scen", "The checklists", "72-hour bag, car, shelter-in, pets", "#b-scen", "M-24 -24h48v48h-48z M-14 -4l8 8l16 -16"],
    ["wx", "Storm watch", "Weather service forecast and alerts", "#b-wx", "M-24 6a16 16 0 0 1 8 -30a20 20 0 0 1 36 6a14 14 0 0 1 -4 24z M-6 14l-6 14 M8 14l-6 14"],
    ["risk", "Local risk", "Hazards and the county's alerts", "#b-profile", "M0 -30l28 50h-56z M0 -10v14 M0 12v2"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const X = read(), dated = [...X.expired, ...X.soon].slice(0, 12);
    return [
      dated.length ? { id: "dates", title: "Past or near its date", note: "Restock and mark the new date", shape: "square", items: dated.map((it) => ({ id: it.id, title: it.name, sub: `${it.expiry < X.t ? "expired" : "expires"} ${it.expiry} · ${it.location || "bag"}`, art: { sig: "i" + it.id + it.expiry, draw: (g, w, ht) => door(g, w, ht, ICON[it.category] || ICON.default, it.expiry < X.t ? "#ff9a9a" : "#ffd29a") }, open: () => A.restock(it.id) })) } : null,
      refShelf(),
      { id: "tools", title: "The gear room", shape: "square", items: TOOLS.map(([id, t, sb, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => reveal(q) })) },
    ];
  }

  /* the old picture (stage.js) sits with the checklists now */
  const holder = PK.h("div.glass.span-12.b-stagebox", { id: "b-stagebox", "aria-label": "Readiness at a glance" }, PK.h("h2", null, "Readiness at a glance"), PK.h("div.b-stage-frame"));
  const scen = document.getElementById("b-scen"); if (scen && scen.parentElement) scen.parentElement.before(holder);
  window.BASTION_STAGE_MOUNT = (o) => PK.inset(holder.querySelector(".b-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The gear room's tools", note: "The inventory, checklists, storm watch and local risk" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__bastionRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), lantern: LANTERN, cans: CANS };
})();
