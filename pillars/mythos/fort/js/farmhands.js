/* What is seen of the work on the fields, and the animals (fields.js has the rules, crops.js the plants). An ox team goes down the furrow with the plough, a sower casts seed
   from the basket on his arm, reapers swing their scythes side by side and women bind the sheaves behind them; sheep graze the land that rests. Everyone is one of his people. */
import { SIZE } from "./people.js"; import { fieldLane, fieldSeed } from "./harvest.js";
const PI = Math.PI, fr = (v) => v - Math.floor(v), h1 = (n) => fr(Math.sin(n * 127.1 + 11.7) * 43758.5453), clamp = (v, a, b) => v < a ? a : v > b ? b : v, NONE = [.2, .1, .05, 0];
/* one animal. act: 0 stand, 13 walk, 17 graze, 18 lie */
export function beast(T, S, L, name, x, y, a, act, ph, sd, size, coat = NONE) { const k = size * SIZE[name], h = L.heightAt(x, y); T.push(T.crew(name), [x, h, y, a], [act, ph, sd, k], coat); T.push(T.under, [x, h, y, .72 * k], [act === 18 ? .5 : .36, 0, 0, 0]); }
/* an animal that lives somewhere: it grazes, walks a little way and grazes again, and lies down now and then. Where it is comes from the clock. r: how far it strays */
export function strolls(x, y, r, sd, t, rest = .2) { const T = 17 + sd * 11, u = t / T + sd * 40, i = Math.floor(u), f = u - i, P = (n) => { const a = h1(n * 3.7 + sd * 91) * 2 * PI, d = Math.sqrt(h1(n * 5.3 + sd * 57)) * r; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }, A = P(i), B = P(i + 1), dx = B[0] - A[0], dy = B[1] - A[1], D = Math.hypot(dx, dy), go = clamp(D / .16 / T, .02, .5); if (f < go) { const k = f / go; return { x: A[0] + dx * k, y: A[1] + dy * k, a: Math.atan2(dx, dy), act: 13, ph: k * D * 30 }; } return { x: B[0], y: B[1], a: Math.atan2(dx, dy) + (h1(i + sd * 7) - .5) * 1.6, act: h1(i * 1.9 + sd * 31) < rest ? 18 : h1(i * 2.3 + sd * 13) < .8 ? 17 : 0, ph: 0 }; }
/* c: the crowd (crowd.js), which knows who is free; put: how it draws a person */
export function fieldwork(c, T, t, size, big, night, put, shown) {
  const R = c.realm, F = R.fields, S = c.S, L = c.L, V = R.people; if (!F) return; const works = (type) => (p) => !!p.w && p.w !== "crew" && V.block(p.w)?.type === type, grown = (p) => !p.w && V.age(p) >= 14, any = works("farm");
  for (const f of F.L) { const cx = f.x0 + f.w / 2, cy = f.y0 + f.d / 2, rad = Math.hypot(f.w, f.d) / 2 * S.cam.z; if (!shown(S.project(cx, S.gy, cy), rad + 30)) continue; const sd0 = fieldSeed(f), n = f.tiles.length;
    const see = (role, sex) => { if (!V) return undefined; const p = c.part("fw" + f.id + role, (q) => any(q) && !!q.s === sex, any, grown, (q) => V.age(q) >= 14 && q.w !== "crew"); return p; };
    if (f.ph === "plough" || f.ph === "sow" || f.ph === "reap") {
      const N = F.now(f), s = N.s, k = N.k, corn = !(f.crop === "beans" || f.crop === "greens"); if (night > .8) continue; for (let r = 0; r < N.p.n; r++) {
        const lane = fieldLane(f,N,r);
        if (!lane) continue;
        const {x:X,z:Y,angle:a}=lane;
        const ux = Math.sin(a), uy = Math.cos(a), far = (s.at + s.w * k) / N.p.n, at = (fwd, lat) => [X + (ux * fwd + uy * lat) * size, Y + (uy * fwd - ux * lat) * size], H = (p) => L.heightAt(p[0], p[1]) + .006, sd = fr(sd0 + r * .37);
        const man = see(r, false); if (man === null) continue;
        if (f.ph === "plough") { const go = far * 34, P = at(0, 0), M = at(-1.02, 0); T.push(T.kit("plough"), [P[0], H(P) - .004, P[1], a], [0, sd, 0, size]); for (const q of [-1, 1]) { const O = at(2.12, q * .26); beast(T, S, L, "ox", O[0], O[1], a, 13, go + (q > 0 ? 1.3 : 0), fr(sd0 * 5 + (q > 0 ? .11 : 0)), size); } put("farmer", M[0], M[1], H(M), a, 19, go * 1.15, sd, [.2, .16, .1], null, 1, man); }
        else if (f.ph === "sow") { const M = at(0, 0); put("farmer", M[0], M[1], H(M), a, 18, far * 26, sd, [.2, .16, .1], ["seedlip"], 1, man); const v = Math.max(0, Math.sin(far * 13)); if (v > .3) for (let i = 0; i < 4; i++) { const G = at(.35 + .12 * i, .22 + .10 * i - v * .5); T.push(T.under, [G[0], H(G) + .05 * (1 - v), G[1], .045], [0, -.30 * v, 0, 0]); } }
        else { const M = at(-.12, corn ? .10 : 0), ph = t * 3.1 + r * .55; put(corn ? "farmer" : r % 2 ? "woman" : "farmer", M[0], M[1], H(M), a, corn ? 17 : 5, corn ? ph : t * 2.4 + sd * 40, sd, [.2, .16, .1], corn ? ["scythe"] : ["basketg"], 1, man);
          if (r % 2 === 0 && s.at > 0 && corn) { const w = see("b" + r, true); if (w !== null) { const B = at(-1.9 - .3 * sd, .35), q = fr(t / 5.2 + sd); put("woman", B[0], B[1], H(B), a + (q < .6 ? .5 : 0), q < .6 ? 5 : 6, t * 2.4 + sd * 20, sd, [.2, .1, .1], q < .6 ? null : ["carrywheat"], 1, w); } } }
      }
      // Every cut already posts to the physical pile. No second copy on the rows.
      continue;
    }
    /* while it grows someone goes along the rows with a hoe; on land at rest there are sheep */
    if (f.ph === "grow" && F.stage(f) < 4 && night < .6) { const m = Math.min(4, Math.ceil(n * .05)); for (let i = 0; i < m; i++) { const T0 = 34 + 9 * h1(i + sd0), j = Math.floor(t / T0 + i * .37 + sd0), k = fr(t / T0 + i * .37 + sd0), A = f.tiles[Math.floor(h1(j * 1.7 + i * 5 + sd0 * 9) * n)], B = f.tiles[Math.floor(h1((j + 1) * 1.7 + i * 5 + sd0 * 9) * n)], a0 = [A[0] + .5, A[1] + .5], b0 = [B[0] + .5, B[1] + .5], D = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), walk = clamp(D / .55 / T0, .02, .6), man = see("h" + i, i % 2 === 1); if (man === null) continue; const go = k > 1 - walk, u = go ? (k - 1 + walk) / walk : 0, x = a0[0] + (b0[0] - a0[0]) * u, y = a0[1] + (b0[1] - a0[1]) * u; put(i % 2 ? "woman" : "farmer", x, y, L.heightAt(x, y), go ? Math.atan2(b0[0] - a0[0], b0[1] - a0[1]) : h1(j + i) * 6.3, go ? 1 : 5, go ? u * D * 26 : t * 2.4 + i * 9, fr(sd0 + i * .31), [.2, .16, .1], go ? null : ["hoe"], 1, man); } }
    if (f.ph === "rest") { const m = Math.min(9, 2 + Math.floor(n * .14)); for (let i = 0; i < m; i++) { const A = f.tiles[Math.floor((i + .5) / m * n)], w = strolls(A[0] + .5, A[1] + .5, .8, fr(sd0 + i * .173), t, .25); if (F.at(Math.floor(w.x), Math.floor(w.y)) !== f) continue; beast(T, S, L, i % 6 === 5 ? "ram" : "sheep", w.x, w.y, w.a, w.act, w.ph, fr(sd0 + i * .173), size * (i % 4 === 3 ? .72 : 1)); } }
  }
}
