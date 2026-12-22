/* Forge's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the forge under the arch: four anvils glowing orange, white,
   cyan and violet, sparks rising off them, a board of little lights on the back wall and still water below. The four anvils are the
   four AIs the work goes to most (Gemini, Grok, Muse, ChatGPT): sparks fly off each as thick as its open tasks, red when one is late;
   the board is the work itself, a light for every task to do (in its AI's colour), red for a late one, white and pulsing for one that
   is delivered and not checked; the light through the arch's opening is the board's freshness, bright when Forge's file is recent and
   dim when it is old. Tap an anvil for that AI's card, the board for the tasks, the arch for how fresh it is. Reads window.FORGE; it
   draws and never contacts an AI. */
(function () {
  "use strict";
  const PK = window.PK, F = window.FORGE; if (!PK || !PK.place || !F) return;
  const W = 1080, HT = 1935, SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- the forge (painting px, traced 22 Dec 2026 on world_forge.webp) ---------- */
  const ANVILS = [
    { ai: "Gemini", c: uv(260, 760), col: [255, 150, 70] },
    { ai: "Grok", c: uv(430, 736), col: [235, 235, 245] },
    { ai: "Muse", c: uv(690, 736), col: [90, 225, 235] },
    { ai: "ChatGPT", c: uv(860, 764), col: [185, 140, 255] },
  ];
  const BOARD = { x0: 610, y0: 1074, x1: 905, y1: 1214, cols: 12, rows: 5 };
  const BOARD_HIT = [[584, 1034], [930, 1034], [930, 1244], [584, 1244]].map(([x, y]) => uv(x, y));
  const SKY = uv(540, 120);
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const reveal = (sel) => requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); });
  const COL = (ai) => (ANVILS.find((a) => a.ai === ai) || { col: [255, 214, 150] }).col;

  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  function pill(g, S, x, y, txt, col) { g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(txt).width + 16, X = clamp(x - w / 2, 6, S.w - w - 6); if (!covered(S, X, y, w, 24)) { g.fillStyle = "rgba(8,8,14,.84)"; g.beginPath(); g.roundRect(X, y, w, 24, 12); g.fill(); g.fillStyle = col || "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, X + 8, y + 12.5); } g.restore(); }

  function read() {
    const D = F.data(), per = {}; for (const p of D.per) per[p.ai] = p;
    const tasks = D.tasks.filter((t) => t.status === "todo" || t.status === "delivered");
    const order = { late: 0, delivered: 1, todo: 2 };
    const board = tasks.map((t) => ({ t, k: t.status === "delivered" ? "delivered" : t.late ? "late" : "todo" })).sort((a, b) => order[a.k] - order[b.k] || String(a.t.due || "9").localeCompare(String(b.t.due || "9")));
    const age = D.snapshot && D.snapshot.built ? (Date.now() - Date.parse(D.snapshot.built)) / 36e5 : null;
    return { D, per, board, age };
  }
  let PL = null, flash = -9, sparks = [];
  const scene = {
    label: "The forge under the arch. The four anvils are Gemini, Grok, Muse and ChatGPT, with sparks as thick as each one's open tasks, red when one is late; the board of lights on the wall is the work, a light for every task, red when late, white when delivered and not checked; the light through the arch is how fresh the board is. Tap an anvil for that AI, the board for the tasks, the arch for the freshness.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) return; flash = S.t;
      if (h.ai) return F.openAI && F.openAI(h.ai);
      if (h === "board") return reveal("#f-tasks");
      if (h === "sky") return reveal("#f-src");
    },
    draw(g, S) {
      const X = read(), t = S.t, k = S.per(1 / W);
      /* the arch's light: fresh or stale */
      { const c = scr(S, SKY), fresh = X.age == null ? 0.2 : X.age < 1 ? 1 : X.age < 12 ? 0.6 : 0.25, r = S.per(0.28); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(200,220,255,${0.22 * fresh * S.fade})`); gr.addColorStop(1, "rgba(180,200,255,0)"); g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); g.restore();
        const lab = X.age == null ? "The board could not be read" : `Board read ${F.ago(X.D.snapshot.built)}`; pill(g, S, c[0], c[1] + S.per(0.05), lab, X.age != null && X.age < 12 ? "#cfe0ff" : "#ffb0a0"); }
      /* the anvils: sparks as thick as each AI's open tasks */
      for (const A of ANVILS) {
        const p = X.per[A.ai] || { open: [], late: 0, delivered: 0 }, n = p.open.length, c = scr(S, A.c), hot = p.late > 0, col = hot ? [255, 90, 80] : A.col, glow = S.per(0.05 + Math.min(0.06, n * 0.006));
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], glow); gr.addColorStop(0, `rgba(${col.join(",")},${(0.35 + Math.min(0.4, n * 0.04)) * S.fade})`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(c[0] - glow, c[1] - glow, glow * 2, glow * 2); g.restore();
        if (!S.still && n && Math.random() < Math.min(0.9, 0.1 + n * 0.05) * S.dt * 30) sparks.push({ x: c[0] + (Math.random() - 0.5) * 20 * k, y: c[1] - 6, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 90, life: 1, col });
        pill(g, S, c[0], c[1] + S.per(0.04), `${A.ai} · ${n} to do${p.late ? ` · ${p.late} late` : ""}`, `rgb(${col.join(",")})`);
      }
      if (!S.still) { g.save(); g.globalCompositeOperation = "lighter"; sparks = sparks.filter((s) => (s.life -= S.dt * 0.8) > 0); for (const s of sparks) { s.x += s.vx * S.dt; s.y += s.vy * S.dt; s.vy += 40 * S.dt; g.fillStyle = `rgba(${s.col.join(",")},${s.life * S.fade})`; g.fillRect(s.x, s.y, 2, 2); } g.restore(); if (sparks.length > 300) sparks.splice(0, sparks.length - 300); }
      /* the board: a light for every task */
      const a = scr(S, uv(BOARD.x0, BOARD.y0)), b = scr(S, uv(BOARD.x1, BOARD.y1)), cw = (b[0] - a[0]) / (BOARD.cols - 1), rh = (b[1] - a[1]) / (BOARD.rows - 1), cap = BOARD.cols * BOARD.rows;
      g.save(); g.globalAlpha = 0.55 * S.fade; g.fillStyle = "#07070d"; g.fillRect(a[0] - cw * 0.7, a[1] - rh * 0.7, (b[0] - a[0]) + cw * 1.4, (b[1] - a[1]) + rh * 1.4); g.restore();
      X.board.slice(0, cap).forEach((x, i) => {
        const cx = a[0] + (i % BOARD.cols) * cw, cy = a[1] + Math.floor(i / BOARD.cols) * rh, col = x.k === "late" ? [255, 80, 80] : x.k === "delivered" ? [240, 245, 255] : COL(x.t.ai);
        const pulse = S.still ? 1 : x.k === "late" ? 0.6 + 0.4 * Math.sin(t * 5 + i) : x.k === "delivered" ? 0.7 + 0.3 * Math.sin(t * 2 + i) : 0.85 + 0.15 * Math.sin(t * 0.8 + i * 0.7), r = Math.max(3, Math.min(cw, rh) * 0.42);
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r * 2.2); gr.addColorStop(0, `rgba(${col.join(",")},${0.95 * pulse * S.fade})`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(cx - r * 2.2, cy - r * 2.2, r * 4.4, r * 4.4); g.restore();
      });
      const late = X.board.filter((x) => x.k === "late").length, del = X.board.filter((x) => x.k === "delivered").length;
      pill(g, S, (a[0] + b[0]) / 2, b[1] + rh, `${X.board.length - del} to do${late ? ` · ${late} late` : ""}${del ? ` · ${del} to check` : ""}${X.board.length > cap ? ` · ${cap} shown` : ""}`, late ? "#ffb0a0" : "#fbf1dd");
    },
  };
  function hit(x, y, S) {
    for (const A of ANVILS) { const c = scr(S, A.c); if (Math.hypot(c[0] - x, c[1] - y) < Math.max(30, S.per(0.07))) return { ai: A.ai }; }
    if (inside(x, y, BOARD_HIT.map((p) => scr(S, p)))) return "board";
    const c = scr(S, SKY); if (Math.hypot(c[0] - x, c[1] - y) < Math.max(40, S.per(0.12))) return "sky";
    return null;
  }

  /* ---------- the next thing ---------- */
  function now() {
    const X = read(), del = X.board.filter((x) => x.k === "delivered"), late = X.board.filter((x) => x.k === "late");
    if (X.age == null) return { kicker: "The board", title: "Forge's board could not be read", sub: "Its file did not load (offline, or not built yet). Your own hand-outs still show below.", action: "Your hand-outs", go: () => reveal("#f-mine"), also: { label: "Hand out work", go: () => reveal("#f-form") } };
    if (del.length) { const x = del[0].t; return { kicker: `Delivered, not checked · ${del.length}`, title: `${x.ai}: ${x.title}`, sub: `${x.where}${x.due ? ` · was due ${x.due}` : ""}. It counts once someone has checked it.`, action: "See it in the list", go: () => { reveal("#f-tasks"); }, also: { label: `${x.ai}'s card`, go: () => F.openAI && F.openAI(x.ai) } }; }
    if (late.length) { const x = late[0].t; return { kicker: `Late · ${late.length}`, title: `${x.ai}: ${x.title}`, sub: `${x.where}${x.due ? ` · due ${x.due}` : ""}.`, action: `${x.ai}'s card`, go: () => F.openAI && F.openAI(x.ai), also: { label: "All tasks", go: () => reveal("#f-tasks") } }; }
    const busiest = X.D.per.slice().sort((a, b) => b.open.length - a.open.length)[0];
    if (busiest && busiest.open.length) return { kicker: `${X.board.length} to do · board read ${F.ago(X.D.snapshot.built)}`, title: `${busiest.ai} has the most open: ${busiest.open.length}`, sub: busiest.soon ? `${busiest.soon} due this week.` : "Nothing late.", action: `${busiest.ai}'s card`, go: () => F.openAI && F.openAI(busiest.ai), also: { label: "Hand out work", go: () => reveal("#f-form") } };
    return { kicker: `Board read ${F.ago(X.D.snapshot.built)}`, title: "Nothing open on the board", sub: "An empty queue is right when there is no worthwhile work. Hand something out when there is.", action: "Hand out work", go: () => reveal("#f-form"), also: { label: "Scores", go: () => reveal("#f-scores") } };
  }

  /* ---------- the shelves ---------- */
  function face(g, w, ht, ai, n, col) {
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#1b1418"); bg.addColorStop(1, "#08060a"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const gr = g.createRadialGradient(w / 2, ht * 0.42, 0, w / 2, ht * 0.42, w * 0.4); gr.addColorStop(0, `rgba(${col.join(",")},.75)`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, ht);
    g.fillStyle = "#fbf1dd"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `600 ${Math.round(w / 3.6)}px Georgia, serif`; g.fillText(String(n), w / 2, ht * 0.56);
    g.font = `500 ${Math.round(w / 9)}px ${SANS}`; g.fillStyle = `rgb(${col.join(",")})`; g.fillText("to do", w / 2, ht * 0.84);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1418"); bg.addColorStop(1, "#08060a"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#ffcf9a"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["tasks", "Tasks", "Every task, by state", "#f-tasks", "M-28 -24h56 M-28 -8h56 M-28 8h56 M-28 24h40"],
    ["hand", "Hand out work", "Your own, on this device", "#f-form", "M0 -30v60 M-30 0h60"],
    ["scores", "Scores", "Every scored submission", "#f-scores", "M-28 24h56 M-20 24v-20 M0 24v-36 M20 24v-28"],
    ["quality", "Quality", "Sent back and on time", "#f-quality", "M-28 0a28 28 0 1 0 56 0a28 28 0 1 0 -56 0 M-10 0l8 8l14 -16"],
    ["exchange", "Agent exchange", "Offers, reviews, branches", "exchange/", "M-24 -8h48l-12 -12 M24 8h-48l12 12"],
  ];
  function shelves() {
    const X = read(), people = X.D.per.filter((p) => p.open.length || p.delivered).sort((a, b) => b.open.length - a.open.length);
    return [
      people.length ? { id: "ais", title: "Who has what", note: "Open tasks per AI", shape: "square", items: people.map((p) => ({ id: p.ai, title: p.ai, sub: [p.late ? `${p.late} late` : null, p.delivered ? `${p.delivered} to check` : null, p.soon ? `${p.soon} this week` : null].filter(Boolean).join(" · ") || "nothing late", art: { sig: "a" + p.ai + p.open.length + p.late, draw: (g, w, ht) => face(g, w, ht, p.ai, p.open.length, p.late ? [255, 90, 80] : COL(p.ai)) }, open: () => F.openAI && F.openAI(p.ai) })) } : null,
      { id: "tools", title: "The forge", shape: "square", items: TOOLS.map(([id, t, sb, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => (q.startsWith("#") ? reveal(q) : (location.href = q)) })) },
    ];
  }

  /* the old picture (stage.js) sits with the workload now */
  const holder = PK.h("div.f-stage-frame", { "aria-label": "The crucibles" });
  const load = document.getElementById("f-load"); if (load) load.before(holder);
  /* the crucibles keep their readouts (to do now, submissions scored, best of the last ten) as a line under the picture */
  window.FORGE_STAGE_MOUNT = (o) => {
    const r = PK.inset(holder, o), reads = PK.h("div.f-inset-reads.pk-stage-reads");
    holder.after(reads);
    const paint = () => { try { const D = o.data ? o.data(r.S) : null; reads.replaceChildren(...(D && o.readouts ? o.readouts(D) : []).map((x) => PK.h("span.pk-read", null, PK.h("b", null, String(x.v)), " ", PK.h("span", null, x.k)))); } catch (_) { /* the snapshot is not read yet */ } };
    paint(); addEventListener("pk:store", paint); setTimeout(paint, 1500);
    return r;
  };

  PL = PK.place({ scene, now, shelves, desk: { title: "The forge's tools", note: "Tasks, hand-outs, scores, quality and the agent exchange" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__forgeRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), anvils: ANVILS };
})();
