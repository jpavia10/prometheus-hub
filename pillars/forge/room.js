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
  function pill(g, S, x, y, txt, col) { g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(txt).width + 16, X = clamp(x - w / 2, 6, S.w - w - 6); if (!covered(S, X, y, w, 24)) { g.fillStyle = "rgba(10,19,27,.9)"; g.strokeStyle = "rgba(219,190,131,.45)"; g.lineWidth = 1; g.beginPath(); g.roundRect(X + 0.5, y + 0.5, w - 1, 23, 12); g.fill(); g.stroke(); g.fillStyle = col || "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, X + 8, y + 12.5); } g.restore(); }

  /* the anvils' name tags: cream on night with a dot in the anvil's colour (red when one is late); laid out left to right so no two touch,
     a tag that would touch the one before it steps down a row */
  function tags(g, S, labs) {
    g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`;
    const placed = [];
    for (const L of labs.sort((a, b) => a.x - b.x)) {
      const w = g.measureText(L.txt).width + 30, ht = 26; let X = clamp(L.x - w / 2, 6, S.w - w - 6), Y = L.y;
      for (let k = 0; k < 3 && placed.some((r) => X < r.x + r.w + 8 && X + w + 8 > r.x && Y < r.y + r.h + 6 && Y + ht + 6 > r.y); k++) Y += ht + 8;
      placed.push({ x: X, y: Y, w, h: ht });
      if (covered(S, X, Y, w, ht)) continue;
      g.fillStyle = "rgba(10,14,22,.88)"; g.strokeStyle = "rgba(244,212,148,.48)"; g.lineWidth = 1; g.beginPath(); g.roundRect(X + 0.5, Y + 0.5, w - 1, ht - 1, 13); g.fill(); g.stroke();
      g.save(); g.globalCompositeOperation = "lighter"; const dg = g.createRadialGradient(X + 13, Y + ht / 2, 0, X + 13, Y + ht / 2, 9); dg.addColorStop(0, `rgba(${L.dot.join(",")},.65)`); dg.addColorStop(1, `rgba(${L.dot.join(",")},0)`); g.fillStyle = dg; g.beginPath(); g.arc(X + 13, Y + ht / 2, 9, 0, Math.PI * 2); g.fill(); g.restore();
      g.fillStyle = `rgb(${L.dot.join(",")})`; g.beginPath(); g.arc(X + 13, Y + ht / 2, 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(L.txt, X + 22, Y + ht / 2 + 0.5);
    }
    g.restore();
  }
  let readOf = null, readWas = null;   /* worked out again only when the data changes, not every frame */
  function read() {
    const D = F.data(); if (D === readOf && readWas) return readWas; readOf = D; readWas = readNow(D); return readWas;
  }
  function readNow(D) {
    const per = {}; for (const p of D.per) per[p.ai] = p;
    const tasks = D.tasks.filter((t) => t.status === "todo" || t.status === "delivered");
    const order = { late: 0, delivered: 1, todo: 2 };
    const board = tasks.map((t) => ({ t, k: t.status === "delivered" ? "delivered" : t.late ? "late" : "todo" })).sort((a, b) => order[a.k] - order[b.k] || String(a.t.due || "9").localeCompare(String(b.t.due || "9")));
    const age = D.snapshot && D.snapshot.built ? (Date.now() - Date.parse(D.snapshot.built)) / 36e5 : null;
    return { D, per, board, age, L: D.looked || {} };
  }
  let PL = null, flash = -9, sparks = [];
  /* ambient forge embers: subtle drifting warmth across the hall even when queues are idle; skipped under reduced motion */
  const EMBERS = Array.from({ length: 24 }, (_, i) => ({
    u: 0.12 + ((i * 37) % 76) / 100,
    v: 0.14 + ((i * 53) % 44) / 100,
    sp: 0.012 + (i % 5) * 0.004,
    ph: i * 1.37,
    r: 1.0 + (i % 3) * 0.45,
    col: ANVILS[i % ANVILS.length].col,
  }));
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
        const lab = X.age == null ? "The board could not be read" : `Board read ${F.ago(X.D.snapshot.built)}`; pill(g, S, c[0], c[1] + S.per(0.05), lab, X.age != null && X.age < 12 ? "#fbf1dd" : "#f4d494"); }
      /* the anvils: sparks as thick as each AI's open tasks */
      const labs = [];
      for (const A of ANVILS) {
        const p = X.per[A.ai] || { open: [], late: 0, delivered: 0 }, n = p.open.length, c = scr(S, A.c), hot = p.late > 0, col = hot ? [255, 90, 80] : A.col, glow = S.per(0.05 + Math.min(0.06, n * 0.006));
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], glow); gr.addColorStop(0, `rgba(${col.join(",")},${(0.35 + Math.min(0.4, n * 0.04)) * S.fade})`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(c[0] - glow, c[1] - glow, glow * 2, glow * 2); g.restore();
        if (!S.still && n && Math.random() < Math.min(0.9, 0.1 + n * 0.05) * S.dt * 30) sparks.push({ x: c[0] + (Math.random() - 0.5) * 20 * k, y: c[1] - 6, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 90, life: 1, col });
        labs.push({ x: c[0], y: c[1] + S.per(0.04), txt: S.w < 620 ? `${A.ai} ${n}` : `${A.ai} · ${n} to do${p.late ? ` · ${p.late} late` : ""}`, dot: col });
      }
      tags(g, S, labs);
      if (!S.still) { g.save(); g.globalCompositeOperation = "lighter"; sparks = sparks.filter((s) => (s.life -= S.dt * 0.8) > 0); for (const s of sparks) { s.x += s.vx * S.dt; s.y += s.vy * S.dt; s.vy += 40 * S.dt; g.fillStyle = `rgba(${s.col.join(",")},${s.life * S.fade})`; g.fillRect(s.x, s.y, 2, 2); } g.restore(); if (sparks.length > 300) sparks.splice(0, sparks.length - 300); }
      /* the board: a light for every task */
      const a = scr(S, uv(BOARD.x0, BOARD.y0)), b = scr(S, uv(BOARD.x1, BOARD.y1)), cw = (b[0] - a[0]) / (BOARD.cols - 1), rh = (b[1] - a[1]) / (BOARD.rows - 1), cap = BOARD.cols * BOARD.rows;
      if (!S.still) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (const e of EMBERS) {
          const prog = (e.v - (t * e.sp)) % 0.48;
          const vy = prog < 0.08 ? prog + 0.48 : prog;
          const ex = (e.u + Math.sin(t * 0.7 + e.ph) * 0.014) * S.w;
          const ey = vy * S.h;
          const al = (0.16 + 0.18 * Math.sin(t * 1.8 + e.ph)) * S.fade;
          g.fillStyle = `rgba(${e.col.join(",")},${Math.max(0, al)})`;
          g.beginPath(); g.arc(ex, ey, e.r, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
      /* a crisp slate over the painted board (a soft wash over it read as a broken, blurred picture): a gold hairline, recessed lamp sockets, and a sharp lamp per task */
      const bpx = cw * 0.8, bpy = rh * 0.8;
      {
        const bx = a[0] - bpx, by = a[1] - bpy, bw = (b[0] - a[0]) + bpx * 2, bh = (b[1] - a[1]) + bpy * 2;
        g.save(); g.globalAlpha = 0.94 * S.fade;
        const bg = g.createLinearGradient(bx, by, bx, by + bh);
        bg.addColorStop(0, "#101622"); bg.addColorStop(1, "#070b13");
        g.fillStyle = bg; g.strokeStyle = "rgba(244,212,148,.52)"; g.lineWidth = 1;
        g.beginPath(); g.roundRect(bx, by, bw, bh, 8); g.fill(); g.stroke();
        g.strokeStyle = "rgba(255,224,170,.24)";
        g.beginPath(); g.moveTo(bx + 10, by + 1); g.lineTo(bx + bw - 10, by + 1); g.stroke();
        g.fillStyle = "rgba(219,190,131,.11)";
        for (let r = 0; r < BOARD.rows; r++) {
          for (let c = 0; c < BOARD.cols; c++) {
            g.beginPath(); g.arc(a[0] + c * cw, a[1] + r * rh, 1.5, 0, Math.PI * 2); g.fill();
          }
        }
        g.restore();
      }
      X.board.slice(0, cap).forEach((x, i) => {
        const cx = a[0] + (i % BOARD.cols) * cw, cy = a[1] + Math.floor(i / BOARD.cols) * rh, col = x.k === "late" ? [255, 96, 84] : x.k === "delivered" ? [245, 240, 225] : COL(x.t.ai);
        const seen = !!X.L[F.keyOf(x.t)], open = caseKey && caseKey === F.keyOf(x.t);
        const pulse = seen ? 0.35 : open ? 0.7 + 0.3 * Math.sin(t * 6) : S.still ? 1 : x.k === "late" ? 0.7 + 0.3 * Math.sin(t * 4 + i) : x.k === "delivered" ? 0.75 + 0.25 * Math.sin(t * 2 + i) : 0.9 + 0.1 * Math.sin(t * 0.8 + i * 0.7), r = clamp(Math.min(cw, rh) * 0.3, 2.5, 5);
        g.save(); g.globalAlpha = S.fade;
        g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r * 2.4); gr.addColorStop(0, `rgba(${col.join(",")},${0.45 * pulse})`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);
        g.globalCompositeOperation = "source-over"; g.fillStyle = `rgba(${col.join(",")},${0.35 + 0.65 * pulse})`; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
        if (open) { g.strokeStyle = "#f4d494"; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, r + 3, 0, Math.PI * 2); g.stroke(); }
        g.restore();
      });
      const late = X.board.filter((x) => x.k === "late").length, del = X.board.filter((x) => x.k === "delivered").length;
      const bTxt = `${X.board.length - del} to do${late ? ` · ${late} late` : ""}${del ? ` · ${del} to check` : ""}${X.board.length > cap ? ` · ${cap} shown` : ""}`;
      const bPy = a[1] - bpy - 30 > 56 ? a[1] - bpy - 30 : b[1] + rh;
      pill(g, S, (a[0] + b[0]) / 2, bPy, bTxt, late ? "#f4d494" : "#fbf1dd");
    },
  };
  function hit(x, y, S) {
    for (const A of ANVILS) { const c = scr(S, A.c); if (Math.hypot(c[0] - x, c[1] - y) < Math.max(30, S.per(0.07))) return { ai: A.ai }; }
    if (inside(x, y, BOARD_HIT.map((p) => scr(S, p)))) return "board";
    const c = scr(S, SKY); if (Math.hypot(c[0] - x, c[1] - y) < Math.max(40, S.per(0.12))) return "sky";
    return null;
  }

  /* ---------- the hand-out, in the room (22 Dec 2026, second room) ----------
     The gold button used to drop you into the middle of an 8-screen list on a row that wasn't even the one it named. Now it opens that
     hand-out here, under the card, on a slip of paper: who has it, what it is, where it stands, what came back and where to find it, and the
     one thing you can do with it (your own mark "I've looked at it", or, for your own hand-outs, back / score / off your list), with Undo. */
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const long = (iso) => { const m = String(iso || "").match(/(\d{4})-(\d{2})-(\d{2})/); if (!m) return ""; const y = +m[1] !== new Date().getFullYear() ? `, ${m[1]}` : ""; return `${+m[3]} ${MONTHS[+m[2] - 1]}${y}`; };
  const dayN = (iso) => Math.round((Date.parse(String(iso).slice(0, 10)) - Date.parse(new Date().toISOString().slice(0, 10))) / 864e5);
  const urlIn = (s) => { const m = String(s || "").match(/https:\/\/[^\s)]+/); return m ? m[0] : ""; };
  const plainPlace = (s) => String(s || "").replace(/\s*\(https?:[^)]*\)\s*/g, "").replace(/\/\s*$/, "").trim();
  const caseBox = document.querySelector("[data-f-case]");
  let caseKey = null, said = null;
  /* what the gold card offers: the first thing back and not looked at, then the first late one not looked at */
  function queue() {
    const X = read(), L = X.D.looked || {}, k = (t) => F.keyOf(t);
    const del = X.board.filter((x) => x.k === "delivered" && !L[k(x.t)]).map((x) => x.t), late = X.board.filter((x) => x.k === "late" && !L[k(x.t)]).map((x) => x.t);
    return { X, del, late, all: [...del, ...late] };
  }
  function openCase(key, keepSaid) {
    caseKey = key; if (!keepSaid) said = null; paintCase(); if (PL) PL.refresh();
    if (caseBox) requestAnimationFrame(() => (PK.reveal ? PK.reveal(caseBox) : caseBox.scrollIntoView({ block: "start" })));
  }
  function closeCase() { caseKey = null; said = null; paintCase(); if (PL) PL.refresh(); }
  const after = (text, undo) => { said = { text, undo: undo ? () => { undo(); said = { text: "Put back as it was." }; paintCase(); if (PL) PL.refresh(); } : null }; paintCase(); if (PL) PL.refresh(); };
  function nextAfter(key) { const q = queue(); return q.all.find((t) => F.keyOf(t) !== key) || null; }
  function whereStands(t, seen) {
    if (t.own) {
      const a = t.own;
      if (a.state === "out") return [`With ${t.ai}`, `You handed it out ${long(a.given)}${a.due ? `; due back ${long(a.due)} (${F.rel(a.due)})` : ""}.`];
      if (a.state === "back") return [`Back from ${t.ai}`, "It's back: score it once you've checked it."];
      return [a.cleared ? "Off your list" : "Scored", `You gave it ${a.score}/10${a.reviewed ? " on " + long(a.reviewed) : ""}; the score stays in ${t.ai}'s record.`];
    }
    if (t.status === "delivered") return [`Back from ${t.ai} · not checked yet`, `${t.due ? `It was due ${long(t.due)}. ` : ""}It counts once it has been checked and scored.`];
    if (t.status === "todo") return [t.late ? `${t.ai}'s · ${F.rel(t.due)}` : `${t.ai}'s · ${t.due ? F.rel(t.due) : "to do"}`, t.due ? `${t.late ? "It was" : "It's"} due ${long(t.due)}.` : "It has no date."];
    return [`${t.ai}'s · ${F.STATES[t.status] || t.status}`, t.closed ? `Closed ${long(t.closed)}.` : ""];
  }
  /* the hand-out's one real action; the gold card offers the same one while the hand-out is open */
  function primary(t) {
    const a = t.own, looked = (F.data().looked || {})[F.keyOf(t)], open = t.status === "todo" || t.status === "delivered";
    if (a && !a.cleared) {
      if (a.state === "out") return { label: "It's back", run: () => { const u = F.stepOwn(a); after(`Marked back from ${t.ai}. Score it once you've checked it.`, u); } };
      if (a.state === "back") return { label: "Score it", score: true, run: () => { const i = document.getElementById("f-case-score"); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); } } };
      return { label: "Take it off your list", run: () => { const u = F.stepOwn(a); after(`Off your list. ${t.ai}'s ${a.score}/10 stays counted.`, u); } };
    }
    if (!a && open) {
      if (!looked) return { label: "I've looked at it", run: () => { const u = F.markLooked(t), n2 = nextAfter(F.keyOf(t)); after(`Marked as looked at, on this phone.${n2 ? ` Next: ${n2.ai}'s “${n2.title.slice(0, 60)}${n2.title.length > 60 ? "…" : ""}”.` : " That was the last one waiting."} The board keeps it until it's scored.`, u); } };
      const nx = nextAfter(F.keyOf(t)); if (nx) return { label: "The next one", run: () => openCase(F.keyOf(nx)) };
    }
    return null;
  }
  function paintCase() {
    if (!caseBox) return;
    const t = caseKey && F.task(caseKey);
    if (!t) { caseBox.hidden = true; caseBox.replaceChildren(); return; }
    caseBox.hidden = false;
    const h = PK.h, d = t.detail || {}, dv = t.delivered, a = t.own, looked = (F.data().looked || {})[F.keyOf(t)], open = t.status === "todo" || t.status === "delivered";
    const [kick, line] = whereStands(t, looked), late = t.late && t.status === "todo";
    const folder = urlIn(d.folder), nx = nextAfter(F.keyOf(t));
    const saidEl = said ? h("p.f-case-said", { role: "status" }, h("span", null, said.text), said.undo ? h("button", { type: "button", onclick: said.undo }, "Undo") : null) : null;
    const P = primary(t);
    let main = null;
    if (P && P.score) {
      const sc = h("input", { type: "number", min: "0", max: "10", step: "1", inputmode: "numeric", "aria-label": "Score out of 10", placeholder: "0 to 10", id: "f-case-score" });
      main = h("form.f-case-score", { onsubmit: (e) => { e.preventDefault(); const v = Number(sc.value); if (sc.value === "" || !Number.isFinite(v) || v < 0 || v > 10) { sc.focus(); return PK.toast && PK.toast("A score from 0 to 10"); } const u = F.stepOwn(a, v); after(`Scored ${Math.round(v)}/10. It counts in ${t.ai}'s record now.`, u); } },
        h("label", null, "Your score", sc), h("button.f-case-go", { type: "submit" }, "Save the score"));
    } else if (P) main = h("button.f-case-go", { type: "button", onclick: P.run }, P.label);
    caseBox.replaceChildren(h("div.f-case-card", null,
      h("p.f-case-kicker" + (late ? ".late" : ""), null, kick),
      h("h2.f-case-title", null, t.title),
      h("p.f-case-when", null, [t.where !== "Yours" ? `For ${t.where}.` : "", line].filter(Boolean).join(" ")),
      saidEl,
      looked && !said ? h("p.f-case-seen", null, `You looked at it ${long(looked.on)}.`) : null,
      dv ? h("p.f-case-back", null, h("b", null, "What came back: "), `${plainPlace(dv.what) || "a file"}${dv.ts ? `, ${long(dv.ts)}` : ""}.`) : null,
      a && (a.deliverable || a.branch || a.commitSha) ? h("p.f-case-back", null, h("b", null, "What comes back: "), [a.deliverable, a.branch && "branch " + a.branch, a.commitSha && "commit " + a.commitSha].filter(Boolean).join(" · ")) : null,
      d.why ? h("p.f-case-why", null, d.why) : null,
      folder || d.link || d.sheet ? h("p.f-case-links", null,
        folder ? h("a", { href: folder, target: "_blank", rel: "noopener" }, dv ? "Open the folder it came back to ↗" : "The folder it goes to ↗") : null,
        d.link ? h("a", { href: d.link, target: "_blank", rel: "noopener" }, `${t.ai}'s list ↗`) : null,
        d.sheet ? h("a", { href: d.sheet, target: "_blank", rel: "noopener" }, "The answer sheet ↗") : null) : null,
      h("div.f-case-acts", null, main, h("button.f-case-close", { type: "button", onclick: closeCase }, "Close")),
      h("details.f-case-more", null, h("summary", null, "More about it"),
        d.steps && d.steps.length ? h("ol.f-case-steps", null, ...d.steps.map((s) => h("li", null, s))) : null,
        d.done ? h("p", null, h("b", null, "Done when: "), d.done) : null,
        d.make ? h("p", null, h("b", null, "It hands back: "), d.make) : null,
        d.folder && !folder ? h("p", null, h("b", null, "Saved in: "), d.folder) : null,
        t.review ? h("p", null, h("b", null, "The review: "), t.review) : null,
        h("p", null, h("b", null, "Its name on the list: "), t.id),
        h("div.f-case-row", null,
          looked && !a ? h("button", { type: "button", onclick: () => { const u = F.unmarkLooked(t); after("Unmarked: it's waiting for you again.", u); } }, "I haven't looked after all") : null,
          a && a.state === "out" ? h("button", { type: "button", onclick: () => { const keep = { ...a }; F.unHand(a); caseKey = null; said = null; paintCase(); if (PL) PL.refresh(); PK.toast(`Took back the hand-out to ${t.ai}`, 8000, () => { const l = (PK.store("forge").list("assignments")); l.push(keep); PK.store("forge").set("assignments", l); if (window.PB && keep.due) PB.deadlines.publish({ title: `Back from ${keep.ai}: ${keep.title}`, date: keep.due, source: "forge", kind: "homework", ref: keep.id }); F.showIn("todo", "all"); openCase(`mine:${keep.id}`); }); } }, "Take it back") : null,
          h("button", { type: "button", onclick: () => F.showIn(t.status === "delivered" ? "delivered" : t.status === "todo" ? (t.late ? "late" : "todo") : t.status, t.ai) }, `All of ${t.ai}'s`),
          h("button", { type: "button", onclick: () => F.openAI && F.openAI(t.ai) }, `${t.ai}'s card`)))));
  }
  F.open = (key) => openCase(key);
  F.onHanded = (a) => { caseKey = `mine:${a.id}`; after(`Handed to ${a.ai}. It's on ${a.ai}'s anvil now${a.due ? `, due back ${long(a.due)}` : ""}.`, () => { F.unHand(a); PK.toast(`Taken back from ${a.ai}`); }); requestAnimationFrame(() => (PK.reveal ? PK.reveal(caseBox) : caseBox.scrollIntoView({ block: "start" }))); };
  addEventListener("pk:store", () => { if (caseKey) paintCase(); });

  /* ---------- the next thing ---------- */
  function now() {
    const Q = queue(), X = Q.X;
    if (X.age == null) return { kicker: "The board", title: "The board couldn't be read just now", sub: "Offline, or not ready yet. Your own hand-outs are still here.", action: "Hand out work", go: () => reveal("#f-form"), also: { label: "Your hand-outs", go: () => reveal("#f-mine") } };
    const cur = caseKey && F.task(caseKey);
    const pick = Q.del[0] || Q.late[0];
    if (pick) {
      const t = pick, back = t.status === "delivered", n = back ? Q.del.length : Q.late.length;
      const isOpen = cur && F.keyOf(cur) === F.keyOf(t), P = isOpen ? primary(t) : null;
      return { kicker: back ? `Back from ${t.ai} · not checked yet${n > 1 ? ` · ${n} waiting` : ""}` : `Late, with ${t.ai}${n > 1 ? ` · ${n} late` : ""}`, title: String(t.title).replace(/\s*\([^)]*\)\s*$/, "") || t.title,
        sub: back ? `For ${t.where}${t.delivered && t.delivered.ts ? ` · came back ${long(t.delivered.ts)}` : ""}.${isOpen ? "" : " Open it to see what came back and where."}` : `For ${t.where}${t.due ? ` · was due ${long(t.due)}` : ""}.`,
        action: isOpen ? (P ? P.label : "Close") : "Open it", go: isOpen ? (P ? P.run : closeCase) : () => openCase(F.keyOf(t)),
        also: isOpen ? { label: "Close", go: closeCase } : { label: `${t.ai}'s card`, go: () => F.openAI && F.openAI(t.ai) } };
    }
    const busiest = X.D.per.slice().sort((a, b) => b.open.length - a.open.length)[0];
    if (busiest && busiest.open.length) return { kicker: `${X.board.length} to do · board read ${F.ago(X.D.snapshot.built)}`, title: `${busiest.ai} has the most open: ${busiest.open.length}`, sub: busiest.soon ? `${busiest.soon} due this week. You've looked at everything that came back.` : "Nothing waiting for you to look at.", action: `${busiest.ai}'s card`, go: () => F.openAI && F.openAI(busiest.ai), also: { label: "Hand out work", go: () => reveal("#f-form") } };
    return { kicker: `Board read ${F.ago(X.D.snapshot.built)}`, title: "Nothing open on the board", sub: "An empty list is right when there's no worthwhile work. Hand something out when there is.", action: "Hand out work", go: () => reveal("#f-form"), also: { label: "Scores", go: () => reveal("#f-scores") } };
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
  window.FORGE_STAGE_MOUNT = (o) => PK.inset(holder, o);   /* its readouts come with it (kit/place.js) */

  PL = PK.place({ scene, now, shelves, desk: { title: "The forge's tools", note: "Tasks, hand-outs, scores, quality and the agent exchange" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__forgeRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), anvils: ANVILS, openCase, closeCase, caseKey: () => caseKey };
})();
