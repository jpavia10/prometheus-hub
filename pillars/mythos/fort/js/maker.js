/* The models are made on threads of their own (Joseph's homework FD-15, 24 Dec 2026: "no single step over 50 ms when a building is finished or a level taken"). Every house, cart and person is put together from parts at run time;
   a keep takes a fifth of a second, a face with its hair nearly a tenth, and until now the picture stood still for it: a building was finished and the game stopped. Now they are asked for before they are needed (what is being built is
   known long before it stands, and what stands in his town is known while the land is still loading) and put together beside the game. Where there is no second thread, or it fails, everything is made on the spot, as it always was. */
const TWO = 2; /* how many are given to one of them at a time: one to work at, one to go on with */
export class Maker {
  /* make(): another in place of a page's own Worker, for the tests; hands: how many threads */
  constructor(hands = 1, make) {
    this.got = null; this.asked = new Map(); this.soon = []; this.later = []; this.here = []; this.made = this.failed = 0; this.W = []; try { for (let i = 0; i < hands; i++) { const w = make ? make() : new Worker(new URL("./maker-worker.js", import.meta.url), { type: "module" }); w.load = 0; w.onmessage = (e) => { w.load--; this.came(e.data); this.give(); }; w.onerror = () => this.stop(); this.W.push(w); } } catch (_) { this.W = []; }
  }
  get on() { return this.W.length > 0; }
  /* asks for a model, once. soon: before all that are only to be ready in time. True: it will come */
  ask(kind, name, lod = 0, soon = false) { if (!this.on) return false; const k = kind + "|" + name + "|" + lod, was = this.asked.get(k); if (was && (was.out || was.soon || !soon)) return true; const q = was || { kind, name, lod }; if (was) this.later.splice(this.later.indexOf(q), 1); q.soon = soon; this.asked.set(k, q); (soon ? this.soon : this.later).push(q); this.give(); return true; }
  give() { for (;;) { const w = this.W.reduce((a, b) => (b.load < a.load ? b : a), this.W[0]); if (!w || w.load >= TWO) return; const q = this.soon.shift() || this.later.shift(); if (!q) return; q.out = true; w.load++; w.postMessage({ kind: q.kind, name: q.name, lod: q.lod }); } }
  came({ kind, name, lod, model, bad }) { const k = kind + "|" + name + "|" + lod; if (!this.asked.delete(k)) return; if (bad && ++this.failed > 3) this.stop(); if (!bad) this.made++; this.hand(kind, name, lod, bad ? null : model); }
  /* who takes them in: got(kind, name, lod, model). Until somebody does, they are kept */
  hand(...a) { if (this.got) this.got(...a); else this.here.push(a); }
  to(got) { this.got = got; for (const a of this.here.splice(0)) got(...a); }
  waits(kind, name, lod = 0) { return this.asked.has(kind + "|" + name + "|" + lod); }
  /* it can't be had: whoever waits makes it himself */
  stop() { const left = [...this.asked.values()]; this.W = []; this.asked.clear(); this.soon = []; this.later = []; for (const q of left) this.hand(q.kind, q.name, q.lod, null); }
}
/* what a finished mesh is, in a form that can be handed from one thread to the other without being copied */
export const pack = (B) => ({ p: new Float32Array(B.p), n: new Int8Array(B.n), u: new Float32Array(B.u), c: new Uint8Array(B.c), m: new Uint8Array(B.m), i: B.p.length / 3 > 65535 ? new Uint32Array(B.idx) : new Uint16Array(B.idx) });
/* what else is known of a building once it has been put together: where its lamps, fires, chimneys and turning parts are */
export const about = (B) => ({ lights: B.lights, flames: B.flames, smokes: B.smokes, sails: B.sails, wheel: B.wheel, rings: B.rings, beam: B.beam, clocks: B.clocks, leaves: B.crown3 });
/* every array in it, so that they can be given away */
export const parts = (o, out = []) => { for (const v of Object.values(o)) { if (ArrayBuffer.isView(v)) out.push(v.buffer); else if (Array.isArray(v) && v.some((q) => ArrayBuffer.isView(q))) for (const q of v) if (q) out.push(q.buffer); } return [...new Set(out)]; };
