/* The healer's house (Joseph, 23 Dec 2026: "I want the healer to function. I want to be able to garrison injured troops in order to heal them" · "Idle troops should
   automatically transport injured troops to a healer"). It has beds. Whoever can walk goes in by himself, whoever can't is carried on a litter by two idle
   soldiers once no enemy is near, and each goes back to where he stood when he is whole. Nobody comes back from the dead here. No drawing: army.js shows them.
   A realm without this (a test) mends its soldiers as it did before. */
import { bulk } from "./realm.js";
/* more ward, more beds: a wing or a herb garden he adds (adds.js) counts in proportion */
export const bedsIn = (l, size = 1) => Math.round(BEDS[Math.max(1, Math.min(5, l))] * (1 + .85 * (size - 1))); const bedsOf = (b) => bedsIn(b.level || 1, bulk(b));
export const BEDS = [0, 3, 4, 6, 8, 10], MEND = [0, 2.2, 3, 4.2, 5.6, 7.5]; const hyp = Math.hypot, lv = (b) => Math.max(1, Math.min(5, b.level || 1));
/* below this share of his strength a man can't walk; below the other he is worth a bed */
export const LAME = .45, HURT = .9; const NEAR = 10, REACH = 45;
export class Ward {
  constructor(R) { this.R = R; this.teams = []; this.n = 0; this.t = 0; R.ward = this; if (R.gone > 5e3) this.settle(R.gone / 1e3); }
  houses() { return this.R.w.town().filter((b) => b.type === "healer" && !(this.R.works[b.id] && (this.R.works[b.id].k === "up" || this.R.works[b.id].hands && !this.R.works[b.id].eta))); }
  inside(b) { return this.R.men.filter((m) => m.inn === b.id && m.hp > 0); }
  room(b) { return bedsOf(b) - this.R.men.filter((m) => m.hp > 0 && (m.inn === b.id || m.sick === b.id)).length; }
  /* who doesn't act for himself: in bed, on a litter, or at the back end of one */
  holds(m) { return !!(m.inn || m.borne || m.tow); }
  alarm(m) { return this.R.men.some((o) => o.side && o.hp > 0 && hyp(o.x - m.x, o.y - m.y) < NEAR); }
  nearest(m) { let best = null, bd = 1e9; for (const b of this.houses()) { if (this.room(b) < 1) continue; const d = hyp(b.x - m.x, b.y - m.y); if (d < bd) { bd = d; best = b; } } return best; }
  /* he goes by himself, slowly if he is badly hurt */
  walk(m, b) { if (!m.post) m.post = [m.px ?? m.x, m.py ?? m.y, m.up]; m.sick = b.id; m.aim = 0; m.beat = null; const [x, y] = this.R.door(b); this.R.go(m, x, y, 0, (q) => this.enter(q, b.id)); }
  enter(m, id) { const b = this.R.blocks().get(id); m.sick = null; m.borne = 0; if (!b || bedsOf(b) <= this.inside(b).length) return false; m.inn = id; m.path = null; m.then = null; m.st = "inn"; m.aim = 0; m.up = 0; const [x, y] = this.R.door(b); m.x = x; m.y = y; if (this.R.recordMended) this.R.recordMended(m, b, "In healer's care"); this.R.say("abed", { m, b }); return true; }
  leave(m, home = true) { const b = this.R.blocks().get(m.inn); m.inn = null; m.st = "stand"; if (b) { const [x, y] = this.R.door(b); m.x = x; m.y = y; } const p = m.post; m.post = null; m.px = m.x; m.py = m.y; if (home && p) this.R.go(m, p[0], p[1], p[2] || 0); }
  /* he gave this man an order: whatever he was doing here is over */
  free(m) { /* and he stays where he is told to stand, for a while at least */ m.wait = this.R.t + 90; if (m.inn) this.leave(m, false); m.sick = null; m.post = null; for (const t of [...this.teams]) if (t.w === m.id || t.b.includes(m.id)) this.part(t); }
  /* the ones he sends himself. Says how many go, and how many beds were missing */
  send(ids, b) { const R = this.R, L = ids.map((i) => R.by(i)).filter((m) => m && !m.side && m.hp > 0 && m.hp < m.max && !m.inn).sort((p, q) => p.hp / p.max - q.hp / q.max); let n = 0; for (const m of L) { if (this.room(b) < 1) break; this.free(m); m.wait = 0; if (m.hp / m.max < LAME) { m.sick = b.id; m.wants = b.id; } else this.walk(m, b); n++; } this.t = 0; return { n, over: L.length - n, well: ids.length - L.length }; }
  part(t) { const R = this.R; this.teams = this.teams.filter((q) => q !== t); const w = R.by(t.w); if (w) { w.borne = 0; w.sick = null; w.st = "stand"; w.path = null; } for (const i of t.b) { const m = R.by(i); if (!m) continue; m.bear = 0; m.tow = 0; } }
  /* two who have nothing to do, whole and near, and not on a wall */
  hands(w) { const R = this.R; return R.men.filter((m) => !m.side && !R.unit(m).own && m.hp > m.max * .7 && m.st === "stand" && !m.path && !m.beat && !m.bear && !m.sick && !m.inn && !m.borne && !m.up && !(R.arts && R.arts.knows(m)) && hyp(m.x - w.x, m.y - w.y) < REACH).sort((p, q) => hyp(p.x - w.x, p.y - w.y) - hyp(q.x - w.x, q.y - w.y)).slice(0, 2); }
  look() {
    const R = this.R; if (!this.houses().length) return; for (const w of R.men) { if (w.side || R.unit(w).own || w.hp <= 0 || w.hp >= w.max * HURT || w.inn || w.borne || w.bear || w.st !== "stand" || w.path || (w.sick && !w.wants) || (w.wait || 0) > R.t || (!w.wants && R.arts && (R.arts.due(w) > 0 || R.arts.near(w))) || this.teams.some((t) => t.w === w.id) || this.alarm(w)) continue; const b = w.wants && R.blocks().get(w.wants) || this.nearest(w); if (!b) return; w.wants = 0; const share = w.hp / w.max;
      if (share >= LAME) { this.walk(w, b); continue; } const H = this.hands(w); if (H.length < 2) { /* nobody to carry him: he waits a little for someone, and then drags himself there */ w.alone = (w.alone || 0) + .5; if (w.alone > 12) { w.alone = 0; this.walk(w, b); } continue; } w.alone = 0; w.sick = b.id; w.post = w.post || [w.x, w.y, 0]; const t = { id: ++this.n, w: w.id, b: H.map((m) => m.id), h: b.id, st: "go", t: 0 }; this.teams.push(t); H.forEach((m, i) => { m.bear = t.id; m.back = [m.x, m.y]; R.go(m, w.x + (i ? .16 : -.16), w.y); }); return; /* one litter sets out at a time */ }
  }
  step(dt) {
    const R = this.R; this.t -= dt; if (this.t <= 0) { this.t = .5; this.look(); }
    for (const b of this.houses()) for (const m of this.inside(b)) { { /* with medicine they are up half as soon again; one jar does for forty seconds in bed */ const p = R.res, k = p && p.medicine > 0 ? 1.5 : 1; if (k > 1) p.medicine = Math.max(0, p.medicine - dt / 40); m.hp = Math.min(m.max, m.hp + MEND[lv(b)] * k * dt); } if (m.hp >= m.max) { this.leave(m); if (R.recordMended) R.recordMended(m, b, "Mended"); R.say("healed", { m, b }); } } for (const m of R.men) if (m.inn && !this.houses().some((b) => b.id === m.inn)) this.leave(m);
    for (const t of [...this.teams]) { const w = R.by(t.w), [a, c] = t.b.map((i) => R.by(i)); t.t += dt; if (!w || w.hp <= 0 || !a || a.hp <= 0 || !c || c.hp <= 0 || a.aim || c.aim || !R.blocks().get(t.h) || this.alarm(w)) { this.part(t); continue; }
      const there = (m) => !m.path && !m.asked; if (t.st === "go") { if (there(a) && there(c) && hyp(a.x - w.x, a.y - w.y) < .9 && hyp(c.x - w.x, c.y - w.y) < .9) { t.st = "lift"; t.t = 0; } else if (t.t > 60) { this.part(t); w.wait = R.t + 30; } continue; }
      if (t.st === "lift") { if (t.t < 1.6) continue; t.st = "carry"; t.t = 0; w.borne = t.id; c.tow = t.id; const [x, y] = R.door(R.blocks().get(t.h)); R.go(a, x, y); a.slow = 1; continue; }
      /* the one in front leads, the other keeps his end */ const dx = a.x - c.x, dy = a.y - c.y, d = hyp(dx, dy) || .01, L = .34; if (d > L) { c.x += dx / d * (d - L); c.y += dy / d * (d - L); c.ph += (d - L) * 26; } c.yaw = Math.atan2(dx, dy); w.x = (a.x + c.x) / 2; w.y = (a.y + c.y) / 2; w.yaw = c.yaw; w.px = w.x; w.py = w.y; if (!there(a)) { if (t.t > 240) this.part(t); continue; }
      const post = w.post; a.slow = 0; this.teams = this.teams.filter((q) => q !== t); w.borne = 0; if (!this.enter(w, t.h)) { w.st = "stand"; w.wait = R.t + 15; } w.post = post; for (const m of [a, c]) { m.bear = 0; m.tow = 0; const p = m.back; m.back = null; if (p) R.go(m, p[0], p[1]); } R.say("carried", { m: w }); }
  }
  /* he was away: they had all the time they needed */
  settle(secs) { for (const m of this.R.men) if (m.inn) { const b = this.R.blocks().get(m.inn); m.hp = Math.min(m.max, m.hp + MEND[b ? lv(b) : 1] * secs); if (m.hp >= m.max) this.leave(m, false); } }
}
