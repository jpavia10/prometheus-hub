/* Ludus's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is an arcade at night: a row of cabinets, a gaming chair, a
   wide monitor. The cabinets are your library: each screen shows one of your games as its title card, drawn exactly on the painted
   glass, the games you are playing first, and their marquees say where each one stands. Swipe along the cabinets to bring the rest of
   the library round. Tap a cabinet and the big monitor shows that game in your own words; tap it again for its title journal.
   Reads the library Ludus ships (your words, read-only) and your own backlog; writes nothing. */
(function () {
  "use strict";
  const PK = window.PK, L = window.LUDUS; if (!PK || !PK.place || !L) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search);
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const reveal = (sel) => { const el = typeof sel === "string" ? document.querySelector(sel) : sel; if (!el) return; if (PK.reveal) PK.reveal(el); else el.scrollIntoView({ block: "start" }); };

  /* ---------- the painted screens (painting px, traced 22 Dec 2026 on world_games.webp) ---------- */
  const CABS = [
    { screen: [uv(97, 612), uv(200, 622), uv(210, 715), uv(115, 707)], marquee: [uv(112, 522), uv(235, 537), uv(237, 575), uv(115, 562)] },
    { screen: [uv(262, 632), uv(342, 642), uv(355, 722), uv(277, 720)], marquee: [uv(287, 552), uv(380, 567), uv(380, 605), uv(287, 595)] },
    { screen: [uv(402, 652), uv(470, 660), uv(480, 732), uv(412, 730)], marquee: null },
  ];
  const MONITOR = [uv(762, 512), uv(1060, 495), uv(1005, 752), uv(762, 758)];
  const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const scr = (S, P) => P.map((p) => S.at(p[0], p[1]));
  const ROW = [uv(80, 500), uv(500, 500), uv(500, 760), uv(80, 760)];
  const ARCADE_MOTES = Array.from({ length: 20 }, (_, i) => ({
    u: 0.06 + ((i * 0.193 + 0.07) % 0.88),
    v: 0.12 + ((i * 0.271 + 0.11) % 0.68),
    r: 1.0 + (i % 3) * 0.55,
    sp: 0.008 + (i % 5) * 0.003,
    ph: i * 1.47,
    cyan: i % 3 === 0,
  }));

  /* ---------- the library, the games you play first ---------- */
  const ORDER = { playing: 0, preloaded: 1, wishlist: 2, finished: 3, unknown: 4, dropped: 5 };
  const take = (g) => (g && g.hisTake && !g.takePrivate ? g.hisTake : null);   // a remark you kept to yourself stays inside its journal
  const last = (g) => (g && window.LudusTitleDesk && LudusTitleDesk.latest ? LudusTitleDesk.latest(g.title) : null);
  const lastLine = (e) => { const n = String(e.note || ""); return `Last entry, ${(LudusTitleDesk.when(e.at) || "earlier").replace(/^Today$/, "today")}: “${n.length > 120 ? n.slice(0, 120).replace(/\s*\S*$/, "") + "…" : n}”`; };
  const lib = () => L.games().sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9) || (b.mentions || 0) - (a.mentions || 0));
  let first = 0, sel = null, swipe = 0, dragging = false, PL = null, since = -9;
  const onCab = (i) => { const l = lib(); return l.length ? l[(((first + i) % l.length) + l.length) % l.length] : null; };
  const pick = (g, S) => { sel = g ? g.title : null; since = S ? S.t : 0; if (PL) PL.refresh(); };
  const selected = () => (sel && lib().find((g) => g.title === sel)) || null;
  function open(g) { if (!g) return; if (!L.journal(g.title)) { const q = document.querySelector('#app input[type=search]'); if (q) { q.value = g.title; q.dispatchEvent(new Event("input")); reveal(q); } } }

  /* a title card, the arcade's own: the game's colour, its initials big, its name and where it stands */
  const cards = new Map();
  function card(g, w, ht) {
    const key = g.title + w + "x" + ht; if (cards.has(key)) return cards.get(key);
    const c = document.createElement("canvas"); c.width = w; c.height = ht; const x = c.getContext("2d"), hu = L.hueOf(g.title);
    const bg = x.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, `hsl(${hu} 62% 34%)`); bg.addColorStop(1, `hsl(${(hu + 48) % 360} 68% 12%)`); x.fillStyle = bg; x.fillRect(0, 0, w, ht);
    x.fillStyle = "rgba(255,255,255,.12)"; x.font = `800 ${Math.round(ht * 0.62)}px ${SANS}`; x.textAlign = "right"; x.textBaseline = "alphabetic"; x.fillText(L.mono(g.title), w - 10, ht * 0.86);
    x.fillStyle = "#fbf1ff"; x.textAlign = "left"; x.font = `700 ${Math.round(ht * 0.13)}px ${SANS}`;
    const words = g.title.split(" "), lines = []; let ln = ""; for (const wd of words) { const t = ln ? ln + " " + wd : wd; if (x.measureText(t).width > w - 28 && ln) { lines.push(ln); ln = wd; } else ln = t; } if (ln) lines.push(ln);
    lines.slice(0, 3).forEach((l, i) => x.fillText(l, 14, ht * 0.24 + i * ht * 0.15));
    x.fillStyle = "#e9c4ff"; x.font = `600 ${Math.round(ht * 0.1)}px ${SANS}`; x.fillText(`${L.ST[g.status] || g.status}${g.coopDad ? " · with Dad" : ""}`, 14, ht * 0.9);
    for (let y = 0; y < ht; y += 3) { x.fillStyle = "rgba(0,0,0,.14)"; x.fillRect(0, y, w, 1); }
    cards.set(key, c); if (cards.size > 40) cards.delete(cards.keys().next().value); return c;
  }
  function marquee(text, hu) {
    const key = "m" + text + hu; if (cards.has(key)) return cards.get(key);
    const c = document.createElement("canvas"); c.width = 360; c.height = 110; const x = c.getContext("2d");
    const bg = x.createLinearGradient(0, 0, 360, 0); bg.addColorStop(0, `hsl(${hu} 70% 22%)`); bg.addColorStop(1, `hsl(${(hu + 60) % 360} 70% 14%)`); x.fillStyle = bg; x.fillRect(0, 0, 360, 110);
    x.fillStyle = "#ffe9ff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `800 46px ${SANS}`; x.shadowColor = `hsl(${hu} 90% 70%)`; x.shadowBlur = 14; x.fillText(text, 180, 58);
    cards.set(key, c); return c;
  }
  /* the monitor: the game in your own words */
  const mon = document.createElement("canvas"); mon.width = 640; mon.height = 520; const mg = mon.getContext("2d"); let monSig = "";
  /* vis: how much of the monitor's width is on screen (a phone shows its left part only, 22 Dec probe a0069d0); the words are laid out
     inside that part, and when the monitor is small on screen it shows the title large and leaves the quote to the card below */
  function drawMonitor(g, nx, vis, small) {
    const sig = (g ? "g" + g.title : "n" + (nx ? nx.title : "")) + "|" + vis.toFixed(2) + small; if (sig === monSig) return; monSig = sig;
    const w = mon.width * vis, ht = mon.height, hu = g ? L.hueOf(g.title) : 270, bg = mg.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, `hsl(${hu} 50% 16%)`); bg.addColorStop(1, "#08060f"); mg.fillStyle = bg; mg.fillRect(0, 0, w, ht);
    if (vis < 1) { mg.fillStyle = "#08060f"; mg.fillRect(w, 0, mon.width - w, ht); }
    if (small) {
      mg.textAlign = "left"; mg.textBaseline = "alphabetic"; mg.fillStyle = "#d9b8ff"; mg.font = `700 54px ${SANS}`; mg.fillText(g ? (L.ST[g.status] || g.status) : "Next up", 30, 92, w - 60);
      /* the short name ("Anno 117", not "Anno 117 — the Albion campaign"), sized so every word fits the part that shows (round 2:
         the phone cut it to "Anno 117 — …") */
      const name = String(g ? g.title : nx ? nx.title : "Your library").split(/\s+[—–-]\s+|:\s/)[0];
      let fs = 82; const fits = () => { mg.font = `800 ${fs}px ${SANS}`; const ws = name.split(/\s+/); if (ws.some((x) => mg.measureText(x).width > w - 60)) return false; let n = 1, ln = ""; for (const x of ws) { const t = ln ? ln + " " + x : x; if (mg.measureText(t).width > w - 60 && ln) { n++; ln = x; } else ln = t; } return n <= 3; };
      while (fs > 40 && !fits()) fs -= 4;
      mg.fillStyle = "#ffffff"; mg.font = `800 ${fs}px ${SANS}`; wrap(mg, name, 30, 120 + fs, w - 60, fs * 1.1, 3);
      for (let y = 0; y < ht; y += 3) { mg.fillStyle = "rgba(0,0,0,.12)"; mg.fillRect(0, y, w, 1); }
      return;
    }
    mg.textAlign = "left"; mg.textBaseline = "alphabetic"; mg.fillStyle = "#d9b8ff"; mg.font = `600 26px ${SANS}`; mg.fillText(g ? (L.ST[g.status] || g.status) + (g.takeDate && take(g) ? " · your words, " + g.takeDate : "") : "Next up", 34, 60, w - 68);
    mg.fillStyle = "#ffffff"; mg.font = `700 44px ${SANS}`; wrap(mg, g ? g.title : nx ? nx.title : "Your library", 34, 118, w - 68, 50, 2);
    mg.fillStyle = "#efe2ff"; mg.font = `italic 400 31px ${SERIF}`; wrap(mg, g ? (take(g) ? `“${take(g)}”` : g.note || "Nothing in your words on this one yet.") : nx ? nx.note || "" : "", 34, 230, w - 68, 40, 6);
    for (let y = 0; y < ht; y += 3) { mg.fillStyle = "rgba(0,0,0,.12)"; mg.fillRect(0, y, w, 1); }
  }
  function wrap(g, text, x, y, maxW, lh, max) { const words = String(text).split(/\s+/), out = []; let ln = ""; for (const w of words) { const t = ln ? ln + " " + w : w; if (g.measureText(t).width > maxW && ln) { out.push(ln); ln = w; } else ln = t; } if (ln) out.push(ln); out.slice(0, max).forEach((l, i) => g.fillText(i === max - 1 && out.length > max ? l.replace(/\s*\S*$/, "…") : l, x, y + i * lh)); }

  const cabAt = (x, y, S) => CABS.findIndex((c) => inside(x, y, scr(S, c.screen)) || (c.marquee && inside(x, y, scr(S, c.marquee))));
  const scene = {
    label: "An arcade at night. Each cabinet shows one of your games: swipe along them for the rest of your library, tap one to see it in your own words on the big monitor, tap again for its title journal.",
    grab(x, y, S) { return inside(x, y, scr(S, ROW)); },
    hover(x, y, S) { S.canvas.style.cursor = cabAt(x, y, S) >= 0 || inside(x, y, scr(S, MONITOR)) ? "pointer" : "default"; },
    drag(x, y, dx, dy, S, held) { if (!held) return; dragging = true; swipe += dx; },
    release(x, y, S) { if (dragging && Math.abs(swipe) > 36) { first += swipe < 0 ? 1 : -1; since = S.t; if (PL) PL.refresh(); } dragging = false; swipe = 0; },
    tap(x, y, S) {
      const i = cabAt(x, y, S); if (i >= 0) { const g = onCab(i); if (g && sel === g.title) return open(g); return pick(g, S); }
      if (inside(x, y, scr(S, MONITOR))) { const g = selected(); if (g) return open(g); const nx = L.nextUp()[0]; const m = nx && lib().find((x2) => nx.title.toLowerCase().startsWith(x2.title.toLowerCase().split(":")[0])); if (m) return pick(m, S); }
      if (sel) pick(null, S);
    },
    draw(g, S) {
      const t = S.t, fa = S.still ? 1 : clamp((t - since) / 0.5, 0, 1);
      CABS.forEach((c, i) => {
        const gm = onCab(i); if (!gm) return; const on = sel === gm.title, q = scr(S, c.screen);
        const flick = S.still ? 1 : 0.9 + 0.1 * Math.sin(t * 9 + i * 3) * Math.sin(t * 1.3 + i);
        g.globalAlpha = (0.92 * flick) * (0.35 + 0.65 * fa) * S.fade; PK.onQuad(g, card(gm, 300, 270), q, 8); g.globalAlpha = 1;
        if (c.marquee) { g.globalAlpha = 0.9 * S.fade; PK.onQuad(g, marquee(gm.status === "playing" ? "PLAYING" : (L.ST[gm.status] || "").toUpperCase(), L.hueOf(gm.title)), scr(S, c.marquee), 6); g.globalAlpha = 1; }
        g.save(); g.globalCompositeOperation = "lighter"; g.beginPath(); q.forEach((v, k) => (k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath();
        g.shadowColor = `hsl(${L.hueOf(gm.title)} 90% 65%)`; g.shadowBlur = on ? 26 : 12; g.strokeStyle = on ? "rgba(244,212,148,.95)" : `hsla(${L.hueOf(gm.title)},90%,70%,.45)`; g.lineWidth = on ? 2.5 : 1.2; g.stroke(); g.restore();
      });
      const mq = scr(S, MONITOR), ml = Math.min(mq[0][0], mq[3][0]), mr = Math.max(mq[1][0], mq[2][0]), vis = clamp((S.w - 8 - ml) / (mr - ml), 0.3, 1);
      const act = selected();
      drawMonitor(act, L.nextUp()[0], Math.round(vis * 20) / 20, (mr - ml) * vis < 220);
      g.globalAlpha = 0.9 * S.fade; PK.onQuad(g, mon, mq, 14, (k) => -0.1 * k); g.globalAlpha = 1;
      /* subtle neon rim glow around the wide monitor */
      const mhu = act ? L.hueOf(act.title) : 272;
      g.save(); g.globalCompositeOperation = "lighter"; g.beginPath(); mq.forEach((v, k) => (k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath();
      g.shadowColor = `hsl(${mhu} 88% 66%)`; g.shadowBlur = act ? 22 : 14; g.strokeStyle = `hsla(${mhu},92%,74%,${(act ? 0.56 : 0.34) * S.fade})`; g.lineWidth = act ? 2 : 1.3; g.stroke(); g.restore();
      /* drifting arcade neon dust motes (skipped under reduced motion) */
      if (!S.still) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (const m of ARCADE_MOTES) {
          const driftV = (m.v - ((t * m.sp) % 0.68) + 0.68) % 0.68 + 0.12;
          const x = (m.u + 0.012 * Math.sin(t * 0.55 + m.ph)) * S.w;
          const y = driftV * S.h;
          const a = (0.14 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.1 + m.ph))) * S.fade;
          g.fillStyle = m.cyan ? `rgba(98,234,255,${a.toFixed(3)})` : `rgba(208,152,255,${a.toFixed(3)})`;
          g.beginPath(); g.arc(x, y, m.r, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
      /* where the row goes on: a frosted neon pill under the cabinets, clamped clear of the hero headline */
      const l = lib(), r = scr(S, ROW);
      if (l.length) {
        const label = `${((first % l.length) + l.length) % l.length + 1}–${((first + 2) % l.length + l.length) % l.length + 1} of ${l.length} · swipe for more`;
        g.save(); g.font = `500 13px ${SANS}`;
        const tw = g.measureText(label).width, pw = tw + 22, ph = 26;
        const cx = clamp((r[0][0] + r[1][0]) / 2, pw / 2 + 12, S.w - pw / 2 - 12);
        const py = clamp(r[0][1] - ph - 12, 62, S.h - ph - 16);
        g.globalAlpha = S.fade;
        g.beginPath(); if (g.roundRect) g.roundRect(cx - pw / 2, py, pw, ph, 999); else g.rect(cx - pw / 2, py, pw, ph);
        g.fillStyle = "rgba(14,10,26,.76)"; g.fill();
        g.strokeStyle = "rgba(199,125,255,.42)"; g.lineWidth = 1; g.stroke();
        g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(238,220,255,.94)";
        g.fillText(label, cx, py + ph / 2 + 0.5);
        g.restore();
      }
    },
  };

  /* ---------- the next thing ---------- */
  function now() {
    const g = selected();
    if (g) { const e = last(g), t = take(g); return { kicker: (L.ST[g.status] || g.status) + (g.coopDad ? " · with Dad" : ""), title: g.title, sub: e ? lastLine(e) : (t ? `“${t.length > 150 ? t.slice(0, 150).replace(/\s*\S*$/, "") + "…" : t}” ` : "") + [g.platforms && g.platforms.length ? g.platforms.join(", ") : null, g.lastMention ? "last spoke of it " + g.lastMention : null].filter(Boolean).join(" · "), action: "Open its journal", go: () => open(g), also: { label: "Back to the row", go: () => pick(null) } }; }
    const nx = L.nextUp().filter((n) => !(L.released() && /day one/i.test(n.title)))[0];
    if (nx) { const m = lib().find((x) => nx.title.toLowerCase().startsWith(x.title.toLowerCase().split(":")[0])); const e = m && last(m); return { kicker: "Next up", title: nx.title, sub: e ? lastLine(e) : nx.note || "", action: m ? "Open its journal" : "Your queue", go: () => (m ? open(m) : reveal(".g-backlog")), also: { label: "Add to queue", go: () => { const f = document.querySelector(".g-add input"); reveal(".g-add"); if (f) setTimeout(() => f.focus({ preventScroll: true }), 400); } } }; }
    return { kicker: "The library", title: `${lib().length} games in your own words`, sub: "Swipe along the cabinets.", action: "Your queue", go: () => reveal(".g-backlog") };
  }

  /* ---------- the shelves ---------- */
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#23153a"); bg.addColorStop(1, "#0a0712"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#e6c6ff"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  function quote(g, w, ht, q) {
    const hu = L.hueOf(q.game || q.quote), bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, `hsl(${hu} 45% 18%)`); bg.addColorStop(1, "#09070f"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.fillStyle = "#f3e6ff"; g.font = `italic 400 ${Math.round(w / 15)}px ${SERIF}`; g.textAlign = "left"; wrap(g, `“${q.quote}”`, 20, ht * 0.22, w - 40, w / 12, 5);
  }
  const TOOLS = [
    ["library", "The whole library", "Filter by where each one stands", ".g-grid", "M-34 -26h20v52h-20z M-8 -26h20v52h-20z M18 -20l18 -4 8 48 -18 4z"],
    ["queue", "Your queue", "Next up, and what you add", ".g-backlog", "M-30 -20h60 M-30 0h60 M-30 20h40"],
    ["coop", "Co-op with Dad", "Your PC, Dad's PS5", ".g-coop", "M-20 -8a12 12 0 1 0 0.1 0 M20 -8a12 12 0 1 0 0.1 0 M-40 30c4 -18 36 -18 40 0 M0 30c4 -18 36 -18 40 0"],
    ["takes", "Your words", "What you said, newest first", ".g-takes", "M-30 -24h60v38h-34l-14 14v-14h-12z"],
    ["gta", "GTA VI", "The day it came, and the facts", ".g-count", "M-30 -18h60v36h-60z M-18 0h10 M-13 -5v10 M14 -2a3 3 0 1 0 .1 0 M22 4a3 3 0 1 0 .1 0"],
  ];
  function shelves() {
    const l = lib(), playing = l.filter((g) => g.status === "playing" || g.status === "preloaded"), D = window.GAMES_DATA || {}, takes = [...(D.takes || [])].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 10);
    const tile = (g) => ({ id: g.title, title: g.title, sub: `${L.ST[g.status] || g.status}${g.coopDad ? " · with Dad" : ""}`, art: { sig: "c" + g.title, draw: (x, w, ht) => x.drawImage(card(g, w, ht), 0, 0) }, open: () => { pick(g); scrollTo({ top: 0, behavior: STILL ? "auto" : "smooth" }); } });
    return [
      playing.length ? { id: "playing", title: "On right now", note: "What you've been playing, in your words", shape: "wide", items: playing.map(tile) } : null,
      takes.length ? { id: "takes", title: "In your own words", note: "Quotes from your gaming conversations", shape: "wide", items: takes.map((q, k) => ({ id: "q" + k, title: q.game || "On gaming", sub: q.date, art: { sig: "q" + k + q.quote.length, draw: (x, w, ht) => quote(x, w, ht, q) }, open: () => reveal(".g-takes") })) } : null,
      { id: "all", title: "The whole library", note: `${l.length} games`, shape: "book", items: l.map(tile) },
      { id: "tools", title: "The arcade", shape: "square", items: TOOLS.map(([id, t, s, sel2, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (x, w, ht) => door(x, w, ht, d) }, open: () => reveal(sel2) })) },
    ];
  }

  /* the old picture (stage.js) lives with the tools now */
  const box = PK.h("section.glass.g-stagebox", { id: "g-stagebox", "aria-label": "The library at a glance" }, PK.h("h2", null, "The library at a glance"), PK.h("div.g-stage-frame"));
  const app = document.getElementById("app"); if (app) (document.getElementById("g-more") || app).append(box);
  window.LUDUS_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".g-stage-frame"), o);

  /* back from a journal: that game on the first cabinet and the monitor, and the card says what you just wrote */
  window.LUDUS_ROOM_PICK = (title) => { const l = lib(), k = l.findIndex((g) => g.title === title); if (k < 0) return; first = k; pick(l[k], PL && PL.scene ? PL.scene.S : null); };
  PL = PK.place({ scene, now, shelves, desk: { title: "The arcade", note: "Your queue, GTA VI, the whole library, co-op with Dad and your own words" } });
  window.__ludusRoom = { sel: () => sel, onCab, first: () => first, at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), cabs: CABS, monitor: MONITOR };
})();
