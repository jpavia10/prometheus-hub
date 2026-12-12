/* Aetherium lab page (Claude, 12 Dec 2026). Review parameters for screenshots: ?preset=<id> ?maximal=1 ?act=<0-5> ?t=<seconds>
   ?still=1 (one frame, the review shots use this) ?ui=0 (hide controls) ?edit=1 (open the editor) ?flash=1 ?boom=<seconds>. */
import { createAetherium, supported } from "../../kit/aetherium/engine.js";
import { PRESETS, LAYERS, LAYER_LABELS, ACTS } from "../../kit/aetherium/presets.js";
import { clean, fromPreset, list, save, remove, exportJson, importJson } from "../../kit/aetherium/compositions.js";

const $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const still = q.get("still") === "1";
const canvas = $("#sky");
let store; try { store = localStorage; } catch { store = { getItem: () => null, setItem: () => {} }; }

if (!supported()) { $(".fallback").hidden = false; canvas.remove(); document.body.dataset.aethReady = "fallback"; throw new Error("no WebGL2"); }

const A = createAetherium(canvas, { still });
let comp = fromPreset(PRESETS[q.get("preset")] ? q.get("preset") : "agora");
A.set(comp);

// ---- presets ----
const chips = $("#chips");
for (const [id, p] of Object.entries(PRESETS)) {
  const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("role", "option"); b.dataset.id = id;
  const sw = document.createElement("i"); sw.style.background = `linear-gradient(160deg, ${p.palette[0]}, ${p.palette[1]} 45%, ${p.palette[2]} 75%, ${p.palette[3]})`;
  b.append(sw, document.createTextNode(p.name));
  b.onclick = () => { setMaximal(false); comp = fromPreset(id); A.set(comp); sync(); };
  chips.append(b);
}
function sync() {
  for (const c of chips.children) c.setAttribute("aria-selected", String(!A.maximalOn && c.dataset.id === comp.preset));
  $("#cname").value = comp.name;
  buildEditor();
}

// ---- maximal ----
const maxBtn = $("#maximal");
function setMaximal(on) { A.maximal(on); maxBtn.setAttribute("aria-pressed", String(on)); if (!on) $("#actname").textContent = ""; sync(); }
maxBtn.onclick = () => setMaximal(!A.maximalOn);
if (q.get("maximal") === "1") { A.maximal(true); maxBtn.setAttribute("aria-pressed", "true"); }
if (q.has("act")) { const k = Math.max(0, Math.min(ACTS.length - 1, Number(q.get("act")) || 0)); A.time(ACTS.slice(0, k).reduce((s, a) => s + a.secs, 0) + 6); }

// ---- sound (only from a tap) ----
let sound = null;
$("#sound").onclick = async () => {
  if (!sound) { const { createSound } = await import("../../kit/aetherium/audio.js"); sound = createSound(); }
  if (sound.on) { sound.stop(); $("#sound").textContent = "Sound off"; $("#sound").setAttribute("aria-pressed", "false"); }
  else { await sound.start(); $("#sound").textContent = "Sound on"; $("#sound").setAttribute("aria-pressed", "true"); }
};
$("#music").onchange = async (e) => { const f = e.target.files[0]; if (!f) return;
  if (!sound) { const { createSound } = await import("../../kit/aetherium/audio.js"); sound = createSound(); }
  if (!sound.on) $("#sound").click(); await sound.playFile(f); };

$("#fw").onclick = () => A.fireworks(4);
$("#boom").onclick = () => A.boom(.5, .55);
$("#full").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()).catch?.(() => {});

