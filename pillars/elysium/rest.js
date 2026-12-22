/* Elysium · a rest (21 Dec 2026): the whole screen is the painting, it leans in to the lamp, and the flame leads the breathing: up as you
   breathe in, down as you let go. A few words at the start, then none. It ends by itself, without a bell, a score or a record of it.
   The screen stays awake for it. Also what this place offers: rests, sounds and places to be, on shelves. */
(function () {
  "use strict";
  const E = window.ELYSIUM, R = window.ELYSIUM_RETREAT, h = PK.h; if (!E || !PK.place) return;
  const IN = 4, OUT = 6, A = { breath: null, resting: false, lit: true, place: null, light: () => {} }; let PL = null, t0 = 0, len = 0, raf = 0, said = "", lock = null, sleep = false, startedSound = false, fade = 0;
  /* breath(t): 0 empty to 1 full, four seconds in and six out, eased at both ends like a chest */
  A.breathAt = (t) => { const c = t % (IN + OUT), e = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x); return c < IN ? e(c / IN) : 1 - e((c - IN) / OUT); };
  const words = h("p.el-words", { "aria-live": "polite" }), night = h("div.el-night", { "aria-hidden": "true" }), over = h("div.el-rest", { hidden: true, role: "dialog", "aria-label": "A rest. Tap to end it.", tabindex: "-1" }, night, words);
  document.body.append(over);
  const say = (t) => { if (t === said) return; said = t; words.classList.remove("on"); setTimeout(() => { words.textContent = t; if (t) words.classList.add("on"); }, 700); };
  const awake = async (on) => { try { if (on && navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); else if (lock) { await lock.release(); lock = null; } } catch (_) { lock = null; } };
  function begin(minutes, o = {}) {
    if (A.resting) return; A.resting = true; A.light(true); len = minutes * 60; sleep = !!o.sleep; t0 = performance.now() + 2600; over.hidden = false; said = "x"; scrollTo({ top: 0, behavior: PK.reduced() ? "auto" : "smooth" });
    document.body.classList.add("el-resting", "pk-world-peek"); over.focus({ preventScroll: true }); say(sleep ? "Nothing to do now" : "Let the flame set the pace"); awake(true);
    try { if (document.documentElement.requestFullscreen && matchMedia("(pointer: coarse)").matches) document.documentElement.requestFullscreen().catch(() => {}); } catch (_) { /* not here */ }
    if (o.sound && !E.sound.playing) { startedSound = true; E.startSound(); } if (sleep) E.awake = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(beat);
  }
  function beat(now) {
    raf = 0; if (!A.resting) return; raf = requestAnimationFrame(beat); const t = (now - t0) / 1000, W = window.PKWorld && PKWorld.state;
    if (W) { const goal = sleep ? 1.5 : 1.34; W.push = (W.push || 1) + (goal - (W.push || 1)) * 0.012; W.band = 0.56; }
    if (t < 0) { A.breath = 0.25; return; } A.breath = A.breathAt(t); const c = t % (IN + OUT), n = Math.floor(t / (IN + OUT));
    if (t > len) { finish(); return; } if (sleep) { night.style.opacity = String(Math.min(0.93, Math.max(0, (t - 60) / Math.max(120, len - 240)) * 0.93)); if (n >= 3) say(""); else say(c < IN - 0.7 ? "In" : c < IN + OUT - 0.7 ? "and out" : said); return; }
    if (n < 3) say(c < IN - 0.7 ? "Breathe in" : c < IN + OUT - 0.7 ? "and out" : said); else if (len - t < 8) say("That's all"); else say("");
  }
  function finish() { A.breath = null; if (sleep) { E.awake = false; if (E.sound.playing) E.stopSound(); A.light(false); awake(false); t0 = performance.now() + 1e9; return; } say("Stay as long as you like"); t0 = performance.now() + 1e9; }
  function end() {
    if (!A.resting) return; A.resting = false; A.breath = null; cancelAnimationFrame(raf); raf = 0; over.hidden = true; night.style.opacity = "0"; words.classList.remove("on"); document.body.classList.remove("el-resting", "pk-world-peek"); awake(false); E.awake = false;
    if (startedSound && E.sound.playing) E.stopSound(); startedSound = false; try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (_) { /* fine */ }
    const W = window.PKWorld && PKWorld.state; if (W) { const back = () => { W.push += (1 - W.push) * 0.09; if (W.push > 1.003 && !A.resting) requestAnimationFrame(back); else if (!A.resting) W.push = 1; }; W.band = null; back(); } const b = document.querySelector(".place-go"); if (b) b.focus({ preventScroll: true });
  }
  over.addEventListener("click", () => { if (performance.now() - t0 > -1600 || t0 > performance.now() + 1e6) end(); }); document.addEventListener("keydown", (e) => { if (A.resting && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); end(); } }, true);
  A.touched = () => { if (PL) PL.refresh(); };

  const pic = (id) => ({ src: `thumbs/${id}.webp` }), hour = new Date().getHours(), late = hour >= 21 || hour < 5;
  const RESTS = [["one", 1, "A minute", "Six breaths. Anywhere"], ["two", 2, "Two minutes", "Between one thing and the next"], ["five", 5, "Five minutes", "When it has been a day"], ["ten", 10, "Ten minutes", "Lie down for this one"], ["sleep", 30, "Until you sleep", "It darkens as you do"]];
  /* a rest's picture: its breaths as rings of lamplight, one for each */
  const rings = (m, dark) => ({ sig: "r" + m, draw(g, w, ht, I) { const b = g.createRadialGradient(w / 2, ht * 0.56, 0, w / 2, ht * 0.56, w * 0.75); b.addColorStop(0, dark ? "#2a2438" : "#5b3c22"); b.addColorStop(0.5, dark ? "#151527" : "#2b2325"); b.addColorStop(1, "#0b1420"); g.fillStyle = b; g.fillRect(0, 0, w, ht); const n = Math.min(16, 3 + m); for (let i = n; i > 0; i--) { g.strokeStyle = `rgba(255,205,128,${(dark ? 0.05 : 0.09) + 0.3 * Math.pow(1 - i / (n + 1), 1.6)})`; g.lineWidth = 1.6; g.beginPath(); g.arc(w / 2, ht * 0.56, 16 + i * (w * 0.5 / n), 0, 7); g.stroke(); } I.halo(g, w / 2, ht * 0.5, 70, [255, 190, 100], dark ? 0.35 : 0.7); g.save(); g.translate(w / 2, ht * 0.6); g.scale(54, 54); for (const [k, c] of [[1, "rgba(255,190,90,.9)"], [0.66, "#fffbe8"]]) { g.save(); g.scale(k, k); g.beginPath(); g.moveTo(-0.13, 0); g.bezierCurveTo(-0.34, -0.25, -0.18, -0.55, 0, -1); g.bezierCurveTo(0.18, -0.55, 0.34, -0.25, 0.13, 0); g.closePath(); g.fillStyle = c; g.fill(); g.restore(); } g.restore(); } });
  const MIXART = { garden: "demeter", water: "odyssey", evening: "polis", rain: "rain-night", falls: "atlas", storm: "storm-night", snow: "snow-night", pond: "aegis" }, go = (id) => { E.choose(id); E.enterQuiet(true); };
  const SETS = [["water", "By the water", ["elysium", "odyssey", "atlas", "aegis", "archimedes"]], ["far", "High up, far away", ["aether", "icarus", "observatory"]], ["warm", "Somewhere warm", ["hearth", "piano", "calliope", "iris"]]];
  A.place = function (scene) {
    PL = PK.place({
      scene,
      now() {
        const s = E.sound.playing; if (!A.lit) return { kicker: "The lamp is out", title: "Quiet, then", sub: "Touch the wick to light it again.", action: "Light the lamp", go: () => { A.light(true); PL.refresh(); }, also: { label: s ? "Sound off" : "Sound on", go: () => (s ? E.stopSound() : E.startSound()) } };
        return late ? { kicker: "It's late", title: "Until you sleep", sub: "The lamp breathes with you, then the room goes dark.", action: "Begin", go: () => begin(30, { sleep: true, sound: s || E.prefs.sound }), also: { label: s ? "Sound off" : "Sound on", go: () => (s ? E.stopSound() : E.startSound()) } }
          : { kicker: "When you have a moment", title: "Two minutes by the lamp", sub: "The flame rises and falls. Breathe with it.", action: "Begin", go: () => begin(2, { sound: s }), also: { label: s ? "Sound off" : "Sound on", go: () => (s ? E.stopSound() : E.startSound()) } };
      },
      shelves() {
        const s = E.sound.playing, p = E.prefs;
        return [{ id: "rest", title: "Rest a while", items: RESTS.map(([id, m, t, sub]) => ({ id, title: t, sub, art: rings(m, id === "sleep"), open: () => begin(m, { sleep: id === "sleep", sound: s }) })) },
          { id: "sound", title: "Something to listen to", note: "Mix your own further down", shape: "wide", items: R.MIXES.map((m) => ({ id: m.id, title: m.name, art: pic(MIXART[m.id] || "elysium"), on: s && p.mix === m.id ? true : undefined, tag: s && p.mix === m.id ? "Playing" : undefined, open: () => { if (E.sound.playing && E.prefs.mix === m.id) E.stopSound(); else E.mix(m.id); } })) },
          ...SETS.map(([id, title, l], i) => ({ id, title, note: i ? "" : "Fills the screen. Tap to come back", shape: "wide", items: l.map((v) => R.VIEWS.find((x) => x.id === v)).filter(Boolean).map((v) => ({ id: v.id, title: v.name, sub: v.note, art: pic(v.id), open: () => go(v.id) })) }))];
      },
      desk: { title: "Make it yours", note: "Choose a view, how it moves, and every sound in it" }
    });
    window.addEventListener("elysium:sound", () => PL.refresh()); return PL;
  };
  A.begin = begin; A.end = end; window.ELYSIUM_REST = A;
})();
