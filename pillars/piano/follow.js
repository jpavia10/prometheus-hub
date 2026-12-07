/* Piano: the follow-along player (Claude, 2026-12-07; Muse's supplemental page, 6 Dec: "each hand independently switchable").
   A falling-note view of a two-hand piece. Each hand can be switched off: it goes quiet and grey, and Joseph plays it himself.
   Tempo 50-100 %, a bar-to-bar loop, a count-in, and Follow mode: with the P-145BT on USB or Bluetooth MIDI, the music waits
   at each note of a hand that is off until the right keys are pressed.
   Pieces: one public-domain piece ships here (Beethoven's Ode to Joy, a beginner arrangement written for this page). Any other
   piece comes from a MIDI file Joseph loads on his own device; it is kept in this browser only and never uploaded or committed
   (a copyrighted song such as "City of Stars" must not be published in this public repository). */
(function () {
  "use strict";
  const KEY_PIECES = "piano.follow.pieces.v1", KEY_RUNS = "piano.follow.runs.v1", KEY_PREFS = "piano.follow.prefs.v1";
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const nm = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);
  const midiOf = (s) => { const x = /^([A-G])(#|b)?(-?\d)$/.exec(s); if (!x) return null; const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[x[1]]; return (+x[3] + 1) * 12 + base + (x[2] === "#" ? 1 : x[2] === "b" ? -1 : 0); };

  /* A line of "pitch:beats" tokens, one hand; "r" is a rest. */
  function line(hand, str, at) {
    const out = []; let t = at || 0;
    for (const tok of str.trim().split(/\s+/)) {
      const [p, d] = tok.split(":"), dur = +d || 1;
      if (p !== "r") for (const one of p.split("+")) { const m = midiOf(one); if (m != null) out.push({ h: hand, m, t, d: dur }); }
      t += dur;
    }
    return out;
  }
  /* Ode to Joy (Beethoven, Symphony No. 9, 1824; public domain), 16 bars in C for a beginner: melody in the right hand,
     one bass note a bar in the left. Arranged here for this page. */
  const ODE = {
    id: "ode", title: "Ode to Joy (Beethoven)", bpm: 84, beats: 4, builtin: true,
    notes: [].concat(
      line("R", "E4 E4 F4 G4  G4 F4 E4 D4  C4 C4 D4 E4  E4:1.5 D4:0.5 D4:2  E4 E4 F4 G4  G4 F4 E4 D4  C4 C4 D4 E4  D4:1.5 C4:0.5 C4:2"),
      line("R", "D4 D4 E4 C4  D4 E4:0.5 F4:0.5 E4 C4  D4 E4:0.5 F4:0.5 E4 D4  C4 D4 G3:2  E4 E4 F4 G4  G4 F4 E4 D4  C4 C4 D4 E4  D4:1.5 C4:0.5 C4:2", 32),
      line("L", "C3:4 G2:4 C3:4 G2:4 C3:4 G2:4 C3:4 G2:2 C3:2  G2:4 C3:4 G2:4 C3:2 G2:2  C3:4 G2:4 C3:4 G2:2 C3:2"))
  };

  /* ---- a small Standard MIDI File reader (format 0 and 1): note on/off and the first tempo ---- */
  function readMidi(buf, title) {
    const v = new DataView(buf); let p = 0;
    const str = (n) => { let s = ""; for (let i = 0; i < n; i++) s += String.fromCharCode(v.getUint8(p + i)); p += n; return s; };
    const u32 = () => { const x = v.getUint32(p); p += 4; return x; }, u16 = () => { const x = v.getUint16(p); p += 2; return x; };
    const vlq = () => { let x = 0, b; do { b = v.getUint8(p++); x = (x << 7) | (b & 0x7f); } while (b & 0x80); return x; };
    if (str(4) !== "MThd") throw new Error("not a MIDI file");
    const hlen = u32(); u16(); const ntr = u16(), div = u16(); p += hlen - 6;
    if (div & 0x8000) throw new Error("SMPTE timing is not supported");
    let tempo = 500000; const tracks = [];
    for (let k = 0; k < ntr && p < v.byteLength; k++) {
      if (str(4) !== "MTrk") throw new Error("bad track");
      const len = u32(), end = p + len; let tick = 0, run = 0; const on = new Map(), notes = [];
      while (p < end) {
        tick += vlq(); let st = v.getUint8(p);
        if (st & 0x80) { p++; if (st < 0xf0) run = st; } else st = run;
        const ty = st & 0xf0;
        if (st === 0xff) { const meta = v.getUint8(p++), len = vlq(); if (meta === 0x51 && len === 3 && tracks.length + notes.length === 0) tempo = (v.getUint8(p) << 16) | (v.getUint8(p + 1) << 8) | v.getUint8(p + 2); p += len; continue; }
        if (st === 0xf0 || st === 0xf7) { p += vlq(); continue; }
        const a = v.getUint8(p++), b = (ty === 0xc0 || ty === 0xd0) ? 0 : v.getUint8(p++);
        if (ty === 0x90 && b > 0) on.set(a, tick);
        else if (ty === 0x80 || (ty === 0x90 && b === 0)) { if (on.has(a)) { const s = on.get(a); notes.push({ m: a, t: s / div, d: Math.max(0.125, (tick - s) / div) }); on.delete(a); } }
      }
      p = end; if (notes.length) tracks.push(notes);
    }
    if (!tracks.length) throw new Error("no notes in this file");
    let notes;
    if (tracks.length >= 2) notes = tracks[0].map((n) => ({ ...n, h: "R" })).concat(tracks[1].map((n) => ({ ...n, h: "L" })));   // first track right hand, second left
    else notes = tracks[0].map((n) => ({ ...n, h: n.m >= 60 ? "R" : "L" }));                                                   // one track: split at middle C
    const t0 = Math.min(...notes.map((n) => n.t)); notes.forEach((n) => { n.t = +(n.t - t0).toFixed(4); n.d = +n.d.toFixed(4); });
    return { id: "f" + Date.now().toString(36), title: title.replace(/\.midi?$/i, ""), bpm: Math.round(60000000 / tempo), beats: 4, notes };
  }

  function start() {
    const host = document.querySelector("#app section.grid") || document.querySelector("#app");
    if (!host || document.getElementById("p-follow")) return;
    const sec = document.createElement("section");
    sec.className = "glass pf"; sec.id = "p-follow";
    sec.innerHTML = `<h2>Follow along</h2>
      <p class="stat-s">Switch a hand off and play it yourself against the other. Slow it down, loop the bars that catch you, and with the P-145BT connected, Follow waits for your keys.</p>
      <div class="pf-row">
        <label class="pf-pick">Piece <select id="pf-piece"></select></label>
        <button type="button" class="btn quiet small" id="pf-load">Load a MIDI file</button>
        <input type="file" id="pf-file" accept=".mid,.midi,audio/midi" hidden>
        <button type="button" class="btn quiet small" id="pf-del" hidden>Remove this piece</button>
      </div>
      <div class="pf-row" role="group" aria-label="Hands">
        <button type="button" class="pf-hand on" id="pf-rh" aria-pressed="true"><i class="pf-dot r"></i>Right hand</button>
        <button type="button" class="pf-hand on" id="pf-lh" aria-pressed="true"><i class="pf-dot l"></i>Left hand</button>
        <button type="button" class="pf-hand" id="pf-click" aria-pressed="false">Click</button>
        <button type="button" class="pf-hand" id="pf-follow" aria-pressed="false">Follow (MIDI)</button>
      </div>
      <div class="pf-row">
        <label class="pf-tempo">Tempo <input type="range" id="pf-tempo" min="50" max="100" step="5" value="70"> <b id="pf-tempo-v">70 %</b></label>
        <label>Bars <input type="number" id="pf-from" min="1" value="1" inputmode="numeric"> to <input type="number" id="pf-to" min="1" value="1" inputmode="numeric"></label>
        <label class="pf-loopl"><input type="checkbox" id="pf-loop"> Loop</label>
      </div>
      <canvas id="pf-roll" height="320" aria-label="Falling notes: right hand in blue, left hand in gold; a hand that is off is grey"></canvas>
      <div class="pf-row">
        <button type="button" class="btn small" id="pf-play">Play</button>
        <button type="button" class="btn quiet small" id="pf-stop">Back to the start</button>
        <span class="pill" id="pf-status">Ready</span>
      </div>
      <p class="stat-s" id="pf-runs"></p>
      <p class="stat-s pf-note">Your own pieces come from MIDI files you load here; they stay in this browser and are never uploaded. A song still under copyright (City of Stars is) must come from an arrangement you own or made yourself.</p>`;
    host.appendChild(sec);
    const $ = (s) => sec.querySelector(s);
    const cv = $("#pf-roll"), g = cv.getContext("2d");

    let pieces = [ODE].concat(load(KEY_PIECES, []));
    const prefs = Object.assign({ piece: "ode", rh: true, lh: true, click: false, follow: false, tempo: 70 }, load(KEY_PREFS, {}));
    let P = pieces.find((x) => x.id === prefs.piece) || ODE;
    let ctx = null, playing = false, t0 = 0, b0 = 0, pos = 0, sched = 0, timer = 0, raf = 0, counting = false, waiting = null, passed = -1, held = new Set(), midiOk = false;
    const lastBeat = () => Math.max(...P.notes.map((n) => n.t + n.d));
    const bars = () => Math.max(1, Math.ceil(lastBeat() / P.beats));
    const bpm = () => P.bpm * prefs.tempo / 100;
    const on = (h) => (h === "R" ? prefs.rh : prefs.lh);

    function fillPieces() {
      $("#pf-piece").innerHTML = pieces.map((x) => `<option value="${x.id}">${x.title.replace(/[&<>"]/g, "")}</option>`).join("");
      $("#pf-piece").value = P.id; $("#pf-del").hidden = !!P.builtin;
      $("#pf-from").max = $("#pf-to").max = bars(); $("#pf-from").value = 1; $("#pf-to").value = bars();
    }
    function paintToggles() {
      for (const [id, k] of [["#pf-rh", "rh"], ["#pf-lh", "lh"], ["#pf-click", "click"], ["#pf-follow", "follow"]]) { $(id).classList.toggle("on", !!prefs[k]); $(id).setAttribute("aria-pressed", String(!!prefs[k])); }
      $("#pf-tempo").value = prefs.tempo; $("#pf-tempo-v").textContent = prefs.tempo + " %";
    }
    const keep = () => save(KEY_PREFS, prefs);

    /* audio: the same soft triangle voice as the rest of the studio */
    const audio = () => { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; if (!ctx) ctx = new A(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; };
    function voice(m, at, dur, vol) {
      const c = audio(); if (!c) return;
      const f = 440 * Math.pow(2, (m - 69) / 12), o = c.createOscillator(), o2 = c.createOscillator(), gn = c.createGain(), lp = c.createBiquadFilter();
      o.type = "triangle"; o2.type = "sine"; o.frequency.value = f; o2.frequency.value = f * 2.001; lp.type = "lowpass"; lp.frequency.value = 2600;
      gn.gain.setValueAtTime(0, at); gn.gain.linearRampToValueAtTime(vol, at + 0.012); gn.gain.exponentialRampToValueAtTime(0.0008, at + Math.max(0.15, dur));
      o.connect(lp); o2.connect(lp); lp.connect(gn); gn.connect(c.destination); o.start(at); o2.start(at); o.stop(at + dur + 0.1); o2.stop(at + dur + 0.1);
    }
    function click(at, accent) {
      const c = audio(); if (!c) return; const o = c.createOscillator(), gn = c.createGain();
      o.type = "sine"; o.frequency.value = accent ? 1760 : 1320; gn.gain.setValueAtTime(accent ? 0.16 : 0.1, at); gn.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      o.connect(gn); gn.connect(c.destination); o.start(at); o.stop(at + 0.06);
    }
    const range = () => { const a = Math.max(1, Math.min(+$("#pf-from").value || 1, bars())), b = Math.max(a, Math.min(+$("#pf-to").value || bars(), bars())); return [(a - 1) * P.beats, b * P.beats]; };
    const beatAt = (time) => b0 + (time - t0) * bpm() / 60;
    const timeAt = (beat) => t0 + (beat - b0) * 60 / bpm();

    /* scheduler: 120 ms ahead; Follow mode holds the clock at each note of a hand that is off */
    function tick() {
      const c = audio(); if (!c || !playing) return;
      const [A, B] = range(); const horizon = c.currentTime + 0.12;
      if (waiting) return;
      while (sched < B && timeAt(sched) < horizon) {
        const s = sched, e = Math.min(B, s + 0.25);
        if (prefs.follow && midiOk && !counting) {
          const need = P.notes.filter((n) => !on(n.h) && n.t >= s && n.t < e && n.t > passed);
          if (need.length) { const at = need[0].t; queue(s, at); sched = at; holdAt(at, need.filter((n) => n.t === at)); return; }
        }
        queue(s, e); sched = e;
      }
      if (sched >= B && timeAt(B) <= c.currentTime + 0.02) {
        logRun();
        if ($("#pf-loop").checked) { b0 = A; t0 = c.currentTime + 0.05; sched = A; passed = -1; } else stop(false);
      }
    }
    function queue(s, e) {
      for (const n of P.notes) if (n.t >= s && n.t < e && on(n.h)) voice(n.m, timeAt(n.t), n.d * 60 / bpm() * 0.95, n.h === "R" ? 0.16 : 0.12);
      if (prefs.click) for (let b = Math.ceil(s); b < e; b++) click(timeAt(b), b % P.beats === 0);
    }
    function holdAt(beat, notes) { waiting = { beat, want: new Set(notes.map((n) => n.m)) }; status("Waiting for " + [...waiting.want].map(nm).join(" + ")); }
    function release() { const c = audio(); if (!c || !waiting) return; passed = waiting.beat; b0 = waiting.beat; t0 = c.currentTime + 0.03; waiting = null; status("Playing"); }

    function play() {
      const c = audio(); if (!c) { status("No audio in this browser"); return; }
      if (playing) { pause(); return; }
      const [A] = range(); const from = pos > A && pos < range()[1] ? pos : A;
      counting = true; const lead = P.beats * 60 / bpm();
      for (let i = 0; i < P.beats; i++) click(c.currentTime + 0.05 + i * 60 / bpm(), i === 0);
      t0 = c.currentTime + 0.05 + lead; b0 = from; sched = from; playing = true; waiting = null; passed = from - 0.001;
      setTimeout(() => { counting = false; }, lead * 1000);
      $("#pf-play").textContent = "Pause"; status(prefs.follow && midiOk ? "Count-in, then Follow" : "Count-in");
      clearInterval(timer); timer = setInterval(tick, 25); tick();
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    }
    function pause() { playing = false; clearInterval(timer); waiting = null; $("#pf-play").textContent = "Play"; status("Paused at bar " + (Math.floor(pos / P.beats) + 1)); }
    function stop(reset) { playing = false; clearInterval(timer); waiting = null; if (reset !== false) pos = range()[0]; $("#pf-play").textContent = "Play"; status(reset === false ? "Done" : "Ready"); draw(); }
    const status = (s) => { $("#pf-status").textContent = s; };

    function frame() {
      if (ctx && playing) pos = waiting ? waiting.beat : Math.max(b0, beatAt(ctx.currentTime)) - (ctx.currentTime < t0 ? (t0 - ctx.currentTime) * bpm() / 60 : 0);
      if (playing && !waiting && !counting) status("Playing · bar " + (Math.floor(Math.max(0, pos) / P.beats) + 1));
      draw();
      if (playing) raf = requestAnimationFrame(frame);
    }

    /* the falling-note view: the keyboard line at the bottom, four bars above it */
    function draw() {
      const W = cv.clientWidth || 360, H = 320, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const lo = Math.min(...P.notes.map((n) => n.m)) - 2, hi = Math.max(...P.notes.map((n) => n.m)) + 2, keyW = W / (hi - lo + 1);
      const kb = H - 34, span = P.beats * 4, pxb = kb / span, X = (m) => (m - lo) * keyW;
      g.fillStyle = "rgba(255,255,255,0.03)"; for (let m = lo; m <= hi; m++) if ([1, 3, 6, 8, 10].includes(m % 12)) g.fillRect(X(m), 0, keyW, kb);
      for (let b = Math.ceil(pos / P.beats) * P.beats; b < pos + span; b += P.beats) { const y = kb - (b - pos) * pxb; g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(0, y, W, 1); g.fillStyle = "rgba(255,255,255,0.45)"; g.font = "11px system-ui"; g.fillText(String(b / P.beats + 1), 4, y - 3); }
      for (const n of P.notes) {
        if (n.t + n.d < pos - 0.05 || n.t > pos + span) continue;
        const y1 = kb - (n.t - pos) * pxb, y0 = kb - (n.t + n.d - pos) * pxb, live = on(n.h), now = n.t <= pos && pos < n.t + n.d;
        g.fillStyle = !live ? (now ? "rgba(255,255,255,0.75)" : "rgba(200,206,220,0.32)") : n.h === "R" ? (now ? "#9fe6ff" : "#5fd4ff") : (now ? "#ffe39a" : "#ffd166");
        const x = X(n.m) + 1, w = Math.max(3, keyW - 2), top = Math.max(0, y0), hgt = Math.max(3, Math.min(kb, y1) - top - 1);
        g.beginPath(); if (g.roundRect) g.roundRect(x, top, w, hgt, 3); else g.rect(x, top, w, hgt); g.fill();
        if (!live) { g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 1; g.stroke(); }
      }
      g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(0, kb, W, 2);
      for (let m = lo; m <= hi; m++) {
        const black = [1, 3, 6, 8, 10].includes(m % 12), want = waiting && waiting.want.has(m), down = held.has(m);
        g.fillStyle = want ? "#ff6b6b" : down ? "#7dffb2" : black ? "#1a2033" : "#d9deea";
        g.fillRect(X(m) + 0.5, kb + 4, keyW - 1, black ? 18 : 28);
        if (m % 12 === 0) { g.fillStyle = "#05070e"; g.font = "9px system-ui"; g.fillText(nm(m), X(m) + 2, kb + 28); }
      }
    }

    /* runs: a finished pass is a run; the best tempo per hand setting shows under the player */
    function logRun() {
      const runs = load(KEY_RUNS, []); const hands = prefs.rh && prefs.lh ? "both hands playing" : prefs.rh ? "you play the left hand" : prefs.lh ? "you play the right hand" : "you play both hands";
      runs.unshift({ at: new Date().toISOString(), piece: P.id, title: P.title, tempo: prefs.tempo, hands, follow: !!(prefs.follow && midiOk) }); save(KEY_RUNS, runs.slice(0, 200)); showRuns();
      try { if (typeof PB !== "undefined" && PB.events && PB.events.publish) PB.events.publish({ type: "piano.follow", pillar: "piano", ref: P.id, title: `${P.title} · ${prefs.tempo} % · ${hands}` }); } catch (_) {}
    }
    function showRuns() {
      const mine = load(KEY_RUNS, []).filter((r) => r.piece === P.id);
      if (!mine.length) { $("#pf-runs").textContent = "No runs of this piece yet. A run counts when you reach the last bar of your range."; return; }
      const best = {}; for (const r of mine) best[r.hands] = Math.max(best[r.hands] || 0, r.tempo);
      $("#pf-runs").textContent = `${mine.length} run${mine.length === 1 ? "" : "s"} · best tempo: ` + Object.entries(best).map(([k, v]) => `${v} % (${k})`).join(" · ");
    }

    /* MIDI: needed for Follow; the keys light green as they go down */
    async function connect() {
      if (!navigator.requestMIDIAccess) { status("This browser has no Web MIDI; Follow needs Chrome on Android or a desktop"); return false; }
      try {
        const acc = await navigator.requestMIDIAccess(); let n = 0;
        const hook = (inp) => { n++; inp.onmidimessage = (e) => { const [st, m, vel] = e.data || []; const ty = st & 0xf0;
          if (ty === 0x90 && vel > 0) { held.add(m); if (waiting) { waiting.want.delete(m); if (!waiting.want.size) release(); } }
          else if (ty === 0x80 || (ty === 0x90 && !vel)) held.delete(m);
          if (!playing) draw(); }; };
        acc.inputs.forEach(hook); acc.onstatechange = (e) => { if (e.port.type === "input" && e.port.state === "connected") hook(e.port); };
        midiOk = n > 0; status(midiOk ? "Keyboard connected" : "No keyboard found: plug in the P-145BT or pair it, then try again"); return midiOk;
      } catch (_) { status("MIDI permission was refused"); return false; }
    }

    $("#pf-piece").onchange = (e) => { stop(); P = pieces.find((x) => x.id === e.target.value) || ODE; prefs.piece = P.id; keep(); fillPieces(); pos = 0; showRuns(); draw(); };
    $("#pf-rh").onclick = () => { prefs.rh = !prefs.rh; keep(); paintToggles(); draw(); };
    $("#pf-lh").onclick = () => { prefs.lh = !prefs.lh; keep(); paintToggles(); draw(); };
    $("#pf-click").onclick = () => { prefs.click = !prefs.click; keep(); paintToggles(); };
    $("#pf-follow").onclick = async () => { if (!prefs.follow && !midiOk && !(await connect())) return; prefs.follow = !prefs.follow; keep(); paintToggles(); if (prefs.follow && prefs.rh && prefs.lh) status("Follow waits on a hand that is off: switch one off"); };
    $("#pf-tempo").oninput = (e) => { const c = ctx; const now = c ? beatAt(c.currentTime) : pos; prefs.tempo = +e.target.value; if (playing && c && !waiting) { b0 = now; t0 = c.currentTime; } keep(); paintToggles(); };
    $("#pf-play").onclick = play;
    $("#pf-stop").onclick = () => stop(true);
    for (const id of ["#pf-from", "#pf-to"]) $(id).onchange = () => { const [A, B] = range(); $("#pf-from").value = A / P.beats + 1; $("#pf-to").value = B / P.beats; if (!playing) { pos = A; draw(); } };
    $("#pf-load").onclick = () => $("#pf-file").click();
    $("#pf-file").onchange = async (e) => {
      const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
      try {
        const piece = readMidi(await f.arrayBuffer(), f.name);
        const mine = load(KEY_PIECES, []); mine.push(piece);
        if (!save(KEY_PIECES, mine)) { status("This browser's storage is full: remove a piece first"); return; }
        pieces = [ODE].concat(mine); P = piece; prefs.piece = P.id; keep(); fillPieces(); pos = 0; showRuns(); draw();
        status(`Loaded ${piece.notes.length} notes at ${piece.bpm} BPM. Check the hands: first track right, second left (one track: split at middle C).`);
      } catch (err) { status("Could not read that file: " + String(err.message || err)); }
    };
    $("#pf-del").onclick = () => { if (P.builtin) return; const mine = load(KEY_PIECES, []).filter((x) => x.id !== P.id); save(KEY_PIECES, mine); pieces = [ODE].concat(mine); P = ODE; prefs.piece = "ode"; keep(); fillPieces(); pos = 0; showRuns(); draw(); };
    window.addEventListener("resize", () => { if (!playing) draw(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden && playing) pause(); });

    fillPieces(); paintToggles(); showRuns(); pos = 0; draw();
    window.__pianoFollow = { state: () => ({ piece: P.id, bars: bars(), rh: prefs.rh, lh: prefs.lh, tempo: prefs.tempo, playing, pos, notes: P.notes.length }), readMidi };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
