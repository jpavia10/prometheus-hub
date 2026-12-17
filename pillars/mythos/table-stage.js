/* Mythos · the Living Table's stage: what the table shows and plays around the story (31-MYTHOS-08, flagship).
   The page asks table-engine.js present() for cues; present() only returns capabilities that capabilities.json lists as
   available, or whose provider this page has detected. This file carries them out, and nothing else: it never reads or
   writes the world. Ambient cues (light, weather, a provider's atmosphere) describe how the scene stands now; the rest
   (dice, seals, pulses, transitions, tones) play once for the entry that was just saved.
   Weather is drawn on one canvas sized to the part of the table on screen, and stops drawing when the table is hidden,
   the tab is in the background, or the reader asked for reduced motion (then it draws one still frame).
   Sound is synthesized with Web Audio, off until the player turns it on, and the choice is kept only for this visit
   (no storage, so no write outside Mythos). Shared engines plug in through their own adapters when present:
   Carbon's window.PK_ATMOSPHERE.setScene({ preset, intensity, owner, fictional }), release({ owner }) and
   setAmbience({ bed, level, owner }), and Grok's
   window.PK_TRANSITIONS.play({ style }). None is required; until they exist the registry's fallbacks are used, and a
   cue with no fallback (a sound bed) is simply not played: Mythos never runs a competing atmosphere or audio engine.
   Each cue carries the registry's motion rule: "skip" cues don't play for a reader who asked for reduced motion,
   "still" and "same" ones do, and the stylesheet holds them still. Text a cue carries (a banner, an offer) is only
   ever set as text, never as markup. */
