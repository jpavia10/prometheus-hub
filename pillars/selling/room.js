/* Agora's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the packing room at night: the desk under its lamp, the
   scale, a row of boxes on the floor, the van waiting at the open door. Every open item in the pipeline wears a shipping label on one
   of the painted boxes, its stage stamped on it: to list, listed (with the days it has been up), sold (with the ship-by date), on hold
   when the draft says it is blocked. Tap a box and the lamp swings onto it and the card under the painting gives its next step. The van's
   lights come on when something has shipped and its payout is still to confirm. Tap the scale for the fee and weight check, the desk to
   stage a new item. Reads the items through window.AGORA; every change goes through the page's own dialogs. */
(function () {
  "use strict";
  const PK = window.PK, A = window.AGORA, SEL = window.SELLING; if (!PK || !PK.place || !A || !SEL) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const money = (n) => "$" + (Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const reveal = (sel) => { const el = document.querySelector(sel); if (!el) return; if (PK.reveal) PK.reveal(el); else el.scrollIntoView({ block: "start" }); };
  const nice = (d) => { if (!d) return ""; const x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };

  /* ---------- the painted boxes (front faces, painting px, traced 22 Dec 2026 on world_selling.webp), the desk, scale, lamp, van ---------- */
  const R = (x0, y0, x1, y1) => [uv(x0, y0), uv(x1, y0), uv(x1, y1), uv(x0, y1)];
  const BOXES = [
    { id: "desk", face: R(335, 875, 440, 915), small: true },
    { id: "b3", face: R(468, 996, 575, 1124) },
    { id: "b4", face: R(594, 962, 700, 1085) },
    { id: "b2", face: R(386, 1038, 490, 1150) },
    { id: "b1", face: R(355, 1057, 440, 1192) },
    { id: "right", face: R(936, 1053, 1010, 1175) },
    { id: "top", face: R(626, 922, 709, 961), small: true },
  ];
  const LAMP = uv(340, 742), SCALE = R(410, 775, 470, 900), DESK = R(0, 860, 590, 960);
  const VAN = R(780, 710, 1070, 980), VLIGHTS = [uv(785, 866), uv(785, 891), uv(995, 870), uv(995, 896)];
  const scr = (S, Q) => Q.map((p) => S.at(p[0], p[1]));
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const grow = (Q, k) => { const cx = (Q[0][0] + Q[2][0]) / 2, cy = (Q[0][1] + Q[2][1]) / 2; return Q.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]); };

  /* ---------- the items, in the order they need you ---------- */
  const ORDER = { sold: 0, shipped: 1, listed: 2, staged: 3 };
  function open() {
    return A.items().filter((it) => it.stage !== "closed" && !(it.stage === "shipped" && it.busRecorded))
      .sort((a, b) => (ORDER[a.stage] ?? 9) - (ORDER[b.stage] ?? 9) || String(a.shipBy || "").localeCompare(String(b.shipBy || "")) || (A.blockerOf(a) ? 1 : 0) - (A.blockerOf(b) ? 1 : 0));
  }
  const onFloor = () => open().filter((it) => it.stage !== "shipped");
  const inVan = () => open().filter((it) => it.stage === "shipped");
  function stamp(it) {
    const b = A.blockerOf(it);
    if (it.stage === "sold") return { word: it.shipBy ? "Ship by " + nice(it.shipBy) : "Sold", tone: "gold" };
    if (it.stage === "listed") { const d = A.listedFor(it); return { word: d >= 7 ? `Listed ${d} days` : d === 0 ? "Listed today" : `Listed ${d} day${d === 1 ? "" : "s"}`, tone: d >= 7 ? "amber" : "teal" }; }
    if (b) return { word: b.state === "parked" ? "Parked" : "On hold", tone: "red" };
    return { word: "To list", tone: "kraft" };
  }
  const TONE = { gold: [244, 212, 148], amber: [255, 176, 72], teal: [110, 240, 230], red: [242, 140, 120], kraft: [222, 196, 150] };

  let sel = null, PL = null, swing = 1, lampTo = LAMP;
  const slotOf = (id) => { const i = onFloor().findIndex((x) => x.id === id); return i >= 0 && i < BOXES.length ? BOXES[i] : null; };
  function choose(id, S) { sel = id; swing = 0; const b = slotOf(id); if (b) { const f = b.face; lampTo = uv(((f[0][0] + f[2][0]) / 2) * W, ((f[0][1] + f[2][1]) / 2) * HT); } if (PL) PL.refresh(); }

  function label(g, S, Q, it, on) {
    const q = scr(S, Q), x0 = Math.min(q[0][0], q[3][0]), x1 = Math.max(q[1][0], q[2][0]), y0 = Math.min(q[0][1], q[1][1]), y1 = Math.max(q[2][1], q[3][1]);
    const fw = x1 - x0, fh = y1 - y0, lw = fw * 0.82, lh = Math.min(fh * 0.72, lw * 0.62), lx = x0 + (fw - lw) / 2, ly = y0 + (fh - lh) * 0.42;
    if (lw < 26) return;
    const st = stamp(it), c = TONE[st.tone];
    g.save(); g.globalAlpha = S.fade;
    g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 6; g.fillStyle = on ? "#fffaf0" : "rgba(244,238,226,.92)"; g.fillRect(lx, ly, lw, lh); g.shadowBlur = 0;
    g.fillStyle = `rgb(${c.join(",")})`; g.fillRect(lx, ly, lw, Math.max(4, lh * 0.2));
    const fs = clamp(lw / 7.5, 7, 14);
    if (fs < 11) {   /* a phone: the label is too small to read, so it is a blank shipping label in its state's colour, and the chosen box gets a readable tag */
      if (on) { g.strokeStyle = `rgba(${TONE.gold.join(",")},.95)`; g.lineWidth = 2; g.strokeRect(lx - 3, ly - 3, lw + 6, lh + 6); }
      g.restore();
      if (on) { const txt = `${A.cleanTitle(it)} · ${st.word}`; g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = Math.min(S.w - 16, g.measureText(txt).width + 20), x = clamp(lx + lw / 2 - w / 2, 8, S.w - w - 8), y = ly - 34;
        g.fillStyle = "rgba(10,8,6,.86)"; g.beginPath(); g.roundRect(x, y, w, 28, 14); g.fill(); g.strokeStyle = `rgba(${c.join(",")},.9)`; g.lineWidth = 1.5; g.stroke(); g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, x + 10, y + 14.5, w - 20); g.restore(); }
      return;
    }
    g.fillStyle = "#1b1206"; g.textAlign = "left"; g.textBaseline = "top"; g.font = `600 ${fs}px ${SANS}`;
    const words = A.cleanTitle(it).split(/\s+/), lines = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > lw - 8 && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    const room = Math.max(1, Math.floor((lh * 0.8 - fs * 1.1) / (fs * 1.1)));
    lines.slice(0, room).forEach((l, i) => { let s = l; if (i === room - 1 && lines.length > room) s = l.replace(/\s*\S*$/, "") + "…"; g.fillText(s, lx + 4, ly + lh * 0.24 + i * fs * 1.1, lw - 8); });
    g.font = `700 ${Math.max(7, fs * 0.82)}px ${SANS}`; g.fillStyle = `rgb(${c.map((v) => Math.round(v * 0.45)).join(",")})`; g.textBaseline = "bottom"; g.fillText(st.word, lx + 4, ly + lh - 3, lw - 8);
    if (on) { g.strokeStyle = `rgba(${TONE.gold.join(",")},.95)`; g.lineWidth = 2; g.strokeRect(lx - 3, ly - 3, lw + 6, lh + 6); }
    g.restore();
  }

  const scene = {
    label: "The packing room at night. Each box on the floor wears the label of one item you are selling, its stage stamped on it. Tap a box for its next step; tap the scale for the fee and weight check, the desk to stage a new item.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) return;
      if (h.item) return choose(h.item.id, S);   /* a tap picks the box; marking it sold or shipped is the card's gold button, never a second tap */
      if (h.what === "van") return reveal(inVan().length ? "#s-list" : "#s-sum");
      if (h.what === "scale") return reveal("#s-comp-v2");
      if (h.what === "desk") return reveal("#s-form");
    },
    draw(g, S) {
      const t = S.t, floor = onFloor(), van = inVan();
      swing = S.still ? 1 : Math.min(1, swing + S.dt * 1.6);
      /* the lamp's pool on the chosen box */
      const lp = S.at(lampTo[0], lampTo[1]), lr = S.per(0.16);
      if (sel) { g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(lp[0], lp[1], 0, lp[0], lp[1], lr); gr.addColorStop(0, `rgba(255,200,120,${0.32 * swing * S.fade})`); gr.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = gr; g.fillRect(lp[0] - lr, lp[1] - lr, lr * 2, lr * 2); g.restore(); }
      /* the lamp itself breathes */
      const lm = S.at(LAMP[0], LAMP[1]), mr = S.per(0.05) * (1 + (S.still ? 0 : 0.06 * Math.sin(t * 1.3)));
      g.save(); g.globalCompositeOperation = "lighter"; const lg = g.createRadialGradient(lm[0], lm[1], 0, lm[0], lm[1], mr); lg.addColorStop(0, `rgba(255,214,150,${0.5 * S.fade})`); lg.addColorStop(1, "rgba(255,200,130,0)"); g.fillStyle = lg; g.fillRect(lm[0] - mr, lm[1] - mr, mr * 2, mr * 2); g.restore();
      /* the labels */
      const all = open(), shown = (sel && all.find((x) => x.id === sel)) || all.find((x) => !A.blockerOf(x)) || all[0];   /* the one the card is about */
      floor.slice(0, BOXES.length).forEach((it, i) => label(g, S, BOXES[i].face, it, !!shown && it.id === shown.id));
      /* the van: lights on when something shipped is waiting on its payout */
      if (van.length) { g.save(); g.globalCompositeOperation = "lighter"; const k = S.still ? 0.8 : 0.6 + 0.4 * Math.sin(t * 2.2); for (const v of VLIGHTS) { const p = S.at(v[0], v[1]), r = S.per(0.045); const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, `rgba(255,170,90,${0.7 * k * S.fade})`); gr.addColorStop(1, "rgba(255,150,70,0)"); g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); } g.restore();
        pill(g, S, VAN, `${van.length} shipped · payout to confirm`); }
      if (!floor.length && !van.length) pill(g, S, DESK, "Nothing in the pipeline yet · tap the desk to stage an item");
      else if (floor.length > BOXES.length) pill(g, S, R(240, 1200, 700, 1240), `${floor.length - BOXES.length} more on the shelves below`);
    },
  };
  function pill(g, S, Q, text) {
    const q = scr(S, Q), cx = (q[0][0] + q[2][0]) / 2, y = Math.min(q[0][1], q[1][1]) - 10;
    g.save(); g.globalAlpha = S.fade; g.font = `500 13px ${SANS}`; const w = Math.min(S.w - 16, g.measureText(text).width + 22), x = clamp(cx - w / 2, 8, S.w - w - 8);
    g.fillStyle = "rgba(8,10,14,.78)"; g.beginPath(); g.roundRect(x, y - 30, w, 30, 15); g.fill(); g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(text, x + 11, y - 15, w - 22); g.restore();
  }
  function hit(x, y, S) {
    const floor = onFloor();
    for (let i = 0; i < Math.min(floor.length, BOXES.length); i++) if (inside(x, y, scr(S, grow(BOXES[i].face, BOXES[i].small ? 1.6 : 1.15)))) return { item: floor[i] };
    if (inside(x, y, scr(S, SCALE))) return { what: "scale" };
    if (inside(x, y, scr(S, VAN))) return { what: "van" };
    if (inside(x, y, scr(S, DESK))) return { what: "desk" };
    return null;
  }

  /* ---------- the next step for one item ---------- */
  function step(it) {
    const b = A.blockerOf(it), name = A.cleanTitle(it);
    if (it.stage === "sold") return { title: `Ship ${name}`, sub: [it.shipBy ? "Ship by " + nice(it.shipBy) : null, it.soldPrice != null ? "sold for " + money(it.soldPrice) : null].filter(Boolean).join(" · "), action: "Mark it shipped", go: () => A.advance(it, "shipped") };
    if (it.stage === "shipped") return { title: `Confirm the payout for ${name}`, sub: "Once the money has arrived. It goes on the money bus, nothing is moved.", action: it.orderVersion === 1 ? "Confirm payout" : "Open the pipeline", go: () => (it.orderVersion === 1 ? A.recordPayout(it) : reveal("#s-list")) };
    if (it.stage === "listed") { const d = A.listedFor(it); return { title: d >= 7 ? `${name} has been up ${d} days` : `${name} is listed`, sub: d >= 7 ? "Relist it, or lower the price, to bring it back to the top." : `Listed ${d === 0 ? "today" : d + " day" + (d === 1 ? "" : "s") + " ago"} at ${money(it.price)}.`, action: d >= 7 ? "I relisted it" : "Mark it sold", go: () => (d >= 7 ? A.relist(it) : A.advance(it, "sold")) }; }
    if (b) return { title: b.state === "parked" ? `${name} is parked` : `Before listing ${name}`, sub: b.text, action: "Write the listing text", go: () => { A.copy(it); reveal("#s-copy-box"); } };
    return { title: `List ${name}`, sub: `Asking ${money(it.price)}${SEL.predicted(it) != null ? ", you keep about " + money(SEL.predicted(it)) : ""}.`, action: "Write the listing text", go: () => { A.copy(it); reveal("#s-copy-box"); } };
  }
  function now() {
    const all = open(), it = (sel && all.find((x) => x.id === sel)) || all.find((x) => !A.blockerOf(x)) || all[0];
    if (!it) return { kicker: "The packing room", title: "Stage the first thing to sell", sub: "Shipping only. Each item gets a box here once it is staged.", action: "Stage an item", go: () => reveal("#s-form") };
    const s = step(it), st = stamp(it);
    const alt = it.stage === "staged" && !A.blockerOf(it) ? { label: "Mark it listed", go: () => A.advance(it, "listed") } : { label: "Stage another", go: () => reveal("#s-form") };
    return { kicker: `${st.word} · ${it.batch || "the pipeline"}`, ...s, also: alt };
  }

  /* ---------- the shelves ---------- */
  function boxCard(g, w, ht, it) {
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#5a4129"); bg.addColorStop(1, "#2a1d12"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = w / 30; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, ht * 0.18); g.stroke();
    label(g, { at: (u, v) => [u * w, v * ht], fade: 1 }, [[0.1, 0.24], [0.9, 0.24], [0.9, 0.86], [0.1, 0.86]], it, false);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#2a2016"); bg.addColorStop(1, "#0b0907"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#f4d494"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["stage", "Stage an item", "Price, fee and what you keep", "#s-form", "M-30 -10h60v40h-60z M-30 -10l10 -18h40l10 18 M0 -28v18"],
    ["copy", "Listing text", "Shipping-only copy, ready to paste", "#s-copy-box", "M-24 -30h40l10 10v50h-50z M-14 -6h28 M-14 6h28 M-14 18h18"],
    ["goal", "The $20,000 payoff", "What this batch covers", "#s-goal", "M0 -30a30 30 0 1 0 .1 0 M0 -30v30l20 14"],
    ["sum", "Pipeline totals", "Expected and banked", "#s-sum", "M-30 26v-20 M-10 26v-36 M10 26v-26 M30 26v-48"],
    ["stale", "Relist radar", "Listings up a week or more", "#s-stale", "M0 0m-28 0a28 28 0 1 0 56 0a28 28 0 1 0 -56 0 M0 0l20 -16"],
    ["drift", "Predicted against actual", "How close the estimates were", "#s-drift", "M-34 16l18 -16l14 10l26 -26 M18 -16h10v10"],
    ["fees", "Fees and box weight", "Every marketplace that ships", "#s-comp-v2", "M-30 20h60 M0 20v-44 M-26 -14h52 M-26 -14l-10 22h20z M26 -14l-10 22h20z"],
    ["supplies", "Shipping supplies", "Boxes, mailers, tape on hand", "#s-sup-form", "M-28 -12h56v40h-56z M-28 -12l28 -16l28 16"],
    ["batches", "Batches", "Net by batch", "#s-batches", "M-28 -24h56v14h-56z M-28 -4h56v14h-56z M-28 16h56v14h-56z"],
  ];
  function shelves() {
    const all = open();
    return [
      all.length ? { id: "items", title: "In the pipeline", note: "The ones that need you first", shape: "square", items: all.map((it) => ({ id: it.id, title: A.cleanTitle(it), sub: `${stamp(it).word} · ${money(it.price)}`, art: { sig: "i" + it.id + it.stage + stamp(it).word + it.title.length, draw: (g, w, ht) => boxCard(g, w, ht, it) }, open: () => { choose(it.id); window.scrollTo({ top: 0, behavior: "smooth" }); } })) } : null,
      { id: "tools", title: "The packing room", shape: "square", items: TOOLS.map(([id, t, s, q, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => reveal(q) })) },
    ];
  }

  /* the old picture (stage.js: the pipeline from staged to closed) lives with the tools now */
  const box = PK.h("section.glass.s-stagebox", { id: "s-stagebox", "aria-label": "The pipeline" }, PK.h("h2", null, "The pipeline, staged to closed"), PK.h("div.s-stage-frame"));
  const app = document.getElementById("app"); if (app) { const list = document.getElementById("s-list"); const at = list && list.closest(".glass"); if (at) at.before(box); else app.append(box); }
  window.AGORA_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".s-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The packing room's tools", note: "Staging, listing text, totals, the relist radar, fees, supplies and batches" } });
  /* an item just staged comes to the front: its box is chosen and the card gives its next step */
  let known = new Set(A.items().map((x) => x.id));
  addEventListener("pk:store", () => { const ids = A.items().map((x) => x.id), fresh = ids.filter((id) => !known.has(id)); known = new Set(ids); if (fresh.length) choose(fresh[fresh.length - 1]); else if (PL) PL.refresh(); });
  window.__agoraRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), boxes: BOXES, sel: () => sel, floor: () => onFloor().map((x) => x.id), choose };
})();
