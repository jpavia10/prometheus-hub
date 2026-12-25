/* Puts models together beside the game (maker.js asks) */
import { FOLK, GEAR, BEASTS } from "./wardrobe.js"; import { rig } from "./traffic.js"; import { model } from "./draw.js"; import { Mesh } from "./build.js"; import { lighter, blocks, CELLS, GRAIN } from "./lighter.js"; import { pack, about, parts } from "./maker.js";
export function make({ kind, name, lod }) {
  if (kind === "crew") { const o = blocks((BEASTS[name] || FOLK[name] || GEAR[name])()); let I = o.i; o.less = CELLS.map((s) => (I = lighter(o.p, o.m, o.c, I, s))); return o; }
  if (kind === "kit") { const o = pack(rig(name)); if (/^[ps]_/.test(name)) o.less = GRAIN.map((s) => lighter(o.p, o.m, o.c, o.i, s, o.n)); return o; }
  const B = new Mesh(lod); model(B, name); const o = pack(B); if (!lod) o.about = about(B); return o;
}
if (typeof self !== "undefined") self.onmessage = (e) => { const q = e.data; let d; try { d = { ...q, model: make(q) }; } catch (err) { d = { ...q, bad: String(err && err.message || err) }; } self.postMessage(d, d.model ? parts(d.model) : []); };
