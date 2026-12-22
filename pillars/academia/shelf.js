/* Academia's shelves (21 Dec 2026): what is due today, seventeen short lessons, the ones for the children, and what you have been reading.
   Lessons load when they are opened. window.ACADEMIA gains lesson(), start(), today() and what the bridge needs to know (stage.js). */
(function () {
  "use strict";
  const A = window.ACADEMIA, R = window.ACADEMIA_REVIEW, LIST = window.ACADEMIA_LESSONS || []; if (!A || !PK.place || !R) return; const S = PK.store("academia"), byId = new Map(LIST.map((l) => [l.id, l]));
  A.today = () => PK.ink.today(); const review = () => { const v = S.get("review", {}); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }, sitting = () => { const v = S.get("sitting", null); return v && Array.isArray(v.queue) && v.day === A.today() ? v : null; };
  const lessonOf = (id) => id.split(":")[0], kid = (id) => !!(byId.get(lessonOf(id)) || {}).kids;
  /* ---------- lessons, one file each ---------- */
  const got = new Map(), wait = new Map(); window.ACADEMIA_LESSON = (id, L) => { const cards = L.cards.map((c) => R.card(id, c)); got.set(id, { ...L, cards, byId: Object.fromEntries(cards.map((c) => [c.id, c])) }); };
  const script = (src) => { if (wait.has(src)) return wait.get(src); const p = new Promise((ok, no) => { const s = document.createElement("script"); s.async = false; s.src = src; s.onload = () => ok(); s.onerror = () => { wait.delete(src); s.remove(); no(Error(src)); }; document.head.append(s); }); wait.set(src, p); return p; };
  A.lesson = (id) => (byId.has(id) ? script(`lessons/${id}.js`).then(() => got.get(id)) : Promise.reject(Error(id))); A.have = (id) => got.get(id);
  let PL = null, closed = false; A.refresh = () => PL && PL.refresh();
  const player = () => Promise.all([script("pictures.js"), script("learn.js")]).then(() => window.ACADEMIA_LEARN);
  const seen = (id) => Object.keys(review()).filter((k) => lessonOf(k) === id).length, known = (id) => { const s = review(); return Object.keys(s).filter((k) => lessonOf(k) === id && s[k].n > 0).length; }, due = () => R.due(review(), A.today()).filter((k) => byId.has(lessonOf(k))), dueIn = (id) => due().filter((k) => lessonOf(k) === id);
  const dayNo = Math.floor(Date.parse(A.today() + "T12:00:00Z") / 864e5), grown = LIST.filter((l) => !l.kids);
  /* the lesson to go on with: one part way through, or the next one not begun */
  const part = () => grown.find((l) => { const n = seen(l.id); return n > 0 && n < l.n; }) || null, fresh = () => { const l = grown.filter((x) => !seen(x.id)); return l.length ? l[seen("sky") ? dayNo % l.length : 0] : null; };
  const SIZE = 12;
  async function newOf(id, n) { const L = await A.lesson(id), s = review(), f = L.cards.map((c) => c.id).filter((k) => !s[k]); return f.length <= n + 4 ? f : f.slice(0, n); }

  /* ---------- starting: "today", a lesson, or picking up where you stopped ---------- */
  A.start = async function (id, el) {
    const sit = sitting(), lp = player();
    try {
      if (id === "resume" && sit && sit.queue.length) return (await lp).open({ sitting: sit }, el);
      if (id === "today" || id === "resume") {
        const old = due().filter((k) => !kid(k)).slice(0, 14), l = part() || fresh(); if (!old.length) return A.start(l ? l.id : LIST[dayNo % LIST.length].id, el);
        const add = l && old.length < 9 ? (await newOf(l.id, 10 - old.length)).slice(0, Math.max(3, 10 - old.length)) : []; return (await lp).open({ kind: "today", title: "Today's five minutes", ids: [...old, ...add] }, el);
      }
      const l = byId.get(id); if (!l) return; if (sit && sit.lesson === id && sit.queue.length) return (await lp).open({ sitting: sit }, el);
      const d = dueIn(id), first = !seen(id); let ids = [...d.slice(0, 14), ...(d.length < 8 ? await newOf(id, SIZE - d.length) : [])]; if (!ids.length) ids = R.shuffle((await A.lesson(id)).cards.map((c) => c.id), A.today() + Date.now()).slice(0, SIZE);
      return (await lp).open({ kind: "lesson", lesson: id, title: l.title, ids: ids.slice(0, 20), intro: first }, el);
    } catch (e) { console.error(e); PK.toast("That lesson didn't load. Check the connection and try again."); }
  };
  A.after = (s) => { const kids = !!(s.lesson && byId.get(s.lesson).kids), d = due().filter((k) => kid(k) === kids); if (s.lesson && seen(s.lesson) < byId.get(s.lesson).n) return { id: s.lesson, label: "A few more" }; if (d.length) return { id: kids ? lessonOf(d[0]) : "today", label: "Go over what's due" }; const n = kids ? LIST.find((l) => l.kids && !seen(l.id)) : fresh(); return n ? { id: n.id, label: "Another lesson" } : null; };

  /* ---------- what the painted bridge shows: this sitting ---------- */
  A.bridge = () => { const s = sitting(); return s ? { n: Math.min(22, s.all), have: s.queue.length ? Math.min(Math.min(22, s.all) - 1, s.done) : Math.min(22, s.all) } : { n: 12, have: 0 }; };
  A.closing = () => { closed = true; }; A.justClosed = () => { const c = closed; closed = false; return c; }; A.crossed = () => {}; A.openBridge = () => { const n = now(); n.go(); };

  /* ---------- what you have been reading ---------- */
  let board = null; const sl = new Image(); sl.onload = () => { board = sl; if (PL) PL.refresh(); };
  function slate(kind, t) { if (!sl.src) sl.src = "slate.webp"; return { sig: kind + t.slice(0, 80) + !!board, draw(g, w, h) { if (board) g.drawImage(board, 0, 0, board.width, board.width * h / w, 0, 0, w, h); else { g.fillStyle = "#5a2f29"; g.fillRect(0, 0, w, h); } g.fillStyle = "rgba(251,241,221,.92)"; g.font = `italic 500 ${kind === "exercise" ? 36 : 29}px Georgia, "Noto Serif", serif`; g.textBaseline = "alphabetic"; const L = []; let l = ""; for (const x of (kind === "passage" ? "“" + t + "”" : t).split(/\s+/)) { const n = l ? l + " " + x : x; if (g.measureText(n).width > w - 66 && l) { L.push(l); l = x; } else l = n; } L.push(l); const k = L.slice(0, 5), lh = kind === "exercise" ? 44 : 38; if (L.length > 5) k[4] = k[4].replace(/\s*\S*$/, "…"); let y = (h - (k.length - 1) * lh) / 2 + 10; for (const x of k) { g.fillText(x, 33, y); y += lh; } } }; }
  const fromReading = () => {
    const all = A.exercises(), used = new Set(all.map((x) => x.cite && x.cite.id)), ex = all.slice(-4).reverse().map((x) => ({ id: x.id, title: x.title, sub: `${x.blanks.length} word${x.blanks.length === 1 ? "" : "s"} to recall`, art: slate("exercise", x.title), open: () => A.practise(x.id) }));
    const kept = A.passages().filter((p) => !used.has(p.id)).slice(0, 6).map((p) => ({ id: p.from + p.id, title: p.title, sub: "Learn this passage", art: slate("passage", p.text), open: () => A.makeFrom(p) }));
    return [...ex, ...kept, { id: "own", title: "Anything you want to know by heart", sub: "Paste it, then choose the words to recall", art: { src: "thumbs/own.webp" }, open: () => A.makeTyped() }];
  };

  function now() {
    const s = sitting(), d = due().filter((k) => !kid(k)), l = part() || fresh();
    const other = () => { const r = grown.filter((x) => !l || x.id !== l.id); return r[Math.floor(Math.random() * r.length)].id; }, also = { label: "Surprise me", go: () => A.start(other()) };
    if (s && s.queue.length) return { kicker: "The bridge is half built", title: s.title, sub: s.queue.length === 1 ? "One more question closes it." : `${s.queue.length} questions to close it.`, progress: s.done / Math.max(1, s.done + s.queue.length), action: "Keep building", go: () => A.start("resume"), also };
    const names = [...new Set(d.map(lessonOf))].map((id) => byId.get(id).title.replace(/^The /, "the ")), plus = l && d.length < 9 ? `, then something new: ${l.title}` : "";
    if (d.length) return { kicker: "Today's five minutes", title: d.length === 1 ? "One thing to go over" : `${Math.min(14, d.length)} things to go over`, sub: `From ${names.slice(0, 2).join(" and ")}${plus}.`, action: "Start", go: () => A.start("today"), also };
    if (s) return { kicker: "Done for today, unless you want more", title: l ? l.title : "Nothing is due", sub: l ? l.sub + "." : "What you know comes back when it is time.", action: l ? (seen(l.id) ? "Go on" : "Start") : "Go over one again", go: () => A.start(l ? l.id : other()), also };
    return { kicker: "Today's five minutes", title: l ? l.title : "Pick any lesson again", sub: l ? l.sub + "." : "You have been through every one.", progress: l && seen(l.id) ? known(l.id) / l.n : 0, action: l && seen(l.id) ? "Go on" : "Start", go: () => A.start(l ? l.id : other()), also };
  }
  const item = (l) => { const d = dueIn(l.id).length; return { id: l.id, title: l.title, sub: d ? `${d} to go over` : l.sub, progress: known(l.id) / l.n, art: { src: `thumbs/${l.id}.webp` }, open: (b) => A.start(l.id, b) }; };
  A.place = (scene) => { PL = PK.place({ scene, now, shelves() {
    const d = LIST.filter((l) => dueIn(l.id).length), G = (a) => a.map((id) => item(byId.get(id)));
    return [d.length ? { id: "due", title: "Before you forget", note: "Due today", shape: "wide", items: d.map(item) } : null,
      { id: "outside", title: "For out of doors", note: "Five minutes each", shape: "wide", items: G(["sky", "topo", "clouds", "knots"]) }, { id: "things", title: "How things work", shape: "wide", items: G(["engine", "fallacies", "money", "coins", "elements"]) }, { id: "words", title: "Words, notes and places", shape: "wide", items: G(["spanish", "music", "greek", "roots", "capitals"]) },
      { id: "kids", title: "For the kids", note: "Big pictures, short questions", shape: "wide", items: LIST.filter((l) => l.kids).map(item) }, { id: "reading", title: "From what you've read", shape: "wide", items: fromReading() }];
  }, desk: { title: "Your own exercises", note: "Made from passages you kept" } }); return PL; };
  const hash = () => { const m = /^#lesson=([\w-]+)$/.exec(location.hash); if (window.ACADEMIA_LEARN && ACADEMIA_LEARN.on) return; if (m) A.start(m[1]); else if (location.hash === "#today") A.start("resume"); };
  addEventListener("hashchange", hash); addEventListener("load", hash, { once: true });
})();