(function () {
  "use strict";
  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let root = null, sky = null, ctx = null, weather = { kind: "none", strength: 0 }, parts = [], raf = 0, last = 0, seed = 1;
  let audio = null, soundOn = false, lastScene = "", lastBed = "", focusPlace = "", bannerTimer = 0, lastCues = null, away = false;

  /* ---------- providers the page can see (Carbon's atmosphere, Grok's transitions) ---------- */
  function providers() {
    const out = [];
    try { if (window.PK_ATMOSPHERE && typeof window.PK_ATMOSPHERE.setScene === "function") out.push("carbon"); } catch (_) { /* ignore */ }
    try { if (window.PK_ATMOSPHERE && typeof window.PK_ATMOSPHERE.setAmbience === "function") out.push("carbon-audio"); } catch (_) { /* ignore */ }
    try { if (window.PK_TRANSITIONS && typeof window.PK_TRANSITIONS.play === "function") out.push("grok"); } catch (_) { /* ignore */ }
    return out;
  }

  /* ---------- weather ---------- */
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const KINDS = {
    rain: { n: 220, make: (w, h) => ({ x: rand() * w, y: rand() * h, v: 650 + rand() * 450, l: 12 + rand() * 16 }) },
    snow: { n: 140, make: (w, h) => ({ x: rand() * w, y: rand() * h, v: 26 + rand() * 40, r: 1 + rand() * 2.4, p: rand() * 6.3 }) },
    mist: { n: 9, make: (w, h) => ({ x: rand() * w, y: rand() * h, v: 8 + rand() * 14, r: 140 + rand() * 220, p: rand() * 6.3 }) },
    embers: { n: 90, make: (w, h) => ({ x: rand() * w, y: rand() * h, v: 30 + rand() * 60, r: .8 + rand() * 1.8, p: rand() * 6.3 }) },
    stars: { n: 160, make: (w, h) => ({ x: rand() * w, y: rand() * h, r: .4 + rand() * 1.3, p: rand() * 6.3 }) },
    ash: { n: 110, make: (w, h) => ({ x: rand() * w, y: rand() * h, v: 18 + rand() * 30, r: 1 + rand() * 2.2, p: rand() * 6.3 }) },
  };
  function frameBox() {
    const r = root.getBoundingClientRect();
    const top = Math.max(0, -r.top), bottom = Math.min(r.height, window.innerHeight - r.top);
    return { w: Math.max(0, Math.round(r.width)), h: Math.max(0, Math.round(bottom - top)), top };
  }
  function size() {
    const b = frameBox(), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    sky.style.transform = `translateY(${b.top}px)`;
    if (sky.width !== Math.round(b.w * dpr) || sky.height !== Math.round(b.h * dpr)) {
      sky.width = Math.round(b.w * dpr); sky.height = Math.round(b.h * dpr);
      sky.style.width = b.w + "px"; sky.style.height = b.h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParts(b.w, b.h);
    }
    return b;
  }
  function seedParts(w, h) {
    const k = KINDS[weather.kind];
    parts = [];
    if (!k || !w || !h) return;
    const n = Math.min(260, Math.round(k.n * weather.strength * Math.max(.35, Math.min(2.2, (w * h) / 1.1e6))));
    seed = 7;
    for (let i = 0; i < n; i++) parts.push(k.make(w, h));
  }
  function draw(dt, b) {
    const w = b.w, h = b.h, k = weather.kind, t = performance.now() / 1000;
    ctx.clearRect(0, 0, w, h);
    if (!KINDS[k]) return;
    if (k === "rain") {
      ctx.strokeStyle = "rgba(170, 214, 236, .32)"; ctx.lineWidth = 1; ctx.beginPath();
      for (const p of parts) { p.y += p.v * dt; p.x -= p.v * dt * .18; if (p.y > h) { p.y = -p.l; p.x = rand() * (w + 80); } ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.l * .18, p.y - p.l); }
      ctx.stroke();
    } else if (k === "snow" || k === "ash") {
      ctx.fillStyle = k === "snow" ? "rgba(240, 246, 255, .7)" : "rgba(190, 182, 172, .55)";
      for (const p of parts) { p.y += p.v * dt; p.x += Math.sin(t + p.p) * 14 * dt; if (p.y > h + 4) { p.y = -4; p.x = rand() * w; } ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
    } else if (k === "mist") {
      for (const p of parts) {
        p.x += p.v * dt; if (p.x - p.r > w) p.x = -p.r;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, "rgba(214, 220, 236, .10)"); g.addColorStop(1, "rgba(214, 220, 236, 0)");
        ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
    } else if (k === "embers") {
      for (const p of parts) {
        p.y -= p.v * dt; p.x += Math.sin(t * 1.3 + p.p) * 18 * dt; if (p.y < -4) { p.y = h + 4; p.x = rand() * w; }
        ctx.fillStyle = `rgba(255, ${150 + Math.round(60 * Math.sin(t * 4 + p.p))}, 90, ${.45 + .35 * Math.sin(t * 3 + p.p)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
    } else if (k === "stars") {
      for (const p of parts) { ctx.fillStyle = `rgba(236, 240, 255, ${.35 + .35 * Math.sin(t * 1.6 + p.p)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
    }
  }
  function tick(now) {
    raf = 0;
    if (!root || weather.kind === "none" || document.hidden || !root.isConnected || root.offsetParent === null) { if (ctx && sky.width) ctx.clearRect(0, 0, sky.width, sky.height); return; }
    const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now;
    draw(dt, size());
    if (!still()) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && sky) { last = 0; raf = requestAnimationFrame(tick); } }
  function setWeather(kind, strength) {
    const k = KINDS[kind] ? kind : "none", s = Math.max(0, Math.min(1, Number(strength) || 0));
    if (k === weather.kind && s === weather.strength) { wake(); return; }
    weather = { kind: k, strength: s };
    if (root) root.dataset.weather = k;
    if (sky) { sky.width = 0; size(); }
    wake();
  }

  /* ---------- sound (Web Audio, synthesized, opt-in) ---------- */
  function tone(name) {
    if (!soundOn || !audio) return;
    const a = audio, t = a.currentTime, out = a.createGain();
    out.gain.value = .08; out.connect(a.destination);
    const note = (f, at, dur, type = "sine", peak = 1) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .015); g.gain.exponentialRampToValueAtTime(.0008, at + dur);
      o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + .05);
    };
    const noise = (at, dur, freq, peak = .6) => {
      const n = Math.round(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = buf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = .8;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + dur * .3); g.gain.linearRampToValueAtTime(0, at + dur);
      s.connect(f); f.connect(g); g.connect(out); s.start(at);
    };
    if (name === "chime") { note(988, t, 1.2); note(1480, t + .02, .9, "sine", .4); }
    else if (name === "dice") { for (let i = 0; i < 4; i++) noise(t + i * .07 + Math.random() * .03, .05, 2400 + Math.random() * 1600, .9); }
    else if (name === "fanfare") { [523, 659, 784, 1047].forEach((f, i) => note(f, t + i * .12, .5 + (i === 3 ? .6 : 0), "triangle", .8)); }
    else if (name === "low") note(110, t, 1.4, "sine", 1);
    else if (name === "wind") noise(t, 1.6, 500, .5);
  }
  function toggleSound() {
    soundOn = !soundOn;
    if (soundOn && !audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { soundOn = false; return false; }
      audio = new AC();
    }
    if (audio && audio.state === "suspended") audio.resume();
    if (soundOn) tone("chime");
    return soundOn;
  }

  /* ---------- carrying out cues ---------- */
  function flash(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }
  /* The table's weather, light and sound are the invented world's own. Mythos hands Carbon only the world's fictional
     scene, marked as Mythos's, and gives the shared atmosphere back when the scene ends or the player leaves the table
     (another tab of the pillar, another page, or the browser tab going away), so Prometheus returns to its real-world
     context. Nothing here reads real weather, time or place, and nothing from them reaches the world. */
  function releaseScene() {
    lastScene = "";
    try { if (window.PK_ATMOSPHERE && typeof window.PK_ATMOSPHERE.release === "function") window.PK_ATMOSPHERE.release({ owner: "mythos" }); } catch (_) { /* the provider's own problem */ }
  }
  function release() {
    const bedWas = lastBed;
    lastBed = "";
    if (bedWas) { try { window.PK_ATMOSPHERE.setAmbience({ bed: "silence", level: 0, owner: "mythos" }); } catch (_) { /* the provider's own problem */ } }
    if (lastScene || bedWas) releaseScene();
    away = true;
    setWeather("none", 0);
  }
  function resume() { away = false; if (lastCues) play(lastCues, { fresh: false }); }
  /** play(cues, { node, fresh }): cues from present(); node is the chronicle entry just saved, fresh is false on a plain load. */
  function play(cues, opt = {}) {
    if (!root) return;
    lastCues = cues;
    if (away) return;
    const by = (id) => cues.find((c) => c.id === id);
    const mood = by("light.mood"), candle = by("light.candle"), wx = by("weather"), scene = by("atmosphere.scene");
    const scenery = by("backdrop.scene"), bed = by("sound.ambience");
    if (scenery) { root.dataset.backdrop = scenery.params.palette; root.style.setProperty("--lt-scene-glow", String(scenery.params.glow)); }
    else { delete root.dataset.backdrop; root.style.removeProperty("--lt-scene-glow"); }
    const bedKey = bed && bed.provider === "carbon-audio" ? JSON.stringify(bed.params) : "";
    if (bedKey !== lastBed) {
      const was = lastBed; lastBed = bedKey;
      try { if (bedKey) window.PK_ATMOSPHERE.setAmbience({ bed: bed.params.bed, level: bed.params.level, owner: "mythos" }); else if (was) window.PK_ATMOSPHERE.setAmbience({ bed: "silence", level: 0, owner: "mythos" }); } catch (_) { /* the provider's own problem */ }
    }
    if (mood) root.dataset.mood = mood.params.tone; else delete root.dataset.mood;
    root.style.setProperty("--lt-candle", candle ? String(candle.params.warmth) : "0");
    root.classList.toggle("lt-candle", !!candle);
    if (wx) setWeather(wx.params.kind, wx.params.strength); else setWeather("none", 0);
    if (scene && scene.provider === "carbon") {
      const key = JSON.stringify(scene.params);
      if (key !== lastScene) { lastScene = key; try { window.PK_ATMOSPHERE.setScene({ preset: scene.params.preset || "", intensity: scene.params.intensity, owner: "mythos", fictional: true }); } catch (_) { /* the provider's own problem */ } }
    } else if (lastScene) releaseScene();
    markFocus(false);
    if (!opt.fresh) return;
    const node = opt.node, motion = !still();
    offers(by("ui.offers"));
    for (const c of cues) {
      if (c.id === "sound.tone") tone(c.params.tone);
      if (!motion && (c.motion || "skip") === "skip") continue;
      if (c.id === "ui.banner") banner(c.params.text, c.params.tone);
      else if (c.id === "map.focus") { focusPlace = c.params.place || ""; markFocus(true); }
      else if (c.id === "effect.ripple") ripple(c.params.color);
      else if (c.id === "effect.quake") { root.style.setProperty("--lt-quake", (2 + 10 * (c.params.strength || 0)).toFixed(1) + "px"); flash(root.querySelector(".lt-story"), "lt-quaking", 700); }
      else if (c.id === "transition.chapter" && c.provider === "grok") { try { window.PK_TRANSITIONS.play({ style: c.params.style }); } catch (_) { /* ignore */ } }
      if (c.id === "transition.fade") { root.style.setProperty("--lt-fade", (c.params.ms || 600) + "ms"); flash(root, "lt-fading", c.params.ms || 600); }
      else if (c.id === "transition.rewind") flash(root.querySelector(".lt-story"), "lt-rewinding", 800);
      else if (c.id === "transition.travel" && c.provider === "grok") { try { window.PK_TRANSITIONS.play({ style: c.params.style }); } catch (_) { /* ignore */ } }
      else if (c.id === "dice.tumble" && node) node.querySelectorAll(".lt-dice").forEach((d) => flash(d, "lt-tumble", 900));
      else if (c.id === "seal.quest" && node) node.querySelectorAll(".lt-b-quest").forEach((d) => flash(d, "lt-sealing", 1400));
      else if (c.id === "pulse.rule" && node) node.querySelectorAll(".lt-b-rule").forEach((d) => flash(d, "lt-pulsing", 1200));
      else if (c.id === "card.event") flash(root.querySelector(".lt-event"), "lt-dealing", 900);
    }
  }
  /* a title card across the story: text only, polite to screen readers, gone after a few seconds */
  function banner(text, tone) {
    const b = root.querySelector(".lt-banner");
    if (!b || !text) return;
    b.replaceChildren(); const t = document.createElement("span"); t.textContent = String(text); b.append(t);
    b.dataset.tone = tone || "chapter"; b.hidden = false;
    flash(b, "lt-bannering", 2800);
    clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { b.hidden = true; }, 2800);
  }
  function ripple(color) {
    const r = root.querySelector(".lt-ripple");
    if (!r) return;
    r.dataset.color = color || "gold";
    flash(r, "lt-rippling", 1100);
  }
  /* the map's focus survives a redraw of the map until another place is focused or the world changes */
  function markFocus(fresh) {
    root.querySelectorAll(".lt-node.lt-focus").forEach((n) => n.classList.remove("lt-focus"));
    if (!focusPlace) return;
    root.querySelectorAll(".lt-node[data-place]").forEach((n) => {
      if (n.dataset.place.toLowerCase() !== focusPlace.toLowerCase()) return;
      n.classList.add("lt-focus");
      if (fresh) flash(n, "lt-focusing", 1600);
    });
  }
  /* a storyteller's next moves: buttons that only fill in a turn to preview (data-go), never commit one */
  function offers(cue) {
    const box = root.querySelector(".lt-offers");
    if (!box) return;
    box.replaceChildren();
    const moves = cue ? [cue.params.first, cue.params.second, cue.params.third].filter((x) => typeof x === "string" && x.trim()) : [];
    for (const m of moves) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "lt-offer"; b.dataset.go = m; b.textContent = m;
      b.setAttribute("aria-label", "Preview: " + m);
      box.append(b);
    }
    box.hidden = !moves.length;
  }
  function reset() { focusPlace = ""; offers(null); markFocus(false); }
  function attach(el) {
    root = el; sky = el.querySelector(".lt-sky");
    try { ctx = sky && sky.getContext ? sky.getContext("2d") : null; } catch (_) { ctx = null; }
    if (!ctx) sky = null;
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("resize", () => { if (sky) { sky.width = 0; wake(); } });
    window.addEventListener("scroll", () => { if (still()) wake(); }, { passive: true });
    window.addEventListener("hashchange", () => setTimeout(wake, 50));
    window.addEventListener("pagehide", release);
  }
  window.MYTHOS_STAGE = { attach, play, providers, toggleSound, reset, release, resume, get away() { return away; }, get focus() { return focusPlace; }, get soundOn() { return soundOn; }, get weather() { return { ...weather }; }, tone };
})();
