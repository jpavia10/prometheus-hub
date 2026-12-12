/* Saved Aetherium compositions (Claude, 12 Dec 2026): kept on this device only (localStorage), exported and imported as
   JSON files the person chooses. Nothing is sent anywhere. Every value is checked and clamped before use, so an imported
   file can never inject code, URLs or out-of-range values. Pure functions plus a thin storage wrapper. */
import { LAYERS, PRESETS } from "./presets.js";

export const KEY = "prometheus.aetherium.compositions";
export const MAX_SAVED = 60;
const HEXC = /^#[0-9a-f]{6}$/i;
const num = (v, lo, hi, d) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const SOUNDS = new Set(["night", "hearth", "warm", "cosmic", "storm", "aurora", "portal", "rain", "dream", "dawn", "festival"]);

/** A clean composition from anything (a preset, a saved entry, an imported file), or null if it is not one. */
export function clean(raw) {
  if (!raw || typeof raw !== "object") return null;
  const from = PRESETS[raw.preset] || PRESETS.agora;
  const layers = {};
  for (const k of LAYERS) layers[k] = num(raw.layers && raw.layers[k], 0, 1.5, from.layers[k]);
  const pal = Array.isArray(raw.palette) && raw.palette.length === 5 && raw.palette.every((c) => typeof c === "string" && HEXC.test(c)) ? raw.palette.map((c) => c.toLowerCase()) : [...from.palette];
  const fx = raw.fx || {};
  const name = typeof raw.name === "string" ? raw.name.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 60) : "";
  return {
    v: 1, name: name || from.name, preset: PRESETS[raw.preset] ? raw.preset : "agora", layers, palette: pal,
    sun: [num(raw.sun && raw.sun[0], -20, 60, from.sun[0]), num(raw.sun && raw.sun[1], 0, 360, from.sun[1])],
    fx: { exposure: num(fx.exposure, .3, 2.5, from.fx.exposure), bloom: num(fx.bloom, 0, 2.5, from.fx.bloom), aberration: num(fx.aberration, 0, 2, from.fx.aberration),
      grain: num(fx.grain, 0, .15, from.fx.grain), vignette: num(fx.vignette, 0, 1, from.fx.vignette) },
    motion: { speed: num(raw.motion && raw.motion.speed, 0, 3, from.motion.speed), wind: num(raw.motion && raw.motion.wind, 0, 1.5, from.motion.wind) },
    sound: SOUNDS.has(raw.sound) ? raw.sound : from.sound,
    seed: num(raw.seed, 0, 1000, 7),
  };
}

export const fromPreset = (id) => clean({ ...PRESETS[id], preset: id });

export function list(storage) {
  try { const a = JSON.parse(storage.getItem(KEY) || "[]"); return Array.isArray(a) ? a.map((x) => { const c = clean(x); return c && { ...c, id: typeof x.id === "string" ? x.id.slice(0, 40) : "", saved: typeof x.saved === "string" ? x.saved.slice(0, 30) : "" }; }).filter(Boolean) : []; }
  catch { return []; }
}
export function save(storage, comp, now = new Date()) {
  const c = clean(comp); if (!c) throw new Error("Not a composition");
  const all = list(storage);
  const entry = { ...c, id: `c${now.getTime().toString(36)}`, saved: now.toISOString() };
  const next = [entry, ...all].slice(0, MAX_SAVED);
  storage.setItem(KEY, JSON.stringify(next));
  return entry;
}
export function remove(storage, id) { storage.setItem(KEY, JSON.stringify(list(storage).filter((c) => c.id !== id))); }
export function exportJson(comps) { return JSON.stringify({ aetherium: 1, compositions: comps.map(clean) }, null, 1); }
export function importJson(text) {
  if (typeof text !== "string" || text.length > 200_000) throw new Error("File too large");
  const d = JSON.parse(text);
  const arr = Array.isArray(d) ? d : d && d.aetherium === 1 && Array.isArray(d.compositions) ? d.compositions : [d];
  return arr.slice(0, MAX_SAVED).map(clean).filter(Boolean);
}
