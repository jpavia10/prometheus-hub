/* Puts models together beside the game (maker.js asks). What is wanted at once goes before what is only to be ready in time */
import { FOLK, GEAR, BEASTS, RIGS } from "./wardrobe.js"; import { rig } from "./traffic.js"; import { model } from "./draw.js"; import { Mesh } from "./build.js"; import { lighter, blocks, CELLS, GRAIN } from "./lighter.js"; import { pack, about, parts } from "./maker.js";
export function make({ kind, name, lod }) {
  if (kind === "crew") { const o = blocks((BEASTS[name] || FOLK[name] || GEAR[name])()); let I = o.i; o.less = CELLS.map((s) => (I = lighter(o.p, o.m, o.c, I, s))); return o; }
  if (kind === "kit") { const o = pack(rig(name)); if (/^[ps]_/.test(name)) o.less = GRAIN.map((s) => lighter(o.p, o.m, o.c, o.i, s, o.n)); return o; }
  const B = new Mesh(lod); model(B, name); const o = pack(B); if (!lod) o.about = about(B); return o;
}
const soon = [], later = []; let busy = false; const next = () => { const q = soon.shift() || later.shift(); if (!q) { busy = false; return; } let d; try { d = { ...q, model: make(q) }; } catch (e) { d = { ...q, bad: String(e && e.message || e) }; } self.postMessage(d, d.model ? parts(d.model) : []); setTimeout(next, 0); };
if (typeof self !== "undefined") self.onmessage = (e) => { (e.data.soon ? soon : later).push(e.data); if (!busy) { busy = true; setTimeout(next, 0); } };
