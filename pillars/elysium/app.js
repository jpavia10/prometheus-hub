/* Elysium · Retreat (V4.2): choose a quiet view, control sound and motion, hide the controls and bring them back. Nothing is
   scored, timed or counted. The choices stay in prometheus.elysium.prefs; whether the controls are hidden stays for this tab only
   (sessionStorage), so a reload keeps a quiet view quiet. Sound starts only from a tap or a key, and takes the hub's shared
   "ambience" audio focus (kit/audio-focus.mjs): music or practice in another pillar ducks it. Room actions: the lamp #rest,
   the water #sound, the garden #views. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const R = window.ELYSIUM_RETREAT;
  const S = store("elysium"), app = $("#app");
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const QUIET = "prometheus.elysium.quiet";
  let prefs = R.clamp(S.get("prefs", null), reduced());
  const save = () => S.set("prefs", prefs);

  /* ---------- sound ---------- */
  const ext = (() => { try { return document.createElement("audio").canPlayType('audio/webm; codecs="opus"') ? "webm" : "m4a"; } catch (_) { return "m4a"; } })();
  const audioBase = new URL("../../audio/town/", document.baseURI).href;
  const snd = { ctx: null, master: null, focus: null, lease: null, layers: new Map(), playing: false, loading: new Map() };
  const ramp = (g, v, t = 0.6) => { if (!g || !snd.ctx) return; const now = snd.ctx.currentTime; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(v, now + t); };
  async function layer(id) {
    if (snd.layers.has(id)) return snd.layers.get(id);
    if (snd.loading.has(id)) return snd.loading.get(id);
    const p = (async () => {
      const res = await fetch(audioBase + id + "." + ext); if (!res.ok) throw new Error(id);
      const buf = await snd.ctx.decodeAudioData(await res.arrayBuffer());
      const src = snd.ctx.createBufferSource(), g = snd.ctx.createGain(); src.buffer = buf; src.loop = true; g.gain.value = 0; src.connect(g).connect(snd.master);
      src.start(0, Math.random() * buf.duration);
      const L = { src, g }; snd.layers.set(id, L); return L;
    })();
    snd.loading.set(id, p);
    try { return await p; } finally { snd.loading.delete(id); }
  }
  async function applySound() {
    if (!snd.playing) return;
    ramp(snd.master, prefs.master);
    for (const s of R.SOUNDS) {
      const v = prefs.layers[s.id] || 0;
      if (v > 0) { try { const L = await layer(s.id); ramp(L.g, v); } catch (_) { toast(`${s.name} couldn't be loaded.`); } }
      else if (snd.layers.has(s.id)) ramp(snd.layers.get(s.id).g, 0);
    }
  }
  async function startSound() {
    try {
      if (!snd.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { toast("This browser can't play the sound."); return false; }
        snd.ctx = new AC(); snd.focus = snd.ctx.createGain(); snd.master = snd.ctx.createGain(); snd.master.gain.value = 0; snd.master.connect(snd.focus).connect(snd.ctx.destination);
      }
      await snd.ctx.resume();
    } catch (_) { return false; }
    snd.playing = true; prefs.sound = true; save();
    try {
      const F = await import(new URL("../../kit/audio-focus.mjs", document.baseURI).href), co = F.getSharedAudioFocus();
      co.setMuted(false);
      if (!snd.lease) snd.lease = co.acquire({ ownerId: "elysium", focusClass: "ambience", onUpdate: (d) => { if (d && snd.focus) { const now = snd.ctx.currentTime; snd.focus.gain.cancelScheduledValues(now); snd.focus.gain.linearRampToValueAtTime(d.gainMultiplier, now + (d.rampMs || 400) / 1000); } } });
    } catch (_) { /* no shared focus: play on our own */ }
    await applySound(); paintSoundState(); return true;
  }
  function stopSound(keepWanted) {
    snd.playing = false; if (!keepWanted) { prefs.sound = false; save(); }
    ramp(snd.master, 0, 0.5);
    if (snd.lease) { try { snd.lease.release(); } catch (_) {} snd.lease = null; }
    setTimeout(() => { if (!snd.playing && snd.ctx) snd.ctx.suspend().catch(() => {}); }, 700);
    paintSoundState();
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && snd.playing && !snd.stay) stopSound(true); });

  /* ---------- the page ---------- */
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Elysium">
      <button class="tab" type="button" role="tab" data-tab="views" aria-selected="true">The view</button>
      <button class="tab" type="button" role="tab" data-tab="sound" aria-selected="false">Sound</button>
    </div>
    <section id="el-views" class="el-pane" role="tabpanel" aria-label="The view"></section>
    <section id="el-sound" class="el-pane" role="tabpanel" aria-label="Sound" hidden></section>`;
  let tab = "views";
  const HASH = { views: "#views", sound: "#sound" };
  function switchTab(next) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    $("#el-views").hidden = next !== "views"; $("#el-sound").hidden = next !== "sound";
    if (!document.body.classList.contains("el-quiet") && location.hash !== HASH[next]) history.replaceState(null, "", HASH[next]);
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  /* the frame: the live view, and the button that hides everything else */
  const canvas = h("canvas.el-canvas", { role: "img", "aria-label": "" });
  const frame = h("div.el-frame", null, canvas,
    h("p.el-caption", { "aria-live": "polite" }),
    h("button.btn.el-quietbtn", { type: "button", id: "el-quiet", onclick: () => enterQuiet(true) }, "Just the view"));
  const hint = h("p.el-hint", { role: "status" });
  frame.append(hint);
  const view = window.ELYSIUM_VIEW.create(canvas);
  const pickers = h("div.el-views", { role: "radiogroup", "aria-label": "Choose a view" });
  const motion = h("div.el-seg", { role: "radiogroup", "aria-label": "Motion" });
  const toggles = h("div.el-toggles");
  const keptBox = h("div.el-kept");
  $("#el-views").append(h("div.glass.el-framebox", null, frame), h("div.glass.el-controls", null,
    h("h2.el-h", null, "Your places"), keptBox,
    h("h2.el-h", null, "Motion"), motion, toggles, h("p.fine", null, reduced() ? "Your device asks for reduced motion, so the view starts still. You can still choose to let it move." : "Gentle is a slow breath; Drifting lets the light and mist wander."),
    h("h2.el-h", null, "Views"), pickers));
  function paintViews() {
    pickers.replaceChildren(...R.VIEWS.map((v) => h("button.el-view" + (v.id === prefs.view ? ".on" : ""), { type: "button", role: "radio", "aria-checked": String(v.id === prefs.view), "data-view": v.id, onclick: () => choose(v.id) },
      h("img", { src: `../../art/worlds/world_${v.id}.webp`, alt: "", loading: "lazy", decoding: "async" }), h("span.el-vname", null, v.name), h("span.el-vnote", null, v.note))));
    motion.replaceChildren(...R.MOTIONS.map((m) => h("button.btn.quiet.small", { type: "button", role: "radio", "aria-checked": String(m.id === prefs.motion), "data-motion": m.id, onclick: () => { prefs.motion = m.id; save(); applyView(); paintViews(); } }, m.name)));
    toggles.replaceChildren(...[["parallax", "Move with my hand or the tilt of the phone"], ["light", "Lamps and windows glow"], ["mist", "Mist on the far planes"]].map(([k, label]) =>
      h("label.el-check", null, h("input", { type: "checkbox", "data-k": k, checked: prefs[k] ? "" : null, onchange: (e) => { prefs[k] = e.target.checked; save(); applyView(); } }), label)));
  }
  function applyView() {
    const v = R.VIEWS.find((x) => x.id === prefs.view);
    canvas.setAttribute("aria-label", `${v.name}: ${v.note}`);
    frame.querySelector(".el-caption").textContent = v.name;
    view.set({ speed: R.motionSpeed(prefs.motion), parallax: prefs.parallax, light: prefs.light, mist: prefs.mist });
    return view.show(v.id);
  }
  function choose(id) { prefs.view = id; save(); applyView(); paintViews(); paintKept(); }
  /* kept places: a view, its motion and a sound mix under a name, to come back to */
  const places = () => S.list("places");
  const KEEP = ["view", "motion", "parallax", "light", "mist", "master", "layers", "mix"];
  function paintKept() {
    const list = places(), name = h("input.el-name", { maxlength: "60", placeholder: R.VIEWS.find((v) => v.id === prefs.view).name, "aria-label": "Name for this place" });
    keptBox.replaceChildren(
      list.length ? h("div.el-chips", null, ...list.map((pl) => h("span.el-chip", { "data-place": pl.id },
        h("button.btn.quiet.small", { type: "button", onclick: () => { prefs = R.clamp({ ...prefs, ...pl.prefs, sound: prefs.sound }, reduced()); save(); paintViews(); paintSound(); applyView(); if (snd.playing) applySound(); toast(`Back in "${pl.name}".`); } }, pl.name),
        h("button.el-x", { type: "button", "aria-label": `Forget ${pl.name}`, onclick: () => forget(pl) }, "×")))) : h("p.fine", null, "Keep a view with its motion and sound under a name, to come back to it."),
      h("div.el-keep", null, name, h("button.btn.small", { type: "button", id: "el-keep", onclick: () => {
        const nm = (name.value.trim() || name.placeholder).slice(0, 60), snap = {}; for (const k of KEEP) snap[k] = k === "layers" ? { ...prefs.layers } : prefs[k];
        S.add("places", { name: nm, prefs: snap, at: new Date().toISOString() }); paintKept(); toast(`Kept "${nm}".`);
      } }, "Keep this place")));
  }
  function forget(pl) {
    S.set("places", places().filter((x) => x.id !== pl.id)); paintKept();
    const u = h("div.el-undo", { role: "status" }, h("span", null, `Forgot "${pl.name}".`), h("button.btn.small", { type: "button", onclick: () => { S.set("places", places().concat(pl)); u.remove(); paintKept(); } }, "Undo"));
    document.body.append(u); setTimeout(() => u.remove(), 9000);
  }

  /* ---------- sound panel ---------- */
  const soundBox = $("#el-sound");
  function paintSound() {
    const groups = [...new Set(R.SOUNDS.map((s) => s.group))];
    soundBox.replaceChildren(
      h("div.glass.el-soundhead", null,
        h("button.btn.el-play", { type: "button", id: "el-play", onclick: () => (snd.playing ? stopSound() : startSound()) }),
        h("label.el-master", { for: "el-master" }, h("span", null, "Volume"), h("input", { id: "el-master", type: "range", min: "0", max: "1", step: "0.05", value: String(prefs.master), oninput: (e) => { prefs.master = +e.target.value; save(); if (snd.playing) ramp(snd.master, prefs.master, 0.15); } })),
        h("p.fine.el-snote", null, "Field recordings of water, birds, wind and rain. The sound starts only when you ask for it and fades when this tab is hidden.")),
      h("div.glass.el-mixes", null, h("h2.el-h", null, "Mixes"), h("div.el-seg", { role: "radiogroup", "aria-label": "Mixes" }, ...R.MIXES.map((m) => h("button.btn.quiet.small", { type: "button", role: "radio", "aria-checked": String(prefs.mix === m.id), "data-mix": m.id, onclick: () => { prefs.layers = { ...m.layers }; prefs.mix = m.id; save(); paintSound(); applySound(); if (!snd.playing) startSound(); } }, m.name)),
        h("span.el-own", { hidden: prefs.mix !== "own" ? "" : null }, "Your own mix"))),
      h("div.el-groups", null, ...groups.map((g) => h("div.glass.el-group", null, h("h2.el-h", null, g), ...R.SOUNDS.filter((s) => s.group === g).map((s) => {
        const id = "el-l-" + s.id;
        return h("label.el-layer", { for: id }, h("span", null, s.name), h("input", { id, type: "range", min: "0", max: "1", step: "0.05", value: String(prefs.layers[s.id] || 0), "data-layer": s.id, "aria-valuetext": (prefs.layers[s.id] || 0) > 0 ? `${Math.round((prefs.layers[s.id] || 0) * 100)} percent` : "off",
          oninput: (e) => { const v = +e.target.value; if (v > 0) prefs.layers[s.id] = v; else delete prefs.layers[s.id]; prefs.mix = R.mixOf(prefs.layers); e.target.setAttribute("aria-valuetext", v > 0 ? `${Math.round(v * 100)} percent` : "off"); save(); paintMixState(); if (snd.playing) applySound(); } }));
      })))));
    paintSoundState();
  }
  function paintMixState() {
    soundBox.querySelectorAll("[data-mix]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mix === prefs.mix)));
    const own = soundBox.querySelector(".el-own"); if (own) own.hidden = prefs.mix !== "own";
  }
  function paintSoundState() {
    window.dispatchEvent(new Event("elysium:sound"));
    const b = $("#el-play"); if (b) { b.textContent = snd.playing ? "Sound off" : prefs.sound ? "Bring the sound back" : "Let the sound in"; b.setAttribute("aria-pressed", String(snd.playing)); }
    document.body.classList.toggle("el-playing", snd.playing);
  }

  /* ---------- just the view: everything else hidden until a tap or a key ---------- */
  let quietAt = 0, idle = 0;
  const shown = (msg) => { hint.textContent = msg; hint.classList.remove("gone"); clearTimeout(hint._t); hint._t = setTimeout(() => hint.classList.add("gone"), 3200); };
  function enterQuiet(byHand) {
    document.body.classList.add("el-quiet"); quietAt = performance.now();
    document.body.append(frame);   /* out of the glass panel, whose backdrop filter would trap a fixed child */
    try { sessionStorage.setItem(QUIET, "1"); } catch (_) {}
    if (byHand && document.documentElement.requestFullscreen && matchMedia("(pointer: coarse)").matches) document.documentElement.requestFullscreen().catch(() => {});
    shown(prefs.sound && !snd.playing ? "Tap to let the sound in. Tap again or press Esc for the controls." : "Tap anywhere or press any key for the controls.");
    view.frame();
    window.dispatchEvent(new Event("resize"));
  }
  function leaveQuiet() {
    document.body.classList.remove("el-quiet", "el-idle");
    $("#el-views .el-framebox").append(frame);
    try { sessionStorage.removeItem(QUIET); } catch (_) {}
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    hint.classList.add("gone");
    window.dispatchEvent(new Event("resize"));
    const b = $("#el-quiet"); if (b) b.focus({ preventScroll: false });
  }
  const onWake = (e) => {
    if (!document.body.classList.contains("el-quiet") || performance.now() - quietAt < 450) return;
    if (e.type === "keydown" && ["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
    if (prefs.sound && !snd.playing && e.type === "pointerdown") { e.preventDefault(); startSound().then((ok) => { if (ok) shown("Tap again or press Esc for the controls."); }); quietAt = performance.now(); return; }
    e.preventDefault(); leaveQuiet();
  };
  document.addEventListener("pointerdown", onWake, true);
  document.addEventListener("keydown", onWake, true);
  document.addEventListener("pointermove", () => { if (!document.body.classList.contains("el-quiet")) return; document.body.classList.remove("el-idle"); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add("el-idle"), 2500); }, { passive: true });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && document.body.classList.contains("el-quiet") && performance.now() - quietAt > 600) leaveQuiet(); });

  /* ---------- arriving ---------- */
  function route() {
    const hsh = location.hash;
    if (hsh === "#rest") { switchTab("views"); enterQuiet(false); return; }
    switchTab(hsh === "#sound" ? "sound" : "views");
    if (hsh) app.scrollIntoView({ block: "start" });
  }
  window.addEventListener("hashchange", route);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.el-room", { href: ref.href }, "The still garden"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  window.ELYSIUM = { get prefs() { return prefs; }, view, get sound() { return { playing: snd.playing, layers: [...snd.layers.keys()], ctx: snd.ctx && snd.ctx.state }; }, enterQuiet, leaveQuiet, choose, startSound, stopSound,
    mix(id) { const m = R.MIXES.find((x) => x.id === id); if (!m) return; prefs.mix = m.id; prefs.layers = { ...m.layers }; save(); paintSound(); return snd.playing ? applySound() : startSound(); },
    get awake() { return !!snd.stay; }, set awake(v) { snd.stay = !!v; } };
  paintViews(); paintSound(); paintKept(); applyView();
  let quietStored = false; try { quietStored = sessionStorage.getItem(QUIET) === "1"; } catch (_) {}
  if (quietStored && location.hash !== "#rest") { route(); enterQuiet(false); } else route();
})();
