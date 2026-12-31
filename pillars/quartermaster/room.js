/* Quartermaster's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the supply office at night: a window onto the pass
   road winding down the mountain, shelves of supply boxes at the back, a glowing terrain map on a table and, on the desk, a brass
   scale and two cases. The map lights a route for each valley corridor with stops queued on it, the count at its end; the boxes on
   the shelves glow amber for each consumable below its par; headlights run down the pass road when a run is planned this week; the
   scale's pan glows on the side that wins for the busiest corridor, drive or ship. Tap a route to show that corridor's stops, the road
   to plan a run, the shelves for stock, the scale for the drive-or-ship math, the cases to queue a stop. Reads window.QUARTERMASTER;
   every change goes through the page's own forms and buttons. */
(function () {
  "use strict";
  const PK = window.PK, Q = window.QUARTERMASTER; if (!PK || !PK.place || !Q || !Q.runs) return;
  const W = 768, HT = 1376, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const money = (n) => "$" + Math.round(Math.abs(n)).toLocaleString("en-US");

  /* ---------- the office (painting px of the 768 x 1376 picture, traced 22 Dec 2026 on world_quartermaster.webp) ---------- */
  const TABLE = [[385, 905], [710, 915], [755, 985], [345, 938]];
  const HOME = [560, 905];   /* the peak on the map: home on the mountain */
  const ENDS = { bakersfield: [700, 925], valencia: [470, 960], la: [380, 948], local: [600, 945], ship: null };
  const ROAD = [[203, 752], [212, 768], [232, 782], [250, 792], [238, 806], [222, 820], [232, 838], [250, 852]].map(([x, y]) => uv(x, y));
  const ROAD_HIT = [[185, 740], [270, 740], [270, 865], [185, 865]].map(([x, y]) => uv(x, y));
  const SHELF_ROWS = [685, 725, 765, 805], SHELF_X = [452, 590], SHELVES = [[445, 670], [665, 670], [665, 840], [445, 840]].map(([x, y]) => uv(x, y));
  const PAN_DRIVE = uv(140, 988), PAN_SHIP = uv(272, 983), SCALE = [[100, 860], [310, 860], [310, 1030], [100, 1030]].map(([x, y]) => uv(x, y));
  const CASES = [[335, 960], [750, 985], [750, 1120], [335, 1070]].map(([x, y]) => uv(x, y));
  const OFFICE_MOTES = Array.from({ length: 18 }, (_, i) => ({
    u: 0.08 + ((i * 0.193 + 0.05) % 0.84),
    v: 0.20 + ((i * 0.251 + 0.08) % 0.56),
    r: 0.9 + (i % 3) * 0.45,
    sp: 0.008 + (i % 4) * 0.003,
    ph: i * 1.41,
    gold: i < 7,
  }));
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q2) => { let c = false; for (let i = 0, j = Q2.length - 1; i < Q2.length; j = i++) { const a = Q2[i], b = Q2[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const tab = (id, sel) => { const b = document.getElementById(id); if (b) b.click(); requestAnimationFrame(() => { const el = sel && document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); }); };
  const SHORT = { bakersfield: "Bakersfield", valencia: "Valencia", local: "Local", la: "Greater LA", ship: "Shipped" };
  const short = (c) => SHORT[c.id] || c.name.split("(")[0].replace(/ Valley Run| Run$| \/ .*$/g, "").trim();
  const today = () => PK.day();
  const days = (iso) => Math.round((new Date(iso + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5);

  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }

  function read() {
    const stops = Q.stops(), runs = Q.runs(), low = Q.low(), D = Q.data();
    const by = {}; for (const c of Q.corridors) by[c.id] = stops.filter((s) => s.corridor === c.id);
    const busiest = Q.corridors.filter((c) => c.roundTripMiles > 0).sort((a, b) => by[b.id].length - by[a.id].length)[0];
    const v = busiest && by[busiest.id].length ? Q.verdict(busiest.id, by[busiest.id].length) : null;
    const next = runs.find((r) => !r.ranAt && r.date >= today()), due = runs.filter((r) => !r.ranAt && r.date <= today());
    return { stops, runs, low, by, busiest, v, next, due, filter: D.filter };
  }
  let PL = null, flash = -9;

  const scene = {
    label: "The supply office at night. The map on the table lights a route for each valley corridor with stops queued on it; boxes on the shelves glow amber for consumables below par; headlights run down the pass road when a run is planned this week; the scale glows on the side that wins, drive or ship. Tap a route for its stops, the road to plan a run, the shelves for stock, the scale for the math, the cases to queue a stop.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) return; flash = S.t;
      if (h.cor) { tab("t-runs"); Q.selectCorridor(h.cor); PL.refresh(); requestAnimationFrame(() => { const el = document.getElementById("qm-corridors"); if (el && PK.reveal) PK.reveal(el); }); return; }
      if (h.what === "road") return openPlan();
      if (h.what === "shelves") return tab("t-stock", "#qm-stock-list");
      if (h.what === "scale") return tab("t-calc", "#qm-calc-out");
      if (h.what === "cases") return openQueue();
    },
    draw(g, S) {
      const X = read(), t = S.t, k = S.per(1 / W);
      /* the map: a route per corridor with stops on it */
      const home = scr(S, uv(...HOME));
      g.save(); g.globalCompositeOperation = "lighter"; const hg = g.createRadialGradient(home[0], home[1], 0, home[0], home[1], Math.max(10, 26 * k)); hg.addColorStop(0, `rgba(160,255,240,${0.55 * S.fade})`); hg.addColorStop(1, "rgba(120,240,230,0)"); g.fillStyle = hg; g.fillRect(home[0] - 40, home[1] - 40, 80, 80);
      if (!S.still) {
        const ph = (t * 0.28) % 1, rr = (8 + ph * 42) * Math.max(0.7, k * 1.2);
        g.strokeStyle = `rgba(140,255,235,${(0.32 * (1 - ph) * S.fade).toFixed(3)})`; g.lineWidth = 1.2;
        g.beginPath(); g.ellipse(home[0], home[1], rr, rr * 0.44, 0, 0, Math.PI * 2); g.stroke();
      }
      g.restore();
      const placed = [];
      for (const c of Q.corridors) {
        const end = ENDS[c.id]; if (!end) continue;
        const n = X.by[c.id].length, on = X.filter === c.id, e = scr(S, uv(...end)), mid = [(home[0] + e[0]) / 2, Math.min(home[1], e[1]) - 10 * k];
        if (!n && !on) { g.save(); g.globalAlpha = 0.5 * S.fade; g.setLineDash([3, 5]); g.strokeStyle = "#9fe9e0"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(home[0], home[1]); g.quadraticCurveTo(mid[0], mid[1], e[0], e[1]); g.stroke(); g.restore();
          /* an empty corridor still names where it goes, where its name fits */
          const lab = short(c); g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(lab).width + 16, x = clamp(e[0] - w / 2, 6, S.w - w - 6), y = e[1] + 8;
          if (!covered(S, x, y, w, 24) && !placed.some((b) => x < b[0] + b[2] + 4 && x + w > b[0] - 4 && y < b[1] + 28 && y + 24 > b[1] - 4)) { placed.push([x, y, w]); g.fillStyle = "rgba(6,16,18,.80)"; g.beginPath(); g.roundRect(x, y, w, 24, 12); g.fill(); g.strokeStyle = "rgba(159,233,224,.36)"; g.lineWidth = 1; g.stroke(); g.fillStyle = "#bfe9e2"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(lab, x + 8, y + 12.5); }
          g.restore(); continue; }
        g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.shadowColor = on ? "#ffd27a" : "#6ff0e0"; g.shadowBlur = 10;
        g.strokeStyle = on ? `rgba(255,214,140,${0.95 * S.fade})` : `rgba(130,250,235,${0.8 * S.fade})`; g.lineWidth = Math.max(2, 3.2 * k); g.beginPath(); g.moveTo(home[0], home[1]); g.quadraticCurveTo(mid[0], mid[1], e[0], e[1]); g.stroke();
        if (!S.still) { const u = (t * 0.35 + c.id.length * 0.17) % 1, a = 1 - u, px = a * a * home[0] + 2 * a * u * mid[0] + u * u * e[0], py = a * a * home[1] + 2 * a * u * mid[1] + u * u * e[1]; g.fillStyle = `rgba(255,255,255,${0.9 * S.fade})`; g.beginPath(); g.arc(px, py, 2.2, 0, Math.PI * 2); g.fill(); }
        g.restore();
        /* the count at the route's end */
        const lab = `${short(c)} · ${n}`;
        g.save(); g.globalAlpha = S.fade; g.font = `${on ? 700 : 600} 13px ${SANS}`; const w = g.measureText(lab).width + 16, x = clamp(e[0] - w / 2, 6, S.w - w - 6), y = e[1] + 8;
        if (!covered(S, x, y, w, 24)) { placed.push([x, y, w]); g.fillStyle = on ? "rgba(40,30,12,.9)" : "rgba(6,16,18,.84)"; g.beginPath(); g.roundRect(x, y, w, 24, 12); g.fill(); g.strokeStyle = on ? "rgba(255,210,122,.55)" : "rgba(140,255,235,.42)"; g.lineWidth = 1; g.stroke(); g.fillStyle = on ? "#ffd27a" : "#a8fff0"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(lab, x + 8, y + 12.5); }
        g.restore();
      }
      /* the shelves: one amber light per consumable below par */
      const nLow = Math.min(X.low.length, 12);
      for (let i = 0; i < nLow; i++) {
        const row = SHELF_ROWS[i % 4], col = SHELF_X[0] + ((SHELF_X[1] - SHELF_X[0]) * (Math.floor(i / 4) + 0.5)) / 3, q = scr(S, uv(col, row + 10)), r = Math.max(8, 16 * k) * (S.still ? 1 : 0.85 + 0.15 * Math.sin(t * 2 + i));
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); gr.addColorStop(0, `rgba(255,180,80,${0.75 * S.fade})`); gr.addColorStop(1, "rgba(255,160,60,0)"); g.fillStyle = gr; g.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); g.restore();
      }
      if (X.low.length) { const q = scr(S, uv(520, 845)), lab = `${X.low.length} below par`; g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(lab).width + 16, x = clamp(q[0] - w / 2, 6, S.w - w - 6); if (!covered(S, x, q[1], w, 24)) { g.fillStyle = "rgba(20,12,4,.86)"; g.beginPath(); g.roundRect(x, q[1], w, 24, 12); g.fill(); g.strokeStyle = "rgba(255,207,138,.44)"; g.lineWidth = 1; g.stroke(); g.fillStyle = "#ffcf8a"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(lab, x + 8, q[1] + 12.5); } g.restore(); }
      /* the pass road: headlights come down it when a run is planned within the week */
      const soon = X.next && days(X.next.date) <= 7, pts = ROAD.map((p) => scr(S, p));
      if (soon || X.due.length) {
        const L = pts.length - 1, cars = S.still ? [0.5] : [(t * 0.08) % 1, (t * 0.08 + 0.5) % 1];
        for (const u of cars) { const f = u * L, i = Math.min(L - 1, Math.floor(f)), a = pts[i], b = pts[i + 1], q = [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)], r = Math.max(5, 9 * k);
          g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); gr.addColorStop(0, `rgba(255,236,190,${0.95 * S.fade})`); gr.addColorStop(1, "rgba(255,220,160,0)"); g.fillStyle = gr; g.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); g.restore(); }
      }
      /* the scale: the pan that wins glows, drive on the left, ship on the right */
      if (X.v) { const pan = scr(S, X.v.recommendation === "ship" ? PAN_SHIP : PAN_DRIVE), r = Math.max(16, 44 * k) * (S.still ? 1 : 1 + 0.06 * Math.sin(t * 1.5)); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(pan[0], pan[1], 0, pan[0], pan[1], r); gr.addColorStop(0, `rgba(255,214,140,${(0.5 + 0.3 * Math.exp(-(t - flash) * 2)) * S.fade})`); gr.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gr; g.fillRect(pan[0] - r, pan[1] - r, r * 2, r * 2); g.restore(); }
      /* subtle terrain-teal & desk-lamp motes drifting in the supply office (skipped under reduced motion) */
      if (!S.still) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (const m of OFFICE_MOTES) {
          const dv = (m.v - ((t * m.sp) % 0.56) + 0.56) % 0.56 + 0.20;
          const mx = (m.u + 0.01 * Math.sin(t * 0.52 + m.ph)) * S.w;
          const my = dv * S.h;
          const a = (0.11 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.05 + m.ph))) * S.fade;
          g.fillStyle = m.gold ? `rgba(255,216,148,${a.toFixed(3)})` : `rgba(128,245,226,${a.toFixed(3)})`;
          g.beginPath(); g.arc(mx, my, m.r, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
    },
  };
  function hit(x, y, S) {
    const home = scr(S, uv(...HOME));
    for (const c of Q.corridors) { const end = ENDS[c.id]; if (!end) continue; const e = scr(S, uv(...end)); if (Math.hypot(e[0] - x, e[1] - y - 10) < 28) return { cor: c.id }; }
    if (inside(x, y, TABLE.map((p) => scr(S, uv(...p))))) { let best = null, bd = 1e9; for (const c of Q.corridors) { const end = ENDS[c.id]; if (!end) continue; const e = scr(S, uv(...end)), d = Math.hypot(e[0] - x, e[1] - y); if (d < bd && Math.hypot(home[0] - x, home[1] - y) > 6) { bd = d; best = c.id; } } if (best) return { cor: best }; }
    if (inside(x, y, ROAD_HIT.map((p) => scr(S, p)))) return { what: "road" };
    if (inside(x, y, SHELVES.map((p) => scr(S, p)))) return { what: "shelves" };
    if (inside(x, y, SCALE.map((p) => scr(S, p)))) return { what: "scale" };
    if (inside(x, y, CASES.map((p) => scr(S, p)))) return { what: "cases" };
    return null;
  }

  /* ---------- the next thing ---------- */
  function now() {
    const X = read(), cor = (id) => Q.corridors.find((c) => c.id === id);
    /* what was just done, with Undo, until the next step (or five minutes) */
    if (last && Date.now() - last.at < 3e5) return { kicker: last.kicker, title: last.title, sub: last.sub, action: last.again.label, go: () => { const g = last.again.go; last = null; g(); }, also: { label: "Undo", go: () => { const u = last && last.undo; last = null; if (u) u(); PK.toast("Put back as it was."); PL.refresh(); } } };
    last = null;
    if (X.due.length) { const r = X.due[0], c = cor(r.corridor), n = X.by[r.corridor].length; return { kicker: `Valley run · ${r.date === today() ? "today" : r.date}`, title: `Did you make the ${short(c)} run?`, sub: n ? `${n} stop${n === 1 ? "" : "s"} on it. Done ticks them off as picked up and takes the run off your calendar.` : "Done takes the run off your calendar.", action: "Done the run", go: () => ranRun(r, c), also: { label: "Your errands", go: () => tab("t-runs", "#qm-corridors") } }; }
    if (X.filter && X.filter !== "all") { const c = cor(X.filter), n = X.by[c.id].length, v = c.roundTripMiles > 0 && n ? Q.verdict(c.id, n) : null; return { kicker: `${short(c)} · ${c.roundTripMiles ? c.roundTripMiles + " miles there and back" : "delivered"}`, title: n ? `${n} stop${n === 1 ? "" : "s"} on this route` : "Nothing queued on this route", sub: v ? `Driving it costs about ${money(v.tripCost)}; delivery would be ${money(v.shippingFee)}, so ${v.recommendation === "ship" ? "shipping wins" : "the drive wins"}.` : c.hubs, action: n && c.roundTripMiles ? "Plan this run" : "Queue a stop", go: () => (n && c.roundTripMiles ? openPlan(c.id) : openQueue(c.id)), also: { label: "Every route", go: () => Q.selectCorridor(c.id) } }; }
    if (X.next) { const c = cor(X.next.corridor), n = X.by[X.next.corridor].length, d = days(X.next.date); return { kicker: `Next valley run · ${d === 1 ? "tomorrow" : `in ${d} days`}`, title: `${short(c)} on ${X.next.date}`, sub: n ? `${n} stop${n === 1 ? "" : "s"} queued for it${X.next.note ? ` · ${X.next.note}` : ""}.` : `Nothing queued for it yet${X.next.note ? ` · ${X.next.note}` : ""}.`, action: n ? "Copy the run sheet" : "Queue a stop", go: n ? () => { const b = document.getElementById("qm-copy-aisle"); if (b) b.click(); } : () => openQueue(X.next.corridor), also: n ? { label: "Queue a stop", go: () => openQueue(X.next.corridor) } : { label: "Your errands", go: () => tab("t-runs", "#qm-queue") } }; }
    if (X.stops.length && X.busiest && X.by[X.busiest.id].length) { const n = X.by[X.busiest.id].length, ship = X.v && X.v.recommendation === "ship", plan = () => openPlan(X.busiest.id), calc = () => tab("t-calc", "#qm-calc-out");
      /* when shipping wins, the gold button says so and opens the comparison; planning the drive anyway stays one tap away */
      return { kicker: `${X.stops.length} stop${X.stops.length === 1 ? "" : "s"} queued`, title: `${n} on the ${short(X.busiest)} route`, sub: X.v ? (ship ? `Driving down costs about ${money(X.v.tripCost)} and shipping is cheaper. Wait for more stops, or have it delivered.` : `Driving down costs about ${money(X.v.tripCost)} and beats delivery. Pick a day and it goes on your calendar.`) : "Pick a day and it goes on your calendar.", action: ship ? "Compare shipping" : "Plan the run", go: ship ? calc : plan, also: ship ? { label: "Plan it anyway", go: plan } : { label: "Queue a stop", go: () => openQueue(X.busiest.id) } }; }
    if (X.low.length) return { kicker: "Below par", title: `${X.low[0].name} is running low`, sub: `${X.low.length} thing${X.low.length === 1 ? "" : "s"} below the least you want on the shelf. Queue a restock and it rides the next run.`, action: "Open stock", go: () => tab("t-stock", "#qm-stock-list"), also: { label: "Queue a stop", go: () => openQueue() } };
    return { kicker: "The supply office", title: "What do you need from town?", sub: "Errands wait here until there are enough to make the drive down the pass worth it, or shipping wins.", action: "Queue a stop", go: () => openQueue(), also: { label: "Count your stock", go: () => tab("t-stock", "#qm-stock-form") } };
  }

  /* ---------- one step, in the room (22 Dec 2026, second room) ----------
     The gold button does the step here, under the painting: the fewest fields (what, and where in town), the rest under More. After
     saving, the map lights that route, the card says what changed, and Undo puts back exactly what was there. Writes go through
     window.QUARTERMASTER, the same as the forms below. */
  const h = PK.h, body = document.body;
  const stepEl = h("section.qm-step", { "aria-label": "One step", hidden: true });
  const nowEl = document.querySelector("[data-place-now]"); if (nowEl) nowEl.after(stepEl);
  let last = null;   // { kicker, title, sub, undo, again: { label, go }, at }
  const fieldOf = (label, input, hint) => h("label.qm-f", null, h("span", null, label), input, hint ? h("small", null, hint) : null);
  const more = (label, ...kids) => h("details.qm-smore", null, h("summary", null, label), h("div.qm-smore-in", null, ...kids));
  const chips = (name, list, on) => h("fieldset.qm-chips", null, h("legend", null, "Where in town"), ...list.map((c) => h("label.qm-chip", null, h("input", { type: "radio", name, value: c.id, checked: c.id === on ? true : null }), h("span", null, Q.name ? Q.name(c.id) : short(c)))));
  const lastCor = () => { const s = Q.stops(); return s.length ? s[s.length - 1].corridor : "bakersfield"; };
  function closeStep() { stepEl.hidden = true; stepEl.replaceChildren(); body.classList.remove("qm-stepping"); }
  function showStep(kicker, title, nodes, saveLabel, save) {
    last = null;
    const msg = h("p.qm-msg", { role: "status" });
    const ok = h("button.place-go", { type: "submit" }, saveLabel);
    const no = h("button.place-also", { type: "button", onclick: () => { closeStep(); PL.refresh(); } }, "Cancel");
    const form = h("form.place-card.qm-card", { novalidate: true }, h("p.place-kicker", null, kicker), h("h2.place-title", null, title), ...nodes, msg, h("div.place-acts", null, ok, no));
    form.addEventListener("submit", (e) => { e.preventDefault(); msg.textContent = ""; try { save(form); } catch (err) { msg.textContent = (err && err.message) || "That didn't save. Nothing changed."; } });
    stepEl.replaceChildren(form); stepEl.hidden = false; body.classList.add("qm-stepping");
    requestAnimationFrame(() => { try { stepEl.scrollIntoView({ block: "start" }); } catch (_) { stepEl.scrollIntoView(); } });
  }
  function done(rec) {
    closeStep(); last = { ...rec, at: Date.now() }; PL.refresh();
    /* back to the painting: the route on the map lights with its new count, and the card above says what changed */
    window.scrollTo({ top: 0, behavior: PL.scene && PL.scene.S && PL.scene.S.still ? "auto" : "smooth" });
  }
  function openQueue(corId) {
    const item = h("input", { name: "item", required: true, autocomplete: "off", placeholder: "e.g. deck screws, a 5 lb box", enterkeyhint: "done" });
    showStep("The supply office", "What do you need from town?", [
      fieldOf("What you need", item),
      chips("corridor", Q.corridors, corId || lastCor()),
      more("More: store, how many", fieldOf("Store", h("input", { name: "store", autocomplete: "off", placeholder: "e.g. Home Depot" })), fieldOf("How many", h("input", { name: "qty", type: "number", inputmode: "numeric", min: "1", max: "999", value: "1" }))),
    ], "Queue it", (f) => {
      const st = Q.addStop({ item: f.item.value, corridor: (f.querySelector("[name=corridor]:checked") || {}).value, store: f.store.value, qty: f.qty.value });
      const c = Q.corridors.find((x) => x.id === st.corridor), n = Q.stops().filter((x) => x.corridor === st.corridor).length;
      done({ kicker: "Queued", title: st.item, sub: c.roundTripMiles ? `On the ${short(c)} run${n > 1 ? ` with ${n - 1} other stop${n === 2 ? "" : "s"}` : ""}. Its route on the map is lit.` : `To be ${c.id === "ship" ? "shipped to the door" : "picked up " + short(c).toLowerCase()}.`, undo: () => Q.removeStop(st.id, true), again: { label: "Queue another", go: () => openQueue(st.corridor) } });
    });
  }
  function openPlan(corId) {
    const drive = Q.corridors.filter((c) => c.roundTripMiles > 0);
    const on = drive.some((c) => c.id === corId) ? corId : (drive.find((c) => Q.stops().some((s) => s.corridor === c.id)) || drive[0]).id;
    showStep("Plan a run", "When are you going down?", [
      fieldOf("Day", h("input", { name: "date", type: "date", required: true, min: today(), value: today() })),
      chips("corridor", drive, on),
      more("More: a note", fieldOf("Note", h("input", { name: "note", autocomplete: "off", placeholder: "e.g. Costco, then Home Depot" }))),
    ], "Put it on the calendar", (f) => {
      const r = Q.planRun({ corridor: (f.querySelector("[name=corridor]:checked") || {}).value, date: f.date.value, note: f.note.value });
      const c = Q.corridors.find((x) => x.id === r.corridor), n = Q.stops().filter((x) => x.corridor === r.corridor).length;
      done({ kicker: "On your calendar", title: `${short(c)} on ${r.date}`, sub: `${n ? `${n} stop${n === 1 ? "" : "s"} ride${n === 1 ? "s" : ""} on it` : "Nothing queued on it yet"}. Headlights come down the pass road in the window until then.`, undo: () => Q.unplanRun(r.id), again: { label: n ? "Copy the run sheet" : "Queue a stop", go: n ? () => { const b = document.getElementById("qm-copy-aisle"); if (b) b.click(); } : () => openQueue(r.corridor) } });
    });
  }
  function ranRun(r, c) {
    const res = Q.ranIt(r.id, true); if (!res) return;
    done({ kicker: "Run done", title: res.closed ? `${res.closed} stop${res.closed === 1 ? "" : "s"} picked up` : `The ${short(c)} run is done`, sub: res.closed ? `${res.items.slice(0, 3).join(" · ")}${res.items.length > 3 ? ` and ${res.items.length - 3} more` : ""}. Off the list and off your calendar.` : "Off your calendar.", undo: res.undo, again: { label: "Queue a stop", go: () => openQueue() } });
  }

  /* ---------- the shelves ---------- */
  function door(g, w, ht, d, col) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#14221f"); bg.addColorStop(1, "#060b0a"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = col || "#9ff0e0"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["stop", "Queue a stop", "Something you need from town", "t-runs", "#qm-stop-form", "M-26 -16h52v40h-52z M-26 -4h52 M-8 -26h16v10"],
    ["plan", "Plan a run", "A day on your calendar", "t-runs", "#qm-plan-form", "M-26 -24h52v50h-52z M-26 -10h52 M-14 -32v14 M14 -32v14"],
    ["calc", "Drive or ship", "What the trip really costs", "t-calc", "#qm-calc-out", "M-30 -6h60 M0 -30v54 M-30 -6l-8 18h16z M30 -6l-8 18h16z"],
    ["stock", "Stock", "What runs low before it runs out", "t-stock", "#qm-stock-list", "M-28 -28h56v56h-56z M-28 0h56 M-10 -14h20 M-10 14h20"],
    ["intake", "From the other rooms", "The house, emergency kit, selling, the car", "t-sync", "#qm-sync-out", "M-24 0h48 M10 -14l14 14l-14 14 M-24 -24v48"],
  ];
  function shelves() {
    const X = read();
    const stopItems = X.stops.slice(0, 12).map((s) => { const c = Q.corridors.find((x) => x.id === s.corridor) || Q.corridors[0]; return { id: s.id, title: s.item, sub: [short(c), s.store || null].filter(Boolean).join(" · "), art: { sig: "s" + s.id + s.corridor, draw: (g, w, ht) => door(g, w, ht, "M-26 -16h52v40h-52z M-26 -4h52 M-8 -26h16v10", "#ffd27a") }, open: () => { tab("t-runs"); Q.selectCorridor(s.corridor); } }; });
    return [
      stopItems.length ? { id: "queue", title: "Your errands", note: "What you need from town, by route", shape: "square", items: stopItems } : null,
      { id: "corridors", title: "The routes", note: "Where the errands go, and how far", shape: "square", items: Q.corridors.map((c) => ({ id: c.id, title: short(c), sub: c.roundTripMiles ? `${c.roundTripMiles} miles there and back · ${c.hubs}` : c.hubs, tag: X.by[c.id] && X.by[c.id].length ? String(X.by[c.id].length) : null, art: { sig: "c" + c.id + (X.by[c.id] || []).length, draw: (g, w, ht) => door(g, w, ht, c.roundTripMiles ? "M-30 22c18 -10 30 -34 60 -44 M-30 22a4 4 0 1 0 0.1 0 M30 -22a4 4 0 1 0 0.1 0" : "M-26 -16h52v40h-52z M-26 -4h52") }, open: () => openQueue(c.id) })) },
      { id: "tools", title: "The office", shape: "square", items: TOOLS.map(([id, t, sb, tb, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => (id === "stop" ? openQueue() : id === "plan" ? openPlan() : tab(tb, q)) })) },
    ];
  }

  /* the old picture (stage.js) sits with the queue now */
  const holder = PK.h("div.glass.qm-stagebox", { id: "qm-stagebox", "aria-label": "Mountain to valley" }, PK.h("h2", null, "Mountain to valley"), PK.h("p.sub", null, "Each route by its stops."), PK.h("div.qm-stage-frame"));
  const runs = document.getElementById("qm-more-in") || document.getElementById("p-runs"); if (runs) runs.append(holder);
  window.QM_STAGE_MOUNT = (o) => PK.inset(holder.querySelector(".qm-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The office's tools", note: "Your errands, runs, drive or ship, stock and what the other rooms need" } });
  Q.onChange(() => PL && PL.refresh());
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__qmRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), ends: ENDS, W, HT, openQueue, openPlan, step: () => (stepEl.hidden ? null : stepEl.querySelector(".place-title").textContent), last: () => last && last.title };
})();
