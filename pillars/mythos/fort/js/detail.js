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
export const GAP = 10.5, LATE = 28, /* a picture that took longer than this came late */ WINDOW = 45, CALM = 8000, REST = 600000, /* and one that took longer than STALL came from a page that was away for a moment, or from a device that is nowhere near keeping up. One or two say nothing. RUN of them among the last AMONG do, when those took SUM together and MEAN each: a browser shows such pictures one late and the next at once, so they never come in a row, and a good phone that stumbles two or three times while the game opens isn't meant */ STALL = 260, RUN = 3, AMONG = 8, SUM = 2400, MEAN = 200, THIN = .6;
/* pixels to draw for each of the page's, on a screen with `device` of its own for each */
export const pixels = (level, device, thin = 1) => { const l = LEVELS[level]; return thin * (device <= 1.3 ? device * l.one : Math.min(device, l.dpr)); };
export class Detail {
  constructor(saved) { const s = saved || {}, n = (v, d) => Number.isFinite(v) ? Math.max(0, Math.min(TOP, Math.round(v))) : d; this.level = n(s.level, FIRST); this.bad = s.bad && typeof s.bad === "object" ? { ...s.bad } : {}; this.thin = 1; /* the level it fell from when the pictures stood still */ this.from = 0; this.clear(); }
  /* how many of the last pictures stood still, and is it a device that falls behind? */ get stalls() { return this.last.filter((v) => v > STALL).length; } get behind() { return this.thin < 1 || this.stalls > 1; }
  /* the street costs more than the land from above: where that is already at its lightest, the street begins there as well */ after(o) { if (o.level && o.thin === 1) return; this.from = Math.max(this.from, this.level); this.level = 0; this.thin = o.thin; this.clear(); }
  clear() { this.gaps = []; this.skip = 12; this.good = 0; this.last = []; }
  /* may it try the level above now? not if that was too much for this device lately; each failure doubles the wait */
  mayTry(l, now) { const b = this.bad[l]; return !b || now - b.at > REST * Math.pow(2, Math.min(7, (b.n || 1) - 1)); }
  /* one picture shown, `gap` ms after the last. Returns the new level when it changes, or null. `calm`: nothing stirs, so the game goes slower on purpose and an ordinary gap says nothing; pictures that stand still do, also then */
  shown(gap, now, calm = false) {
    if (gap > 0) { this.last.push(Math.min(gap, 2000)); if (this.last.length > AMONG) this.last.shift(); }
    if (!(gap > 0) || gap > STALL) {
      this.skip = Math.max(this.skip, 6); const L = this.last, sum = L.reduce((a, b) => a + b, 0); if (this.stalls < RUN || sum < SUM || sum / L.length < MEAN || !this.level && this.thin < 1) return null;
      /* this used to be taken for a page that was away, picture after picture: the slower they came, the less was done about it, and a walk begun at a second and a half a picture stayed that way for minutes (Sebastian's playtest,
         31 Dec 2026). No level is held against the device for it: when it was something passing, it climbs back, and quickly up to where it was.
         And where even the lightest is out of reach (no graphics chip at all), fewer pixels than the page has: a soft picture that moves is a game, and a sharp one that stands still is not */
      this.from = Math.max(this.from, this.level); if (!this.level) this.thin = THIN; this.level = gap > STALL * 3 ? 0 : Math.max(0, this.level - 3); this.clear(); return this.level;
    } if (calm) return null; if (this.skip > 0) { this.skip--; return null; } this.gaps.push(gap); if (this.gaps.length < WINDOW) return null;
    const g = this.gaps.sort((a, b) => a - b), mid = g[g.length >> 1], late = g.filter((v) => v > LATE).length / g.length, took = g.reduce((a, b) => a + b, 0); this.gaps = [];
    if (late > .3 && this.level > 0) { const was = this.bad[this.level]; this.bad[this.level] = { at: now, n: Math.min(8, ((was && was.n) || 0) + 1) }; this.level = Math.max(0, this.level - (mid > 38 ? 2 : 1)); this.from = 0; this.clear(); return this.level; }
    if (late < .06 && mid < 18.5) { this.good += took; const calm = this.thin < 1 || this.level < this.from ? CALM / 4 : CALM; if (this.good > calm && this.thin < 1) { this.thin = 1; this.clear(); return this.level; } if (this.good > calm && this.level < TOP && this.mayTry(this.level + 1, now)) { this.level++; this.clear(); return this.level; } } else this.good = 0; return null;
  }
  save() { return { level: this.level, bad: this.bad }; }
}
/* How many pictures are under way. A page orders them faster than a slow device can paint them; they pile up, and then all of the page waits for the pile: his thumb, the buttons, a screenshot (up to 46 seconds in GitHub's browser,
   31 Dec 2026). gl: where they are painted */
export class Underway {
  constructor(gl) { this.gl = gl; this.list = []; }
  /* may another one be begun, when no more than `most` are to be unfinished? One that has been gone for ten seconds isn't waited for */
  free(most, now) { const g = this.gl, L = this.list; while (L.length && (now - L[0].at > 1e4 || g.getSyncParameter(L[0].sync, g.SYNC_STATUS) !== g.UNSIGNALED)) g.deleteSync(L.shift().sync); return L.length < most; }
  sent(now) { const g = this.gl, sync = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!sync) return; g.flush(); this.list.push({ sync, at: now }); }
}
