/* Hermes's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the post room: a wall of glass post boxes under a skylight,
   a pneumatic tube along the ceiling, a griffin weather vane. Each open item on his board is one box in the wall, lit in the colour of
   what it asks (gold a bill to pay, white an answer owed, violet waiting on someone, teal read later), pulsing red once it is late; the
   wall's other boxes stay dark. A new item arrives as a capsule down the tube into its box. Tap a lit box for the item and its next
   step, the vane for the phishing screener. Reads window.HERMES; every change goes through the board's own buttons. */
(function () {
  "use strict";
  const PK = window.PK, M = window.HERMES; if (!PK || !PK.place || !M || !M.open) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const money = (n) => "$" + (+n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ---------- the wall of boxes, the tube and the vane (painting px, traced 22 Dec 2026 on world_hermes.webp) ---------- */
  const X0 = 83, CW = 35.4, COLS = 26, Y0 = 725, RH = 36.2, ROWS = 11;
  const cellQuad = (c, r) => { const x = X0 + c * CW + 3, y = Y0 + r * RH + 3; return [uv(x, y), uv(x + CW - 6, y), uv(x + CW - 6, y + RH - 6), uv(x, y + RH - 6)]; };
  const PAINTED = [[7, 1], [21, 1], [16, 3], [2, 6], [9, 8], [14, 7], [18, 9]];   // boxes the painter lit, dimmed so only his items glow
  const TUBE = [[1080, 530], [700, 530], [470, 530], [452, 540], [444, 560], [444, 700], [444, 725]].map(([x, y]) => uv(x, y));
  const VANE = uv(550, 430);
  const TONE = { pay: [255, 206, 120], reply: [230, 240, 255], wait: [190, 160, 255], read: [120, 230, 220] };
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const tab = (id, sel) => { const b = document.getElementById(id); if (b && b.getAttribute("aria-selected") !== "true") b.click(); requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); }); };

  /* each item keeps its own box: a spot picked from its id, in the middle of the wall, the next free one if taken */
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  function places(items) {
    const used = new Set(PAINTED.map(([c, r]) => c + "," + r)), out = new Map();
    for (const m of items) {
      let k = hash(m.id || m.from + m.about), c, r, tries = 0;
      do { c = 3 + (k % 20); r = 1 + ((k >>> 8) % 9); k = Math.imul(k ^ (k >>> 13), 1597334677) >>> 0; tries++; } while (used.has(c + "," + r) && tries < 400);
      used.add(c + "," + r); out.set(m.id, [c, r]);
    }
    return out;
  }

  let PL = null, sel = null, flash = -9, capsule = null;
  /* gentle skylight motes drifting over the glass post boxes (skipped under reduced motion) */
  const skySprite = (() => { const c = document.createElement("canvas"); c.width = c.height = 40; const ctx = c.getContext("2d"), r = ctx.createRadialGradient(20, 20, 0, 20, 20, 20); r.addColorStop(0, "rgba(255,248,232,1)"); r.addColorStop(0.3, "rgba(210,232,255,.55)"); r.addColorStop(1, "rgba(190,220,255,0)"); ctx.fillStyle = r; ctx.fillRect(0, 0, 40, 40); return c; })();
  const skyMotes = Array.from({ length: 14 }, (_, k) => ({ u: 0.14 + ((k * 0.381966) % 0.72), v: 0.24 + ((k * 0.618034) % 0.34), r: 0.004 + (k % 3) * 0.0014, sp: 0.16 + (k % 4) * 0.05, ph: k * 1.31 }));
  const late = (m) => m.due && M.daysTo(m.due) < 0;
  const scene = {
    label: "The post room. Each open item on your board is a lit box in the wall: gold a bill to pay, white an answer owed, violet waiting on someone, teal read later, red once it is late. Tap a lit box for the item; tap the weather vane to check a message for a scam.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) { if (sel) { sel = null; if (PL) PL.refresh(); } return; }
      if (h.vane) return tab("t-add", "#hc-form");
      flash = S.t; sel = h.item.id; just = null; if (PL) PL.refresh();   /* a tap only picks the box: paying or closing it is the card's gold button, never a second tap */
    },
    draw(g, S) {
      const items = M.open(), pos = places(items), t = S.t;
      /* the painter's lit boxes go dark */
      for (const [c, r] of PAINTED) { const q = cellQuad(c, r).map((p) => scr(S, p)), cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, R = (q[1][0] - q[0][0]) * 1.4;
        g.save(); g.globalAlpha = 0.75 * S.fade; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, "rgba(12,20,34,.95)"); gr.addColorStop(0.55, "rgba(12,20,34,.7)"); gr.addColorStop(1, "rgba(12,20,34,0)"); g.fillStyle = gr; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.restore(); }
      /* his items */
      for (const m of items) {
        const [c, r] = pos.get(m.id), q = cellQuad(c, r).map((p) => scr(S, p)), col = late(m) ? [255, 100, 90] : TONE[m.kind] || TONE.read, on = sel === m.id;
        const k = S.still ? 1 : late(m) ? 0.6 + 0.4 * Math.sin(t * 4) : 0.85 + 0.15 * Math.sin(t * 1.3 + c);
        const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, w = q[1][0] - q[0][0], R = w * 1.8;
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, `rgba(${col.join(",")},${0.55 * k * S.fade})`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(cx - R, cy - R, R * 2, R * 2);
        g.fillStyle = `rgba(${col.join(",")},${0.75 * k * S.fade})`; g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fill(); g.restore();
        if (on) { g.save(); g.globalAlpha = S.fade; g.strokeStyle = "#fbf1dd"; g.lineWidth = 2; g.strokeRect(q[0][0] - 3, q[0][1] - 3, w + 6, q[2][1] - q[0][1] + 6); g.restore(); }
      }
      /* the selected item's tag over its box */
      const s = sel && items.find((m) => m.id === sel);
      if (s) { const [c, r] = pos.get(s.id), q = cellQuad(c, r).map((p) => scr(S, p)), cx = (q[0][0] + q[1][0]) / 2, top = q[0][1];
        const l1 = s.from, l2 = [M.KINDS[s.kind], s.amount ? money(s.amount) : null, s.due ? M.when(M.daysTo(s.due)) : null].filter(Boolean).join(" · ");
        g.save(); g.globalAlpha = S.fade; g.font = `600 15px ${SERIF}`; const w1 = g.measureText(l1).width; g.font = `500 13px ${SANS}`; const w2 = g.measureText(l2).width, bw = Math.min(S.w - 16, Math.max(w1, w2) + 24), x = clamp(cx - bw / 2, 8, S.w - bw - 8), y = top - 54;
        g.fillStyle = "rgba(6,12,22,.82)"; g.beginPath(); g.roundRect(x, y, bw, 46, 12); g.fill(); g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#fbf1dd"; g.font = `600 15px ${SERIF}`; g.fillText(l1, x + 12, y + 15, bw - 24); g.fillStyle = late(s) ? "#ff9a8a" : "#bfe6ff"; g.font = `500 13px ${SANS}`; g.fillText(l2, x + 12, y + 33, bw - 24); g.restore(); }
      /* a capsule down the tube into a new item's box */
      if (capsule && !S.still) {
        const u = (t - capsule.t0) / 1.6; if (u >= 1) capsule = null; else {
          const pts = TUBE.map((p) => scr(S, p)), L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
          let d = tot * (1 - Math.pow(1 - u, 2)), i = 0; while (i < L.length - 1 && d > L[i]) { d -= L[i]; i++; } const a = pts[i], b = pts[i + 1], f = Math.min(1, d / L[i]), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
          g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(x, y, 0, x, y, 26); gr.addColorStop(0, `rgba(${(TONE[capsule.kind] || TONE.read).join(",")},.95)`); gr.addColorStop(1, "rgba(200,220,255,0)"); g.fillStyle = gr; g.fillRect(x - 26, y - 26, 52, 52); g.restore();
        }
      }
      if (!S.still && S.fade > 0.01) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (const m of skyMotes) {
          const du = m.u + Math.sin(t * m.sp + m.ph) * 0.014, dv = m.v - ((t * m.sp * 0.01 + m.ph * 0.02) % 0.1), p = scr(S, [du, dv]), s = S.per(m.r);
          const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.55 + m.sp) + m.ph), 2);
          g.globalAlpha = tw * 0.28 * S.fade; g.drawImage(skySprite, p[0] - s, p[1] - s, s * 2, s * 2);
        }
        g.restore();
      }
      if (!items.length) { const p = scr(S, uv(540, 690)); g.save(); g.globalAlpha = S.fade; g.font = `500 14px ${SANS}`; const txt = "Nothing open. Log an item and it gets a box here.", w = g.measureText(txt).width + 28, x = clamp(p[0] - w / 2, 8, S.w - w - 8); g.fillStyle = "rgba(6,12,22,.82)"; g.beginPath(); g.roundRect(x, p[1] - 17, w, 34, 17); g.fill(); g.strokeStyle = "rgba(244,212,148,.42)"; g.lineWidth = 1; g.stroke(); g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, x + 14, p[1]); g.restore(); }
    },
  };
  function hit(x, y, S) {
    const v = scr(S, VANE); if (Math.hypot(v[0] - x, v[1] - y) < Math.max(30, S.per(0.05))) return { vane: true };
    const items = M.open(), pos = places(items);
    for (const m of items) { const [c, r] = pos.get(m.id), q = cellQuad(c, r).map((p) => scr(S, p)), cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, w = Math.max(22, q[1][0] - q[0][0]); if (Math.abs(x - cx) < w * 0.75 && Math.abs(y - cy) < w * 0.75) return { item: m }; }
    return null;
  }

  /* ---------- the next step for one item ---------- */
  function step(m) {
    const n = m.due ? M.daysTo(m.due) : null, jump = M.jumpOf(m);
    const sub = [M.KINDS[m.kind], m.amount ? money(m.amount) : null, m.due ? `by ${M.niceDate(m.due)} (${M.when(n)})` : null, M.boxName(m.box), jump ? `up ${jump.pct}% on the usual ${money(jump.avg)}` : null].filter(Boolean).join(" · ");
    if (m.kind === "pay" && m.amount > 0) return { title: `${m.from}: ${m.about}`, sub: sub + ". Record it once you have paid; nothing is paid from here.", action: "I paid it", go: () => handled(m, M.pay(m, true), "Paid") };
    if (m.kind === "reply") return { title: `${m.from}: ${m.about}`, sub, action: "Prepare a reply", go: () => M.reply(m) };
    return { title: `${m.from}: ${m.about}`, sub, action: "Mark it done", go: () => handled(m, M.done(m, true), "Done") };
  }
  /* one tap handles it: the box goes dark and the card says so, with Undo that puts it back exactly (app.js keeps the undo) */
  let just = null;   // { kind: "added" | "handled", m, undo, word }
  function handled(m, undo, word) { sel = null; just = { kind: "handled", m, undo, word }; if (PL) PL.refresh(); }
  addEventListener("hermes:saved", (e) => {
    const m = M.all().find((x) => x.id === (e.detail && e.detail.id)); if (!m) return;
    e.detail.shown = true; sel = m.id; just = { kind: "added", m, undo: () => M.undoAdd(m.id) }; if (PL) PL.refresh();
    try { scrollTo({ top: 0, behavior: "smooth" }); } catch (_) { scrollTo(0, 0); }
  });
  function now() {
    const items = M.open();
    if (just && just.kind === "added" && !items.some((m) => m.id === just.m.id)) just = null;            // undone, or handled elsewhere
    if (just && just.kind === "handled" && items.some((m) => m.id === just.m.id)) just = null;           // put back from the toast or the archive
    if (just && just.kind === "added") {
      const m = items.find((x) => x.id === just.m.id), j = just, st = step(m);
      return { kicker: "On the wall now", title: st.title, sub: st.sub.replace(/\. Record it once you have paid; nothing is paid from here\.$/, "") + ". Its box is lit above.", action: "Log another", go: () => { just = null; sel = null; if (PL) PL.refresh(); tab("t-add", "#h-log"); },
        also: { label: "Undo", go: () => { just = null; sel = null; j.undo(); if (PL) PL.refresh(); } } };
    }
    if (just && just.kind === "handled") {
      const j = just, next = items.filter(late)[0] || items.find((m) => m.due) || items[0];
      return { kicker: `${j.word}. Off the wall`, title: `${j.m.from}: ${j.m.about}`, sub: next ? `Next: ${next.from}, ${[M.KINDS[next.kind], next.due ? M.when(M.daysTo(next.due)) : null].filter(Boolean).join(", ").toLowerCase()}.` : "Nothing else is open.",
        action: next ? "Show the next one" : "Log an item", go: () => { just = null; if (next) sel = next.id; if (PL) PL.refresh(); if (!next) tab("t-add", "#h-log"); },
        also: { label: "Undo", go: () => { just = null; j.undo(); sel = j.m.id; if (PL) PL.refresh(); } } };
    }
    const s = sel && items.find((m) => m.id === sel);
    if (s) return { kicker: late(s) ? "Late" : M.KINDS[s.kind] || "On the board", ...step(s), also: { label: "Open the board", go: () => tab("t-board", "#l-" + s.kind) } };
    if (!items.length) return { kicker: "The post room", title: "Nothing open on the board", sub: "Log a bill, a reply you owe or something you are waiting on. Only one line, never the mail itself.", action: "Log an item", go: () => tab("t-add", "#h-log"), also: { label: "Is it a scam?", go: () => tab("t-add", "#hc-form") } };
    const l = items.filter(late), jumps = items.filter((m) => M.jumpOf(m)), first = l[0] || items.find((m) => m.due) || items[0];
    const kick = l.length ? `${l.length} late` : jumps.length ? `${jumps.length} bill${jumps.length === 1 ? "" : "s"} up 15% or more` : `${items.length} open`;
    return { kicker: kick, ...step(first), also: { label: "Log an item", go: () => tab("t-add", "#h-log") } };
  }

  /* ---------- the shelves ---------- */
  function boxCard(g, w, ht, m) {
    const col = late(m) ? [255, 100, 90] : TONE[m.kind] || TONE.read, bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#142336"); bg.addColorStop(1, "#05080e"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const gr = g.createRadialGradient(w / 2, ht * 0.42, 0, w / 2, ht * 0.42, w * 0.5); gr.addColorStop(0, `rgba(${col.join(",")},.8)`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.strokeRect(w * 0.28, ht * 0.22, w * 0.44, ht * 0.4);
    g.fillStyle = "#fbf1dd"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `600 ${Math.round(w / 8)}px ${SERIF}`; g.fillText(m.amount ? money(m.amount) : M.KINDS[m.kind] || "", w / 2, ht * 0.82, w * 0.9);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#16283c"); bg.addColorStop(1, "#05080e"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#bfe0ff"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["board", "Your board", "Everything open, by what it asks", "t-board", "#m-dispatch", "M-34 -26h68v52h-68z M-34 -6h68 M0 -26v52"],
    ["log", "Log an item", "One line, never the mail", "t-add", "#h-log", "M0 -30v60 M-30 0h60"],
    ["screen", "Is it a scam?", "Check a sender and subject, here only", "t-add", "#hc-form", "M0 -32l26 10v18c0 18 -12 28 -26 34c-14 -6 -26 -16 -26 -34v-18z"],
    ["search", "Gmail searches", "Find any bill in your inbox", "t-search", "#hermes-lanes", "M-8 -8m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0 M6 6l22 22"],
    ["lures", "Scams going round", "What this year's look like", "t-lures", "#hermes-lures", "M-20 -30v40a20 20 0 0 0 40 0 M20 10l8 -8"],
    ["done", "What you've handled", "Paid and done, with Reopen", "t-sylade", "#l-done", "M-26 0l16 16l36 -36"],
  ];
  /* the phishing advisories shipped with Hermes (phishing-lures.js), dated ones newest first: real things to read on a fresh device */
  const lures = () => (window.PHISHING_LURES || []).slice().sort((a, b) => String(b.published || "").localeCompare(String(a.published || ""))).slice(0, 10);
  function shelves() {
    const items = M.open();
    return [
      items.length ? { id: "open", title: "On the board", note: "Soonest first", shape: "square", items: items.map((m) => ({ id: m.id, title: m.from, sub: [m.about, m.due ? M.when(M.daysTo(m.due)) : null].filter(Boolean).join(" · "), art: { sig: "m" + m.id + m.kind + (late(m) ? "l" : "") + m.amount, draw: (g, w, ht) => boxCard(g, w, ht, m) }, open: () => { sel = m.id; if (PL) PL.refresh(); scrollTo({ top: 0, behavior: "smooth" }); } })) } : null,
      lures().length ? { id: "lures", title: "Scams going round", note: "Newest first, each with how to spot it", shape: "square", items: lures().map((l, i) => ({ id: "l" + (l.n || i), title: l.biller, sub: l.pattern, art: { sig: "lure" + (l.n || i), draw: (g, w, ht) => door(g, w, ht, "M-20 -30v40a20 20 0 0 0 40 0 M20 10l8 -8") }, open: () => tab("t-lures", "#hermes-lures") })) } : null,
      { id: "tools", title: "The post room", shape: "square", items: TOOLS.map(([id, t, s, tb, q, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => tab(tb, q) })) },
    ];
  }

  /* the old picture (stage.js) lives on the board now */
  const box = PK.h("section.glass.span-12.h-stagebox", { id: "h-stagebox", "aria-label": "The board at a glance" }, PK.h("h2", null, "The board at a glance"), PK.h("div.h-stage-frame"));
  const pane = document.getElementById("p-board"); if (pane) pane.append(box);
  window.HERMES_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".h-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The post room's tools", note: "Your board, logging, the scam check, Gmail searches and what you've handled" } });
  /* a new item arrives down the tube; any change refreshes the card */
  let known = new Set(M.all().map((m) => m.id));
  addEventListener("pk:store", () => { const all = M.all(), fresh = all.filter((m) => !known.has(m.id)); known = new Set(all.map((m) => m.id)); if (fresh.length && PL && PL.scene) { const m = fresh[fresh.length - 1]; capsule = { t0: PL.scene.S.t, kind: m.kind }; sel = m.id; } if (PL) PL.refresh(); });
  window.__hermesRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), cell: cellQuad, places: () => places(M.open()), sel: () => sel };
})();
