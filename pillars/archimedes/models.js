/* Archimedes · the two models of the lifting mill (V4.2). Pure: no DOM, no storage. window.ARCHIMEDES_MODELS in the page;
   require() in Node.

   The balance: a straight beam 2 m long on a pivot, a load and an effort hanging at points along it, and the beam's own mass at
   its middle. Torque about the pivot is g · Σ m (x - p) · cos(angle); the beam turns under it (rigid body, light viscous damping)
   until it balances or rests on a stop at 15 degrees. Measured: the torque at level, which way it tips, the effort mass that would
   balance it where the effort hangs, the force a spring scale there would read to hold it level, the arm ratio, and the tilt over
   three seconds after release.

   The screw: an ideal Archimedes screw (no leakage, no friction): N helical blades of pitch Λ between an inner shaft of radius Ri
   and an outer radius Ro, inclined at θ. Water in each channel pools between two passes over the top of the shaft; a bucket holds
   what lies below the lower pass. Its volume is integrated numerically from that geometry (after Rorres, "The Turn of the Screw",
   2000). Flow = N · bucket · turns per second; lift = length · sin θ; power to lift = ρ g Q H. A bucket forms only while
   Λ tan θ < 2π Ri. The usual speed limit 50 / D^(2/3) rpm is reported, not enforced. Every number is the model's, never a
   measurement of a real screw. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ARCHIMEDES_MODELS = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const G = 9.81, RHO = 1000, DEG = Math.PI / 180;
  const round = (v, d = 3) => { const k = 10 ** d; return Math.round(v * k) / k; };
  const snap = (v, lo, hi, step) => { const n = Number(v); if (!Number.isFinite(n)) return null; const c = Math.min(hi, Math.max(lo, n)); return round(Math.round((c - lo) / step) * step + lo, 4); };

  /* ---------- the balance ---------- */
  const BEAM = 2, STOP = 15 * DEG;
  const LEVER = {
    fields: [
      { k: "pivot", label: "Pivot", unit: "m from the left end", lo: 0.2, hi: 1.8, step: 0.05, d: 0.8 },
      { k: "loadM", label: "Load", unit: "kg", lo: 0, hi: 20, step: 0.5, d: 6 },
      { k: "loadX", label: "Load hangs at", unit: "m", lo: 0, hi: 2, step: 0.05, d: 0.4 },
      { k: "effortM", label: "Effort", unit: "kg", lo: 0, hi: 20, step: 0.5, d: 2 },
      { k: "effortX", label: "Effort hangs at", unit: "m", lo: 0, hi: 2, step: 0.05, d: 1.8 },
      { k: "beamM", label: "Beam mass", unit: "kg", lo: 0, hi: 10, step: 0.5, d: 1 },
    ],
  };
  function clampWith(spec, s) {
    const out = {};
    for (const f of spec.fields) { const v = snap(s && s[f.k] != null ? s[f.k] : f.d, f.lo, f.hi, f.step); out[f.k] = v == null ? f.d : v; }
    return out;
  }
  const defaults = (spec) => Object.fromEntries(spec.fields.map((f) => [f.k, f.d]));
  function leverTorque(s) { const p = s.pivot; return G * (s.loadM * (s.loadX - p) + s.effortM * (s.effortX - p) + s.beamM * (BEAM / 2 - p)); }
  function leverInertia(s) { const p = s.pivot; return s.loadM * (s.loadX - p) ** 2 + s.effortM * (s.effortX - p) ** 2 + s.beamM * (BEAM * BEAM / 12 + (BEAM / 2 - p) ** 2); }
  /* simulate(s) -> { trace: degrees every 1/30 s for 3 s (right side down is positive), hit: seconds to the stop or null } */
  function leverSimulate(s, T = 3) {
    const tau0 = leverTorque(s), I = leverInertia(s), c = 0.15, dt = 1 / 240, out = [];
    let th = 0, w = 0, hit = null;
    for (let i = 0, n = Math.round(T * 240); i <= n; i++) {
      if (i % 8 === 0) out.push(round(th / DEG, 2));
      if (I <= 1e-9) continue;
      w += ((tau0 * Math.cos(th) - c * w) / I) * dt; th += w * dt;
      if (Math.abs(th) >= STOP) { th = Math.sign(th) * STOP; if (hit == null) hit = round(i * dt, 2); w = -0.25 * w; if (Math.abs(w) < 0.02) w = 0; }
    }
    return { trace: out, hit };
  }
  function leverMeasure(raw) {
    const s = clampWith(LEVER, raw), p = s.pivot, tau = leverTorque(s), I = leverInertia(s);
    const others = s.loadM * (s.loadX - p) + s.beamM * (BEAM / 2 - p), arm = s.effortX - p, larm = s.loadX - p;
    const need = Math.abs(arm) < 1e-9 ? null : -others / arm;
    const sim = leverSimulate(s);
    return {
      torque: round(tau, 2),                                                            // N·m, right side down positive
      tips: Math.abs(tau) < 0.005 ? "balanced" : tau > 0 ? "right" : "left",
      accel: I > 1e-9 ? round(tau / I, 2) : 0,                                          // rad/s² at release
      effortNeeded: need == null ? null : need < 0 ? -1 : round(need, 2),               // kg at the effort's place; -1: it would have to push up
      holdForce: Math.abs(arm) < 1e-9 ? null : round(Math.abs(tau) / Math.abs(arm), 1), // N, a spring scale where the effort hangs
      armRatio: Math.abs(larm) < 1e-9 ? null : round(Math.abs(arm) / Math.abs(larm), 2),
      hit: sim.hit, trace: sim.trace,
    };
  }

  /* ---------- the screw ---------- */
  const SCREW = {
    fields: [
      { k: "angle", label: "Inclination", unit: "degrees", lo: 10, hi: 60, step: 1, d: 30 },
      { k: "radius", label: "Outer radius", unit: "m", lo: 0.1, hi: 1, step: 0.05, d: 0.3 },
      { k: "inner", label: "Shaft / outer radius", unit: "ratio", lo: 0.2, hi: 0.8, step: 0.05, d: 0.5 },
      { k: "pitch", label: "Pitch", unit: "m per turn", lo: 0.2, hi: 3, step: 0.05, d: 0.6 },
      { k: "blades", label: "Blades", unit: "", lo: 1, hi: 3, step: 1, d: 3 },
      { k: "length", label: "Length", unit: "m", lo: 1, hi: 10, step: 0.5, d: 4 },
      { k: "rpm", label: "Speed", unit: "turns per minute", lo: 5, hi: 120, step: 1, d: 40 },
    ],
  };
  /* bucket(s) -> { v: m³ held by one bucket of one channel, chamber: m³ between two blades over one pitch, reason? } */
  function bucket(s, steps = { f: 144, s: 20, r: 20 }) {
    const th = s.angle * DEG, Ro = s.radius, Ri = s.inner * Ro, L = s.pitch, N = s.blades;
    const chamber = (Math.PI * (Ro * Ro - Ri * Ri) * L) / N;
    const k = (L * Math.tan(th)) / (2 * Math.PI * Ri);
    if (k >= 1) return { v: 0, chamber, reason: "steep" };
    const f1 = Math.asin(k), sin = Math.sin(th), cos = Math.cos(th);
    const h = (L * f1 * sin) / (2 * Math.PI) + Ri * Math.cos(f1) * cos;             // the lower pass over the shaft
    const df = (2 * Math.PI) / steps.f, ds = L / N / steps.s, dr = (Ro - Ri) / steps.r;
    let v = 0;
    for (let i = 0; i < steps.f; i++) {
      const f = f1 + (i + 0.5) * df, base = (L * f * sin) / (2 * Math.PI), cf = Math.cos(f) * cos;
      for (let j = 0; j < steps.s; j++) {
        const zs = base + (j + 0.5) * ds * sin;
        if (zs - Ro * Math.abs(cf) >= h) continue;                                     // nothing in this slice is below the pass
        for (let m = 0; m < steps.r; m++) { const r = Ri + (m + 0.5) * dr; if (zs + r * cf < h) v += r; }
      }
    }
    return { v: v * dr * ds * df, chamber };
  }
  function screwFlow(s) { const b = bucket(s); return { b, q: (s.blades * b.v * s.rpm) / 60 }; }   // m³/s
  function screwMeasure(raw) {
    const s = clampWith(SCREW, raw), { b, q } = screwFlow(s), H = s.length * Math.sin(s.angle * DEG), D = 2 * s.radius;
    const limit = 50 / Math.pow(D, 2 / 3);
    const curve = [];
    for (let a = 10; a <= 60; a++) curve.push(round(screwFlow({ ...s, angle: a }).q * 60000, 2));
    return {
      bucketL: round(b.v * 1000, 2),                                                    // litres in one bucket
      fill: b.chamber ? round(b.v / b.chamber, 3) : 0,
      flowLmin: round(q * 60000, 1),
      lift: round(H, 2),
      power: round(RHO * G * q * H, 1),                                                 // W to lift the water, no losses
      steep: b.reason === "steep",
      rpmLimit: round(limit, 1), fast: s.rpm > limit,
      curve,                                                                            // L/min at 10..60 degrees, other settings fixed
    };
  }

  /* ---------- trials ---------- */
  const MODELS = { lever: { spec: LEVER, measure: leverMeasure }, screw: { spec: SCREW, measure: screwMeasure } };
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  function trial({ id, at, model, settings, label, note }) {
    const M = MODELS[model];
    if (!M) return { error: "Choose the screw or the balance." };
    const s = clampWith(M.spec, settings), m = M.measure(s);
    const { trace, curve, ...measures } = m;
    const t = { id: id || "t-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: at || new Date().toISOString(), model, label: String(label || "").replace(ctrl, "").trim().slice(0, 80), settings: s, measures, response: trace || curve };
    if (note) t.note = String(note).replace(ctrl, "").trim().slice(0, 600);
    return { trial: t };
  }
  /* compare(a, b) -> { error } or { model, settings: [{ k, label, unit, a, b, changed }], measures: [{ k, a, b, delta }] } */
  const MEASURE_LABELS = {
    lever: [["torque", "Torque at level", "N·m"], ["effortNeeded", "Effort to balance", "kg"], ["holdForce", "Force to hold level", "N"], ["armRatio", "Arm ratio", ""], ["hit", "Reaches the stop after", "s"]],
    screw: [["flowLmin", "Flow", "L/min"], ["bucketL", "One bucket", "L"], ["fill", "Fill of the chamber", ""], ["lift", "Lift", "m"], ["power", "Power to lift", "W"]],
  };
  function compare(a, b) {
    if (!a || !b) return { error: "Choose two trials." };
    if (a.model !== b.model) return { error: "Compare two trials of the same model: two of the screw or two of the balance." };
    const spec = MODELS[a.model].spec;
    const settings = spec.fields.map((f) => ({ k: f.k, label: f.label, unit: f.unit, a: a.settings[f.k], b: b.settings[f.k], changed: a.settings[f.k] !== b.settings[f.k] }));
    const measures = MEASURE_LABELS[a.model].map(([k, label, unit]) => { const x = a.measures[k], y = b.measures[k]; return { k, label, unit, a: x, b: y, delta: typeof x === "number" && typeof y === "number" ? round(y - x, 3) : null }; });
    return { model: a.model, settings, measures };
  }
  function valid(t) {
    if (!t || typeof t.id !== "string" || typeof t.at !== "string" || !MODELS[t.model] || !t.settings || !t.measures || !Array.isArray(t.response)) return false;
    return MODELS[t.model].spec.fields.every((f) => typeof t.settings[f.k] === "number") && t.response.every((x) => typeof x === "number");
  }
  function plan(here, file) {
    if (!file || file.schema !== "archimedes-trials/1" || !Array.isArray(file.trials)) return { error: "That isn't an Archimedes trials file." };
    if (!file.trials.every(valid)) return { error: "Something in that file isn't complete, so nothing was imported." };
    const ids = new Set(here.map((t) => t.id));
    return { add: file.trials.filter((t) => !ids.has(t.id)), kept: here.length };
  }
  return Object.freeze({
    BEAM, STOP, LEVER, SCREW, MODELS, MEASURE_LABELS,
    clamp: (model, s) => clampWith(MODELS[model].spec, s), defaults: (model) => defaults(MODELS[model].spec),
    leverTorque, leverInertia, leverSimulate, leverMeasure, bucket, screwMeasure, trial, compare, valid, plan,
  });
});
