/* How finely everything is drawn (Joseph, 23 Dec 2026, on his phone: "it's pretty laggy ... Maybe you could work on the level of detail settings ... there's probably different variables we could combine").
   One number, 0 to 6, moves them together, and what is noticed least goes first: how many pixels, how fine the ground and the grain of things, how soft the shadows, how much grass, and how often what stands still
   is painted afresh (still.js; strips: how many of its twelve strips a picture). It watches how evenly the pictures come, steps down quickly when they come late, steps up slowly when there is room, and remembers what
   this device could and could not do, so it opens right the next time. No drawing here. */
export const LEVELS = [
  { dpr: 1, one: .8, shadow: 768, fine: .2, grass: .40, strips: .5 },
  { dpr: 1.2, one: .9, shadow: 1024, fine: .4, grass: .55, strips: .5 },
  { dpr: 1.45, one: 1, shadow: 1024, fine: .4, grass: .70, strips: 1 },
  { dpr: 1.7, one: 1, shadow: 2048, fine: .4, grass: .85, strips: 1 },
  { dpr: 1.9, one: 1, shadow: 2048, fine: 1, grass: 1, strips: 1 },
  { dpr: 2.2, one: 1, shadow: 2048, fine: 1, grass: 1, strips: 1 },
  { dpr: 2.7, one: 1, shadow: 2048, fine: 1, grass: 1, strips: 1 },
];
export const TOP = LEVELS.length - 1, FIRST = 3, LIGHT = 1;
/* the three he can choose by hand. Anything else finds its own level */
export const SETTINGS = { low: LIGHT, middle: 3, high: TOP }; export const levelOf = (choice, own) => SETTINGS[choice] ?? own;
/* 60 pictures a second is the aim. A screen that could show 120 is not asked to: it doubles the work, heats the phone, and a hot phone slows down */
export const GAP = 10.5, LATE = 28, /* a picture that took longer than this came late */ WINDOW = 45, CALM = 8000, REST = 600000, /* and one that took longer than this came from a page that was away for a moment, or from a device that is nowhere near keeping up. One alone says nothing, so many running do */ STALL = 260, RUN = 3, THIN = .6;
/* pixels to draw for each of the page's, on a screen with `device` of its own for each */
export const pixels = (level, device, thin = 1) => { const l = LEVELS[level]; return thin * (device <= 1.3 ? device * l.one : Math.min(device, l.dpr)); };
export class Detail {
  constructor(saved) { const s = saved || {}, n = (v, d) => Number.isFinite(v) ? Math.max(0, Math.min(TOP, Math.round(v))) : d; this.level = n(s.level, FIRST); this.bad = s.bad && typeof s.bad === "object" ? { ...s.bad } : {}; this.thin = 1; this.clear(); }
  clear() { this.gaps = []; this.skip = 12; this.good = 0; this.stuck = 0; }
  /* may it try the level above now? not if that was too much for this device lately; each failure doubles the wait */
  mayTry(l, now) { const b = this.bad[l]; return !b || now - b.at > REST * Math.pow(2, Math.min(7, (b.n || 1) - 1)); }
  /* one picture shown, `gap` ms after the last. Returns the new level when it changes, or null */
  shown(gap, now) {
    if (!(gap > 0) || gap > STALL) {
      this.skip = Math.max(this.skip, 6); this.stuck = gap > 0 ? this.stuck + 1 : 0; if (this.stuck < RUN || !this.level && this.thin < 1) return null;
      /* this used to be taken for a page that was away, picture after picture: the slower they came, the less was done about it, and a walk begun at a second and a half a picture stayed that way for minutes (Sebastian's playtest,
         31 Dec 2026). No level is held against the device for it: when it was something passing, it climbs back a step at a time.
         And where even the lightest is out of reach (no graphics chip at all), fewer pixels than the page has: a soft picture that moves is a game, and a sharp one that stands still is not */
      if (!this.level) this.thin = THIN; this.level = gap > STALL * 3 ? 0 : Math.max(0, this.level - 3); this.clear(); return this.level;
    } this.stuck = 0; if (this.skip > 0) { this.skip--; return null; } this.gaps.push(gap); if (this.gaps.length < WINDOW) return null;
    const g = this.gaps.sort((a, b) => a - b), mid = g[g.length >> 1], late = g.filter((v) => v > LATE).length / g.length, took = g.reduce((a, b) => a + b, 0); this.gaps = [];
    if (late > .3 && this.level > 0) { const was = this.bad[this.level]; this.bad[this.level] = { at: now, n: Math.min(8, ((was && was.n) || 0) + 1) }; this.level = Math.max(0, this.level - (mid > 38 ? 2 : 1)); this.clear(); return this.level; }
    if (late < .06 && mid < 18.5) { this.good += took; if (this.good > CALM && this.thin < 1) { this.thin = 1; this.clear(); return this.level; } if (this.good > CALM && this.level < TOP && this.mayTry(this.level + 1, now)) { this.level++; this.clear(); return this.level; } } else this.good = 0; return null;
  }
  save() { return { level: this.level, bad: this.bad }; }
}
