/* Garage's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the garage at night: the Sorento and the MT-07 on a lit ring
   in the floor, the tool wall, the mountain road outside. The two vehicles are the things you use: tap one and its headlights come on,
   the ring's light runs round it in the colour of its next service (gold when one is due or overdue, teal when all is well), and the
   card under the painting says what is next for it. Tap the tool wall for the service schedule, the road for the trip cost. Reads
   each vehicle's own records through window.GARAGE; the only thing it changes is which vehicle the page is showing. */
(function () {
  "use strict";
  const PK = window.PK, G = window.GARAGE; if (!PK || !PK.place || !G || !G.of) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search);
  const uv = (x, y) => [x / W, y / HT], P = (pts) => pts.map(([x, y]) => uv(x, y)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const num = (n) => Math.round(n).toLocaleString("en-US"), plural = (n, w) => `${num(n)} ${w}${Math.round(n) === 1 ? "" : "s"}`;
  const reveal = (sel) => { const el = document.querySelector(sel); if (!el) return; if (PK.reveal) PK.reveal(el); else el.scrollIntoView({ block: "start" }); };

  /* ---------- the painted vehicles, the ring, the tool wall and the road (painting px, traced 22 Dec 2026 on world_garage.webp) ---------- */
  const SUV = P([[165, 900], [170, 780], [222, 676], [378, 598], [567, 576], [780, 618], [812, 710], [780, 800], [500, 912], [300, 915]]);
  const BIKE = P([[600, 760], [700, 725], [830, 735], [940, 800], [930, 960], [800, 990], [640, 990], [600, 900]]);
  const LIGHTS = { sorento: [uv(372, 775), uv(183, 759)], mt07: [uv(689, 811)] };
  const RING = { cx: 589, cy: 882, rx: 378, ry: 60 };
  const WALL = P([[0, 470], [215, 470], [215, 720], [0, 730]]);
  const ROAD = P([[820, 430], [1080, 430], [1080, 760], [830, 700]]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const scr = (S, Q) => Q.map((p) => S.at(p[0], p[1]));
  const vehAt = (x, y, S) => (inside(x, y, scr(S, BIKE)) ? "mt07" : inside(x, y, scr(S, SUV)) ? "sorento" : null);

  /* ---------- what is next for a vehicle ---------- */
  function next(key) {
    const v = G.of(key); if (!v) return null;
    const live = v.nextDue.filter((d) => d.state !== "done"), known = live.filter((d) => d.state !== "unknown"), top = known[0] || null;
    return { v, top, open: live.length, logged: v.history, unknown: live.length - known.length };
  }
  const toneOf = (n) => (!n || !n.top ? "none" : n.top.state === "overdue" ? "over" : n.top.state === "due soon" ? "soon" : "ok");
  const left = (d) => [d.milesLeft != null ? (d.milesLeft <= 0 ? `${num(-d.milesLeft)} mi over` : `${num(d.milesLeft)} mi to go`) : null, d.daysLeft != null ? (d.daysLeft <= 0 ? `${plural(-d.daysLeft, "day")} late` : `${plural(d.daysLeft, "day")} left`) : null].filter(Boolean).join(" · ");

  let PL = null, flash = -9;
  const scene = {
    label: "The garage at night. Tap the Sorento or the MT-07 to see what is next for it; the ring's light runs round it in the colour of its next service. Tap the tool wall for the schedule, the road for the trip cost.",
    hover(x, y, S) { S.canvas.style.cursor = vehAt(x, y, S) || inside(x, y, scr(S, WALL)) || inside(x, y, scr(S, ROAD)) ? "pointer" : "default"; },
    tap(x, y, S) {
      const v = vehAt(x, y, S); if (v) { flash = S.t; if (v !== G.active()) G.choose(v); if (PL) PL.refresh(); return; }
      if (inside(x, y, scr(S, WALL))) return reveal("#g-services");
      if (inside(x, y, scr(S, ROAD))) return reveal("#g-trip");
    },
    draw(g, S) {
      const t = S.t, key = G.active(), n = next(key), tone = toneOf(n);
      const col = tone === "over" ? [255, 176, 72] : tone === "soon" ? [244, 212, 148] : [110, 240, 230];
      /* the ring: a light running round it, gold when a service is due */
      const c = S.at(RING.cx / W, RING.cy / HT), e = S.at((RING.cx + RING.rx) / W, (RING.cy + RING.ry) / HT), rx = e[0] - c[0], ry = e[1] - c[1];
      g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
      /* ambient bay-ring floor sheen & drifting overhead shop-light motes (skipped under reduced motion) */
      const breath = S.still ? 0.85 : 0.72 + 0.28 * Math.sin(t * 1.1);
      g.strokeStyle = `rgba(${col.join(",")},${0.16 * breath * S.fade})`; g.lineWidth = 10; g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0, Math.PI * 2); g.stroke();
      if (!S.still) {
        for (let m = 0; m < 16; m++) {
          const u = ((m * 0.6180339887 + 0.08 + t * 0.004 * (m % 2 ? 1 : -1)) % 0.88 + 0.88) % 0.88 + 0.06;
          const v = ((m * 0.3819660113 + 0.22 - t * 0.006) % 0.32 + 0.32) % 0.32 + 0.14;
          const q = S.at(u, v), tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.9 + (m % 4) * 0.25) + m * 1.9), 2);
          g.fillStyle = m % 3 === 0 ? `rgba(244,212,148,${0.26 * tw * S.fade})` : `rgba(${col.join(",")},${0.28 * tw * S.fade})`;
          g.beginPath(); g.arc(q[0], q[1], 1.0 + (m % 3) * 0.4, 0, Math.PI * 2); g.fill();
        }
      }
      const speed = tone === "over" ? 0.5 : 0.22, head = S.still ? 1.2 : (t * speed) % 1 * Math.PI * 2;
      for (let k = 0; k < 28; k++) { const a0 = head - k * 0.05, a = 1 - k / 28; g.strokeStyle = `rgba(${col.join(",")},${0.55 * a * S.fade})`; g.lineWidth = 3.5 * a + 0.5; g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, a0 - 0.05, a0); g.stroke(); }
      if (tone === "over" && !S.still) { g.strokeStyle = `rgba(${col.join(",")},${0.18 * (0.5 + 0.5 * Math.sin(t * 3)) * S.fade})`; g.lineWidth = 6; g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0, Math.PI * 2); g.stroke(); }
      /* the headlights of the one in view, brighter for a moment when you tap it */
      const fl = S.still ? 0.6 : 0.5 + 0.5 * Math.exp(-(t - flash) * 1.6);
      for (const p of LIGHTS[key] || []) { const q = S.at(p[0], p[1]), r = S.per(0.06) * (1 + fl); const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); gr.addColorStop(0, `rgba(235,250,255,${0.9 * fl * S.fade})`); gr.addColorStop(1, "rgba(200,240,255,0)"); g.fillStyle = gr; g.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); }
      g.restore();
      /* its name and what is next, over it */
      if (n) {
        const box = scr(S, key === "mt07" ? BIKE : SUV), xs = box.map((p) => p[0]), ys = box.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, top = Math.min(...ys);
        const l1 = n.v.label, l2 = n.top ? `${n.top.name}: ${left(n.top) || n.top.state}` : n.unknown ? (n.logged ? `${plural(n.logged, "service")} logged so far` : "no service logged yet") : "nothing on the schedule";
        g.font = `600 15px ${SERIF}`; const w1 = g.measureText(l1).width; g.font = `500 13px ${SANS}`; const w2 = g.measureText(l2).width, bw = Math.min(S.w - 16, Math.max(w1, w2) + 26), x = clamp(cx - bw / 2, 8, S.w - bw - 8), y = Math.max(60, top - 58);
        g.fillStyle = "rgba(6,14,18,.78)"; g.beginPath(); g.roundRect(x, y, bw, 46, 12); g.fill(); g.strokeStyle = `rgba(${col.join(",")},.55)`; g.lineWidth = 1; g.stroke();
        g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#fbf1dd"; g.font = `600 15px ${SERIF}`; g.fillText(l1, x + 13, y + 15);
        g.fillStyle = `rgb(${col.join(",")})`; g.font = `500 13px ${SANS}`; let s = l2; while (s.length > 4 && g.measureText(s).width > bw - 26) s = s.slice(0, -2); g.fillText(s === l2 ? s : s.trimEnd() + "…", x + 13, y + 33);
      }
    },
  };

  /* ---------- the next thing ---------- */
  const logTo = (id) => { if (G.pickToLog) G.pickToLog(id); else reveal("#g-log"); };
  function now() {
    const key = G.active(), n = next(key), other = key === "sorento" ? "mt07" : "sorento";
    /* just saved: the card says what went in the logbook and what is next for that service, with Undo (app.js keeps what to put back) */
    const j = G.justLogged ? G.justLogged() : null;
    if (j && j.key === key && n) {
      const d = n.v.nextDue.find((x) => x.id === j.scheduleId), nx = d && d.state !== "unknown" && d.state !== "done" ? [d.dueDate ? "by " + d.dueDate : null, d.dueMiles ? "at " + num(d.dueMiles) + " mi" : null].filter(Boolean).join(" or ") : "";
      const then = n.top && n.top.id !== j.scheduleId ? ` After that: ${n.top.name}, ${left(n.top) || n.top.state}.` : "";
      return { kicker: `${n.v.label} · ${num(n.v.odometer)} mi · saved just now`, title: `${j.service} is in your logbook`, sub: (nx ? `Next one ${nx}.` : d && d.state === "done" ? "It does not repeat." : "") + then, action: "Log another", go: () => logTo(), also: { label: "Undo", go: () => { if (G.undoLog) G.undoLog(); if (PL) PL.refresh(); } } };
    }
    const also = { label: key === "sorento" ? "The MT-07" : "The Sorento", go: () => { G.choose(other); if (PL) PL.refresh(); } };
    if (!n) return { kicker: "The garage", title: "Your vehicles", action: "Open the bay", go: () => reveal(".showroom") };
    if (n.top) { const d = n.top, word = d.state === "overdue" ? "is overdue" : d.state === "due soon" ? "is due soon" : "is next";
      return { kicker: `${n.v.label} · ${num(n.v.odometer)} mi`, title: `${d.name} ${word}`, sub: [left(d), d.dueDate ? "by " + d.dueDate : null, d.dueMiles ? "at " + num(d.dueMiles) + " mi" : null].filter(Boolean).join(" · "), progress: d.milesLeft != null && n.top.miles ? clamp(1 - d.milesLeft / n.top.miles, 0, 1) : 0, action: "Log this service", go: () => logTo(d.id), also }; }
    if (n.open) return { kicker: `${n.v.label} · ${n.v.odometer ? num(n.v.odometer) + " mi" : "odometer not set"}`, title: "Log the last service you did", sub: n.logged ? `${plural(n.logged, "service")} logged so far; ${plural(n.open, "service")} on the schedule still have no record, so none can say when it is due.` : `${plural(n.open, "service")} on the schedule, none logged yet, so none can say when it is due.`, action: "Log a service", go: () => logTo(), also: n.v.odometer ? also : { label: "Set the odometer", go: () => reveal("#g-odo") } };
    return { kicker: n.v.label, title: "Load the factory schedule", sub: "Then each service says when it is due.", action: "Open maintenance", go: () => reveal("#g-services"), also };
  }

  /* ---------- the shelves ---------- */
  function dueCard(g, w, ht, d) {
    const over = d.state === "overdue", soon = d.state === "due soon", bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, over ? "#3a2412" : soon ? "#30301a" : "#12282c"); bg.addColorStop(1, "#070b0d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const big = d.milesLeft != null ? num(Math.abs(d.milesLeft)) : d.daysLeft != null ? num(Math.abs(d.daysLeft)) : "?", unit = d.milesLeft != null ? (d.milesLeft <= 0 ? "miles over" : "miles to go") : d.daysLeft != null ? (d.daysLeft <= 0 ? "days late" : "days left") : "not logged yet";
    g.fillStyle = over ? "#ffb048" : soon ? "#f4d494" : "#6ef0e6"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `600 ${Math.round(w / (big.length > 5 ? 4.6 : 3.4))}px ${SERIF}`; g.fillText(big, w / 2, ht * 0.56);
    g.font = `italic 500 ${Math.round(w / 10)}px ${SERIF}`; g.fillStyle = "#fbf1dd"; g.fillText(unit, w / 2, ht * 0.56 + w / 7);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#11282c"); bg.addColorStop(1, "#060a0c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#9ff0e6"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["log", "Log a service", "What was done, at what mileage", "#g-log", "M-26 -30h52v60h-52z M-14 -14h28 M-14 0h28 M-14 14h16"],
    ["bay", "The bay", "Each vehicle in 3D, with its plate", ".showroom", "M-40 14h80 M-30 14l8 -20h44l8 20 M-24 22a6 6 0 1 0 .1 0 M24 22a6 6 0 1 0 .1 0"],
    ["svc", "What's due", "Soonest first, by date or miles", "#g-services", "M-28 28l40 -40 M8 -24a14 14 0 1 0 16 16l-8 -8z"],
    ["odo", "Odometer and economy", "Miles now, MPG from your fills", "#g-odo", "M0 10m-32 0a32 32 0 0 1 64 0 M0 10l18 -18"],
    ["trip", "Trip cost", "What a drive costs in fuel", "#g-trip", "M-36 26c18 -10 18 -40 36 -40s18 30 36 20"],
    ["fuel", "Fuel log", "Every fill, gallons and cost", "#g-fuel", "M-20 -30h28v60h-28z M8 -14h10v30a6 6 0 0 0 12 0v-24l-8 -8"],
    ["paper", "Paperwork", "Registration, insurance, smog", "#g-paper-form", "M-24 -30h36l12 12v48h-48z M-12 -4h24 M-12 10h24"],
    ["recall", "Recalls and chains", "Open recalls and the winter pass", "#g-recalls", "M0 -30l30 52h-60z M0 -8v14 M0 14v2"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const key = G.active(), n = next(key), soon = n ? n.v.nextDue.filter((d) => d.state !== "unknown" && d.state !== "done").slice(0, 8) : [], papers = n ? (n.v.paperwork || []).filter((p) => p.date || p.due).slice(0, 8) : [];
    return [
      soon.length ? { id: "due", title: `Coming due on the ${key === "mt07" ? "MT-07" : "Sorento"}`, note: "The sooner of the date and the miles", shape: "square", items: soon.map((d) => ({ id: d.id, title: d.name, sub: [d.dueDate ? "by " + d.dueDate : null, d.dueMiles ? "at " + num(d.dueMiles) + " mi" : null].filter(Boolean).join(" · ") || d.state, art: { sig: "d" + d.id + d.state + d.milesLeft + d.daysLeft, draw: (g, w, ht) => dueCard(g, w, ht, d) }, open: () => reveal("#g-services") })) } : null,
      papers.length ? { id: "paper", title: "Paperwork with a date", shape: "square", items: papers.map((p, i) => ({ id: "p" + i, title: p.title || p.kind || "Paperwork", sub: p.date || p.due, art: { sig: "pp" + i + (p.date || p.due), draw: (g, w, ht) => door(g, w, ht, TOOLS[6][4]) }, open: () => reveal("#g-paper-list") })) } : null,
      refShelf(),
      { id: "tools", title: "The garage", shape: "square", items: TOOLS.map(([id, t, s, sel, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => reveal(sel) })) },
    ];
  }

  /* the old picture (stage.js: the road ahead and the next services) lives in What's due, at its top, not a screen tall above the tools */
  const box = PK.h("div.g-stagebox", { id: "g-stagebox", "aria-label": "The road ahead" }, PK.h("div.g-stage-frame"));
  const dueBox = document.querySelector(".g-due"), app = document.getElementById("app");
  if (dueBox) dueBox.querySelector("h2").after(box); else if (app) app.prepend(box);
  window.GARAGE_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".g-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The garage's tools", note: "The bay, maintenance, the fuel log, trip cost, paperwork and recalls" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  /* a service saved (or taken back) below: the room repaints, the vehicle's lights come up, and the page rises to show it */
  addEventListener("garage:logged", (e) => {
    if (!PL) return; PL.refresh();
    if (!e.detail) return;
    if (PL.scene && PL.scene.S) flash = PL.scene.S.t;
    setTimeout(() => { try { scrollTo({ top: 0, behavior: STILL ? "auto" : "smooth" }); } catch (_) { scrollTo(0, 0); } }, 450);
  });
  window.__garageRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), suv: SUV, bike: BIKE, wall: WALL, road: ROAD, next };
})();
