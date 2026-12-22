/* Calliope's shelves (21 Dec 2026): seventeen public-domain books that are here to read before anything is added, drawn as cloth-bound
   covers, and the one thing to do next. A book is fetched from library/ the first time it is opened and then kept on the desk like any
   other text (app.js), with its place and marks. window.CALLIOPE_LIBRARY is written by tools/library/books.py. */
(function () {
  "use strict";
  const C = window.CALLIOPE, LIB = window.CALLIOPE_LIBRARY || []; if (!C || !PK.place) return;
  const byId = new Map(LIB.map((b) => [b.id, b])), SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif';
  const hrs = (m) => { if (m < 55) return `${m} min`; const q = Math.max(2, Math.round(m / 30)), n = Math.floor(q / 2); return `${n}${q % 2 ? "½" : ""} hour${q > 2 ? "s" : ""}`; };
  const dayNo = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const year = (y) => (y < 0 ? `about ${-y} BC` : y < 1000 ? `about AD ${y}` : String(y));

  /* ---------- small engravings, drawn from lines: one per book ---------- */
  function motif(g, kind, x, y, r, ink, red) {
    g.save(); g.translate(x, y); g.scale(r / 50, r / 50); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 3.4; g.lineCap = "round"; g.lineJoin = "round";
    const path = (d, fill) => { const p = new Path2D(d); if (fill) g.fill(p); else g.stroke(p); }, ring = (a, b, c, f) => { g.beginPath(); g.arc(a, b, c, 0, Math.PI * 2); if (f) g.fill(); else g.stroke(); };
    const M = {
      bolt() { path("M8 -48 L-22 6 L-2 6 L-10 48 L24 -10 L4 -10 L20 -48Z", 1); for (const a of [-2.7, -2.2, -0.9, -0.4, 0.5, 2.6]) { g.beginPath(); g.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); g.lineTo(Math.cos(a) * 50, Math.sin(a) * 50); g.stroke(); } },
      laurel() { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); path("M4 44 C40 36 50 -6 26 -42"); for (let i = 0; i < 7; i++) { const a = 0.95 - i * 0.36, cx = 8 + Math.cos(a) * 33, cy = Math.sin(a) * 40; g.save(); g.translate(cx, cy); g.rotate(a - 0.7); g.beginPath(); g.ellipse(8, 0, 10, 4, 0, 0, 7); g.fill(); g.restore(); } g.restore(); } ring(0, 0, 7, 1); },
      wave() { path("M-34 14 C-20 32 20 32 34 14 L-34 14Z", 1); path("M0 12 L0 -44"); path("M4 -42 C30 -28 30 -6 4 4Z", 1); path("M-4 -34 C-22 -22 -22 -6 -4 2Z"); for (const k of [34, 44]) path(`M-48 ${k} q12 -10 24 0 t24 0 t24 0 t24 0`); },
      peaks() { path("M-48 34 L-16 -30 L4 6 L18 -16 L48 34Z"); path("M-27 -8 L-16 -30 L-6 -12 L-14 -4 L-19 -12Z", 1); ring(30, -34, 9, 1); path("M-48 44 H48"); },
      pines() { for (const [a, s] of [[-26, 0.8], [2, 1.15], [30, 0.72]]) { g.save(); g.translate(a, 36); g.scale(s, s); path("M0 0 V-10 M-17 -10 L0 -34 L17 -10Z M-13 -28 L0 -52 L13 -28Z M-9 -46 L0 -68 L9 -46Z", 1); path("M0 2 V-10"); g.restore(); } path("M-48 42 H48"); },
      sun() { ring(0, 0, 20, 1); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(Math.cos(a) * 29, Math.sin(a) * 29); g.lineTo(Math.cos(a) * (i % 2 ? 40 : 48), Math.sin(a) * (i % 2 ? 40 : 48)); g.stroke(); } },
      column() { path("M-26 -40 H26 M-22 -32 H22 M-30 42 H30 M-24 34 H24"); for (const a of [-14, -5, 5, 14]) path(`M${a} -30 V32`); path("M-26 -40 C-38 -36 -34 -22 -24 -28 M26 -40 C38 -36 34 -22 24 -28"); },
      lamp() { path("M-14 -24 H14 L20 18 H-20Z"); path("M-20 18 H20 L16 26 H-16Z", 1); path("M0 26 V46 M-14 46 H14 M-14 -24 L0 -42 L14 -24"); path("M0 -12 C10 0 8 12 0 12 C-8 12 -10 0 0 -12Z", 1); },
      gear() { for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-5, -46, 10, 14); g.restore(); } ring(0, 0, 34); ring(0, 0, 7, 1); path("M0 0 L0 -24 M0 0 L17 9"); },
      paw() { g.beginPath(); g.ellipse(0, 18, 21, 17, 0, 0, 7); g.fill(); for (const [a, b, q] of [[-29, -4, -0.4], [-11, -24, -0.12], [11, -24, 0.12], [29, -4, 0.4]]) { g.beginPath(); g.ellipse(a, b, 8.5, 12.5, q, 0, 7); g.fill(); } },
      card() { g.save(); g.rotate(-0.14); g.beginPath(); g.roundRect(-27, -42, 54, 84, 8); g.stroke(); g.fillStyle = red || ink; path("M0 20 C-26 0 -18 -20 -7 -20 C-2 -20 0 -14 0 -11 C0 -14 2 -20 7 -20 C18 -20 26 0 0 20Z", 1); g.restore(); },
      reeds() { for (const [a, b, t] of [[-24, -20, -6], [-6, -40, 2], [14, -30, 5], [30, -14, 8]]) { path(`M${a} 40 Q${a} 0 ${a + t} ${b}`); g.save(); g.translate(a + t, b); g.rotate(t / 60); g.beginPath(); g.ellipse(0, 0, 5, 14, 0, 0, 7); g.fill(); g.restore(); } path("M-48 42 q12 -8 24 0 t24 0 t24 0 t24 0"); },
      star() { for (const [a, b, s] of [[-12, -4, 30], [28, -30, 13], [30, 24, 9]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4 - Math.PI / 2, k = i % 2 ? s * 0.3 : s; g[i ? "lineTo" : "moveTo"](a + Math.cos(q) * k, b + Math.sin(q) * k); } g.closePath(); g.fill(); } },
      fox() { path("M-34 -34 L-14 -20 H14 L34 -34 L28 8 L0 40 L-28 8Z"); path("M-28 8 L0 40 L28 8 L10 4 L0 20 L-10 4Z", 1); ring(-12, -4, 3.5, 1); ring(12, -4, 3.5, 1); }
    };
    (M[kind] || M.star)(); g.restore();
  }
  function wrap(g, t, w) { const out = []; let l = ""; for (const x of t.split(/\s+/)) { const n = l ? l + " " + x : x; if (g.measureText(n).width > w && l) { out.push(l); l = x; } else l = n; } if (l) out.push(l); return out; }
  function cloth(g, w, h, bg, ink, seed) {
    const I = PK.ink, r = I.rand(seed), b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, I.rgba(I.mix(bg, "#ffffff", 0.16))); b.addColorStop(0.5, bg); b.addColorStop(1, I.rgba(I.mix(bg, "#000000", 0.34))); g.fillStyle = b; g.fillRect(0, 0, w, h);
    g.lineWidth = 1; for (let i = 0; i < 260; i++) { g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.06)"; g.beginPath(); if (i % 2) { const x = r() * w; g.moveTo(x, 0); g.lineTo(x, h); } else { const y = r() * h; g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); }
    const s = g.createLinearGradient(0, 0, 26, 0); s.addColorStop(0, "rgba(0,0,0,.4)"); s.addColorStop(0.45, "rgba(255,255,255,.14)"); s.addColorStop(0.7, "rgba(0,0,0,.28)"); s.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = s; g.fillRect(0, 0, 26, h);
    g.strokeStyle = I.rgba(ink, 0.8); g.lineWidth = 2; g.strokeRect(30, 16, w - 46, h - 32); g.lineWidth = 0.9; g.strokeRect(36, 22, w - 58, h - 44);
  }
  function cover(b) {
    return { sig: b.id, draw(g, w, h) {
      const k = b.cover, cx = (30 + w - 16) / 2; cloth(g, w, h, k.bg, k.ink, b.id.length * 53 + b.words); motif(g, k.motif, cx, 104, 46, k.ink);
      g.textAlign = "center"; g.fillStyle = k.ink; const t = b.title.split(";")[0]; let fs = 34, L; do { fs -= 2; g.font = `600 ${fs}px ${SERIF}`; L = wrap(g, t, w - 78); } while ((L.length * fs > 124 || L.some((l) => g.measureText(l).width > w - 74)) && fs > 17);
      let y = Math.min(214 - (L.length - 2) * fs * 0.4, 280 - (L.length - 1) * fs * 1.16); for (const l of L) { g.fillText(l, cx, y); y += fs * 1.16; }
      g.fillRect(cx - 18, 292, 36, 1.6); let as = 19; do { g.font = `italic 500 ${as--}px ${SERIF}`; } while (g.measureText(b.author).width > w - 70 && as > 12); g.fillText(b.author, cx, 318);
    } };
  }
  const own = (s) => ({ sig: s.title, draw(g, w, h) { const pal = ["#4a2f27", "#27423a", "#2b3450", "#4a3d22", "#3d2742"], ink = "#efdcb2", k = [...s.title].reduce((a, c) => a + c.charCodeAt(0), 0); cloth(g, w, h, pal[k % pal.length], ink, k); g.textAlign = "center"; g.fillStyle = ink; let fs = 32, L; const cx = (14 + w) / 2; do { fs -= 2; g.font = `600 ${fs}px ${SERIF}`; L = wrap(g, s.title.slice(0, 80), w - 78); } while ((L.length > 5 || L.some((l) => g.measureText(l).width > w - 74)) && fs > 16); let y = h / 2 - (L.length - 1) * fs * 0.55; for (const l of L.slice(0, 6)) { g.fillText(l, cx, y); y += fs * 1.18; } } });

  /* ---------- opening a book ---------- */
  const kept = (id) => C.shelf().find((s) => s.lib === id);
  let busy = null;
  async function open(id, o = {}) {
    const b = byId.get(id); if (!b || busy) return; let s = kept(id);
    if (!s || !(await C.has(s.textId))) {
      busy = id; if (PL) PL.refresh();
      try { const r = await fetch("library/" + b.file, { priority: "high" }); if (!r.ok) throw Error(String(r.status)); s = await C.addFile(b.file, "text/markdown", await r.arrayBuffer(), { lib: b.id, author: b.author }); }
      catch (_) { PK.toast(navigator.onLine ? `${b.title.split(";")[0]} didn't arrive. Try again.` : "You're offline, and this book hasn't been opened here yet."); s = null; }
      busy = null; if (PL) PL.refresh(); if (!s) return;
    }
    await C.openText(s.textId, o.head ? { head: o.head } : undefined); if (o.listen) C.listen();
  }
  const openAny = (e, o) => (e.b ? open(e.b.id, o) : C.openText(e.s.textId).then(() => { if (o && o.listen) C.listen(); }));

  /* ---------- what lies open on the lectern ---------- */
  const reading = () => C.shelf().filter((s) => s.readAt).sort((a, b) => String(b.readAt).localeCompare(String(a.readAt)));
  const first = LIB.length ? LIB[Math.max(0, dayNo) % LIB.length] : null;
  let shown = null;                                              // { b? library book, s? desk record }
  const entry = (s) => ({ s, b: byId.get(s.lib) || null });
  function now() { const l = reading()[0]; if (shown) { const s = shown.b ? kept(shown.b.id) : shown.s; return { b: shown.b, s }; } if (l) return entry(l); return { b: C.shelf().length ? first : byId.get("frankenstein") || first, s: null }; }
  /* a desk text that isn't one of ours still gets its own plate and its own page */
  const plateOf = (e) => e.b || { id: "own-" + e.s.textId, title: e.s.title, author: "from your desk", cover: { motif: "star" }, open: { h: e.s.chapter || "", t: e.s.at || "Open to read on." }, own: e.s };
  C.motif = motif;
  C.order = function () { const l = reading().slice(0, 3).map(entry), have = new Set(l.map((e) => e.b && e.b.id)); const start = l.length ? "" : (C.shelf().length ? first && first.id : "frankenstein"), rest = LIB.filter((b) => !have.has(b.id)), k = Math.max(0, rest.findIndex((b) => b.id === start)); return [...l.map(plateOf), ...rest.slice(k), ...rest.slice(0, k)]; };
  C.placeIn = (b) => { const s = b.own || kept(b.id); return s && s.at && s.pct > 0 ? { t: s.at, h: s.chapter || "" } : null; };
  C.placeKey = (b) => { const s = b.own || kept(b.id); return s && s.at ? s.pct + ":" + s.at.slice(0, 20) : "new"; };
  C.show = (b) => { shown = b.own ? { s: b.own } : { b }; if (PL) PL.refresh(); };
  C.openShown = () => { const e = now(); openAny(e); };

  const status = (b) => { const s = kept(b.id); return s && s.pct > 0 ? s.pct / 100 : 0; };
  const item = (b, sub) => ({ id: b.id, title: b.title.split(";")[0], sub: sub || `${b.author} · ${hrs(b.minutes)}`, art: cover(b), progress: status(b), open: () => { shown = { b }; open(b.id); } });
  const SHORT = [
    () => { const l = ["The Fox and the Grapes", "The North Wind and the Sun", "The Hare and the Tortoise", "The Lion and the Mouse", "The Shepherd's Boy and the Wolf", "The Town Mouse and the Country Mouse", "The Crow and the Pitcher"]; return ["aesop", l[dayNo % l.length], "A fable · 1 min"]; },
    () => ["enchiridion", ["I", "V", "VIII", "XVII", "XX", "XXVII", "XLIII"][dayNo % 7], "Epictetus · 2 min"],
    () => ["artofwar", ["Laying Plans", "Waging War", "Attack by Stratagem", "Weak Points and Strong"][dayNo % 4], "Sun Tzu · 4 min"],
    () => ["meditations", "Book II", "Marcus Aurelius · 9 min"],
  ];
  let PL = null;
  C.place = function (scene) {
    PL = PK.place({
      scene,
      now() {
        const e = now(); if (!e.b && !e.s) return null; const b = e.b, s = e.s, t = b ? b.title.split(";")[0] : s.title, going = s && s.readAt && s.pct < 100;
        const line = going ? [s.chapter, `${s.pct}% read`, s.minutesLeft ? `about ${hrs(s.minutesLeft)} left` : ""].filter(Boolean).join(" · ") : b ? `${b.author}, ${year(b.year)} · about ${hrs(b.minutes)}` : "On your desk";
        return { kicker: going ? "Where you left off" : "Open on the lectern", title: t, sub: line, progress: going ? s.pct / 100 : 0, action: busy ? "Opening…" : going ? "Keep reading" : "Start reading", go: () => openAny(e), ...(C.canSpeak() ? { also: { label: "Listen", go: () => openAny(e, { listen: true }) } } : {}) };
      },
      shelves() {
        const mid = reading().filter((s) => s.pct > 0 && s.pct < 100), S = (k) => LIB.filter((b) => b.shelf === k).map((b) => item(b));
        return [
          mid.length > 1 ? { id: "going", title: "Part way through", shape: "book", items: mid.map((s) => { const b = byId.get(s.lib); return b ? item(b, `${s.pct}% · ${s.chapter || b.author}`) : { id: s.textId, title: s.title, sub: `${s.pct}% read`, art: own(s), progress: s.pct / 100, open: () => C.openText(s.textId) }; }) } : null,
          { id: "stories", title: "Stories to get lost in", shape: "book", items: S("stories") },
          { id: "short", title: "Got a few minutes?", note: "Changes every day", shape: "book", items: SHORT.map((f) => { const [id, head, sub] = f(), b = byId.get(id); return b && { ...item(b, sub), id: id + "-short", title: /^[IVXL]+$/.test(head) ? "Chapter " + head : head, progress: 0, open: () => { shown = { b }; open(id, { head }); } }; }).filter(Boolean) },
          { id: "thinking", title: "For a clear head", shape: "book", items: S("thinking") },
          { id: "together", title: "To read aloud together", shape: "book", items: S("together") },
          { id: "outdoors", title: "Out of doors", shape: "book", items: S("outdoors") },
        ];
      },
      desk: { title: "Your desk", note: "Your own texts, and every passage you marked" }
    });
    return PL;
  };
  C.library = { open, byId };
})();
