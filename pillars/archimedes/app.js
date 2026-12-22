/* Archimedes · Workshop (V4.2): adjust a physical model, measure its response, compare two trials and reset.
   Two models from the lifting mill (models.js): the Archimedes screw and the balance. The bench (prometheus.archimedes.bench)
   keeps each model's settings and the two trials being compared, so a reload comes back to the same bench; trials
   (prometheus.archimedes.trials) are recorded on purpose. Room actions: the screw #screw, the balance #balance, the outflow #trials. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const M = window.ARCHIMEDES_MODELS;
  const S = store("archimedes"), app = $("#app");
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const trials = () => S.list("trials");
  const bench = () => { const b = S.get("bench", null) || {}; return { screw: M.clamp("screw", b.screw), lever: M.clamp("lever", b.lever), picks: Array.isArray(b.picks) ? b.picks.slice(0, 2) : [] }; };
  const saveBench = (b) => S.set("bench", b);
  const NAMES = { screw: "The screw", lever: "The balance" };
  const fmt = (v, d = 2) => v == null ? "—" : typeof v === "number" ? (Math.round(v * 10 ** d) / 10 ** d).toLocaleString(undefined, { maximumFractionDigits: d }) : String(v);
  const A_COL = "#7fd1ff", B_COL = "#ffb36b";

  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Archimedes">
      <button class="tab" type="button" role="tab" data-tab="screw" aria-selected="true">The screw</button>
      <button class="tab" type="button" role="tab" data-tab="lever" aria-selected="false">The balance</button>
      <button class="tab" type="button" role="tab" data-tab="trials" aria-selected="false">Trials</button>
    </div>
    <section id="ar-screw" class="ar-pane" role="tabpanel" aria-label="The screw"></section>
    <section id="ar-lever" class="ar-pane" role="tabpanel" aria-label="The balance" hidden></section>
    <section id="ar-trials" class="ar-pane" role="tabpanel" aria-label="Trials" hidden></section>`;
  const HASH = { screw: "#screw", lever: "#balance", trials: "#trials" };
  let tab = "screw";
  function switchTab(next, quiet) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    for (const k of ["screw", "lever", "trials"]) $("#ar-" + k).hidden = k !== next;
    if (!quiet && location.hash !== HASH[next]) history.replaceState(null, "", HASH[next]);   /* arriving at the painting leaves the address alone */
    paint();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  function paint() { stopAnim(); if (tab === "trials") paintTrials(); else paintModel(tab); }

  /* ---------- a small line chart (SVG) ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const sv = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); for (const c of kids) if (c != null) e.append(c); return e; };
  function chart({ series, x0, x1, xlabel, ylabel, marks, title }) {
    const W = 320, H = 150, L = 40, R = 10, T = 12, B = 30;
    const all = series.flatMap((s) => s.values).filter(Number.isFinite);
    let lo = Math.min(0, ...all), hi = Math.max(0, ...all); if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    const X = (i, n) => L + ((W - L - R) * i) / Math.max(1, n - 1), Y = (v) => T + ((H - T - B) * (hi - v)) / (hi - lo);
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "ar-chart", role: "img", "aria-label": title });
    svg.append(sv("line", { x1: L, x2: W - R, y1: Y(0), y2: Y(0), class: "ar-zero" }));
    svg.append(sv("text", { x: 4, y: T + 4, class: "ar-tick" }, document.createTextNode(fmt(hi, 1))), sv("text", { x: 4, y: H - B, class: "ar-tick" }, document.createTextNode(fmt(lo, 1))));
    svg.append(sv("text", { x: L, y: H - 8, class: "ar-tick" }, document.createTextNode(String(x0))), sv("text", { x: W - R, y: H - 8, class: "ar-tick", "text-anchor": "end" }, document.createTextNode(String(x1))));
    svg.append(sv("text", { x: (L + W - R) / 2, y: H - 8, class: "ar-tick", "text-anchor": "middle" }, document.createTextNode(xlabel)));
    svg.append(sv("text", { x: 4, y: T + 15, class: "ar-tick ar-unit" }, document.createTextNode(ylabel)));
    series.forEach((s, k) => svg.append(sv("polyline", { points: s.values.map((v, i) => `${X(i, s.values.length).toFixed(1)},${Y(v).toFixed(1)}`).join(" "), fill: "none", stroke: s.color, "stroke-width": k ? "2" : "3", "stroke-dasharray": k && series.length > 1 ? "6 4" : null, "stroke-linejoin": "round", "data-series": s.key || "" })));
    for (const m of marks || []) {   /* where a trial sits on its curve */
      const x = X(m.i, m.n), v = m.values[m.i];
      svg.append(sv("line", { x1: x, x2: x, y1: T, y2: H - B, class: "ar-mark", stroke: m.color }), sv("circle", { cx: x, cy: Y(v), r: 4, fill: m.color, "data-mark": m.key || "" }));
    }
    return svg;
  }
  /* series: [{ values, color, key, angle? }]; a screw series marks the trial's own inclination on its curve */
  const responseChart = (model, series) => model === "lever"
    ? chart({ series, x0: "0 s", x1: "3 s", xlabel: "after release", ylabel: "tilt °", title: "Tilt of the beam over three seconds after release" })
    : chart({ series, x0: "10°", x1: "60°", xlabel: "inclination", ylabel: "L/min", marks: series.filter((s) => s.angle != null).map((s) => ({ i: s.angle - 10, n: 51, values: s.values, color: s.color, key: s.key })), title: "Flow at every inclination from 10 to 60 degrees, other settings fixed; a dot marks each trial's own inclination" });

  /* ---------- the model panes ---------- */
  let anim = 0;
  const stopAnim = () => { if (anim) cancelAnimationFrame(anim); anim = 0; };
  let undoReset = null;
  function paintModel(model) {
    const box = $("#ar-" + model), b = bench(), s = b[model], spec = M.MODELS[model].spec;
    const canvas = h("canvas.ar-view", { tabindex: "-1", "aria-label": model === "lever" ? "The balance: drag the load, the effort or the pivot along the beam" : "The screw, side view: water pockets between the blades" });
    const meas = h("dl.ar-meas"), resp = h("div.ar-resp");
    const ctrls = h("div.ar-ctrls", null, ...spec.fields.map((f) => {
      const id = `ar-${model}-${f.k}`, out = h("output.ar-val", { for: id }, fmt(s[f.k]) + (f.unit && f.unit !== "ratio" ? " " + shortUnit(f.unit) : ""));
      const inp = h("input", { id, type: "range", min: String(f.lo), max: String(f.hi), step: String(f.step), value: String(s[f.k]), "data-k": f.k, "aria-valuetext": `${s[f.k]} ${f.unit}` });
      inp.addEventListener("input", () => set(model, f.k, +inp.value));
      return h("label.ar-ctl", { for: id }, h("span.ar-lab", null, f.label, out), inp);
    }));
    const label = h("input.ar-name", { maxlength: "80", placeholder: "Name this trial (optional)", "aria-label": "Name this trial" });
    const acts = h("div.ar-acts", null, label,
      h("button.btn", { type: "button", id: `ar-record-${model}`, onclick: () => record(model, label) }, "Record this trial"),
      h("button.btn.quiet", { type: "button", id: `ar-reset-${model}`, onclick: () => reset(model) }, "Reset the model"));
    box.replaceChildren(h("div.ar-grid", null, h("div.glass.ar-viewbox", null, canvas, h("p.fine.ar-hint", null, model === "lever" ? "Drag the load, the effort or the pivot. Or use the sliders and arrow keys." : "Change the angle, pitch or speed and watch the pockets of water.")), h("div.glass.ar-side", null, ctrls, acts)),
      h("div.ar-grid", null, h("div.glass.ar-measbox", null, h("h2.ar-h", null, "What the model does"), meas), h("div.glass.ar-respbox", null, h("h2.ar-h", null, model === "lever" ? "Tilt after release" : "Flow against inclination"), resp)));
    const view = { canvas, meas, resp, ctrls, model };
    update(view);
    if (model === "lever") dragLever(view);
    current = view;
  }
  let current = null;
  const shortUnit = (u) => ({ "m from the left end": "m", "turns per minute": "rpm", "m per turn": "m/turn", degrees: "°" }[u] || u);
  function set(model, k, v) {
    const b = bench(); b[model] = M.clamp(model, { ...b[model], [k]: v }); saveBench(b);
    if (current && current.model === model) { syncControls(current, b[model]); update(current); }
  }
  function syncControls(view, s) {
    const spec = M.MODELS[view.model].spec;
    for (const f of spec.fields) {
      const inp = view.ctrls.querySelector(`input[data-k="${f.k}"]`), out = inp && inp.closest(".ar-ctl").querySelector("output");
      if (!inp) continue;
      if (+inp.value !== s[f.k]) inp.value = String(s[f.k]);
      inp.setAttribute("aria-valuetext", `${s[f.k]} ${f.unit}`);
      out.textContent = fmt(s[f.k]) + (f.unit && f.unit !== "ratio" ? " " + shortUnit(f.unit) : "");
    }
  }
  function update(view) {
    const s = bench()[view.model], m = M.MODELS[view.model].measure(s);
    view.m = m; view.s = s;
    const rows = view.model === "lever" ? [
      ["Which way it tips", m.tips === "balanced" ? "It balances" : m.tips === "left" ? "The left side goes down" : "The right side goes down"],
      ["Torque at level", `${fmt(m.torque)} N·m`],
      ["Effort that would balance it", m.effortNeeded == null ? "The effort hangs at the pivot" : m.effortNeeded < 0 ? "None: the effort would have to push up" : `${fmt(m.effortNeeded)} kg where the effort hangs`],
      ["Spring scale to hold it level", m.holdForce == null ? "—" : `${fmt(m.holdForce, 1)} N where the effort hangs`],
      ["Arm ratio (effort ÷ load)", m.armRatio == null ? "—" : fmt(m.armRatio)],
      ["Reaches the stop after", m.hit == null ? (m.tips === "balanced" ? "It stays level" : "It does not reach the stop in 3 s") : `${fmt(m.hit)} s`],
    ] : [
      ["Flow", m.steep ? "None: too steep for this pitch, no buckets form" : `${fmt(m.flowLmin, 1)} L/min`],
      ["One bucket holds", `${fmt(m.bucketL)} L (${fmt(m.fill * 100, 1)} % of the space between two blades)`],
      ["Lift", `${fmt(m.lift)} m`],
      ["Power to lift the water", `${fmt(m.power, 1)} W, without losses`],
      ["Usual top speed for this diameter", `${fmt(m.rpmLimit, 1)} rpm` + (m.fast ? " (this is faster)" : "")],
    ];
    view.meas.replaceChildren(...rows.flatMap(([k, v]) => [h("dt", null, k), h("dd", { "data-m": k }, v)]));
    view.resp.replaceChildren(responseChart(view.model, [{ values: m.trace || m.curve, color: A_COL, key: "now", angle: view.model === "screw" ? s.angle : null }]));
    play(view);
  }
  /* ---------- drawing ---------- */
  function size(canvas) {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * dpr)), hh = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
    return { g: canvas.getContext("2d"), w, h: hh, dpr };
  }
  function play(view) {
    stopAnim();
    const t0 = performance.now(), still = reduce();
    const frame = (now) => {
      if (!view.canvas.isConnected) return;
      const t = still ? 1e6 : (now - t0) / 1000;
      if (view.model === "lever") drawLever(view, t); else drawScrew(view, t);
      if (!still) anim = requestAnimationFrame(frame);
    };
    anim = requestAnimationFrame(frame);
  }
  function leverGeom(w, hh, s) { const pad = 36 * (w / Math.max(1, w)), x0 = w * 0.08, x1 = w * 0.92, y = hh * 0.46; return { x0, x1, y, px: x0 + ((x1 - x0) * s.pivot) / M.BEAM, k: (x1 - x0) / M.BEAM, pad }; }
  function drawLever(view, t) {
    const { g, w, h: hh, dpr } = size(view.canvas), s = view.s, m = view.m, G = leverGeom(w, hh, s);
    const tr = m.trace, idx = Math.min(tr.length - 1, Math.floor(t * 30)), ang = (tr[idx] * Math.PI) / 180;
    view.angle = ang;
    g.clearRect(0, 0, w, hh);
    g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(0, hh * 0.86, w, hh * 0.14);
    /* the fulcrum */
    g.fillStyle = "#c9b48a"; g.beginPath(); g.moveTo(G.px, G.y + 4 * dpr); g.lineTo(G.px - 22 * dpr, hh * 0.86); g.lineTo(G.px + 22 * dpr, hh * 0.86); g.closePath(); g.fill();
    g.save(); g.translate(G.px, G.y); g.rotate(ang);
    const bx = (x) => (x - s.pivot) * G.k;
    g.fillStyle = "#e8dcc0"; g.fillRect(bx(0), -5 * dpr, bx(M.BEAM) - bx(0), 10 * dpr);
    g.fillStyle = "rgba(0,0,0,.35)"; for (let x = 0; x <= M.BEAM + 1e-9; x += 0.25) g.fillRect(bx(x) - 0.5 * dpr, -5 * dpr, 1 * dpr, x % 1 === 0 ? 10 * dpr : 5 * dpr);
    const block = (x, mass, col, name) => {
      const side = Math.max(14, Math.min(46, 10 + Math.sqrt(mass) * 8)) * dpr, X = bx(x);
      g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 1.5 * dpr; g.beginPath(); g.moveTo(X, 5 * dpr); g.lineTo(X, 26 * dpr); g.stroke();
      g.save(); g.translate(X, 26 * dpr); g.rotate(-ang);   // the weight hangs straight down
      g.fillStyle = col; g.fillRect(-side / 2, 0, side, side);
      g.fillStyle = "#0b0f18"; g.font = `600 ${11 * dpr}px Outfit, system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(`${mass} kg`, 0, side / 2); g.fillStyle = "#e7ecf5"; g.fillText(name, 0, side + 12 * dpr); g.restore();
    };
    if (s.loadM > 0) block(s.loadX, s.loadM, "#ffb36b", "load");
    if (s.effortM > 0) block(s.effortX, s.effortM, "#7fd1ff", "effort");
    g.restore();
    g.fillStyle = "#e7ecf5"; g.font = `500 ${11 * dpr}px Outfit, system-ui, sans-serif`; g.textAlign = "left";
    g.fillText(`${(ang * 180 / Math.PI).toFixed(1)}°`, 10 * dpr, 16 * dpr);
  }
  function drawScrew(view, t) {
    const { g, w, h: hh, dpr } = size(view.canvas), s = view.s, m = view.m;
    g.clearRect(0, 0, w, hh);
    const th = (s.angle * Math.PI) / 180, len = Math.min(w * 0.86, (hh * 0.8) / Math.max(0.2, Math.sin(th)) * 0.95), R = Math.max(14 * dpr, Math.min(hh * 0.16, len * s.radius / s.length * 1.4));
    const ox = w * 0.07, oy = hh * 0.9;
    /* the lower pool and the upper trough */
    g.fillStyle = "rgba(90,160,220,.35)"; g.fillRect(0, oy - 6 * dpr, ox + 60 * dpr, hh - oy + 6 * dpr);
    const tx = ox + Math.cos(th) * len, ty = oy - Math.sin(th) * len;
    g.fillStyle = "rgba(200,180,140,.35)"; g.fillRect(tx - 10 * dpr, ty - R * 0.4, w - tx + 10 * dpr, R * 0.5);
    g.save(); g.translate(ox, oy); g.rotate(-th);
    g.fillStyle = "rgba(200,180,140,.18)"; g.fillRect(0, -R, len, 2 * R);
    g.strokeStyle = "rgba(232,220,192,.75)"; g.lineWidth = 1.5 * dpr; g.strokeRect(0, -R, len, 2 * R);
    g.fillStyle = "rgba(232,220,192,.5)"; g.fillRect(0, -R * s.inner * 0.9, len, 2 * R * s.inner * 0.9);
    const turns = s.length / s.pitch, step = len / turns / s.blades, phase = ((reduce() ? 0 : t * Math.min(1.2, s.rpm / 60)) % 1) * (len / turns);
    /* water: one pocket at the bottom between each pair of blades, its depth from the bucket's fill */
    if (!m.steep) {
      const depth = Math.min(1, m.fill * 1.6);
      for (let x = phase - step; x < len; x += step) { const a = Math.max(0, x + step * 0.15), b = Math.min(len, x + step * 0.85); if (b <= a) continue; g.fillStyle = "rgba(110,180,240,.75)"; g.fillRect(a, R - 2 * R * depth * 0.5, b - a, 2 * R * depth * 0.5); }
    }
    g.strokeStyle = "#e8dcc0"; g.lineWidth = 2 * dpr;
    for (let x = phase - step; x < len + step; x += step) { g.beginPath(); g.moveTo(Math.max(0, Math.min(len, x)), -R); g.lineTo(Math.max(0, Math.min(len, x + step * 0.5)), R); g.stroke(); }
    g.restore();
    g.fillStyle = "#e7ecf5"; g.font = `500 ${11 * dpr}px Outfit, system-ui, sans-serif`; g.textAlign = "left";
    g.fillText(m.steep ? "No buckets form: too steep for this pitch" : `${fmt(m.flowLmin, 0)} L/min · ${s.angle}°`, 10 * dpr, 16 * dpr);
  }
  /* drag the load, the effort or the pivot along the beam */
  function dragLever(view) {
    const c = view.canvas; let what = null;
    const at = (e) => { const r = c.getBoundingClientRect(), dpr = c.width / Math.max(1, r.width); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };
    const toBeam = (px) => { const G = leverGeom(c.width, c.height, view.s); return view.s.pivot + (px - G.px) / G.k; };
    c.addEventListener("pointerdown", (e) => {
      const [x, y] = at(e), s = view.s, G = leverGeom(c.width, c.height, s), cand = [["loadX", s.loadX], ["effortX", s.effortX], ["pivot", s.pivot]];
      let best = null, bd = 40 * (c.width / Math.max(1, c.getBoundingClientRect().width));
      for (const [k, v] of cand) { const px = G.x0 + v * G.k, d = Math.abs(px - x) + (k === "pivot" ? Math.max(0, y - G.y - 60) * 0.2 : 0); if (d < bd) { bd = d; best = k; } }
      if (!best) return; what = best; c.setPointerCapture(e.pointerId); e.preventDefault();
    });
    c.addEventListener("pointermove", (e) => { if (!what) return; const [x] = at(e); set("lever", what, Math.round(toBeam(x) / 0.05) * 0.05); });
    const end = () => { what = null; };
    c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
  }

  /* ---------- record and reset ---------- */
  function record(model, labelInput) {
    const r = M.trial({ model, settings: bench()[model], label: labelInput.value || `${NAMES[model]} ${trials().filter((t) => t.model === model).length + 1}` });
    if (r.error) { toast(r.error); return; }
    S.set("trials", trials().concat(r.trial));
    const b = bench(); b.picks = b.picks.filter((id) => trials().some((t) => t.id === id && t.model === model)).concat(r.trial.id).slice(-2); saveBench(b);
    labelInput.value = "";
    const n = b.picks.length;
    toast(n === 2 ? `Recorded "${r.trial.label}". It is ready to compare with the trial before it.` : `Recorded "${r.trial.label}". Record another to compare the two.`);
  }
  function reset(model) {
    const b = bench(), before = b[model];
    b[model] = M.defaults(model); saveBench(b);
    paint();
    if (undoReset) undoReset.remove();
    const t = h("div.ar-undo", { role: "status" }, h("span", null, `${NAMES[model]} is back to its starting settings.`), h("button.btn.small", { type: "button", onclick: () => { const bb = bench(); bb[model] = before; saveBench(bb); t.remove(); undoReset = null; paint(); } }, "Undo"));
    document.body.append(t); undoReset = t; setTimeout(() => { if (undoReset === t) { t.remove(); undoReset = null; } }, 9000);
  }

  /* ---------- trials and the comparison ---------- */
  function paintTrials() {
    const box = $("#ar-trials"), list = trials().slice().reverse(), b = bench();
    if (!list.length) { box.replaceChildren(h("div.glass.ar-empty", null, h("p", null, "Set the screw or the balance as you like and record it. Record a second one and the two are laid side by side here."), h("div.ar-acts", null, h("button.btn.small", { type: "button", onclick: () => switchTab("screw") }, "The screw"), h("button.btn.small.quiet", { type: "button", onclick: () => switchTab("lever") }, "The balance")))); return; }
    const picks = b.picks.filter((id) => list.some((t) => t.id === id));
    const A = trials().find((t) => t.id === picks[0]), B = trials().find((t) => t.id === picks[1]);
    const cmp = h("div.glass.ar-compare", { id: "ar-compare" });
    if (A && B) {
      const c = M.compare(A, B);
      if (c.error) cmp.append(h("p", null, c.error));
      else {
        cmp.append(...[h("h2.ar-h", null, `Comparing ${A.label} and ${B.label}`),
          h("p.fine", null, h("span.ar-key.a", null, "A"), ` ${A.label} · `, h("span.ar-key.b", null, "B"), ` ${B.label}`),
          responseChart(c.model, [{ values: A.response, color: A_COL, key: "a", angle: c.model === "screw" ? A.settings.angle : null }, { values: B.response, color: B_COL, key: "b", angle: c.model === "screw" ? B.settings.angle : null }]),
          c.model === "screw" && c.settings.filter((r) => r.changed).every((r) => r.k === "angle") ? h("p.fine", null, "Only the inclination differs, so both trials lie on one curve; the dots show where each sits.") : null,
          h("table.ar-table", null, h("caption", null, "Settings"), h("thead", null, h("tr", null, h("th", { scope: "col" }, ""), h("th", { scope: "col" }, "A"), h("th", { scope: "col" }, "B"))),
            h("tbody", null, ...c.settings.map((r) => h("tr" + (r.changed ? ".changed" : ""), null, h("th", { scope: "row" }, r.label + (r.changed ? " · changed" : "")), h("td", null, fmt(r.a)), h("td", null, fmt(r.b)))))),
          h("table.ar-table", null, h("caption", null, "What the model did"), h("thead", null, h("tr", null, h("th", { scope: "col" }, ""), h("th", { scope: "col" }, "A"), h("th", { scope: "col" }, "B"), h("th", { scope: "col" }, "B − A"))),
            h("tbody", null, ...c.measures.map((r) => h("tr", null, h("th", { scope: "row" }, r.label + (r.unit ? ` (${r.unit})` : "")), h("td", null, fmt(r.a)), h("td", null, fmt(r.b)), h("td", null, r.delta == null ? "—" : (r.delta > 0 ? "+" : "") + fmt(r.delta))))))].filter(Boolean));   /* append() writes a null as the word "null" */
      }
    } else cmp.append(h("p", null, picks.length ? "Pick one more trial of the same model to compare." : "Pick two trials of the same model to compare them."));
    box.replaceChildren(cmp, h("ul.ar-tlist", null, ...list.map((t) => {
      const on = picks.includes(t.id), k = on ? (picks[0] === t.id ? "A" : "B") : "";
      const sum = t.model === "lever" ? `${t.measures.tips === "balanced" ? "balances" : t.measures.tips + " side down"} · torque ${fmt(t.measures.torque)} N·m` : t.measures.steep ? "too steep: no flow" : `${fmt(t.measures.flowLmin, 1)} L/min at ${t.settings.angle}°`;
      return h("li.glass.ar-trial" + (on ? ".on" : ""), { "data-trial": t.id },
        h("label.ar-pick", null, h("input", { type: "checkbox", checked: on ? "" : null, "aria-label": `Compare ${t.label}`, onchange: (e) => pick(t, e.target.checked) }), h("span.ar-key" + (k ? "." + k.toLowerCase() : ""), null, k || "·")),
        h("div.ar-tmain", null, h("p.kicker", null, `${NAMES[t.model]} · ${new Date(t.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`), h("h3.ar-h", null, t.label), h("p.fine", null, sum),
          h("div.ar-acts", null, h("button.btn.quiet.small", { type: "button", onclick: () => { const bb = bench(); bb[t.model] = M.clamp(t.model, t.settings); saveBench(bb); switchTab(t.model); toast(`${NAMES[t.model]} is set as in "${t.label}".`); } }, "Set the model to this"),
            h("button.btn.quiet.small", { type: "button", onclick: () => removeTrial(t) }, "Remove"))));
    })));
  }
  function pick(t, on) {
    const b = bench(); let p = b.picks.filter((id) => id !== t.id && trials().some((x) => x.id === id));
    if (on) { p = p.filter((id) => trials().find((x) => x.id === id).model === t.model); p = p.concat(t.id).slice(-2); }
    b.picks = p; saveBench(b); paintTrials();
  }
  function removeTrial(t) {
    S.set("trials", trials().filter((x) => x.id !== t.id)); paintTrials();
    const u = h("div.ar-undo", { role: "status" }, h("span", null, `Removed "${t.label}".`), h("button.btn.small", { type: "button", onclick: () => { S.set("trials", trials().concat(t).sort((a, b) => String(a.at).localeCompare(String(b.at)))); u.remove(); paintTrials(); } }, "Undo"));
    document.body.append(u); setTimeout(() => u.remove(), 9000);
  }

  /* ---------- export and import ---------- */
  $("#ar-export").addEventListener("click", () => {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify({ schema: "archimedes-trials/1", exported: new Date().toISOString(), trials: trials() }, null, 1)], { type: "application/json" })), download: `archimedes-trials-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#ar-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't an Archimedes trials file."); return; }
    const p = M.plan(trials(), file);
    if (p.error) { toast(p.error); return; }
    if (!p.add.length) { toast("Every trial in that file is already here."); return; }
    if (!confirm(`Add ${p.add.length} trials? The ${p.kept} already here are kept as they are.`)) return;
    S.set("trials", trials().concat(p.add)); paint(); toast("Imported. Nothing already here was replaced.");
  });

  /* ---------- arriving ---------- */
  function route(first) {
    const hsh = location.hash;
    if (/^#play=/.test(hsh)) { if (first) switchTab("screw", true); if (window.ARCHIMEDES.openPlay) window.ARCHIMEDES.openPlay(hsh.slice(6)); return; }   /* a model, full screen (shelf.js) */
    if (!hsh) { if (first) switchTab("screw", true); return; }
    switchTab(hsh === "#balance" ? "lever" : hsh === "#trials" ? "trials" : "screw");
    if (hsh) { const el = tab === "trials" ? $("#ar-compare") || app : app; el.scrollIntoView({ block: "start", behavior: reduce() || first ? "auto" : "smooth" }); }
  }
  window.addEventListener("hashchange", () => route(false));
  window.addEventListener("resize", () => { if (current && current.canvas.isConnected && reduce()) play(current); });
  window.addEventListener("storage", (e) => { if (e.key === "prometheus.archimedes.trials" && tab === "trials") paintTrials(); });
  /* back to the room the visitor came from: the lifting mill in the city */
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.ar-room", { href: ref.href }, "The lifting mill"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  const setBench = (model, v) => { const b = bench(); b[model] = M.clamp(model, { ...b[model], ...v }); saveBench(b); if (current && current.model === model && current.canvas.isConnected) { syncControls(current, b[model]); update(current); } };
  window.ARCHIMEDES = { models: M, bench, setBench, trials, switchTab, get view() { return current; } };
  route(true);
})();
