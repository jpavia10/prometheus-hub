/* Fire, and the line of buckets (from Joseph's list, 23 Dec 2026, "fire + bucket line"). Now and then a spark finds straw: at the baker's, at the forge, in a kitchen in winter. People run to the nearest well, stand in a
   line and pass buckets from hand to hand until it is out. He can ring the bell, and then everyone comes. Nothing of his is ever lost: what has burnt is shut for some minutes, and mended. It never happens while he is
   away. The rules first, for the tests; what is seen of it is bucketline() and blaze(). */
import { TYPES, isBuilding, homely } from "./pieces.js"; import { hash2 } from "./land.js"; import { MAT as M } from "./build.js"; import { held, h1 } from "./kiln.js";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, fr = (v) => v - Math.floor(v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
/* where there is always a fire burning, it gets out more often. What isn't named and isn't a home doesn't burn */
export const TINDER = { charcoal: 5, bakery: 4, glassworks: 4, chandler: 4, forge: 3, smithy: 3, kiln: 3, limekiln: 2, brewery: 3, tavern: 3, inn: 3, sty: 2, stable: 2, weaver: 2, tailor: 2, ropewalk: 3, windmill: 2, curing: 3, sawmill: 2, dyehouse: 2, redlantern: 2 }, HOME = 1.2, /* thatch burns, tile less so, and slate hardly at all */ ROOF = [1, 1.5, 1.2, .7, .3, .2];
export const WATER = ["well", "fountain", "watermill", "dock", "bathhouse"], FAR = 46, SMALL = 14, EVERY = [2400, 5400], /* seconds of his own time between two */ FIRST = 1500, GAP = .36, REACH = 24, STEP = .55, GROWS = .019, SHUT = 90;
export class Fires {
  constructor(R, save) { this.R = R; R.fires = this; this.on = null; this.next = FIRST; this.burnt = new Map(); this.seen = 0; if (save && typeof save === "object") { if (Number.isFinite(save.n)) this.next = clamp(save.n, 60, EVERY[1]); this.seen = save.k | 0; if (Array.isArray(save.b)) for (const e of save.b.slice(0, 12)) if (Array.isArray(e) && typeof e[0] === "string" && e[1] > 0) this.burnt.set(e[0], Math.min(600, +e[1])); } }
  heads() { const P = this.R.people; return P ? P.L.length : this.R.folk || 0; }
  /* is this one shut: on fire, or being mended after it */
  shut(id) { return !!(this.on && this.on.id === id) || this.burnt.has(id); }
  weight(b) { return this.R.works[b.id] || this.shut(b.id) || !isBuilding(b.type) ? 0 : ROOF[Math.min(5, b.level || 1)] * (TINDER[b.type] || (homely(b.type) || ["house", "cottage", "roundhouse", "townhouse"].includes(b.type) ? HOME * (1 + 1.5 * (this.R.chill || 0)) / 4 : 0)); }
  middle(b) { const f = b.foot || [0, 0, 1, 1]; return [b.x - f[0] + f[2] / 2, b.y - f[1] + f[3] / 2, Math.max(f[2], f[3])]; }
  /* the nearest water, and the way from it */
  water(b) { const [x, y] = this.middle(b); let best = null, d = FAR; for (const w of this.R.w.town()) { if (!WATER.includes(w.type) || w.id === b.id || this.R.works[w.id]) continue; const m = this.middle(w), e = hyp(m[0] - x, m[1] - y); if (e < d) { d = e; best = w; } } return best; }
  /* whoever is old enough and not a soldier; with the bell the soldiers come too */
  hands() { const P = this.R.people, n = P ? P.L.filter((p) => P.age(p) >= 14 && (p.m <= 0 || this.on && this.on.bell)).length : Math.round((this.R.folk || 0) * .7); return Math.min(n, this.on && this.on.bell ? 34 : 22); }
  /* could there be one now */ calm() { const R = this.R; return !this.on && !R.free && !R.siege && (R.rain || 0) < .3 && this.heads() >= SMALL; }
  pick() { const L = this.R.w.town().map((b) => [b, this.weight(b)]).filter((e) => e[1] > 0), all = L.reduce((a, e) => a + e[1], 0); let r = this.R.rnd() * all; for (const [b, w] of L) if ((r -= w) <= 0) return b; return null; }
  start(b) {
    if (!b || this.on) return null; const R = this.R, [x, y, size] = this.middle(b), w = this.water(b), to = R.door ? R.door(b) : [x, y]; let P = null, L = 0;
    if (w) { const from = w.foot && R.door ? R.door(w) : [w.x + .5, w.y + .5], way = R.haul ? R.haul.way([from[0], from[1]], [to[0], to[1]]) : null; P = way ? way.P : [[from[0], from[1]], [to[0], to[1]]]; for (let i = 1; i < P.length; i++) L += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); }
    this.on = { id: b.id, b, x, y, size, t: 0, heat: .22, top: .22, bell: false, w: w ? w.id : "", P, L, to: [to[0], to[1]] }; this.seen++; R.say("fire", { b, x, y }); R.census(); return this.on;
  }
  ring() { const f = this.on; if (!f || f.bell) return false; f.bell = true; f.rung = f.t; this.R.say("firebell", { b: f.b, x: f.x, y: f.y }); return true; }
  /* the middle of it all: half way to the water, if that is near */ scene() { const f = this.on; if (!f) return null; if (!f.P) return [f.x, f.y, 3]; const k = Math.min(.5, 5 / Math.max(5, f.L)), q = along(f.P, f.L * (1 - k)); return [(f.x + q[0]) / 2, (f.y + q[1]) / 2, Math.max(4, Math.min(f.L, 9) * .8)]; }
  /* how many places the line has, and how well it is filled: a gap means that somebody has to run */
  places() { const f = this.on; return f && f.P ? clamp(Math.round(f.L / GAP), 3, 40) : 0; }
  line() { const f = this.on; if (!f) return 0; const come = ease((f.t - 5) / 9), n = this.hands() * come; return f.P ? Math.min(1, n / this.places()) * come : 0; }
  /* how fast it goes down: buckets, rain, and a firehouse with its cart */
  pours() { const f = this.on, R = this.R; if (!f) return 0; const house = R.has && R.has.firehouse ? 1.6 : 1, sand = .026 * ease((f.t - 6) / 10); return (f.P ? .006 + .024 * this.line() * house * (f.bell ? 1.5 : 1) : 0) * ease((f.t - 6) / 8) + sand * (f.P ? .1 : 1) + .05 * (R.rain || 0) + (R.trio && R.trio.on !== false && R.trio.L && R.trio.L.some((c) => c.id === "prometheus" && c.m && c.m.hp > 0) ? .004 : 0); }
  step(dt) {
    const f = this.on; if (!f) return; f.t += dt; if (!this.R.w.town().some((b) => b.id === f.id)) { this.on = null; return; } /* he took it down meanwhile */
    f.heat = clamp(f.heat + (GROWS * (f.t > 200 ? -1 : 1) - this.pours()) * dt, 0, 1); f.top = Math.max(f.top, f.heat); if (f.heat <= 0) this.out();
  }
  out() { const f = this.on, s = Math.round(SHUT + 210 * f.top); this.on = null; this.burnt.set(f.id, s); this.R.say("fireout", { b: f.b, x: f.x, y: f.y, mins: Math.max(1, Math.round(s / 60)), bell: f.bell }); this.R.census(); }
  second() { const R = this.R; if (R.free) { this.on = null; this.burnt.clear(); return; } let any = false; for (const [id, s] of this.burnt) { if (s <= 1) { this.burnt.delete(id); any = true; } else this.burnt.set(id, s - 1); } if (any) R.census(); if (this.on) return; this.next -= 1; if (this.next > 0) return; if (!this.calm()) { this.next = 45; return; } this.next = EVERY[0] + R.rnd() * (EVERY[1] - EVERY[0]); this.start(this.pick()); }
  /* he is gone: whatever burnt was put out and is mended. There are no fires while he is away */
  away(mins) { if (this.on) { this.burnt.set(this.on.id, SHUT); this.on = null; } for (const [id, s] of this.burnt) { const left = s - mins * 60; left > 1 ? this.burnt.set(id, left) : this.burnt.delete(id); } }
  /* for the card of the place */
  about(b) { const f = this.on; if (f && f.id === b.id) { const n = Math.round(this.hands() * ease((f.t - 5) / 9)), w = f.w && this.R.w.town().find((q) => q.id === f.w); return `It's on fire! ${n < 2 ? "People are running for water." : w ? `${n} people are passing buckets from the ${name(w)}.` : `${n} people are beating it out with wet sacks: there is no well near by.`}`; } const s = this.burnt.get(b.id); return s ? `It burned, and is being mended. Open again in ${s < 90 ? "a minute" : `${Math.round(s / 60)} minutes`}.` : ""; }
  save() { return { n: Math.round(this.next), k: this.seen, b: [...this.burnt.entries(), ...(this.on ? [[this.on.id, SHUT]] : [])] }; }
}
export const name = (b) => TYPES[b.type].label.toLowerCase();

