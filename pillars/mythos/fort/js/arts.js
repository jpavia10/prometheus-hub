/* Healers who go with the army (Joseph, 23 Dec 2026: "create a new unit to cast ranged or close up healing spells and skills with advanced animations"). Two of them, trained at the
   healer's house. The Mender works with herbs and her hands and has to be beside you; the Lightbearer sends light from his lantern to men far off. Each has one art for a single man and
   one for many. They choose for themselves, the worst hurt first, and he can call for the great one. It takes a strength that comes back slowly. The dead stay dead.
   No drawing here: glow.js shows it, from the casts this keeps. */
const hyp = Math.hypot;
/* cost: of a hundred. wind: seconds of gathering before it works. heal: strength given back, over secs. near: from how far. wide: how big the circle is. leaps: to how many more men, each time weaker */
export const ARTS = {
  hands: { name: "Laying on of hands", say: "One man, beside her.", cost: 16, wind: .95, heal: 42, secs: 2.6, near: .50 },
  ring: { name: "Ring of herbs", say: "Everyone hurt within a few steps of her.", cost: 52, wind: 1.5, heal: 46, secs: 4.5, near: 0, wide: 1.55 },
  thread: { name: "Lantern thread", say: "One man far off, and then two more beside him.", cost: 24, wind: .75, heal: 30, secs: 1.6, near: 5.2, leaps: 2, leap: 2.2 },
  dawn: { name: "Little dawn", say: "A light over all who are hurt in one place.", cost: 64, wind: 1.35, heal: 44, secs: 3.4, near: 5.2, wide: 1.45 },
};
/* what each knows: the small art, then the great one */
export const KNOWS = { mender: ["hands", "ring"], lamp: ["thread", "dawn"] };
export const FULL = 100; const BACK = 2.6, SEE = 6.5, WORTH = .88, SHY = 1.7;
export class Arts {
  /* casts: { id, by, art, x, y, to: [ids], t, wind, done, end } for as long as there is something to see. on: the healing under way */
  constructor(R) { this.R = R; this.casts = []; this.on = []; this.n = 0; this.t = 0; R.arts = this; }
  knows(m) { return KNOWS[m.u] || null; }
  mana(m) { return m.mp === undefined ? FULL : m.mp; }
  hurt(m, share = WORTH) { return m.hp > 0 && !m.side && !m.inn && !m.borne && m.hp + this.due(m) < m.max * share; }
  /* what is already on its way to him */
  due(m) { let n = 0; for (const h of this.on) if (h.to === m.id) n += h.left; return n; }
  castOf(m) { return this.casts.find((c) => c.by === m.id && !c.done); }
  round(x, y, r) { return this.R.men.filter((m) => this.hurt(m, .97) && hyp(m.x - x, m.y - y) <= r); }
  /* he calls for the great art himself. Says how many could */
  call(ids) { let n = 0; for (const i of ids) { const m = this.R.by(i), K = m && this.knows(m); if (!K || m.hp <= 0 || m.inn || this.castOf(m) || this.mana(m) < ARTS[K[1]].cost) continue; const a = ARTS[K[1]]; if (a.near) { const g = this.crowd(m, a, 1); if (!g) continue; this.begin(m, K[1], g.x, g.y, g.L); } else { const L = this.round(m.x, m.y, a.wide); if (!L.length) continue; this.begin(m, K[1], m.x, m.y, L); } n++; } return n; }
  /* the place within reach where the most hurt men stand together */
  crowd(m, a, least) { let best = null; for (const o of this.R.men) { if (!this.hurt(o) || hyp(o.x - m.x, o.y - m.y) > a.near) continue; const L = this.round(o.x, o.y, a.wide), v = L.reduce((s, q) => s + Math.min(a.heal, q.max - q.hp), 0); if (L.length >= least && (!best || v > best.v)) best = { v, L, x: L.reduce((s, q) => s + q.x / L.length, 0), y: L.reduce((s, q) => s + q.y / L.length, 0) }; } return best; }
  begin(m, art, x, y, L) { const a = ARTS[art]; m.mp = this.mana(m) - a.cost; m.path = null; m.tend = 0; m.st = "stand"; if (hyp(x - m.x, y - m.y) > .05) m.yaw = Math.atan2(x - m.x, y - m.y); const c = { id: ++this.n, by: m.id, art, x, y, x0: m.x, y0: m.y, h0: this.R.high(m), to: L.map((q) => q.id), t: 0, wind: a.wind, done: false, seed: (this.n * .6180339) % 1 }; this.casts.push(c); m.cast = c.id; this.R.say("cast", { m, art, x, y }); return c; }
  look(m, K) {
    const [small, great] = K, A = ARTS[great], S = ARTS[small], mp = this.mana(m); if (mp >= A.cost && !this.casts.some((c) => c.by === m.id && c.art === great && !c.lost && c.t < c.wind + A.secs)) { /* one at a time */ if (A.near) { const g = this.crowd(m, A, 3); if (g) { this.begin(m, great, g.x, g.y, g.L); return; } } else { const L = this.round(m.x, m.y, A.wide).filter((q) => this.hurt(q)); if (L.length >= 3) { this.begin(m, great, m.x, m.y, L); return; } } } if (mp < S.cost) return;
    let best = null, bv = 1; for (const o of this.R.men) { if (!this.hurt(o)) continue; const d = hyp(o.x - m.x, o.y - m.y); if (d > (S.near > 1 ? S.near : SEE)) continue; const v = o.hp / o.max + d * .03 + (o === m ? .12 : 0); if (v < bv) { bv = v; best = o; } } if (!best) return; const d = hyp(best.x - m.x, best.y - m.y);
    if (d <= S.near || best === m) { const to = [best]; for (let k = 0; k < (S.leaps || 0); k++) { const from = to[to.length - 1]; let q = null, qd = S.leap; for (const o of this.R.men) { if (to.includes(o) || !this.hurt(o)) continue; const e = hyp(o.x - from.x, o.y - from.y); if (e < qd) { qd = e; q = o; } } if (!q) break; to.push(q); } this.begin(m, small, best.x, best.y, to); return; }
    /* she goes to him, and back to her place when there is nobody left */ if (m.up || best.up || m.beat) return; if (!m.tend) { m.home = m.home || [m.px ?? m.x, m.py ?? m.y]; } m.tend = best.id; const k = .34 / d; this.R.go(m, best.x + (m.x - best.x) * k, best.y + (m.y - best.y) * k);
  }
  /* is there one of them near enough, with strength left, to see to him where he stands? Then he needn't walk to the healer's house */
  near(o) { return this.R.men.some((m) => { const K = !m.side && m.hp > 0 && !m.inn && !m.sick && m !== o && this.knows(m); return K && this.mana(m) >= ARTS[K[0]].cost && hyp(m.x - o.x, m.y - o.y) < SEE; }); }
  /* she doesn't fight: when one of them comes at her she gives ground, towards her own people if she can */
  shy(m) { const R = this.R; let e = null, d = SHY; for (const o of R.men) if (o.side && o.hp > 0 && !o.up === !m.up) { const q = hyp(o.x - m.x, o.y - m.y); if (q < d) { d = q; e = o; } } if (!e || m.up) return false; m.home = m.home || [m.px ?? m.x, m.py ?? m.y]; m.tend = 0; const base = Math.atan2(m.y - e.y, m.x - e.x); let best = null, bv = -1e9; for (let i = -2; i <= 2; i++) { const a = base + i * .55, X = m.x + Math.cos(a) * 2, Y = m.y + Math.sin(a) * 2, q = R.q(X, Y); if (q < 0 || !R.open(q, 0)) continue; let v = 0; for (const o of R.men) if (o.hp > 0 && o !== m && !o.inn) { const k = hyp(o.x - X, o.y - Y); if (k < 4) v += o.side ? k - 4 : (this.knows(o) ? 0 : .5); } if (v > bv) { bv = v; best = [X, Y]; } } if (!best) return false; R.go(m, best[0], best[1]); m.shy = 1; return true; }
  /* he sent this one somewhere: whatever she was gathering is let go, and her place is where he says */
  free(m) { const c = this.castOf(m); if (c) { c.done = true; c.lost = true; c.end = c.t + .4; m.mp = Math.min(FULL, this.mana(m) + ARTS[c.art].cost * .8); } m.cast = 0; m.tend = 0; m.home = null; m.shy = 0; }
  step(dt) {
    const R = this.R; this.t -= dt; const think = this.t <= 0; if (think) this.t = .3; for (const m of R.men) { const K = m.side || m.hp <= 0 ? null : this.knows(m); if (!K) continue; m.mp = Math.min(FULL, this.mana(m) + BACK * dt); if (!think || m.inn || m.borne || m.sick || this.castOf(m)) continue; if (m.tend) { const o = R.by(m.tend); if (!o || !this.hurt(o)) { m.tend = 0; } else if (hyp(o.x - m.x, o.y - m.y) <= ARTS[K[0]].near) { this.look(m, K); continue; } else if (m.path || m.asked) continue; }
      if (m.shy && !m.path && !m.asked) m.shy = 0; if (m.st === "move" && !m.tend) continue; if (this.shy(m)) continue; this.look(m, K); if (!this.castOf(m) && !m.tend && m.home && !R.men.some((o) => o.side && o.hp > 0 && hyp(o.x - m.home[0], o.y - m.home[1]) < SHY + .6) && !m.path && !m.asked) { const h = m.home; m.home = null; if (hyp(h[0] - m.x, h[1] - m.y) > .4) R.go(m, h[0], h[1]); } }
    for (const c of this.casts) { c.t += dt; if (c.done) continue; const m = R.by(c.by), a = ARTS[c.art]; if (!m || m.hp <= 0) { c.done = c.lost = true; c.end = c.t + .4; continue; } if (c.t < a.wind) continue; /* it is let go */ c.done = true; m.cast = 0; const L = a.wide ? this.round(c.x, c.y, a.wide) : c.to.map((i) => R.by(i)).filter((q) => q && q.hp > 0); c.to = L.map((q) => q.id); c.at = L.map((q) => [q.x, q.y, R.high(q)]); L.forEach((q, i) => this.on.push({ to: q.id, art: c.art, left: a.heal * Math.pow(.68, a.leaps ? i : 0), rate: a.heal * Math.pow(.68, a.leaps ? i : 0) / a.secs, wait: a.leaps ? i * .34 + .30 : .15 })); c.end = a.wind + a.secs + 1.6; R.say("healing", { m, art: c.art, x: c.x, y: c.y, n: L.length }); }
    if (this.casts.length) this.casts = this.casts.filter((c) => !c.done || c.t < c.end);
    for (const h of this.on) { if (h.wait > 0) { h.wait -= dt; continue; } const m = R.by(h.to); if (!m || m.hp <= 0) { h.left = 0; continue; } const n = Math.min(h.left, h.rate * dt); m.hp = Math.min(m.max, m.hp + n); h.left = m.hp >= m.max ? 0 : h.left - n; } if (this.on.length) this.on = this.on.filter((h) => h.left > .001);
  }
}