// ---- hide / show controls ----
const hide = (on) => document.body.classList.toggle("hidden-ui", on);
$("#hide").onclick = () => hide(true);
if (q.get("ui") === "0") hide(true);
canvas.addEventListener("pointerdown", (e) => { if (document.body.classList.contains("hidden-ui") && e.detail >= 1) { /* first tap shows controls again */ } });
canvas.addEventListener("click", () => { if (document.body.classList.contains("hidden-ui")) hide(false); });
addEventListener("keydown", (e) => {
  if (e.target.closest("input, textarea")) return;
  if (e.key === "Escape") { $("#sheet").hidden = true; $("#edit").setAttribute("aria-expanded", "false"); hide(false); }
  if (e.key === "h") hide(!document.body.classList.contains("hidden-ui"));
  if (e.key === "m") setMaximal(!A.maximalOn);
  if (e.key === "f") $("#full").click();
});
const pt = (e, down) => { const r = canvas.getBoundingClientRect(); A.pointer((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, down); };
canvas.addEventListener("pointermove", (e) => pt(e, e.buttons > 0));
canvas.addEventListener("pointerdown", (e) => pt(e, true));
canvas.addEventListener("pointerup", (e) => pt(e, false));

// ---- editor ----
const slider = (label, value, min, max, stepv, on) => {
  const row = document.createElement("label"); row.className = "slider";
  const inp = document.createElement("input"); inp.type = "range"; inp.min = min; inp.max = max; inp.step = stepv; inp.value = value;
  inp.oninput = () => on(Number(inp.value)); row.append(document.createTextNode(label), inp); return row;
};
function edited() { if (A.maximalOn) setMaximal(false); comp = clean(comp); A.set(comp); }
function buildEditor() {
  if ($("#sheet").hidden) return;
  const ly = $("#layers"); ly.replaceChildren(...LAYERS.map((k) => slider(LAYER_LABELS[k], comp.layers[k], 0, 1.5, .05, (v) => { comp.layers[k] = v; edited(); })));
  const pal = $("#palette"); pal.replaceChildren(...comp.palette.map((c, i) => {
    const l = document.createElement("label"), inp = document.createElement("input"); inp.type = "color"; inp.value = c;
    inp.oninput = () => { comp.palette[i] = inp.value; edited(); }; l.append(inp, ["Sky", "Horizon", "Glow A", "Glow B", "Light"][i]); return l; }));
  $("#light").replaceChildren(slider("Sun height", comp.sun[0], -20, 60, 1, (v) => { comp.sun[0] = v; edited(); }), slider("Sun direction", comp.sun[1], 0, 360, 1, (v) => { comp.sun[1] = v; edited(); }));
  $("#finish").replaceChildren(
    slider("Exposure", comp.fx.exposure, .3, 2.5, .05, (v) => { comp.fx.exposure = v; edited(); }), slider("Bloom", comp.fx.bloom, 0, 2.5, .05, (v) => { comp.fx.bloom = v; edited(); }),
    slider("Colour fringe", comp.fx.aberration, 0, 2, .05, (v) => { comp.fx.aberration = v; edited(); }), slider("Film grain", comp.fx.grain, 0, .15, .005, (v) => { comp.fx.grain = v; edited(); }),
    slider("Vignette", comp.fx.vignette, 0, 1, .05, (v) => { comp.fx.vignette = v; edited(); }), slider("Speed", comp.motion.speed, 0, 3, .05, (v) => { comp.motion.speed = v; edited(); }),
    slider("Wind", comp.motion.wind, 0, 1.5, .05, (v) => { comp.motion.wind = v; edited(); }));
  renderSaved();
}
function renderSaved() {
  const ul = $("#saved"); ul.replaceChildren(...list(store).map((c) => {
    const li = document.createElement("li"), s = document.createElement("span"); s.textContent = c.name;
    const load = document.createElement("button"); load.type = "button"; load.textContent = "Open"; load.onclick = () => { setMaximal(false); comp = clean(c); A.set(comp); sync(); };
    const del = document.createElement("button"); del.type = "button"; del.textContent = "Delete"; del.onclick = () => { remove(store, c.id); renderSaved(); };
    li.append(s, load, del); return li; }));
}
$("#edit").onclick = () => { const sh = $("#sheet"); sh.hidden = !sh.hidden; $("#edit").setAttribute("aria-expanded", String(!sh.hidden)); buildEditor(); };
$("#close").onclick = () => $("#edit").click();
$("#cname").oninput = (e) => { comp.name = e.target.value; };
$("#save").onclick = () => { save(store, comp); renderSaved(); };
$("#export").onclick = () => {
  const blob = new Blob([exportJson([comp, ...list(store)])], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "aetherium-skies.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$("#import").onchange = async (e) => { const f = e.target.files[0]; if (!f) return;
  try { const comps = importJson(await f.text()); comps.forEach((c) => save(store, c)); if (comps[0]) { comp = comps[0]; A.set(comp); sync(); } } catch { alert("That file is not an Aetherium sky."); } };
if (q.get("edit") === "1") { $("#sheet").hidden = false; $("#edit").setAttribute("aria-expanded", "true"); }
sync();

// ---- run ----
let lastAct = -1, lastT = performance.now();
function tick() {
  if (A.maximalOn) { const a = A.act(); if (a && a.act !== lastAct) { lastAct = a.act; $("#actname").textContent = a.name; } }
  if (sound && sound.on) { const now = performance.now(); A.audio(sound.update(A.current(), (now - lastT) / 1000, A.events())); lastT = now; } else A.events();
  requestAnimationFrame(tick);
}
if (still) {
  A.stillFrame(q.has("act") ? A.time() : Number(q.get("t") || 14), { flash: q.get("flash") === "1", boom: q.has("boom") ? Number(q.get("boom")) : 0 });
  if (A.maximalOn) $("#actname").textContent = A.act().name;
} else {
  if (q.has("t")) A.time(Number(q.get("t")));
  A.warm(2); A.start(); tick();
}
document.body.dataset.aethReady = "1";