/* ---------- the buckets ---------- */
const staves = ["#8d6a45", "#7b5a3a", "#99764e"]; export const PAILS = {
  /* a pail of staves, two hoops, a handle of rope, full to the brim */
  p_pail(B) { const n = 9; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, P = (q, r, y) => [Math.sin(q) * r, y, Math.cos(q) * r]; B.poly([P(a, .026, 0), P(b, .026, 0), P(b, .034, .056), P(a, .034, .056)], { m: M.PLANK, c: staves[i % 3], ao: [.7, .7, 1, 1], uv: [[0, 0], [.02, 0], [.02, .06], [0, .06]] }); B.poly([P(b, .029, .046), P(a, .029, .046), P(a, .034, .056), P(b, .034, .056)], { m: M.PLANK, c: "#5b412b", ao: .7 }); } B.disc(0, .046, 0, .030, 9, { m: M.WATER, c: "#5f8296", ao: 1 }); B.mid(() => { for (const [y, r] of [[.012, .0285], [.042, .0335]]) B.ring(0, y, 0, r, .0022, 10, { m: M.METAL, c: "#4c4744" }); B.bar([-.034, .054, 0], [0, .088, 0], .005, { m: M.CLOTH, c: "#b79a5e" }); B.bar([0, .088, 0], [.034, .054, 0], .005, { m: M.CLOTH, c: "#b79a5e" }); }); },
};
export const PAILGEAR = {
  /* hanging from the right hand */
  pailg: held((B) => { B.at(.125, .27, .02, 0, (q) => { q.turn(0, 0, 0, [[.062, 0], [.082, .135], [.074, .135], [.066, .105]], 10, 0x8d6a45, 10); q.turn(0, .108, 0, [[.072, 0], [0, .002]], 10, 0x5f8296, 10); for (const y of [.03, .10]) q.turn(0, y, 0, [[.070 + y * .10, 0], [.072 + y * .10, .012]], 10, 0x4c4744, 10); q.beam([-.078, .13, 0], [0, .215, 0], .008, 0xb79a5e, 10); q.beam([0, .215, 0], [.078, .13, 0], .008, 0xb79a5e, 10); }); }),
}; void h1;

