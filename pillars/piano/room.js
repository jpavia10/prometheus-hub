/* Piano's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is a room over a moonlit bay: a grand piano by the lamp, a
   guitar on the armchair. The piano is the thing you use. Tonight's standard stands on its music desk as a lead sheet, drawn exactly on
   the painted desk, the bar you are in lit. Tap the piano to play it (the studio's own comping: bass on 1 and 3, the bossa stabs) and the
   painted keys light under each chord, notes rising off them, the lamp breathing on the beat. Tap the music desk for the next song,
   run a finger along the keys to hear them, tap the guitar to strum the chord. Reads the studio's songs, ladder and log; writes nothing. */
(function () {
  "use strict";
  const PK = window.PK; if (!PK || !PK.place) return;
  const P = window.PIANO_APP; if (!P) return;
  const { h } = PK, W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif';
  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search);
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x)), L = (a, b, t) => a + (b - a) * t;
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const reveal = (sel) => { const el = document.querySelector(sel); if (!el) return; if (PK.reveal) PK.reveal(el); else el.scrollIntoView({ block: "start" }); };

  /* ---------- the painted piano, its desk, the lamp and the guitar (painting px, traced 22 Dec 2026 on world_piano.webp) ---------- */
  const KEYS = [uv(530, 809), uv(676, 836), uv(672, 850), uv(528, 821)];
  const DESK = [uv(620, 708), uv(712, 715), uv(707, 772), uv(603, 750)];
  const LAMP = uv(505, 600);
  const PIANO = [[505, 805], [540, 745], [600, 700], [700, 640], [790, 580], [820, 640], [830, 760], [800, 880], [720, 990], [560, 960], [505, 860]].map(([x, y]) => uv(x, y));
  const GUITAR = [[985, 690], [1000, 705], [935, 840], [965, 900], [930, 950], [860, 945], [835, 900], [860, 850], [905, 830], [970, 700]].map(([x, y]) => uv(x, y));
  const STRINGS = [uv(872, 918), uv(978, 708)];
  const inside = (x, y, P2) => { let c = false; for (let i = 0, j = P2.length - 1; i < P2.length; j = i++) { const a = P2[i], b = P2[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const scr = (S, P2) => P2.map((p) => S.at(p[0], p[1]));
  /* where a note sits on the painted keyboard: 88 keys from A0 (21) to C8 (108), along the strip */
  const keyAt = (S, midi) => { const q = scr(S, KEYS), t = clamp((midi - 21) / 87, 0, 1); return [L(L(q[0][0], q[1][0], t), L(q[3][0], q[2][0], t), 0.35), L(L(q[0][1], q[1][1], t), L(q[3][1], q[2][1], t), 0.35)]; };
  const midiAt = (S, x) => { const q = scr(S, KEYS), t = clamp((x - q[0][0]) / (q[1][0] - q[0][0]), 0, 1); return Math.round(21 + t * 87); };

  /* ---------- the song on the desk ---------- */
  const playable = () => P.standards().filter((t) => P.playable(t));
  let onDesk = null;
  function desk() { if (onDesk) return onDesk; const tn = P.tonight().filter((t) => P.playable(t)); onDesk = tn[0] || playable()[0] || null; return onDesk; }
  function next(d) { const all = playable(); if (!all.length) return; const i = all.indexOf(desk()); onDesk = all[(i + d + all.length) % all.length]; if (P.playing()) P.play(onDesk); paper = null; if (PL) PL.refresh(); }
  function put(t, playNow) { onDesk = t; paper = null; if (playNow) P.play(t); else if (P.playing()) P.stop(); if (PL) PL.refresh(); }

  /* the lead sheet on the desk: the title, then four bars of changes, the one playing lit */
  const sheet = document.createElement("canvas"); sheet.width = 460; sheet.height = 300; const sg = sheet.getContext("2d");
  let paper = null;
  function drawSheet(t, lv) {
    const ld = P.ladder(), from = lv ? Math.floor(lv.bar / 4) * 4 : 0, sig = t ? t.t + "|" + from + "|" + (lv ? lv.bar : -1) + "|" + ld.bpm + "|" + ld.reps : "-";
    if (paper === sig) return; paper = sig;
    const g = sg, w = sheet.width, ht = sheet.height;
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#f3e6d4"); bg.addColorStop(1, "#dcc8b2"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    if (!t) return;
    g.fillStyle = "#2a1726"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `italic 600 30px ${SERIF}`;
    let title = t.t; while (g.measureText(title).width > w - 40 && title.length > 4) title = title.slice(0, -2); g.fillText(title === t.t ? title : title.trimEnd() + "…", w / 2, 44);
    g.font = `500 17px ${SERIF}`; g.fillStyle = "#5b3b52"; g.fillText(`${t.c || ""}${t.key ? " · key of " + t.key : ""}`, w / 2, 70);
    const top = 132, gap = 12, x0 = 24, x1 = w - 24, bw = (x1 - x0) / 4;
    g.strokeStyle = "rgba(42,23,38,.55)"; g.lineWidth = 1.4; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x0, top + k * gap); g.lineTo(x1, top + k * gap); g.stroke(); }
    for (let b = 0; b <= 4; b++) { g.beginPath(); g.moveTo(x0 + b * bw, top); g.lineTo(x0 + b * bw, top + gap * 4); g.stroke(); }
    for (let b = 0; b < 4; b++) {
      const i = from + b; if (i >= t.bars.length) break; const on = lv && lv.bar === i, x = x0 + b * bw;
      if (on) { g.fillStyle = "rgba(255,112,212,.28)"; g.fillRect(x + 2, top - 44, bw - 4, gap * 4 + 52); }
      g.fillStyle = on ? "#8a1e66" : "#2a1726"; g.font = `${on ? 700 : 600} 25px ${SERIF}`; g.textAlign = "left";
      let sym = String(t.bars[i]).split(" ")[0]; while (g.measureText(sym).width > bw - 12 && sym.length > 2) sym = sym.slice(0, -1); g.fillText(sym, x + 7, top - 12);
    }
    g.fillStyle = "#5b3b52"; g.font = `500 16px ${SERIF}`; g.textAlign = "center"; g.fillText(lv ? `bar ${lv.bar + 1} of ${lv.bars}` : `${t.bars.length} bars · ${t.form || ""}`.replace(/ · $/, ""), w / 2, ht - 52);
    /* the ladder on the stand: the rung and eight rep marks, filled as you count them */
    g.font = `600 17px ${SERIF}`; g.fillStyle = "#5b1d47"; g.textAlign = "right"; g.fillText(`${ld.bpm} bpm`, w / 2 - 70, ht - 20);
    for (let k = 0; k < 8; k++) { const cx = w / 2 - 50 + k * 19, cy = ht - 26; g.beginPath(); g.arc(cx, cy, 6.5, 0, Math.PI * 2); if (k < ld.reps) { g.fillStyle = "#5b1d47"; g.fill(); } else { g.strokeStyle = "rgba(91,29,71,.6)"; g.lineWidth = 1.6; g.stroke(); } }
  }

  /* notes rising off the keys while it plays */
  const motes = []; let lastStep = -1, lastBar = -1, strum = -9, lastGliss = -1;
  /* subtle rose-lamp dust motes floating in the studio light & gentle moonlight shimmer on the bay (skipped under reduced motion) */
  const LAMP_MOTES = Array.from({ length: 14 }, (_, i) => ({ u: 0.34 + ((i * 0.173) % 0.42), v: 0.24 + ((i * 0.197) % 0.26), r: 1.0 + (i % 3) * 0.55, vu: 0.003 + (i % 4) * 0.0014, vv: -0.0025 - (i % 3) * 0.001, ph: i * 1.31 }));
  const lampMoteSpr = document.createElement("canvas"); lampMoteSpr.width = lampMoteSpr.height = 24;
  { const mg = lampMoteSpr.getContext("2d"), gr = mg.createRadialGradient(12, 12, 0, 12, 12, 12); gr.addColorStop(0, "rgba(255,232,244,.92)"); gr.addColorStop(0.45, "rgba(255,180,220,.36)"); gr.addColorStop(1, "rgba(255,180,220,0)"); mg.fillStyle = gr; mg.fillRect(0, 0, 24, 24); }
  const BAY_GLINTS = Array.from({ length: 9 }, (_, i) => ({ u: 0.07 + (i % 3) * 0.068 + ((i * 0.019) % 0.03), v: 0.465 + Math.floor(i / 3) * 0.034 + (i % 2) * 0.011, w: 0.022 + (i % 3) * 0.012, ph: i * 1.15 }));
  function strumNow(S) {
    const lv = P.live(), t = desk(), ch = lv ? null : t && P.chord(String(t.bars[0]).split(" ")[0]);
    const notes = lv ? [...lv.bass, ...lv.tones] : ch ? [ch.bass[0], ...ch.tones, ch.bass[1] + 12] : [];
    notes.slice().sort((a, b) => a - b).forEach((m, k) => setTimeout(() => P.note(m, 1.6, 0.1), k * 45));
    strum = S ? S.t : 0;
  }

  let held = false, PL = null;
  const overKeys = (x, y, S) => { const q = scr(S, KEYS); return inside(x, y, [[q[0][0] - 6, q[0][1] - 10], [q[1][0] + 6, q[1][1] - 10], [q[2][0] + 6, q[2][1] + 12], [q[3][0] - 6, q[3][1] + 12]]); };
  const overDesk = (x, y, S) => inside(x, y, scr(S, DESK));
  const overGuitar = (x, y, S) => inside(x, y, scr(S, GUITAR));
  const overPiano = (x, y, S) => inside(x, y, scr(S, PIANO));

  const scene = {
    label: "A grand piano by a lamp over the bay. Tonight's song is on its music desk: tap the piano to play it, tap the desk for another song, run a finger along the keys, tap the guitar to strum the chord.",
    init() { desk(); },
    grab(x, y, S) { return overKeys(x, y, S); },
    hover(x, y, S) { S.canvas.style.cursor = overGuitar(x, y, S) || overDesk(x, y, S) || overPiano(x, y, S) ? "pointer" : "default"; },
    drag(x, y, dx, dy, S, h2) { if (!h2) return; held = true; const m = midiAt(S, x); if (m !== lastGliss) { lastGliss = m; P.note(m, 0.9, 0.1); motes.push({ x, y: keyAt(S, m)[1], t: S.t, k: m % 3, gold: false }); } },
    release() { held = false; lastGliss = -1; },
    tap(x, y, S) {
      if (overGuitar(x, y, S)) return strumNow(S);
      if (overDesk(x, y, S)) return next(1);
      if (overPiano(x, y, S) || overKeys(x, y, S)) { if (P.playing()) stop(); else if (desk()) { P.play(desk()); paintSlip(); } if (PL) PL.refresh(); }
    },
    draw(g, S) {
      const t = S.t, lv = P.live(), song = (lv && lv.song) || desk();
      const beat = lv ? (lv.step % 4 === 0 ? 1 : 0.4) : 0;
      /* the lamp breathes; on the beat while it plays */
      const L0 = S.at(LAMP[0], LAMP[1]), lr = S.per(0.13889), pulse = S.still ? 0.5 : lv ? 0.55 + 0.45 * Math.exp(-((t * (lv.bpm / 60)) % 1) * 5) : 0.5 + 0.18 * Math.sin(t * 1.3);
      g.save(); g.globalCompositeOperation = "lighter"; const lg = g.createRadialGradient(L0[0], L0[1], 0, L0[0], L0[1], lr); lg.addColorStop(0, `rgba(255,170,215,${(S.still ? 0.34 : 0.22 * pulse) * S.fade})`); lg.addColorStop(1, "rgba(255,170,215,0)"); g.fillStyle = lg; g.fillRect(L0[0] - lr, L0[1] - lr, lr * 2, lr * 2); g.restore();
      if (!S.still) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (const b of BAY_GLINTS) {
          const p = S.at(b.u + Math.sin(t * 0.45 + b.ph) * 0.004, b.v), bw = S.per(b.w), a = (0.08 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.1 + b.ph))) * S.fade;
          const gr = g.createLinearGradient(p[0] - bw, p[1], p[0] + bw, p[1]); gr.addColorStop(0, "rgba(190,224,255,0)"); gr.addColorStop(0.5, `rgba(210,235,255,${a})`); gr.addColorStop(1, "rgba(190,224,255,0)");
          g.fillStyle = gr; g.fillRect(p[0] - bw, p[1] - 1, bw * 2, 2);
        }
        for (const m of LAMP_MOTES) {
          const mu = 0.34 + ((((m.u - 0.34) + t * m.vu) % 0.42) + 0.42) % 0.42, mv = 0.24 + ((((m.v - 0.24) + t * m.vv) % 0.26) + 0.26) % 0.26;
          const p = S.at(mu, mv), sz = m.r * 5.2, tw = (0.18 + 0.28 * (0.5 + 0.5 * Math.sin(t * 0.85 + m.ph))) * S.fade;
          g.globalAlpha = tw; g.drawImage(lampMoteSpr, p[0] - sz * 0.5, p[1] - sz * 0.5, sz, sz);
        }
        g.restore(); g.globalAlpha = 1;
      }
      /* the lead sheet on the music desk */
      drawSheet(song, lv);
      { const q = scr(S, DESK); g.save(); g.beginPath(); q.forEach((v, k) => (k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.clip(); g.globalAlpha = S.fade; PK.onQuad(g, sheet, q, 40, (k) => -0.28 + 0.24 * k); g.restore(); g.globalAlpha = 1; }
      /* the keys under the chord, gold for the bass */
      if (lv) {
        if (lv.step !== lastStep) { lastStep = lv.step; if (lv.hit && !S.still) for (const m of [...lv.bass, ...lv.tones]) { const p = keyAt(S, m); motes.push({ x: p[0], y: p[1], t, k: m % 3, gold: lv.bass.includes(m) }); } }
        g.save(); g.globalCompositeOperation = "lighter";
        for (const m of [...lv.bass, ...lv.tones]) { const p = keyAt(S, m), gold = lv.bass.includes(m), r = S.per(0.022) * (0.8 + 0.5 * beat); const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, gold ? `rgba(255,214,140,${0.95 * S.fade})` : `rgba(255,120,220,${0.95 * S.fade})`); gr.addColorStop(1, "rgba(255,120,220,0)"); g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); }
        g.restore();
      } else if (!S.still) {
        /* waiting: a soft light runs along the keys now and then, so you can see they are there to touch */
        const k = (t * 0.25) % 3; if (k < 1) { const q = scr(S, KEYS), x = L(q[0][0], q[1][0], k), y = L(q[0][1], q[1][1], k) + 4, r = S.per(0.02037); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,200,235,${0.5 * Math.sin(k * Math.PI) * S.fade})`); gr.addColorStop(1, "rgba(255,200,235,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
      }
      /* a clean rep or a log: a handful of gold notes off the keys, the lamp brightening */
      if (burst && !S.still) { for (let i = 0; i < burst; i++) { const m = 48 + Math.round(Math.random() * 36), p = keyAt(S, m); motes.push({ x: p[0], y: p[1], t: t - i * 0.06, k: i % 3, gold: true }); } burst = 0; } else burst = 0;
      /* notes rising */
      for (let i = motes.length - 1; i >= 0; i--) { const m = motes[i], a = (t - m.t) / 2.4; if (a >= 1 || motes.length > 48) { motes.splice(i, 1); continue; }
        g.globalAlpha = (1 - a) * 0.9 * S.fade; g.fillStyle = m.gold ? "#ffd68c" : "#ff9be0"; g.font = `${Math.round(S.per(0.036))}px ${SERIF}`; g.textAlign = "center"; g.fillText(["♪", "♫", "♩"][m.k], m.x + Math.sin(a * 6 + m.k) * S.per(0.00926), m.y - a * S.per(0.2037)); }
      g.globalAlpha = 1;
      /* the guitar's strings, ringing after a strum */
      const ring = t - strum; if (ring < 1.8) { const a = S.at(STRINGS[0][0], STRINGS[0][1]), b = S.at(STRINGS[1][0], STRINGS[1][1]), nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1;
        g.save(); g.globalCompositeOperation = "lighter"; g.lineWidth = 1;
        for (let s = 0; s < 6; s++) { const off = (s - 2.5) * S.per(0.00296), amp = S.per(0.00204) * (1 - ring / 1.8) * Math.sin(t * 60 + s); g.strokeStyle = `rgba(255,236,200,${0.55 * (1 - ring / 1.8) * S.fade})`; g.beginPath(); g.moveTo(a[0] + nx / nl * off, a[1] + ny / nl * off); g.quadraticCurveTo((a[0] + b[0]) / 2 + nx / nl * (off + amp), (a[1] + b[1]) / 2 + ny / nl * (off + amp), b[0] + nx / nl * off * 0.4, b[1] + ny / nl * off * 0.4); g.stroke(); }
        g.restore(); }
      const bar = lv ? lv.bar : -1; if (PL && bar !== lastBar) { lastBar = bar; PL.refresh(); }
    },
  };

  /* ---------- tonight's practice: what you played, the ladder, the log (22 Dec 2026, second room) ----------
     The piano counts the minutes it plays for you (a second at a time, while it plays, saved under prometheus.piano.played), so logging
     after you stop is one tap. A clean rep, a miss and a log each change the slip, the gold card and the shelves at once, and each has Undo. */
  const PLAYED = "prometheus.piano.played", today = () => PK.day();
  const fresh = () => ({ date: today(), secs: 0, songs: [] });
  let pl = (() => { try { const v = JSON.parse(localStorage.getItem(PLAYED) || "null"); if (v && v.date === today() && v.secs >= 0 && Array.isArray(v.songs)) return v; } catch (_) { /* a fresh day */ } return fresh(); })();
  const keepPlayed = () => { try { localStorage.setItem(PLAYED, JSON.stringify(pl)); } catch (_) { /* full */ } };
  let tick = 0;
  setInterval(() => {
    if (!P.playing() || document.hidden) return;
    if (pl.date !== today()) pl = fresh();
    pl.secs += 1; const lv = P.live(), t = lv && lv.song && lv.song.t; if (t && !pl.songs.includes(t)) pl.songs.push(t);
    if (++tick % 5 === 0) keepPlayed(); if (pl.secs % 60 === 0) { paintSlip(); if (PL) PL.refresh(); }
  }, 1000);
  addEventListener("pagehide", keepPlayed);
  const stop = () => { P.stop(); keepPlayed(); paintSlip(); if (PL) PL.refresh(); };
  const playedMin = () => (pl.secs >= 45 ? Math.max(1, Math.round(pl.secs / 60)) : 0);
  const byNew = (a, b) => String(b.at || b.date).localeCompare(String(a.at || a.date));
  const todays = () => P.sessions().filter((s) => s.date === today());
  let minsSet = null, focusSet = null, said = null, burst = 0;
  function suggest() {
    const m = playedMin(); if (m) return { m, why: `you played about ${plural(m, "minute")} on the piano here today` };
    const last = P.sessions().sort(byNew)[0]; if (last && +last.minutes) return { m: +last.minutes, why: "the same as last time" };
    return { m: 15, why: "" };
  }
  const minsNow = () => (minsSet != null ? minsSet : suggest().m);
  function focusNow() {
    if (focusSet != null) return focusSet;
    const songs = pl.songs.length ? pl.songs : desk() ? [desk().t] : [], ld = P.ladder();
    const names = songs.length > 2 ? `${songs.slice(-2).join(", ")} and ${songs.length - 2} more` : songs.join(", ");
    return names ? `${names} at ${ld.bpm} bpm` : `Comping at ${ld.bpm} bpm`;
  }
  function tell(text, undo) {
    const me = said = { text, undo }; paintSlip(); setTimeout(() => { if (said === me) { said = null; paintSlip(); } }, 20000);
    /* the line on the slip carries the Undo; a toast only when that line is off the screen (a rep from the gold card while it plays) */
    const r = slip && slip.querySelector(".p-slip-said").getBoundingClientRect();
    if (!r || r.top < 60 || r.bottom > innerHeight - 96) PK.toast(text, 8000, () => { if (said === me) said = null; undo(); paintSlip(); if (PL) PL.refresh(); });
  }
  function doRep() {
    const r = P.rep(), ld = P.ladder(); burst = r.left != null ? 14 : 5;
    const undo = () => P.setLadder(r.was.bpm, r.was.reps);
    tell(r.left != null ? `Up a rung: ${ld.bpm} beats a minute now` : `Clean rep: ${ld.reps} of 8 at ${ld.bpm}`, undo);
    if (PL) PL.refresh();
  }
  function doMiss() {
    const r = P.miss(); if (!r.was.reps) { paintSlip(); return; }
    tell(`Missed one: back to 0 of 8 (you had ${r.was.reps})`, () => P.setLadder(r.was.bpm, r.was.reps)); if (PL) PL.refresh();
  }
  function doLog() {
    const m = clamp(Math.round(minsNow()), 1, 600), f = focusNow(), was = { ...pl, songs: pl.songs.slice() };
    const rec = P.log(m, f); burst = 10;
    pl = fresh(); keepPlayed(); minsSet = null; focusSet = null; const inp = slip && slip.querySelector(".p-slip-focus"); if (inp) inp.value = "";
    tell(`Logged ${plural(m, "minute")}: ${f}`, () => { P.unlog(rec.id); pl = was; keepPlayed(); });
    if (PL) PL.refresh();
  }

  /* the slip: a page on the stand under the gold card */
  const slipBox = document.querySelector("[data-practice]");
  let slip = null;
  function buildSlip() {
    if (!slipBox || slip) return;
    const btn = (cls, label, on, aria) => h("button" + cls, { type: "button", onclick: on, "aria-label": aria || null }, label);
    slip = h("div.p-slip", null,
      h("header.p-slip-head", null, h("h2", null, "Tonight's practice"), h("p.p-slip-sub")),
      h("div.p-slip-ladder", null,
        h("div.p-slip-rung", null, h("b"), h("span", null, "beats a minute")),
        h("div.p-slip-reps", null, h("div.p-pips", { role: "img" }, ...Array.from({ length: 8 }, () => h("i"))), h("p.p-slip-count")),
        h("div.p-slip-acts", null, btn(".p-slip-btn.p-slip-rep", "Clean rep", doRep), btn(".p-slip-btn.p-slip-miss", "Missed one", doMiss))),
      h("div.p-slip-log", null,
        h("div.p-stepper", null,
          btn(".p-step", "−", () => { minsSet = clamp(minsNow() - 5, 1, 600); paintSlip(); }, "Five minutes less"),
          h("output.p-mins", { "aria-live": "polite" }),
          btn(".p-step", "+", () => { minsSet = clamp(minsNow() < 5 ? 5 : minsNow() + 5, 1, 600); paintSlip(); }, "Five minutes more")),
        btn(".p-slip-log-go", "Log it", doLog)),
      h("p.p-slip-why"),
      h("p.p-slip-said", { role: "status" }),
      h("details.p-slip-more", null, h("summary", null, "More"),
        h("label.p-slip-label", null, "What you worked on", h("input.p-slip-focus", { type: "text", maxlength: "100", autocomplete: "off", oninput: (e) => { focusSet = e.target.value.trim() ? e.target.value : null; paintSlip(); } })),
        h("div.p-slip-links", null,
          btn(".p-slip-link", "Every session you logged", () => reveal("#p-sessions")),
          btn(".p-slip-link", "Choose a rung", () => reveal("#p-rungs")),
          btn(".p-slip-link", "Your pattern and voicings", () => reveal("#p-seq-grid")))));
    slipBox.replaceChildren(slip);
  }
  function paintSlip() {
    if (!slipBox) return; buildSlip();
    const ld = P.ladder(), m = minsNow(), sg = suggest(), nextRung = ld.rungs.find((r) => r > ld.bpm) || ld.bpm + 6, q = (c) => slip.querySelector(c);
    const done = todays(), doneMin = done.reduce((a, s) => a + (+s.minutes || 0), 0), playing = P.playing();
    const song = (P.live() && P.live().song) || desk();
    q(".p-slip-sub").textContent = playing ? `${song ? song.t : "The piano"} is playing. Tap Clean rep each time you get through it clean.`
      : playedMin() ? `You've played about ${plural(playedMin(), "minute")} today${pl.songs.length ? ": " + pl.songs.slice(-2).join(", ") : ""}.`
      : done.length ? `${plural(doneMin, "minute")} logged today. Play some more, or log another session.`
      : "Play tonight's song, count your clean reps, then log it.";
    q(".p-slip-rung b").textContent = String(ld.bpm);
    q(".p-pips").setAttribute("aria-label", `${ld.reps} of 8 clean reps`);
    q(".p-pips").querySelectorAll("i").forEach((p, k) => p.classList.toggle("on", k < ld.reps));
    q(".p-slip-count").textContent = ld.reps >= 8 ? `Eight clean. Next: ${nextRung}` : `${ld.reps} of 8 clean, then ${nextRung}`;
    q(".p-slip-rep").textContent = ld.reps >= 8 ? `Move up to ${nextRung}` : "Clean rep";
    q(".p-mins").textContent = `${m} min`;
    q(".p-slip-log-go").textContent = `Log ${plural(m, "minute")}`;
    q(".p-slip-why").textContent = `${minsSet == null && sg.why ? sg.why[0].toUpperCase() + sg.why.slice(1) + ". " : ""}It goes in your log as “${focusNow()}”.`;
    const inp = q(".p-slip-focus"); if (document.activeElement !== inp) inp.placeholder = focusNow();
    const sd = q(".p-slip-said");
    if (said) sd.replaceChildren(h("span", null, said.text), h("button.p-slip-undo", { type: "button", onclick: () => { const u = said.undo; said = null; u(); paintSlip(); if (PL) PL.refresh(); document.querySelectorAll(".toast").forEach((t) => t.remove()); } }, "Undo"));
    else sd.replaceChildren();
    sd.hidden = !said;
  }
  addEventListener("pk:store", () => paintSlip());
  const toSlip = () => { if (!slipBox) return; slipBox.scrollIntoView({ block: "start", behavior: STILL ? "auto" : "smooth" }); const b = slipBox.querySelector(".p-slip-log-go"); if (b) b.focus({ preventScroll: true }); };

  /* ---------- the next thing ---------- */
  function now() {
    const lv = P.live(), t = desk(), ld = P.ladder(), pm = playedMin();
    const rep = { label: ld.reps >= 8 ? "Move up a rung" : "Clean rep", go: doRep };
    if (lv && lv.song) return { kicker: "Playing on the piano", title: lv.song.t, sub: `Bar ${lv.bar + 1} of ${lv.bars} · ${lv.name} · ${lv.bpm} bpm · ${ld.reps} of 8 clean`, progress: (lv.bar + 1) / lv.bars, action: "Stop", go: stop, also: rep };
    if (P.playing()) return { kicker: "Playing", title: "Your progression", sub: `${ld.bpm} bpm · ${ld.reps} of 8 clean`, action: "Stop", go: stop, also: rep };
    if (pm) { const song = pl.songs[pl.songs.length - 1] || (t && t.t) || "Practice"; return { kicker: "You just played", title: song, sub: `About ${plural(pm, "minute")} on the piano today · ${ld.bpm} bpm, ${ld.reps} of 8 clean`, progress: ld.reps / 8, action: `Log ${plural(minsNow(), "minute")}`, go: doLog, also: { label: "Play again", go: () => { const s = (pl.songs.length && playable().find((x) => x.t === song)) || desk(); if (s) { put(s, true); } } } }; }
    if (!t) return { kicker: "The studio", title: "Play a chord", sub: "The keyboard and the sequencer are below.", action: "Open the keyboard", go: () => reveal("#p-kbd") };
    const done = todays(), doneMin = done.reduce((a, s) => a + (+s.minutes || 0), 0);
    return { kicker: done.length ? `On the stand · ${plural(doneMin, "minute")} logged today` : "On the stand tonight", title: t.t, sub: `Key of ${t.key} · ${t.c || "bossa nova"} · the ladder is at ${ld.bpm} bpm, ${ld.reps} of 8 clean reps`, progress: ld.reps / 8, action: "Play it on the piano", go: () => { P.play(t); paintSlip(); if (PL) PL.refresh(); }, also: { label: "Log practice", go: toSlip } };
  }

  /* ---------- the shelves ---------- */
  function leadSheet(g, w, ht, t) {
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#f3e6d4"); bg.addColorStop(1, "#d9c3ac"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.fillStyle = "#2a1726"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `italic 600 ${Math.round(w / 12)}px ${SERIF}`;
    let title = t.t; while (g.measureText(title).width > w - 36 && title.length > 4) title = title.slice(0, -2); g.fillText(title === t.t ? title : title.trimEnd() + "…", 18, ht * 0.24);
    const top = ht * 0.52, gap = ht * 0.045, bw = (w - 36) / 4; g.strokeStyle = "rgba(42,23,38,.5)"; g.lineWidth = 1.2;
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(18, top + k * gap); g.lineTo(w - 18, top + k * gap); g.stroke(); }
    g.font = `600 ${Math.round(w / 17)}px ${SERIF}`; g.fillStyle = "#5b1d47";
    for (let b = 0; b < 4 && b < t.bars.length; b++) g.fillText(String(t.bars[b]).split(" ")[0], 22 + b * bw, top - 10);
    g.font = `500 ${Math.round(w / 22)}px ${SERIF}`; g.fillStyle = "#5b3b52"; g.fillText(`Key of ${t.key}`, 18, ht - 18);
  }
  function spine(g, w, ht, t, k) {
    const hues = ["#3a1530", "#1e2a44", "#2e1f3d", "#3b2218", "#13302e"], bg = g.createLinearGradient(0, 0, w, 0); bg.addColorStop(0, hues[k % hues.length]); bg.addColorStop(0.5, "#24131f"); bg.addColorStop(1, hues[(k + 2) % hues.length]);
    g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "rgba(244,212,148,.55)"; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, ht - 20);
    g.fillStyle = "#f4d494"; g.textAlign = "center"; g.font = `600 ${Math.round(w / 7)}px ${SERIF}`; g.fillText(t.key, w / 2, ht * 0.32);
    g.fillStyle = "#fbf1dd"; g.font = `italic 500 ${Math.round(w / 11)}px ${SERIF}`;
    const words = t.t.split(" "), lines = []; let ln = ""; for (const wd of words) { const tryL = ln ? ln + " " + wd : wd; if (g.measureText(tryL).width > w - 30 && ln) { lines.push(ln); ln = wd; } else ln = tryL; } if (ln) lines.push(ln);
    lines.slice(0, 4).forEach((l, i) => g.fillText(l, w / 2, ht * 0.5 + i * (w / 9)));
  }
  function rung(g, w, ht, r, ld) {
    const here = r === ld.bpm, done = r < ld.bpm, bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, here ? "#4a1a3c" : done ? "#2a2131" : "#181a26"); bg.addColorStop(1, "#0b0a10"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.fillStyle = here ? "#ff9be0" : done ? "#f4d494" : "#8f8aa3"; g.textAlign = "center"; g.font = `600 ${Math.round(w / 2.6)}px ${SERIF}`; g.fillText(String(r), w / 2, ht * 0.56);
    g.font = `italic 500 ${Math.round(w / 9)}px ${SERIF}`; g.fillStyle = "#fbf1dd"; g.fillText("beats a minute", w / 2, ht * 0.56 + w / 6.5);
  }
  function log(g, w, ht, s) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#2d1830"); bg.addColorStop(1, "#0e0a12"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.fillStyle = "#f4d494"; g.textAlign = "center"; g.font = `600 ${Math.round(w / 2.8)}px ${SERIF}`; g.fillText(String(s.minutes), w / 2, ht * 0.55); g.font = `italic 500 ${Math.round(w / 9)}px ${SERIF}`; g.fillStyle = "#fbf1dd"; g.fillText("minutes", w / 2, ht * 0.55 + w / 6.5);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#2e1630"); bg.addColorStop(1, "#0b0910"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#f4d494"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["seq", "The comping sequencer", "Your pattern on 16 steps, any key", "#p-seq-grid", "M-36 -16h72 M-36 0h72 M-36 16h72 M-24 -24v48 M0 -24v48 M24 -24v48"],
    ["voicings", "Voicings", "Shell, inversions, rootless, voice-led", "#p-voicing-studio", "M-30 20v-40 M-10 20v-28 M10 20v-34 M30 20v-22"],
    ["kbd", "The keyboard", "Two octaves to tap or type on", "#p-kbd", "M-40 -20h80v40h-80z M-24 -20v40 M-8 -20v40 M8 -20v40 M24 -20v40"],
    ["ear", "Ear trainer", "Hear a chord, name it", "#p-ear-play", "M-10 -30c26 0 30 26 12 38c-8 6 -6 20 -18 20"],
    ["follow", "Follow along", "A piece that waits for your keys", "#p-follow", "M-30 30v-50l40 -10v50 M-30 30a8 8 0 1 0 0.1 0 M10 20a8 8 0 1 0 0.1 0"],
    ["log", "Practice log", "Minutes and what you worked on", "#p-log", "M-26 -30h52v60h-52z M-14 -14h28 M-14 0h28 M-14 14h16"],
  ];
  function shelves() {
    const tn = P.tonight().filter(Boolean), all = P.standards(), ld = P.ladder(), ses = P.sessions().sort((a, b) => String(b.at || b.date).localeCompare(String(a.at || a.date))).slice(0, 12);
    return [
      tn.length ? { id: "tonight", title: "Tonight on the stand", note: "Three from the book, new ones every day", shape: "wide", items: tn.map((t) => ({ id: "t" + t.t, title: t.t, sub: `${t.c || ""} · key of ${t.key}`, art: { sig: "ls" + t.t, draw: (g, w, ht) => leadSheet(g, w, ht, t) }, open: () => { put(t, false); scrollTo({ top: 0, behavior: STILL ? "auto" : "smooth" }); } })) } : null,
      { id: "ladder", title: "The tempo ladder", note: `Eight clean reps take you up a rung · you're at ${ld.bpm}`, shape: "square", items: ld.rungs.map((r) => ({ id: "r" + r, title: r === ld.bpm ? `You're here · ${ld.reps} of 8` : r < ld.bpm ? "Climbed" : "Still ahead", sub: `${r} bpm`, art: { sig: "rg" + r + ld.bpm, draw: (g, w, ht) => rung(g, w, ht, r, ld) }, open: () => reveal("#p-rungs") })) },
      ses.length ? { id: "log", title: "Your practice", note: "The last sessions you logged", shape: "square", items: ses.map((s) => ({ id: s.id, title: s.focus || "Practice", sub: s.date, tag: s.date === today() ? "Today" : undefined, art: { sig: "lg" + s.id + s.minutes, draw: (g, w, ht) => log(g, w, ht, s) }, open: () => reveal("#p-sessions") })) } : null,
      all.length ? { id: "book", title: "The whole book", note: `${all.length} standards with their changes`, shape: "book", items: all.map((t, k) => ({ id: "b" + t.t, title: t.t, sub: t.c || "", art: { sig: "sp" + t.t, draw: (g, w, ht) => spine(g, w, ht, t, k) }, open: () => { put(t, false); scrollTo({ top: 0, behavior: STILL ? "auto" : "smooth" }); } })) } : null,
      { id: "tools", title: "The studio", shape: "square", items: TOOLS.map(([id, t, s, sel, d]) => ({ id, title: t, sub: s, art: { sig: "d" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => reveal(sel) })) },
    ];
  }

  /* ---------- the old picture, two octaves playing a standard (stage.js), lives with the tools now ---------- */
  const keysBox = h("section.glass.span-12.p-keys-stage", { id: "p-keys-stage", "aria-label": "The keys" }, h("h2", null, "The keys"), h("p.stat-s", null, "Two octaves playing a standard, bass in one colour and the chord in another. Tap a key to hear it, tap the title for another song."), h("div.p-keys-frame"));
  const grid = document.querySelector("#app section.grid"); if (grid) grid.insertBefore(keysBox, grid.children[1] || null);
  window.PIANO_STAGE_MOUNT = function (o) {
    const frame = keysBox.querySelector(".p-keys-frame"), cv = h("canvas", { role: "img", "aria-label": o.label || "The keys" }); frame.append(cv);
    const g = cv.getContext("2d"), cs = getComputedStyle(document.body), S = { w: 1, h: 1, dpr: 1, t: 0, dt: 0.016, still: STILL, ptr: { x: -1, y: -1 }, canvas: cv, layer: frame, data: null, accent: cs.getPropertyValue("--accent").trim() || "#ff70d4", accent2: cs.getPropertyValue("--accent-2").trim() || "#b9a2ff", tick: 0 };
    let raf = 0, seen = false, last = 0;
    const size = () => { const r = cv.getBoundingClientRect(); S.w = Math.max(1, r.width); S.h = Math.max(1, r.height); S.dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(S.w * S.dpr); cv.height = Math.round(S.h * S.dpr); };
    const frameOnce = () => { if (!S.data) return; g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); g.clearRect(0, 0, S.w, S.h); try { o.draw(g, S, PK.ink); } catch (e) { console.error("[keys]", e); } };
    const loop = (t) => { raf = 0; if (!seen || document.hidden) return; S.dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t; S.t += S.dt; frameOnce(); if (!STILL) raf = requestAnimationFrame(loop); };
    const refresh = () => { try { S.data = o.data ? o.data(S) : null; } catch (_) { S.data = null; } if (STILL || !raf) frameOnce(); };
    cv.addEventListener("click", (e) => { const r = cv.getBoundingClientRect(); if (o.tap) { o.tap(e.clientX - r.left, e.clientY - r.top, S); refresh(); } });
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { rootMargin: "80px" }).observe(cv);
    addEventListener("resize", () => { size(); frameOnce(); }); addEventListener("pk:store", refresh);
    new ResizeObserver(() => { size(); frameOnce(); }).observe(cv);
    size(); if (o.init) o.init(S, PK.ink); refresh(); return { S, refresh };
  };

  paintSlip();
  PL = PK.place({ scene, now, shelves, desk: { title: "The studio", note: "The sequencer, voicings, keyboard, ladder, ear trainer, the whole book and your log" } });
  window.__pianoRoom = { desk, next: (d) => next(d || 1), at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), keys: KEYS, deskQuad: DESK, piano: PIANO, guitar: GUITAR };
})();
