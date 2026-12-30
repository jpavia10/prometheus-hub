import { paintedGood } from "./plates.js";
/* The pictures on the controls (Joseph, 23 Dec 2026: "the ui is less impressive than the building animation"). Nothing here is drawn by hand: a shape is his own house built in
   that shape, and a price is the very stacks his people carry, all photographed by the engine in the same afternoon light as the land. */
import { RIGS } from "./traffic.js"; import { MAT as M } from "./build.js"; import { USE, CALL, WARES, WOOD } from "./goods.js"; import { planFoot } from "./plan.js"; import { Crops } from "./crops.js"; import { SHEET } from "./goodsheet.js";
/* food is a sheaf of wheat, bound; gold is coin. (On a cart food goes in sacks and gold in a chest, and neither says what is in it.) */
const sheaf = (B) => { for (let k = 0; k < 46; k++) { const a = k * 2.4, q = Math.sqrt((k + .5) / 46), c = Math.cos(a) * q, s = Math.sin(a) * q, b = [c * .046, 0, s * .046], w = [c * .020, .085, s * .020], t = [c * .064, .158 - q * q * .022, s * .064], C = ["#d2a445", "#e3bb5e", "#c29236"][k % 3]; B.bar(b, w, .0065, { c: C, ao: 1 }); B.bar(w, t, .0065, { c: C, ao: 1 }); B.bar(t, [t[0] * 1.16, t[1] + .034, t[2] * 1.16], .015, { c: ["#e6bd59", "#f0cf77", "#d5a544"][k % 3], ao: 1 }); } B.cyl(0, .074, 0, .026, .017, 12, { c: "#8a5a2e", ao: 1 }); };
const coin = (B) => { for (const [x, z, n] of [[-.045, -.012, 7], [.042, -.026, 4], [.004, .050, 2]]) for (let k = 0; k < n; k++) B.cyl(x + (k % 3 - 1) * .003, k * .0135, z + (k % 2) * .003, .036, .0105, 18, { m: M.METAL, c: k % 2 ? "#e2b23f" : "#c99a30", ao: 1, top: { m: M.METAL, c: "#f0c65a", ao: 1 } }); };
const PILE = { logs: (B) => RIGS.s_logs(B), beams: (B) => RIGS.s_beams(B), planks: (B) => RIGS.s_planks(B), stone: (B) => RIGS.s_stone(B), iron: (B) => RIGS.s_iron(B), food: sheaf, gold: coin, ...Object.fromEntries(WARES.map((g) => [g, (B) => RIGS["s_" + g](B)])) };
const TURN = { stone: .3, food: .4, gold: .2 };
export class Faces {
  /* later: the game is running, so pictures are made a few frames apart (main.js calls next()) */
  constructor({ S, el, later }) { this.S = S; this.el = el; this.later = !!later; this.made = new Map(); this.line = []; this.ready = false;
    /* every good, photographed once by tools/fort/goods_sheet.py, so that a price has its picture the moment it is shown. Without that file they are taken here, one by one */
    this.wait = []; if (typeof Image === "function") { const im = this.sheet = new Image(); im.onload = () => { for (const [c, i] of this.wait.splice(0)) this.stamp(c, i); }; im.onerror = () => { this.sheet = null; for (const [c, i] of this.wait.splice(0)) this.good(SHEET[i], "", c); }; im.src = new URL("../art/goods.webp", import.meta.url).href; } }
  stamp(c, i) { c.getContext("2d").drawImage(this.sheet, (i % 8) * 96, (i >> 3) * 96, 96, 96, 0, 0, 96, 96); c.dataset.on = "1"; paintedGood(SHEET[i],c); return c; }
  paint(c, im) { c.getContext("2d").putImageData(im, 0, 0); c.dataset.on = "1"; return c; }
  /* the picture called k, painted on c: at once if it has been made. make(): takes it. In the running game that is one at a time, and read back without holding anything up */
  ask(c, k, make, first) { const got = this.made.get(k); if (got) return this.paint(c, got); const q = { c, k, make }; if (this.ready && !this.later) this.take(q); else if (first) this.line.unshift(q); else this.line.push(q); return c; }
  take({ c, k, make }) {
    const keep = (im) => { if (this.made.size > 160) this.made.delete([...this.made.keys()].find((q) => !/^(good|man):/.test(q))); this.made.set(k, im); this.paint(c, im); }; this.S.later = this.later; let im; try { im = make(); } finally { this.S.later = false; }
    if (im instanceof Promise) { this.busy = true; im.then(keep, () => {}).finally(() => { this.busy = false; }); } else keep(im);
  }
  /* one good */
  good(g, cls = "gp", old = null) { const c = old || this.el("canvas", { width: 96, height: 96, class: cls, "aria-hidden": "true" }), i = this.sheet ? SHEET.indexOf(g) : -1; if (i >= 0) { if (this.sheet.complete && this.sheet.naturalWidth) return this.stamp(c, i); this.wait.push([c, i]); return c; } return this.ask(c, "good:" + g, () => this.S.still(PILE[g] || PILE.logs, 96, 96, TURN[g] ?? 1.05), 1); }
  /* a price, or what comes back: each good as its own stack and how much of it. short(g): he hasn't that much. o.plus: these come back to him.
     o.names: what it is called stands under the number (Joseph, 24 Dec: "no labels on the costs"), and the three kinds of wood are bracketed together with how much wood that is, as the bar at the top counts it. o.apart: without the bracket */
  bill(goods, o = {}) {
    const L = ["wood", ...USE].filter((g) => goods && Math.round(goods[g]) > 0), n = (g) => Math.round(goods[g]).toLocaleString("en-US"), call = (g) => (typeof o.names === "function" ? o.names(g) : CALL[g]); if (!L.length) return null;
    const one = (g) => this.el("span", { class: "g" + (o.short && o.short(g) ? " short" : ""), "data-g": g, title: CALL[g] }, this.good(g === "wood" ? "logs" : g), this.el("b", { "aria-hidden": "true" }, (o.plus ? "+" : "") + n(g)), o.names ? this.el("i", { "aria-hidden": "true" }, call(g)) : null), W = o.names && !o.apart ? L.filter((g) => WOOD.includes(g)) : [], all = W.reduce((a, g) => a + Math.round(goods[g]), 0).toLocaleString("en-US"), K = W.length > 1 ? L.flatMap((g) => (g === W[0] ? [this.el("span", { class: "w" }, this.el("span", {}, ...W.map(one)), this.el("em", { "aria-hidden": "true" }, `${all} wood`))] : W.includes(g) ? [] : [one(g)])) : L.map(one);
    return this.el("span", { class: "bill" + (o.plus ? " plus" : "") + (L.length > 4 ? " many" : "") + (o.names ? " named" : ""), role: "img", "aria-label": L.map((g) => `${n(g)} ${CALL[g]}`).join(", ") + (W.length > 1 ? `: ${all} wood in all` : "") }, ...K);
  }
  /* one of his soldiers. T: the army's drawing (army.js), which knows how he is dressed */
  /* cloth: the colour he wears, for one of the townspeople */
  bust(T, u, cloth) { return this.ask(this.el("canvas", { width: 96, height: 112, class: "mp", "aria-hidden": "true" }), "bust:" + u + (cloth ? ":" + cloth.map((v) => Math.round(v * 99)).join() : ""), () => T.bust(u, 96, 112, { cloth, .../* he looks over his shoulder; the picture is taken from where he looks */ (u === "lord" ? { turn: .62, wide: .115 } : {}) })); }
  man(T, u) { return this.ask(this.el("canvas", { width: 88, height: 104, class: "mp", "aria-hidden": "true" }), "man:" + u, () => T.portrait(u, 88, 104)); }
  /* his house in one of the shapes. It takes a moment to build, so they come one after another and the card never waits for them */
  shape(type, level, face, plan) { return this.ask(this.el("canvas", { width: 152, height: 136, class: "hp", "aria-hidden": "true" }), [type, level, face, plan].join(":"), () => this.S.photo(type, level, face, 152, 136, planFoot(plan, 0, 0, face))); }
  /* a crop as it stands at that stage, and a sheaf or a basket of it */
  crop(crop, stage = 4, cls = "cp") { return this.ask(this.el("canvas", { width: 112, height: 88, class: cls, "aria-hidden": "true" }), "good:crop" + crop + stage, () => this.S.still(Crops.still(crop, stage), 112, 88, 0)); }
  /* called after a frame has been drawn: one more picture, if there is one to make; true while there are more. A card that has gone, or been drawn again, isn't waited for */
  next() { this.ready = true; if (this.busy) return true; for (let q; (q = this.line.shift());) { if (!q.c.isConnected) continue; const im = this.made.get(q.k); if (im) { this.paint(q.c, im); continue; } this.take(q); break; } return this.line.length > 0; }
}