/* ---------- seen ---------- */
/* a place on the way from the water, d tiles along it: x, y, and which way it goes */
export function along(P, d) { let i = 1; for (; i < P.length - 1; i++) { const L = hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d <= L) break; d -= L; } const a = P[i - 1], b = P[i], L = hyp(b[0] - a[0], b[1] - a[1]) || 1, k = clamp(d / L, 0, 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / L, (b[1] - a[1]) / L]; }
const CLOTHS = [[.16, .055, .035], [.20, .135, .045], [.075, .10, .045], [.12, .075, .04], [.06, .09, .15]], WHO = ["man", "woman", "bearded", "farmer", "woman"];
export function bucketline(c, T, t, size, big, night, put, shown) {
  const S = c.S, L = c.L, R = c.realm, F = R && R.fires, f = F && F.on; if (!f || !shown(S.project(f.x, L.heightAt(f.x, f.y), f.y), 30 * S.cam.z)) return; const H = (x, y) => L.heightAt(x, y) + .02, V = R.people, grown = (p) => V.age(p) >= 14, far = f.size / 2 + .35;
  const come = (i) => ease((f.t - 2.2 - i * .28) / 3.2), who = (i, x, y, a, act, ph, gear, k) => { const man = c.part("fire" + i, (p) => !p.w && grown(p), grown); if (man === null) return false; if (k < 1) { /* running up from somewhere */ const g = hash2(i, 7, 3) * 6.28, d = 5.5 * (1 - k); x += Math.sin(g) * d; y += Math.cos(g) * d; a = g + Math.PI; act = 1; ph = t * 15 + i; gear = null; } if (k > 0) put(WHO[i % 5], x, y, H(x, y), a, act, ph, fr(i * .381 + .13), CLOTHS[i % 5], gear, 1, man || null); return k >= 1; };
  if (f.P) { /* the line: everybody turned across it, so that each takes from one side and gives to the other */ const n = Math.min(F.places(), F.hands()), end = Math.max(.6, f.L - .30), pitch = end / Math.max(1, n - 1); let last = null; for (let i = 0; i < n; i++) { const [x, y, dx, dy] = along(f.P, i * pitch), s = i % 2 ? 1 : -1, X = x - dy * .10 * s, Y = y + dx * .10 * s, fire = i === n - 1, a = fire ? Math.atan2(f.x - X, f.y - Y) : Math.atan2(dy * s, -dx * s), on = who(i, X, Y, a, fire ? 3 : 5, fire ? t * 3.1 : t * 4.4 + i * Math.PI, fire ? ["pailg"] : null, come(n - 1 - i)); if (fire && on) last = [X, Y]; }
    /* the buckets: from hand to hand, full ones one way, and children run back with the empty ones */ if (F.line() > .3) { for (let i = 0; i < n - 1; i++) { const q = fr(t * .70 + (i % 2) * .5), u = (i + ease(q * 1.6)) * pitch, [x, y, dx, dy] = along(f.P, u); void dy; T.push(T.kit("p_pail"), [x, H(x, y) + (.115 + .035 * Math.sin(Math.min(1, q * 1.6) * Math.PI)) * big, y, i + dx], [0, -.5, 0, big]); } for (let j = 0; j < 2 && n > 6; j++) { const q = fr(t * .045 + j * .5) * 2, back = q < 1, d = (back ? 1 - q : q - 1) * end, [x, y, dx, dy] = along(f.P, d), man = c.part("firekid" + j, (p) => V.age(p) >= 7 && V.age(p) < 14, (p) => !p.w && V.age(p) >= 7); if (man === null) continue; const X = x - dy * .48, Y = y + dx * .48, w = back ? -1 : 1; put("man", X, Y, H(X, Y), Math.atan2(dx * w, dy * w), 1, d * 26, .3 + j * .4, CLOTHS[j], back ? ["pailg"] : null, man && V.age(man) < 14 ? .72 : 1, man || null); } }
    f.thrower = last; }
  else { /* no water near: sacks and spades */ const n = Math.min(9, F.hands()); for (let i = 0; i < n; i++) { const g = i / n * 6.28 + .4, x = f.x + Math.sin(g) * far, y = f.y + Math.cos(g) * far; who(i, x, y, g + Math.PI, 3, t * 3.4 + i, ["spadeg"], come(i)); } f.thrower = null; }
}
const HOT = [1, .82, .42], FIRE = [1, .52, .16], WET = [.62, .78, .97];
/* the flames, the smoke and the water, as light (glow.js) */
export function blaze(G, R) {
  const F = R.fires; if (!F) return; const S = G.S, t = S.time, night = S.U.uGlowy.value, V = S.U.uViewDir.value, near = (x, y) => Math.abs(x - S.cam.x) < 60 && Math.abs(y - S.cam.y) < 60, tall = (b) => { try { const m = S.mesh((b.foot ? "big_" : "") + b.type + ":" + (b.level || 1), 0); if (!m.boundingBox) m.computeBoundingBox(); return clamp(m.boundingBox.max.y, .5, 2.4); } catch (_) { return .9; } };
  const soot = (x, y, H, s, k, n) => { const g = G.L.heightAt(x, y) + H * .7; for (let i = 0; i < n; i++) { const q = fr(t * .13 + i / n), a = i * 2.4, d = q * q * 1.7 + .10 * Math.sin(t * .8 + i); G.spark([x + Math.cos(a) * .20 * s + S.right[0] * d, g + q * (1.6 + 1.1 * s), y + Math.sin(a) * .20 * s + S.right[2] * d], (.24 + .75 * q) * s, [.050, .045, .042], k * Math.min(1, q * 7) * (1 - q), 7, i, 1, i * .37); } };
  const f = F.on; if (f && near(f.x, f.y)) { const h = clamp(f.heat, 0, 1), k = ease(f.t / 3) * ease(h / .12), g = G.L.heightAt(f.x, f.y), s = f.size, H = f.high || (f.high = tall(f.b)), out = .30 * s, n = Math.round(14 + 30 * h + 4 * s); soot(f.x, f.y, H, .75 + .30 * s, (.45 + .55 * h) * k, 16);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + 1, r = s * .40 * Math.sqrt(hash2(i, 3, 5)), low = i % 4 === 0, y0 = low ? H * (.12 + .20 * hash2(i, 9, 1)) : H * (.40 + .45 * (1 - r / s)), w = .72 + .28 * Math.sin(t * (5 + 3 * hash2(i, 1, 1)) + i * 2), z = (low ? .26 : .40 + .34 * hash2(i, 2, 7) ** 2) * (.62 + .85 * h) * w * (s > 2 ? 1.25 : 1); G.spark([f.x + Math.cos(a) * r + V.x * out, g + y0 + z * .42 + V.y * out * .3, f.y + Math.sin(a) * r + V.z * out], z, HOT, k * (.46 + .22 * w), 6, .10 * Math.sin(t * 3 + i), .74, i * .29); }
    for (let i = 0; i < 16; i++) { const q = fr(t * .38 + hash2(i, 4, 4)), a = i * 1.7 + q * 3; G.spark([f.x + Math.cos(a) * (.3 + q) * .4 * s + V.x * out, g + H * .8 + q * 1.8, f.y + Math.sin(a) * (.3 + q) * .4 * s + V.z * out], .030, HOT, h * k * (1 - q) * 1.4, 0, 0, .3); } const w = .88 + .12 * Math.sin(t * 13 + 2 * Math.sin(t * 5)); G.light(f.x, g + .7, f.y, 2.4 + s * 1.6, FIRE, (.4 + h) * k * w * (.6 + 1.7 * night)); G.light(f.x + V.x * s * .7, g + .25, f.y + V.z * s * .7, 1.6 + s, FIRE, (.4 + h) * k * w * (.5 + 1.3 * night));
    if (f.thrower) { const [x, y] = f.thrower, z = G.L.heightAt(x, y) + .24, u = fr(t * 3.1 / 6.283), go = ease((u - .28) / .06) * (1 - ease((u - .80) / .1)); for (let i = 0; i < 20 && go > .02; i++) { const q = clamp((u - .30) / .40 - i * .016, 0, 1), e = .14 * (hash2(i, 6, 6) - .5); if (q <= 0 || q >= 1) continue; G.spark([x + (f.x - x) * q * .82 + e, z + Math.sin(q * Math.PI * .70) * .70 + e, y + (f.y - y) * q * .82 - e], .060, WET, go * .9, 0, 0, .8); } if (u > .66) for (let i = 0; i < 7; i++) { const q = (u - .66) / .34; G.spark([f.x + (x - f.x) * .35 + (hash2(i, 8, 1) - .5) * .5, g + H * .5 + q * .9, f.y + (y - f.y) * .35], .18 + .30 * q, [.80, .83, .86], (1 - q) * .45, 7, i, 1, i * .3); } } }
  /* and what has burnt smokes a while longer */ for (const [id, s] of F.burnt) { const b = R.w.town().find((q) => q.id === id); if (!b) continue; const [x, y, z] = F.middle(b); if (near(x, y)) soot(x, y, tall(b), .45 + z * .14, clamp(s / 180, .15, .5), 6); }
}
