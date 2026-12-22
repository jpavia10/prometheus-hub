/* Orpheus's room (21 Dec 2026): what the harp plays, and how. It plays a tune by itself, plays on without end until you fall asleep, or
   lights the next string and waits for you, filling in the rest as you go. The tunes are in tunes.js, the sound in harp.js, the painted
   strings in stage.js, his own music in app.js as it was. One small record: prometheus.orpheus.harp (what was playing and how). */
(function () {
  "use strict";
  const M = window.ORPHEUS_TUNES, H = window.ORPHEUS_HARP, own = window.ORPHEUS; if (!M || !H || !PK.place) return;
  const S = PK.store("orpheus"), h = PK.h, NAT = Array.from({ length: M.STRINGS }, (_, i) => 36 + 12 * Math.floor(i / 7) + [0, 2, 4, 5, 7, 9, 11][i % 7]);
  const get = () => ({ pace: 1, then: "stop", stop: "", ...(S.get("harp") || {}) }), put = (o) => S.set("harp", { ...get(), ...o });
  const mins = (s) => (s < 55 ? "under a minute" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`), day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), month = new Date().getMonth();
  const R = { onpluck: () => {}, want: () => {}, mode: null, id: null, paused: false, sounding: false };
  let tuning = NAT.slice(), beat = 0, t0 = 0, b0 = 0, k = 0, timer = 0, shown = [], bar = 0, seed = 1, PL = null, until = 0, fading = false, step = 0, leads = [], pending = [];

  /* the strings are tuned to the tune that is up, so whatever a finger touches belongs to it */
  function tuneTo(x) { tuning = NAT.slice(); if (!x) return; const n = {}; for (const q of x.notes) { const l = q.i % 7, d = q.midi - NAT[q.i]; (n[l] = n[l] || {})[d] = (n[l][d] || 0) + 1; } for (const l in n) { const d = +Object.entries(n[l]).sort((a, b) => b[1] - a[1])[0][0]; for (let i = +l; i < M.STRINGS; i += 7) tuning[i] = NAT[i] + d; } }
  const cur = () => (R.mode === "endless" ? M.ENDLESS.find((e) => e.id === R.id) : R.id ? M.tune(R.id, R.mode === "self" ? 1 : 0) : null), rate = () => (cur() && cur().bpm ? cur().bpm * get().pace / 60 : (R.id === "snowfall" ? 0.8 : 0.95) * get().pace);
  const posNow = () => (R.paused || !R.mode || R.mode === "self" ? beat : b0 + Math.max(0, H.ctx.currentTime - t0) * rate());

  /* ---------- playing by itself ---------- */
  function loop() {
    timer = 0; if (!R.mode || R.paused || R.mode === "self") return; const c = H.ctx, now = c.currentTime, ahead = document.hidden ? 2.6 : 0.3, x = cur(), rt = rate();
    if (R.mode === "endless") { while (t0 + bar * 8 / rt < now + ahead + 0.5) { for (const n of M.endless(R.id, seed, bar)) strike(n, t0 + (bar * 8 + n.t) / rt); bar++; } }
    else {
      while (k < x.notes.length) { const n = x.notes[k], at = t0 + (n.t - b0) / rt; if (at > now + ahead) break; const on = n.lead ? 1 : 0.8; strike({ ...n, v: Math.min(1, n.v * on * (n.t % x.beats === (x.pickup || 0) % x.beats ? 1 : 0.88)) }, at + ((k * 37) % 11 - 5) * 0.0011); k++; }
      if (posNow() > x.end + 1.2) { over(); return; }
      if (now - (loop.saved || 0) > 6) { loop.saved = now; beat = posNow(); put({ id: R.id, mode: "listen", beat: Math.max(0, Math.round(beat * 4) / 4) }); }
    }
    if (until && !fading && Date.now() > until - 9000) { fading = true; H.level(0.0001, 9); } if (until && Date.now() > until) { stop(); return; }
    bead(); timer = setTimeout(loop, document.hidden ? 900 : 60);
  }
  function strike(n, at) { H.pluck(n.i, n.midi, n.v, at); shown.push([at, n.i, n.v]); }
  (function eyes() { if (H.ctx && shown.length) { const t = H.ctx.currentTime; let j = 0; while (j < shown.length) { if (shown[j][0] <= t) { const [, i, v] = shown.splice(j, 1)[0]; R.onpluck(i, v); } else j++; } } R.sounding = !!shown.length || (!!R.mode && !R.paused); requestAnimationFrame(eyes); })();
  function bead() { const x = cur(), b = document.querySelector(".place-now .place-bar > span"); if (x && x.end && b) b.style.width = Math.max(0, Math.min(100, posNow() / x.end * 100)).toFixed(1) + "%"; }
  function over() {
    const then = get().then, id = R.id; if (then === "again") return play(id, 0); if (then === "next") { const l = LISTEN(), n = l[(l.findIndex((t) => t.id === id) + 1) % l.length]; return play(n.id, 0); }
    beat = 0; put({ beat: 0 }); R.mode = null; R.paused = false; paint();
  }
  async function begin() { if (own && own.audio && !own.audio.paused) own.audio.pause(); const ok = await H.wake(); if (!ok) PK.toast("Touch the harp once more to let it sound."); H.level(0.9, 0.05); fading = false; return ok; }
  async function play(id, from) {
    if (!(await begin())) return; clearTimeout(timer); shown = []; if (R.mode) H.hush(0.25); const x = M.tune(id); R.mode = "listen"; R.id = id; R.paused = false; R.want([]); tuneTo(x); H.warm(x.notes.map((n) => n.midi));
    beat = b0 = from || 0; t0 = H.ctx.currentTime + (from ? 0.15 : 0.35); k = x.notes.findIndex((n) => n.t >= b0 - 1e-6); if (k < 0) k = 0; put({ id, mode: "listen", beat: b0 }); media(x.title, x.by); paint(); loop();
  }
  async function endless(id) {
    if (!(await begin())) return; clearTimeout(timer); shown = []; if (R.mode) H.hush(0.6); R.mode = "endless"; R.id = id; R.paused = false; R.want([]); tuneTo(null); seed = day; bar = 0; t0 = H.ctx.currentTime + 0.3; put({ id, mode: "endless", beat: 0 });
    if (!get().stop) { put({ stop: "30" }); } setStop(get().stop); media(M.ENDLESS.find((e) => e.id === id).title, "The harp"); paint(); loop();
  }
  function pause() { if (!R.mode) return; if (R.paused) { resume(); return; } if (R.mode === "listen") beat = posNow(); R.paused = true; clearTimeout(timer); shown = []; H.hush(0.5); put({ beat: Math.round(beat * 4) / 4 }); paint(); }
  async function resume() { if (R.mode === "endless") return endless(R.id); await play(R.id, beat); }
  function stop() { clearTimeout(timer); if (R.mode === "listen" && !R.paused) put({ beat: Math.round(posNow() * 4) / 4 }); R.mode = null; R.paused = false; shown = []; pending = []; until = 0; H.hush(0.8); setTimeout(() => { if (!R.mode) H.level(0.9, 0.1); }, 1200); R.want([]); paint(); }
  function setStop(v) { until = Number(v) ? Date.now() + Number(v) * 6e4 : 0; if (fading) { fading = false; H.level(0.9, 0.4); } }

  /* ---------- playing it yourself: the next string is lit; touch it and the harp fills in up to the one after ---------- */
  async function yourself(id) {
    await begin(); clearTimeout(timer); if (R.mode) H.hush(0.3); const x = M.tune(id, 1); R.mode = "self"; R.id = id; R.paused = false; shown = []; tuneTo(x); H.warm(x.notes.map((n) => n.midi)); leads = []; for (const n of x.notes) if (n.lead) { const l = leads[leads.length - 1]; if (l && l.t === n.t) l.n.push(n); else leads.push({ t: n.t, n: [n] }); } step = 0; put({ id, mode: "self", beat: 0 }); R.want(leads[0].n.map((n) => n.i)); paint(); scrollTo({ top: 0, behavior: PK.reduced() ? "auto" : "smooth" });
  }
  function mine(v) {
    const x = cur(), l = leads[step], nx = leads[step + 1], rt = rate(), now = H.ctx ? H.ctx.currentTime : 0; for (const n of l.n) { H.pluck(n.i, n.midi, Math.max(0.7, v)); R.onpluck(n.i, 0.9); }
    for (const n of x.notes) if (!n.lead && n.t >= l.t - 1e-6 && n.t < (nx ? nx.t : x.end) - 1e-6) strike({ ...n, v: n.v * 0.8 }, now + (n.t - l.t) / rt);
    step++; if (nx) { R.want(nx.n.map((n) => n.i)); if (step % 4 === 0) paint(); } else { R.want([]); R.mode = null; paint(); PK.toast(`That was ${x.title}. You played every note of the tune.`); }
  }
  /* a finger on a string. Before the first lift of the finger a phone keeps the sound off, so what was played until then is played back. */
  R.touch = (i, v, at) => {
    if (i < 0 || i >= M.STRINGS) return; const live = H.ctx && H.ctx.state === "running"; if (!live) { pending.push([performance.now(), i, v]); if (pending.length > 60) pending.shift(); H.start(); H.wake(); }
    if (R.mode === "self" && leads[step] && leads[step].n.some((n) => n.i === i)) { mine(v); return; } if (live) H.pluck(i, tuning[i], v); R.onpluck(i, v, at);
  };
  R.woke = async () => { const l = pending; pending = []; if (!(await H.wake()) || !l.length) return; const a = l[0][0], now = H.ctx.currentTime + 0.03; for (const [t, i, v] of l) H.pluck(i, tuning[i], v, now + Math.min(3, (t - a) / 1000)); };
  R.toggle = () => pause();
  if (own && own.audio) own.audio.addEventListener("play", () => { if (R.mode) stop(); });
  function media(title, artist) { if ("mediaSession" in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title, artist: artist || "The harp", album: "The music room" }); navigator.mediaSession.playbackState = "playing"; } catch (_) { /* no lock-screen card */ } } }

  /* ---------- the card, its small controls and the shelves ---------- */
  const row = h("div.or-row", { role: "group", "aria-label": "How it plays", hidden: true },
    h("label", null, "Pace", h("select", { "data-h": "pace" }, ...[["0.7", "Slower"], ["0.85", "Easy"], ["1", "As written"], ["1.15", "Brisk"]].map(([v, t]) => h("option", { value: v }, t)))),
    h("label", null, "Then", h("select", { "data-h": "then" }, ...[["stop", "Stop"], ["next", "Another tune"], ["again", "Again"]].map(([v, t]) => h("option", { value: v }, t)))),
    h("label", null, "Fade out", h("select", { "data-h": "stop" }, ...[["", "Never"], ["10", "In 10 min"], ["20", "In 20 min"], ["30", "In 30 min"], ["60", "In an hour"]].map(([v, t]) => h("option", { value: v }, t)))));
  row.addEventListener("change", (e) => { const f = e.target.dataset.h, v = e.target.value; if (f === "pace") { if (R.mode === "listen" && !R.paused) { beat = posNow(); put({ pace: +v }); b0 = beat; t0 = H.ctx.currentTime; k = Math.max(0, cur().notes.findIndex((n) => n.t >= b0)); } else if (R.mode === "endless" && !R.paused) { put({ pace: +v }); endless(R.id); } else put({ pace: +v }); } if (f === "then") put({ then: v }); if (f === "stop") { put({ stop: v }); setStop(v); } });
  function paint() { const g = get(); row.hidden = !R.mode; row.querySelector('[data-h="pace"]').value = String(g.pace); row.querySelector('[data-h="then"]').value = g.then; row.querySelector('[data-h="then"]').parentNode.hidden = R.mode !== "listen"; row.querySelector('[data-h="stop"]').parentNode.hidden = R.mode === "self"; row.querySelector('[data-h="stop"]').value = until ? g.stop : ""; if (PL) PL.refresh(); }
  const of = (kd) => M.TUNES.filter((t) => t.kind === kd), festive = month === 11, LISTEN = () => [...(festive ? of("season") : []), ...of("listen"), ...of("sleep"), ...of("play")];
  const pick = () => { const l = LISTEN(); return l[Math.max(0, day) % (festive ? 3 : 4)]; };
  /* a tune's cover is the tune: its own melody as beads on the strings */
  const HUES = ["#3a1420", "#1c2b3f", "#3b2a14", "#17342f", "#2e1f42", "#40201a"];
  function cover(id, notes, end, n) {
    return { sig: id, draw(g, w, ht, I) { const bg = HUES[n % HUES.length], b = g.createLinearGradient(0, 0, w, ht); b.addColorStop(0, I.rgba(I.mix(bg, "#ffffff", 0.1))); b.addColorStop(1, I.rgba(I.mix(bg, "#000000", 0.45))); g.fillStyle = b; g.fillRect(0, 0, w, ht);
      const l = notes.filter((q) => q.lead !== false).slice(0, 46), lo = Math.min(...l.map((q) => q.i)), hi = Math.max(...l.map((q) => q.i)), t1 = l[l.length - 1].t || 1, X = (q) => 30 + (w - 60) * q.t / t1, Y = (q) => ht - 52 - (ht - 104) * (q.i - lo) / Math.max(4, hi - lo);
      g.lineWidth = 1; for (let i = lo; i <= Math.max(hi, lo + 4); i++) { g.strokeStyle = "rgba(244,212,148,.16)"; g.beginPath(); const y = ht - 52 - (ht - 104) * (i - lo) / Math.max(4, hi - lo); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = "rgba(244,212,148,.5)"; g.lineWidth = 1.6; g.beginPath(); l.forEach((q, j) => (j ? g.lineTo(X(q), Y(q)) : g.moveTo(X(q), Y(q)))); g.stroke(); for (const q of l) { I.halo(g, X(q), Y(q), 13, "#f4d494", 0.35); I.dot(g, X(q), Y(q), 2.4 + Math.min(3, (q.d || 1)) * 0.9, "#ffeec4", 1); } } };
  }
  const item = (t, n, go) => { const x = M.tune(t.id), once = M.tune(t.id, 1); return { id: t.id, title: t.title, sub: `${t.by.replace(/^after /, "After ")} · ${mins(x.seconds)}`, art: cover(t.id, once.notes, once.end, n), on: R.mode === "listen" && R.id === t.id ? true : undefined, open: go || (() => (R.mode === "listen" && R.id === t.id ? pause() : play(t.id, 0))) }; };
  R.place = function (scene) {
    PL = PK.place({
      scene,
      now() {
        const g = get(), x = cur();
        if (R.mode === "self") return { kicker: "Touch the string that is lit", title: x.title, sub: `The harp fills in the rest. ${step ? leads.length - step + " notes to go." : "Take your time."}`, action: "Let the harp play it", go: () => play(R.id, 0), also: { label: "Stop", go: stop } };
        if (R.mode === "endless") return { kicker: R.paused ? "Resting" : "Playing until you sleep", title: x.title, sub: x.why, action: R.paused ? "Go on" : "Pause", go: pause, also: { label: "Stop", go: stop } };
        if (R.mode === "listen") return { kicker: R.paused ? "Paused" : "Playing now", title: x.title, sub: `${x.by} · ${mins(x.seconds)}`, progress: Math.max(0.004, posNow() / x.end), action: R.paused ? "Go on" : "Pause", go: pause, also: { label: "Play it myself", go: () => yourself(R.id) } };
        const left = g.mode === "listen" && g.beat > 2 && M.tune(g.id) && g.beat < M.tune(g.id).end - 2 ? M.tune(g.id) : null, t = left || M.tune(pick().id);
        return { kicker: left ? "Where the music stopped" : "The harp can play for you", title: t.title, sub: `${t.by} · ${mins(t.seconds)}. ${left ? "" : t.why + "."}`.trim(), progress: left ? g.beat / t.end : 0, action: left ? "Play on" : "Play it", go: () => play(t.id, left ? g.beat : 0), also: { label: "Play it myself", go: () => yourself(t.id) } };
      },
      shelves() {
        let n = 0; const season = { id: "season", title: "For these last days of December", items: of("season").map((t) => item(t, n++)) };
        const mineList = own && own.order ? own.order().map((id) => own.tracks().find((t) => t.id === id)).filter(Boolean).slice(0, 24) : [];
        return [festive ? season : null,
          { id: "listen", title: "Sit back and listen", items: [...of("listen"), ...of("sleep")].map((t) => item(t, n++)) },
          { id: "play", title: "Play it yourself", note: "The next string lights up", items: [...of("play"), ...(festive ? of("season") : of("season").slice(0, 1))].map((t) => ({ ...item(t, n++, () => yourself(t.id)), id: t.id + "-self", on: undefined, sub: t.easy ? "Easy. Good for small hands" : t.why })) },
          { id: "sleep", title: "To fall asleep to", note: "Fades out by itself", items: M.ENDLESS.map((e, j) => ({ id: e.id, title: e.title, sub: e.why, on: R.mode === "endless" && R.id === e.id ? true : undefined, art: cover(e.id, [0, 1, 2, 3].flatMap((b) => M.endless(e.id, 3, b).map((q) => ({ ...q, t: q.t + b * 8 }))), 32, j + 4), open: () => (R.mode === "endless" && R.id === e.id ? pause() : endless(e.id)) })) },
          festive ? null : { ...season, title: "For December" },
          mineList.length ? { id: "own", title: "Your own music", items: mineList.map((t, j) => ({ id: t.id, title: t.title, sub: t.artist || "", art: { sig: t.id, draw(g, w, ht, I) { const c = HUES[(j + 2) % HUES.length]; g.fillStyle = c; g.fillRect(0, 0, w, ht); const r = I.rand(t.title.length * 97 + j); for (let q = 0; q < 26; q++) { const a = 14 + r() * 74; g.fillStyle = "rgba(244,212,148,.72)"; g.fillRect(22 + q * (w - 44) / 26, ht / 2 - a / 2, 5, a); } } }, open: () => { stop(); own.select(t.id, { resume: true, play: true }); document.querySelector(".place-desk").scrollIntoView({ behavior: PK.reduced() ? "auto" : "smooth" }); } })) } : null];
      },
      desk: { title: "Your own music", note: "Open songs from this phone; they stay on it" }
    });
    document.querySelector("[data-place-now]").after(row); paint(); if (location.hash === "#play" && own && !own.order().length) requestAnimationFrame(() => { scrollTo(0, 0); const b = document.querySelector(".place-go"); if (b) b.focus({ preventScroll: true }); });   /* the city's painted harp opens this one */
    return PL;
  };
  window.ORPHEUS_ROOM = R; Object.assign(R, { play, yourself, endless, stop, pause }); Object.defineProperties(R, { beat: { get: posNow }, step: { get: () => step }, leads: { get: () => leads } });
})();
