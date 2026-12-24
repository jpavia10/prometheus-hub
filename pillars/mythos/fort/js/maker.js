/* The models are made on a thread of their own (Joseph's homework FD-15, 24 Dec 2026: "no single step over 50 ms when a building is finished or a level taken"). Every house, cart and person is put together from parts at run time;
   a keep takes a fifth of a second, a face with its hair nearly a tenth, and until now the picture stood still for it: a building was finished and the game stopped. Now they are asked for before they are needed (what is being built is
   known long before it stands) and put together beside the game. Where there is no second thread, or it fails, everything is made on the spot, as it always was. */
export class Maker {
  /* got(kind, name, lod, model): what to do with one that has come */
  constructor(got, make) { this.got = got; this.asked = new Map(); this.n = 0; this.w = null; try { const w = this.w = make ? make() : new Worker(new URL("./maker-worker.js", import.meta.url), { type: "module" }); w.onmessage = (e) => this.came(e.data); w.onerror = () => this.stop(); } catch (_) { this.w = null; } }
  get on() { return !!this.w; }
  /* asks for a model, once. soon: before all that have been asked for only to have them ready. True: it will come */
  ask(kind, name, lod = 0, soon = false) { if (!this.w) return false; const k = kind + "|" + name + "|" + lod, was = this.asked.get(k); if (was === undefined || soon && !was) { this.asked.set(k, soon); this.w.postMessage({ kind, name, lod, soon }); this.n++; } return true; }
  came({ kind, name, lod, model, bad }) { const k = kind + "|" + name + "|" + lod; if (!this.asked.has(k)) return; /* asked for twice, and it is here already */ this.asked.delete(k); if (bad) { this.failed = (this.failed || 0) + 1; if (this.failed > 3) this.stop(); this.got(kind, name, lod, null); return; } this.got(kind, name, lod, model); }
  waits(kind, name, lod = 0) { return this.asked.has(kind + "|" + name + "|" + lod); }
  /* it can't be had: whoever waits makes it himself */
  stop() { const left = [...this.asked.keys()]; this.w = null; this.asked.clear(); for (const k of left) { const [kind, name, lod] = k.split("|"); this.got(kind, name, +lod, null); } }
}
/* what a finished mesh is, in a form that can be handed from one thread to the other without being copied */
export const pack = (B) => { const model = { p: new Float32Array(B.p), n: new Int8Array(B.n), u: new Float32Array(B.u), c: new Uint8Array(B.c), m: new Uint8Array(B.m), i: B.p.length / 3 > 65535 ? new Uint32Array(B.idx) : new Uint16Array(B.idx) }; return model; };
/* what else is known of a building once it has been put together: where its lamps, fires, chimneys and turning parts are */
export const about = (B) => ({ lights: B.lights, flames: B.flames, smokes: B.smokes, sails: B.sails, wheel: B.wheel, rings: B.rings, beam: B.beam, clocks: B.clocks, leaves: B.crown3 });
/* every array in it, so that they can be given away */
export const parts = (o, out = []) => { for (const v of Object.values(o)) { if (ArrayBuffer.isView(v)) out.push(v.buffer); else if (Array.isArray(v) && v.some((q) => ArrayBuffer.isView(q))) for (const q of v) if (q) out.push(q.buffer); } return [...new Set(out)]; };
