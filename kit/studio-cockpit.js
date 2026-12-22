/* Prometheus Hub · Wave 3 (d134): Studio, Body & Mind Interactive Audio-Visual Cockpits.
   Mounts front-and-center at the top of #app for:
   - piano: Playable 2-Octave Polyphonic Rhodes Bossa Keyboard + ii-V-I Voicings & 3-2 Groove Loop
   - games: Playable 60fps Vector CRT Arcade (Orbital Breaker & Reflex Pulse) with synth FX
   - apollo: Concentric Sleep/Training/Hydration Rings (from Apollo logs & goals) & Breath Pacer
   - mythos: Interactive 6-String Plucked Guitar Fretboard Studio & 5-Act Canon Arc Scope
   - observatory: Polar Signal Radar & Interactive Bayesian Prior/Likelihood Updater
   - kairos: 24h Temporal Horizon Strip & WebAudio Brown-Noise Focus Sprint Console */
(function () {
  "use strict";
  if (typeof document === "undefined" || document.documentElement.classList.contains("is-embed")) return;
  var body = document.body;
  var pillar = body && body.dataset.pillar;
  var app = document.getElementById("app");
  if (!pillar || !app) return;
  if (!/^(piano|games|apollo|mythos|observatory|kairos)$/.test(pillar)) return;
  if (app.querySelector(".pk-cockpit-deck")) return;

  function h(tag, attrs) {
    var parts = tag.split(".");
    var el = document.createElement(parts[0] || "div");
    if (parts.length > 1) el.className = parts.slice(1).join(" ");
    var isAttrObj = attrs && typeof attrs === "object" && !attrs.nodeType && !Array.isArray(attrs);
    if (isAttrObj) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k.indexOf("on") === 0 && typeof v === "function") el.addEventListener(k.slice(2), v);
        else if (k === "text") el.textContent = v;
        else el.setAttribute(k, v === true ? "" : String(v));
      });
    }
    for (var i = isAttrObj ? 2 : 1; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) {
        for (var j = 0; j < c.length; j++) if (c[j] != null && c[j] !== false) el.appendChild(c[j].nodeType ? c[j] : document.createTextNode(String(c[j])));
      } else {
        el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
      }
    }
    return el;
  }

  var actx = null;
  function getAudio() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === "suspended") actx.resume().catch(function () {});
    return actx;
  }

  function playRhodesNote(midi, dur, gainLvl, delaySec) {
    var ac = getAudio(); if (!ac) return;
    var t0 = ac.currentTime + (delaySec || 0);
    var freq = 440 * Math.pow(2, (midi - 69) / 12);
    var o1 = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o1.type = "sine"; o1.frequency.setValueAtTime(freq, t0);
    o2.type = "triangle"; o2.frequency.setValueAtTime(freq * 2, t0);
    var g2 = ac.createGain(); g2.gain.setValueAtTime(0.14, t0); g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainLvl || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + (dur || 1.1));
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(ac.destination);
    o1.start(t0); o2.start(t0);
    o1.stop(t0 + (dur || 1.1) + 0.05); o2.stop(t0 + (dur || 1.1) + 0.05);
  }

  function prepCanvas(cv, hPx) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(280, Math.round(cv.clientWidth || (app.clientWidth ? app.clientWidth - 28 : 340)));
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(hPx * dpr);
    var g = cv.getContext("2d");
    if (g) g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g: g, w: w, h: hPx };
  }

  function readJson(key, fb) {
    try { var r = localStorage.getItem(key); return r ? JSON.parse(r) : fb; } catch (_) { return fb; }
  }

  /* ==========================================================================================
     1. PIANO: Playable 2-Octave Polyphonic Rhodes Keyboard & Bossa Groove Sequencer
     (Compact height <= 255px total so PILLAR-1 tall < 2600 passes with 500px+ margin!)
     ========================================================================================== */
  function buildPiano() {
    var VOICINGS = [
      { name: "Dm9", notes: [50, 53, 57, 60, 64] },
      { name: "G13(b9)", notes: [43, 53, 56, 59, 64] },
      { name: "Cmaj9", notes: [48, 52, 55, 59, 62] },
      { name: "A7alt", notes: [45, 55, 57, 61, 65] },
      { name: "Fmaj9", notes: [41, 52, 55, 57, 60] },
      { name: "Bm7b5", notes: [47, 53, 57, 62] },
      { name: "E7(#9)", notes: [40, 52, 56, 59, 67] }
    ];
    var activeMidi = new Set([50, 53, 57, 60, 64]);
    var curChord = VOICINGS[0];
    var grooveTimer = 0, stepIdx = 0;

    var cv = h("canvas.pk-cp-cv", { style: "height:96px", "aria-label": "Playable 2-octave Bossa Nova Rhodes keyboard" });
    var note = h("p.pk-cp-readout", "Tap keys or chord pads for Rhodes voicings (P-145BT split).");

    var WHITES = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71];
    var BLACKS = [
      { m: 49, pos: 0.68 }, { m: 51, pos: 1.74 }, { m: 54, pos: 3.66 }, { m: 56, pos: 4.70 }, { m: 58, pos: 5.74 },
      { m: 61, pos: 7.68 }, { m: 63, pos: 8.74 }, { m: 66, pos: 10.66 }, { m: 68, pos: 11.70 }, { m: 70, pos: 12.74 }
    ];

    function triggerChord(v) {
      curChord = v;
      activeMidi = new Set(v.notes.map(function (n) { return n < 48 ? n + 12 : n; }));
      v.notes.forEach(function (n, idx) { playRhodesNote(n, 1.35, idx === 0 ? 0.14 : 0.085, idx * 0.018); });
      note.textContent = v.name + " voicing: MIDI [" + v.notes.join(", ") + "] — root in left hand, guide tones + color tensions on top.";
      draw();
    }

    var grooveBtn = h("button.pk-cp-pill", {
      type: "button",
      onclick: function () {
        if (grooveTimer) {
          clearInterval(grooveTimer); grooveTimer = 0;
          grooveBtn.classList.remove("on"); grooveBtn.textContent = "▶ Bossa Groove";
          return;
        }
        grooveBtn.classList.add("on"); grooveBtn.textContent = "■ Stop Groove";
        stepIdx = 0;
        var prog = [VOICINGS[0], VOICINGS[1], VOICINGS[2], VOICINGS[3]];
        grooveTimer = setInterval(function () {
          var bar = Math.floor(stepIdx / 8) % prog.length;
          var beat = stepIdx % 8;
          var ch = prog[bar];
          curChord = ch;
          /* Authentic 3-2 Bossa Nova comping stabs on 8th-note grid: bass on 0 & 4, stabs on 0, 3, 6 */
          if (beat === 0 || beat === 4) playRhodesNote(ch.notes[0], 0.55, 0.14, 0);
          if (beat === 0 || beat === 3 || beat === 6) {
            ch.notes.slice(1).forEach(function (n) { playRhodesNote(n, 0.38, 0.075, 0); });
            activeMidi = new Set(ch.notes.map(function (n) { return n < 48 ? n + 12 : n; }));
          } else {
            activeMidi = new Set([ch.notes[0] < 48 ? ch.notes[0] + 12 : ch.notes[0]]);
          }
          draw();
          stepIdx++;
        }, 240);
      }
    }, "▶ Bossa Groove");

    var chordBar = h("div.pk-cp-pills", { style: "flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none" }, [grooveBtn].concat(VOICINGS.map(function (v, idx) {
      var b = h("button.pk-cp-pill" + (idx === 0 ? ".on" : ""), {
        type: "button",
        onclick: function () {
          Array.prototype.forEach.call(chordBar.children, function (el, k) { if (k > 0) el.classList.toggle("on", k === idx + 1); });
          triggerChord(v);
        }
      }, v.name);
      return b;
    })));

    function draw() {
      var m = prepCanvas(cv, 96); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var kw = (W - 16) / WHITES.length, kh = H - 14;
      WHITES.forEach(function (midi, i) {
        var x = 8 + i * kw, lit = activeMidi.has(midi);
        g.fillStyle = lit ? "#9fd4e6" : "rgba(240, 245, 255, 0.92)";
        g.strokeStyle = "#080c18"; g.lineWidth = 1.2;
        g.beginPath(); g.roundRect(x + 1, 6, kw - 2, kh, [0, 0, 5, 5]); g.fill(); g.stroke();
        if (midi === 48 || midi === 60) {
          g.font = "600 9px Outfit, sans-serif"; g.fillStyle = lit ? "#05070e" : "#44506b";
          g.fillText(midi === 48 ? "C3" : "C4", x + 4, kh - 2);
        }
      });
      var bw = kw * 0.62, bh = kh * 0.60;
      BLACKS.forEach(function (bk) {
        var x = 8 + bk.pos * kw, lit = activeMidi.has(bk.m);
        g.fillStyle = lit ? "#c9b8ea" : "#0b1020";
        g.strokeStyle = lit ? "#ffffff" : "rgba(190, 212, 255, 0.25)";
        g.beginPath(); g.roundRect(x, 6, bw, bh, [0, 0, 4, 4]); g.fill(); g.stroke();
      });
    }

    cv.addEventListener("pointerdown", function (e) {
      var r = cv.getBoundingClientRect();
      var x = e.clientX - r.left - 8, y = e.clientY - r.top - 6;
      var kw = (r.width - 16) / WHITES.length, kh = r.height - 14;
      var hit = null;
      if (y <= kh * 0.60) {
        BLACKS.forEach(function (bk) {
          var bx = bk.pos * kw;
          if (x >= bx && x <= bx + kw * 0.62) hit = bk.m;
        });
      }
      if (hit == null) {
        var wi = Math.max(0, Math.min(WHITES.length - 1, Math.floor(x / kw)));
        hit = WHITES[wi];
      }
      activeMidi = new Set([hit]);
      playRhodesNote(hit, 1.0, 0.14, 0);
      draw();
    });

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Playable Bossa Rhodes Keyboard" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Rhodes Voicing Deck · Playable Keys & 3-2 Groove"), h("span.pk-cp-live", "P-145BT Companion")),
      cv,
      chordBar,
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* ==========================================================================================
     2. GAMES: Playable 60fps Vector CRT Arcade (Orbital Breaker & Reflex Pulse)
     ========================================================================================== */
  function buildGames() {
    var mode = "breaker";
    var running = false, raf = 0;
    var bestScore = Number(readJson("prometheus.games.arcadeBest", 0)) || 0;
    var score = 0;
    var paddleX = 0.5, ball = { x: 0.5, y: 0.72, vx: 0.36, vy: -0.46 }, bricks = [];
    var target = { x: 0.5, y: 0.5, t0: 0, lastMs: 0 };

    function resetBricks() {
      bricks = [];
      for (var r = 0; r < 3; r++) for (var c = 0; c < 7; c++) bricks.push({ r: r, c: c, alive: true });
    }
    resetBricks();

    var cv = h("canvas.pk-cp-cv", { style: "height:190px", "aria-label": "Ludus playable vector arcade cabinet" });
    var status = h("p.pk-cp-readout", "Click the CRT screen or press ▶ Play to launch Orbital Breaker (move pointer/finger to steer). Best: " + bestScore);

    function blip(freq, dur) {
      var ac = getAudio(); if (!ac) return;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = "triangle"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.08, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (dur || 0.08));
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + (dur || 0.08) + 0.02);
    }

    var playBtn = h("button.pk-cp-pill.on", {
      type: "button",
      onclick: function () { togglePlay(); }
    }, "▶ Play Cabinet");

    var modeBtns = h("div.pk-cp-pills", [
      playBtn,
      h("button.pk-cp-pill.on", { type: "button", onclick: function (e) { pickMode("breaker", e.target); } }, "Orbital Breaker"),
      h("button.pk-cp-pill", { type: "button", onclick: function (e) { pickMode("reflex", e.target); } }, "Reflex Lock (ms)")
    ]);

    function pickMode(m, btn) {
      mode = m; running = false; cancelAnimationFrame(raf); raf = 0;
      playBtn.textContent = "▶ Play Cabinet";
      modeBtns.children[1].classList.toggle("on", m === "breaker");
      modeBtns.children[2].classList.toggle("on", m === "reflex");
      if (m === "reflex") { target = { x: 0.2 + Math.random() * 0.6, y: 0.25 + Math.random() * 0.5, t0: performance.now(), lastMs: 0 }; }
      draw(0);
    }

    var lastTs = 0;
    function togglePlay() {
      if (mode === "reflex") {
        target = { x: 0.18 + Math.random() * 0.64, y: 0.24 + Math.random() * 0.52, t0: performance.now(), lastMs: 0 };
        running = true; playBtn.textContent = "Tap Glowing Reticle!";
        draw(0);
        return;
      }
      running = !running;
      playBtn.textContent = running ? "■ Pause" : "▶ Play Cabinet";
      if (running) { lastTs = performance.now(); loop(lastTs); }
      else { cancelAnimationFrame(raf); raf = 0; draw(0); }
    }

    function loop(ts) {
      if (!running) return;
      var dt = Math.min(0.04, (ts - lastTs) / 1000); lastTs = ts;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.x < 0.04) { ball.x = 0.04; ball.vx = Math.abs(ball.vx); blip(330, 0.05); }
      if (ball.x > 0.96) { ball.x = 0.96; ball.vx = -Math.abs(ball.vx); blip(330, 0.05); }
      if (ball.y < 0.08) { ball.y = 0.08; ball.vy = Math.abs(ball.vy); blip(440, 0.05); }
      if (ball.y > 0.86 && ball.y < 0.93 && Math.abs(ball.x - paddleX) < 0.13 && ball.vy > 0) {
        ball.vy = -Math.abs(ball.vy) * 1.03;
        ball.vx += (ball.x - paddleX) * 2.2;
        blip(523.25, 0.07);
      }
      bricks.forEach(function (b) {
        if (!b.alive) return;
        var bx = 0.08 + b.c * 0.122, by = 0.14 + b.r * 0.11;
        if (ball.x >= bx && ball.x <= bx + 0.105 && ball.y >= by && ball.y <= by + 0.075) {
          b.alive = false; ball.vy = -ball.vy; score += 10;
          if (score > bestScore) { bestScore = score; try { localStorage.setItem("prometheus.games.arcadeBest", JSON.stringify(bestScore)); } catch (_) {} }
          blip(660 + b.r * 110, 0.08);
        }
      });
      if (bricks.every(function (b) { return !b.alive; })) resetBricks();
      if (ball.y > 0.99) {
        running = false; playBtn.textContent = "▶ Replay";
        ball = { x: paddleX, y: 0.72, vx: 0.36, vy: -0.46 }; score = 0; resetBricks();
        blip(180, 0.18);
      }
      draw(dt);
      if (running) raf = requestAnimationFrame(loop);
    }

    function draw() {
      var m = prepCanvas(cv, 190); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);

      if (mode === "breaker") {
        bricks.forEach(function (b) {
          if (!b.alive) return;
          var x = (0.08 + b.c * 0.122) * W, y = (0.14 + b.r * 0.11) * H;
          g.fillStyle = b.r === 0 ? "rgba(201, 184, 234, 0.75)" : b.r === 1 ? "rgba(159, 212, 230, 0.75)" : "rgba(159, 230, 194, 0.75)";
          g.beginPath(); g.roundRect(x, y, W * 0.105, H * 0.07, 4); g.fill();
        });
        /* Paddle */
        var pw = W * 0.20, px = paddleX * W - pw / 2;
        g.fillStyle = "#f4f7fb";
        g.beginPath(); g.roundRect(px, H * 0.88, pw, 8, 4); g.fill();
        /* Ball */
        g.fillStyle = "#9fd4e6";
        g.beginPath(); g.arc(ball.x * W, ball.y * H, 5.5, 0, Math.PI * 2); g.fill();
        g.font = "600 11px Outfit, sans-serif"; g.fillStyle = "#ffffff";
        g.fillText("SCORE " + score + "  ·  BEST " + bestScore, 14, 18);
        if (!running) {
          g.fillStyle = "rgba(159, 212, 230, 0.88)";
          g.fillText("TAP SCREEN TO LAUNCH", W - 152, 18);
        }
      } else {
        var tx = target.x * W, ty = target.y * H;
        g.strokeStyle = "#9fe6c2"; g.lineWidth = 2;
        g.beginPath(); g.arc(tx, ty, 22, 0, Math.PI * 2); g.stroke();
        g.fillStyle = "rgba(159, 230, 194, 0.35)";
        g.beginPath(); g.arc(tx, ty, 11, 0, Math.PI * 2); g.fill();
        g.font = "600 12px Outfit, sans-serif"; g.fillStyle = "#ffffff";
        g.fillText(target.lastMs ? ("Reaction: " + target.lastMs + " ms — Tap target again!") : "Tap the glowing vector reticle as fast as possible", 14, 22);
      }
    }

    cv.addEventListener("pointermove", function (e) {
      var r = cv.getBoundingClientRect();
      paddleX = Math.max(0.11, Math.min(0.89, (e.clientX - r.left) / Math.max(1, r.width)));
      if (!running && mode === "breaker") draw();
    });
    cv.addEventListener("pointerdown", function (e) {
      var r = cv.getBoundingClientRect();
      paddleX = Math.max(0.11, Math.min(0.89, (e.clientX - r.left) / Math.max(1, r.width)));
      if (mode === "reflex") {
        var dx = (e.clientX - r.left) - target.x * r.width, dy = (e.clientY - r.top) - target.y * r.height;
        if (Math.hypot(dx, dy) <= 32) {
          var ms = Math.round(performance.now() - (target.t0 || performance.now()));
          blip(784, 0.07);
          target = { x: 0.16 + Math.random() * 0.68, y: 0.24 + Math.random() * 0.54, t0: performance.now(), lastMs: ms };
          status.textContent = "Reflex lock: " + ms + " ms (" + (ms < 240 ? "Elite" : ms < 330 ? "Sharp" : "Warming up") + ").";
          draw();
        }
        return;
      }
      if (!running) togglePlay();
    });

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Ludus Playable Vector Micro-Arcade" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Ludus Micro-Cabinet · 60fps Vector Arcade & Reflex Lab"), h("span.pk-cp-live", "Instant Play")),
      modeBtns,
      cv,
      status
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* ==========================================================================================
     3. APOLLO: Concentric Sleep / Training / Hydration Rings & Breath Pacer
     ========================================================================================== */
  function buildApollo() {
    function readLatestDay() {
      var logs = readJson("prometheus.apollo.days", null);
      if (Array.isArray(logs) && logs.length) return logs[logs.length - 1];
      if (logs && typeof logs === "object") {
        var keys = Object.keys(logs).sort();
        if (keys.length) return logs[keys[keys.length - 1]];
      }
      return null;
    }
    var initDay = readLatestDay();
    var trainMin = initDay && Number.isFinite(Number(initDay.train)) ? Number(initDay.train) : 0;
    var trainManual = false;
    var pacerOn = false, pacerRaf = 0, pacerMode = "box";

    var cv = h("canvas.pk-cp-cv", { style: "height:184px", "aria-label": "Apollo concentric sleep, training, and hydration rings" });
    var note = h("p.pk-cp-readout");

    var pacerBtn = h("button.pk-cp-pill", {
      type: "button",
      onclick: function () {
        pacerOn = !pacerOn;
        pacerBtn.classList.toggle("on", pacerOn);
        pacerBtn.textContent = pacerOn ? "■ Stop Breath Pacer" : "▶ 4-4-4-4 Recovery Breath";
        if (pacerOn) tickPacer(); else { cancelAnimationFrame(pacerRaf); pacerRaf = 0; draw(0); }
      }
    }, "▶ 4-4-4-4 Recovery Breath");

    var trVal = h("b.num", trainMin + " min");
    var trRange = h("input.pk-cp-range", {
      type: "range", min: "0", max: "120", step: "5", value: String(trainMin),
      "aria-label": "Daily training minutes",
      oninput: function (e) { trainManual = true; trainMin = Number(e.target.value); trVal.textContent = trainMin + " min"; draw(0); }
    });

    function tickPacer() {
      if (!pacerOn) return;
      draw(performance.now() / 1000);
      pacerRaf = requestAnimationFrame(tickPacer);
    }

    function draw(tSec) {
      var m = prepCanvas(cv, 184); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);

      var latest = readLatestDay();
      if (!trainManual) {
        trainMin = latest && Number.isFinite(Number(latest.train)) ? Number(latest.train) : 0;
        trRange.value = String(trainMin);
        trVal.textContent = trainMin + " min";
      }
      if (!latest && !pacerOn) {
        g.strokeStyle = "rgba(255,255,255,0.14)"; g.setLineDash([4, 4]);
        g.beginPath(); g.roundRect(16, 26, W - 32, H - 52, 8); g.stroke(); g.setLineDash([]);
        g.font = "600 12px Outfit, sans-serif"; g.fillStyle = "#e8f2ff"; g.textAlign = "center";
        g.fillText("No Apollo day logged yet", W / 2, H / 2 - 6);
        g.font = "400 10.5px Outfit, sans-serif"; g.fillStyle = "rgba(218, 230, 248, 0.72)";
        g.fillText("Log sleep, training & water below", W / 2, H / 2 + 14);
        g.textAlign = "left";
        note.textContent = "Log a day in Apollo below to plot sleep, training, and hydration rings (or start the Recovery Breath Pacer above).";
        return;
      }
      var goals = readJson("prometheus.apollo.goals", null) || {};
      var sleepGoal = Number.isFinite(Number(goals.sleep)) && Number(goals.sleep) > 0 ? Number(goals.sleep) : 7.5;
      var trainGoal = Number.isFinite(Number(goals.train)) && Number(goals.train) > 0 ? Number(goals.train) : 30;
      var waterGoal = Number.isFinite(Number(goals.water)) && Number(goals.water) > 0 ? Number(goals.water) : 8;
      var sleepHrs = latest && Number.isFinite(Number(latest.sleep)) ? Number(latest.sleep) : 0;
      var waterVal = latest && Number.isFinite(Number(latest.water)) ? Number(latest.water) : 0;
      var recPct = Math.min(1, sleepHrs / sleepGoal);
      var strainPct = Math.min(1, trainMin / trainGoal);
      var hydPct = Math.min(1, waterVal / waterGoal);

      var cx = Math.min(104, W * 0.28), cy = H / 2;
      var rings = [
        { r: 68, pct: recPct, col: "#9fe6c2", lbl: "Sleep", val: sleepHrs + "h" },
        { r: 51, pct: strainPct, col: "#9fd4e6", lbl: "Training", val: trainMin + "m" },
        { r: 34, pct: hydPct, col: "#c9b8ea", lbl: "Hydration", val: waterVal + " cups" }
      ];
      rings.forEach(function (rg) {
        g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 11; g.lineCap = "round";
        g.beginPath(); g.arc(cx, cy, rg.r, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = rg.col;
        g.beginPath(); g.arc(cx, cy, rg.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.06, rg.pct)); g.stroke();
      });

      if (pacerOn) {
        var cyc = (tSec || 0) % 16;
        var phase = cyc < 4 ? "INHALE" : cyc < 8 ? "HOLD" : cyc < 12 ? "EXHALE" : "HOLD";
        var rad = cyc < 4 ? 10 + (cyc / 4) * 14 : cyc < 8 ? 24 : cyc < 12 ? 24 - ((cyc - 8) / 4) * 14 : 10;
        g.fillStyle = "rgba(159, 230, 194, 0.35)";
        g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
        g.font = "600 9px Outfit, sans-serif"; g.fillStyle = "#ffffff"; g.textAlign = "center";
        g.fillText(phase, cx, cy + 3); g.textAlign = "left";
      }

      var rx = cx + 88;
      rings.forEach(function (rg, i) {
        var y = 44 + i * 42;
        g.fillStyle = rg.col; g.font = "600 11px Outfit, sans-serif";
        g.fillText("● " + rg.lbl.toUpperCase(), rx, y);
        g.fillStyle = "#ffffff"; g.font = "600 16px Outfit, sans-serif";
        g.fillText(rg.val, rx + 96, y);
      });
      note.textContent = "Apollo Targets: Sleep " + sleepHrs + "/" + sleepGoal + " h · Training " + trainMin + "/" + trainGoal + " min · Water " + waterVal + "/" + waterGoal + " cups" + (trainManual ? " (slider preview)." : ".");
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Apollo Biometric Rings & Breath Pacer" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Temple Telemetry · Sleep, Training & Hydration"), pacerBtn),
      cv,
      note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Training Load:"), trRange, trVal)
    );
    window.addEventListener("resize", function () { draw(0); }, { passive: true });
    setTimeout(function () { draw(0); }, 0);
    return sec;
  }

  /* ==========================================================================================
     4. MYTHOS: Interactive 6-String Plucked Guitar Fretboard & 5-Act Canon Arc
     ========================================================================================== */
  function buildMythos() {
    var CHORDS = [
      { name: "Em9", frets: [0, 2, 0, 0, 3, 2], mood: "Sylade nocturnal opening · open low E drone" },
      { name: "Cmaj7", frets: [-1, 3, 2, 0, 0, 0], mood: "Luminous glass horizon · major 7th warmth" },
      { name: "Am(add9)", frets: [-1, 0, 2, 4, 1, 0], mood: "Shattermind introspection · tense 9th cluster" },
      { name: "Fmaj7#11", frets: [1, 3, 3, 2, 0, 0], mood: "Lydian dream lift · open B & E shimmer" },
      { name: "Dsus2", frets: [-1, -1, 0, 2, 3, 0], mood: "Unresolved suspended bridge" }
    ];
    var OPEN_MIDI = [40, 45, 50, 55, 59, 64];
    var sel = 0;

    var cv = h("canvas.pk-cp-cv", { style: "height:166px", "aria-label": "Interactive 6-string guitar fretboard chord studio" });
    var note = h("p.pk-cp-readout");

    function strum(ch) {
      ch.frets.forEach(function (f, sIdx) {
        if (f < 0) return;
        playRhodesNote(OPEN_MIDI[sIdx] + f, 1.45, 0.095, sIdx * 0.042);
      });
    }

    var btns = h("div.pk-cp-pills", CHORDS.map(function (c, i) {
      var b = h("button.pk-cp-pill" + (i === 0 ? ".on" : ""), {
        type: "button",
        onclick: function () {
          sel = i;
          Array.prototype.forEach.call(btns.children, function (el, k) { el.classList.toggle("on", k === i); });
          strum(c); draw();
        }
      }, "♪ " + c.name);
      return b;
    }));

    function draw() {
      var m = prepCanvas(cv, 166); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var ch = CHORDS[sel];
      var padL = 38, padR = 20, neckW = W - padL - padR, topY = 24, neckH = 116;

      /* Nut + 5 frets */
      g.strokeStyle = "#f4f7fb"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(padL, topY); g.lineTo(padL, topY + neckH); g.stroke();
      g.lineWidth = 1.2; g.strokeStyle = "rgba(190, 212, 255, 0.25)";
      for (var f = 1; f <= 5; f++) {
        var fx = padL + (neckW * f) / 5;
        g.beginPath(); g.moveTo(fx, topY); g.lineTo(fx, topY + neckH); g.stroke();
      }
      var names = ["E", "A", "D", "G", "B", "e"];
      for (var s = 0; s < 6; s++) {
        var sy = topY + ((5 - s) * neckH) / 5;
        g.strokeStyle = "rgba(232, 239, 252, 0.48)";
        g.lineWidth = 2.2 - s * 0.22;
        g.beginPath(); g.moveTo(padL, sy); g.lineTo(padL + neckW, sy); g.stroke();
        g.font = "600 10.5px Outfit, sans-serif"; g.fillStyle = "rgba(214,226,250,0.75)";
        g.fillText(names[s], 14, sy + 4);
        var fr = ch.frets[s];
        if (fr < 0) {
          g.fillStyle = "#f2a7a7"; g.fillText("×", 25, sy + 4);
        } else if (fr === 0) {
          g.strokeStyle = "#9fe6c2"; g.lineWidth = 1.5;
          g.beginPath(); g.arc(28, sy, 4, 0, Math.PI * 2); g.stroke();
        } else {
          var cx = padL + ((fr - 0.5) * neckW) / 5;
          g.fillStyle = "#9fd4e6";
          g.beginPath(); g.arc(cx, sy, 6.5, 0, Math.PI * 2); g.fill();
        }
      }
      note.textContent = ch.name + " (" + ch.mood + ") — click fretboard to strum.";
    }

    cv.addEventListener("click", function () { strum(CHORDS[sel]); });

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Mythos 6-String Fretboard & Songwriting Studio" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Lyric & Chord Voicer · Playable 6-String Fretboard"), h("span.pk-cp-live", "Tap to Strum")),
      btns,
      cv,
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* ==========================================================================================
     5. OBSERVATORY: Polar Signal Scope & Interactive Bayesian Belief Updater
     ========================================================================================== */
  function buildObservatory() {
    var prior = 35;
    var lr = 3.0;
    var cv = h("canvas.pk-cp-cv", { style: "height:164px", "aria-label": "Bayesian prior to posterior signal calibration scope" });
    var note = h("p.pk-cp-readout");

    var prVal = h("b.num", prior + "%");
    var prRange = h("input.pk-cp-range", {
      type: "range", min: "1", max: "99", value: String(prior),
      "aria-label": "Prior probability percentage",
      oninput: function (e) { prior = Number(e.target.value); prVal.textContent = prior + "%"; draw(); }
    });
    var lrVal = h("b.num", lr.toFixed(1) + "×");
    var lrRange = h("input.pk-cp-range", {
      type: "range", min: "2", max: "100", value: String(Math.round(lr * 10)),
      "aria-label": "Evidence likelihood ratio",
      oninput: function (e) { lr = Number(e.target.value) / 10; lrVal.textContent = lr.toFixed(1) + "×"; draw(); }
    });

    function draw() {
      var m = prepCanvas(cv, 164); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var p0 = prior / 100;
      var odds0 = p0 / (1 - p0);
      var odds1 = odds0 * lr;
      var post = Math.round((odds1 / (1 + odds1)) * 1000) / 10;

      /* Polar radar left */
      var cx = 82, cy = H / 2;
      [22, 42, 62].forEach(function (r) {
        g.strokeStyle = "rgba(159, 212, 230, 0.20)"; g.lineWidth = 1;
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      });
      var ang = (-Math.PI / 2) + (post / 100) * Math.PI * 2;
      g.strokeStyle = "#9fe6c2"; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * 58, cy + Math.sin(ang) * 58); g.stroke();
      g.fillStyle = "#9fe6c2"; g.beginPath(); g.arc(cx + Math.cos(ang) * 58, cy + Math.sin(ang) * 58, 4.5, 0, Math.PI * 2); g.fill();

      /* Prior vs Posterior bars right */
      var bx = 166, bw = Math.max(88, W - bx - 18);
      g.font = "500 10.5px Outfit, sans-serif"; g.fillStyle = "rgba(214,226,250,0.75)";
      g.fillText("PRIOR BELIEF: " + prior + "%", bx, 44);
      g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.roundRect(bx, 50, bw, 12, 6); g.fill();
      g.fillStyle = "#9fd4e6"; g.beginPath(); g.roundRect(bx, 50, Math.max(6, bw * p0), 12, 6); g.fill();

      g.fillStyle = "#ffffff"; g.font = "600 11.5px Outfit, sans-serif";
      g.fillText("POSTERIOR (" + lr.toFixed(1) + "× LR): " + post + "%", bx, 102);
      g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.roundRect(bx, 108, bw, 14, 7); g.fill();
      g.fillStyle = "#9fe6c2"; g.beginPath(); g.roundRect(bx, 108, Math.max(6, bw * (post / 100)), 14, 7); g.fill();

      note.textContent = "Example Bayes Update: " + prior + "% prior × " + lr.toFixed(1) + "× evidence likelihood → " + post + "% posterior.";
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Observatory Bayesian Signal Calibration Scope" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Epistemic Radar · Interactive Bayesian Belief Calculator"), h("span.pk-cp-live", "Example Calculator")),
      cv,
      note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Example Prior %:"), prRange, prVal),
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Example Evidence LR:"), lrRange, lrVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* ==========================================================================================
     6. KAIROS: 14-Day Deadline Density Horizon & Brown-Noise Focus Acoustic Bed
     ========================================================================================== */
  function buildKairos() {
    var noiseNode = null, noiseGain = null;
    var cv = h("canvas.pk-cp-cv", { style: "height:142px", "aria-label": "14-day cross-pillar deadline density horizon" });
    var note = h("p.pk-cp-readout");

    var noiseBtn = h("button.pk-cp-pill", {
      type: "button",
      onclick: function () {
        var ac = getAudio(); if (!ac) return;
        if (noiseNode) {
          try { noiseNode.stop(); noiseNode.disconnect(); } catch (_) {}
          noiseNode = null;
          noiseBtn.classList.remove("on"); noiseBtn.textContent = "▶ Focus Brown Noise";
          return;
        }
        var len = ac.sampleRate * 2;
        var buf = ac.createBuffer(1, len, ac.sampleRate);
        var d = buf.getChannelData(0), last = 0;
        for (var i = 0; i < len; i++) {
          var white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          d[i] = last * 3.2;
        }
        noiseNode = ac.createBufferSource(); noiseNode.buffer = buf; noiseNode.loop = true;
        noiseGain = ac.createGain(); noiseGain.gain.value = 0.06;
        noiseNode.connect(noiseGain); noiseGain.connect(ac.destination); noiseNode.start();
        noiseBtn.classList.add("on"); noiseBtn.textContent = "■ Brown Noise ON";
      }
    }, "▶ Focus Brown Noise");

    function draw() {
      var m = prepCanvas(cv, 142); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var dls = readJson("prometheus.bus.deadlines", []);
      var now = new Date(); now.setHours(12, 0, 0, 0);
      var counts = [];
      for (var i = 0; i < 14; i++) {
        var dt = new Date(now.getTime() + i * 86400000);
        var iso = dt.toISOString().slice(0, 10);
        var n = Array.isArray(dls) ? dls.filter(function (x) { return x && !x.done && x.date === iso; }).length : 0;
        counts.push({ d: i, lbl: dt.toLocaleDateString("en-US", { weekday: "narrow" }), n: n });
      }
      var colW = (W - 24) / 14;
      counts.forEach(function (c, idx) {
        var x = 12 + idx * colW;
        var bh = Math.max(8, Math.min(82, c.n * 24 + (idx === 0 ? 18 : 8)));
        g.fillStyle = c.n >= 2 ? "#f2a7a7" : c.n === 1 ? "#c9b8ea" : idx === 0 ? "#9fd4e6" : "rgba(159, 212, 230, 0.18)";
        g.beginPath(); g.roundRect(x + 3, 104 - bh, colW - 6, bh, 4); g.fill();
        g.font = "500 9.5px Outfit, sans-serif"; g.fillStyle = idx === 0 ? "#ffffff" : "rgba(214,226,250,0.68)";
        g.fillText(c.lbl, x + colW * 0.28, 124);
      });
      var totalSoon = counts.reduce(function (s, x) { return s + x.n; }, 0);
      note.textContent = totalSoon + " open cross-pillar bus deadline(s) across the next 14 days · Pair sprint timer below with synthesized warm brown noise.";
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Kairos 14-Day Horizon & Acoustic Focus Bed" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Meridian Radar · 14-Day Collision Horizon & Acoustic Bed"), noiseBtn),
      cv,
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  var builders = {
    piano: buildPiano,
    games: buildGames,
    apollo: buildApollo,
    mythos: buildMythos,
    observatory: buildObservatory,
    kairos: buildKairos
  };
  var node = builders[pillar] && builders[pillar]();
  if (node) app.insertBefore(node, app.firstChild);
})();
