/* How a crew works together, for whoever draws one at a job that is really going on (sawcrew.js at the mill, campcrew.js at the lumber camp). Nothing here changes the town, and nothing here draws: it says where each man is, what
   he is at and where his hands are, from one picture to the next. No three.js, so all of it can be tested.
   A man's work is written down as it is done, step after step (a generator): go there, take hold, roll it over, climb up, saw. So he always comes from where he was, ends what he has begun, and nobody leaps or stops in mid-stroke. */
const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, fr = (v) => v - Math.floor(v), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const ease = (k) => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;

/* ---------- hands ---------- */
/* What the shader is told by a man who has something in both hands (army-gl.js, 60, 61 and 63): how high over his feet and how far before him it is, in tiles, in one number. 63 goes along with it: step is how far through a pace */
export const grip = (y, z) => Math.round(clamp(y, 0, .9) * 1000) + clamp(z, 0, .49);
export const gripOn = (y, z, step) => Math.round(clamp(y, 0, .9) * 200) * 100 + Math.min(99, Math.floor(fr(step / TAU) * 100)) + clamp(z, 0, .49);
/* The same sums as the shader does: how far he stoops, how low he goes, and how far his hand is from his shoulder, in his own heights (an arm is .268 long). w: his size. So the tests can see whether his hands get there */
export const ARM = .1450 + .1237;
export function hold(y, z, w, knee) {
  y /= w; z /= w; const s = clamp((y - .05) / .37, 0, 1), drop = knee ? .205 : .15 * (1 - s * s * (3 - 2 * s)) + .012, hy = .46 - drop, r = Math.max(hyp(z, y - hy), .02), g = Math.acos(clamp((.0812 + r * r - .0576) / (.57 * r), -1, 1)), lean = clamp(Math.atan2(z, y - hy) - g, -.12, knee ? 1.3 : 1.15);
  return { drop, lean, arm: hyp(y - hy - .285 * Math.cos(lean), z - .285 * Math.sin(lean)) };
}

/* ---------- a crew ---------- */
export const PACE = .92;
/* u, v: where he is on the plot, in its own measure (front to +v), h: over its ground, a: which way he faces. tool: a pole, a broom or a lever that is drawn from one point to another */
export class Hand {
  constructor(crew, role, who, u, v, a = 0, h = crew.ground) { Object.assign(this, { crew, role, who, u, v, h, a, act: 0, ph: 0, walked: 0, gear: null, tool: null, on: true }); }
  be(act, ph = 0, gear = null) { this.act = act; this.ph = ph; this.gear = gear; this.tool = null; }
  /* a pole in his hands: from its low end to its high one */
  pole(kind, a, b) { this.tool = { kind, a, b }; }
  /* he walks over. o: h how high he comes out, face which way he turns there, pace, gear what he carries, act how he carries it */
  *walk(u, v, o = {}) {
    const c = this.crew, h1 = o.h ?? c.ground, d0 = hyp(u - this.u, v - this.v, (h1 - this.h) * 1.3), h0 = this.h; let left = d0;
    while (left > 1e-4) {
      const s = Math.min(left, (o.pace || PACE) * c.dt), k = s / left, du = u - this.u, dv = v - this.v; if (hyp(du, dv) > .02) this.a = Math.atan2(du, dv); const g = hyp(du, dv) * k;
      this.u += du * k; this.v += dv * k; left -= s; this.h = mix(h1, h0, left / d0); this.walked += g; this.be(o.gear ? 6 : 1, this.walked * 26, o.gear || null); if (o.pole) this.shoulder(o.pole); if (left <= 1e-4) break; yield;
    }
    this.u = u; this.v = v; this.h = h1; if (o.face !== undefined) this.a = o.face;
  }
  /* by several places */ *way(L, o = {}) { for (let i = 0; i < L.length; i++) yield* this.walk(L[i][0], L[i][1], i === L.length - 1 ? o : { ...o, h: L[i][2] ?? this.crew.ground, face: undefined }); }
  /* a pole over his shoulder while he goes */
  shoulder(kind) { const s = Math.sin(this.a), c = Math.cos(this.a), k = this.crew.big, q = .034 * k; this.pole(kind, [this.u + s * .13 * k + c * q, this.h + .15 * k, this.v + c * .13 * k - s * q], [this.u - s * .15 * k + c * q, this.h + .235 * k, this.v - c * .15 * k - s * q]); }
  /* both hands on something: at (u, y, v). knee: he kneels at it; going: he walks along with it */
  at(u, y, v, o = {}) { const s = Math.sin(this.a), c = Math.cos(this.a), z = (u - this.u) * s + (v - this.v) * c, t = y - this.h; this.be(o.knee ? 61 : o.going ? 63 : 60, o.going ? gripOn(t, z, this.walked * 26) : grip(t, z)); }
  /* where a point before him is: z ahead, x to his right, y over his feet */ spot(z, y, x = 0) { const s = Math.sin(this.a), c = Math.cos(this.a); return [this.u + s * z + c * x, this.h + y, this.v + c * z - s * x]; }
  /* he leans on an upright pole and looks about him */
  lean(kind = "pole") { const k = this.crew.big, b = .004 * Math.sin(this.crew.t * 1.3 + this.u * 9); this.be(60, grip((.150 + b) * k, .062 * k)); this.pole(kind, this.spot(.085 * k, .0), this.spot(.055 * k, .215 * k)); }
}
/* several of them at the same time, until the last has done */
export function* all(...G) { const done = G.map(() => false); for (;;) { let left = 0; for (let i = 0; i < G.length; i++) if (!done[i]) { if (G[i].next().done) done[i] = true; else left++; } if (!left) return; yield; } }
export class Crew {
  constructor(ground = 0) { this.ground = ground; /* how high the yard is paved */ this.dt = 0; this.t = 0; this.big = 1; this.jobs = []; this.men = []; }
  man(role, who, u, v, a, h) { const m = new Hand(this, role, who, u, v, a, h); this.men.push(m); return m; }
  *wait(s, f) { for (let t = 0; t < s; t += this.dt) { if (f) f(t / s); yield; } if (f) f(1); }
  go(dt, big = 1) { this.dt = Math.min(dt, .25); this.t += dt; this.big = big; for (const j of this.jobs) j.next(); }
}
/* the town's own clock, smooth between its steps: how long since this was last looked at. Nothing for a first look, or when the town was away from it too long to have been watched: then everybody is simply at his work */
export const LOST = 1.2;
export function since(o, R) { const t = R.t + (R.acc || 0), d = t - o.clock; o.clock = t; return !Number.isFinite(d) ? NaN : d < 0 || d > LOST ? NaN : d; }
