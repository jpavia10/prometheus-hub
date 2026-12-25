/* The Fort's music. Real players, recorded: the soundtrack of the free game 0 A.D. (Wildfire Games, CC BY-SA 3.0; audio/fort/CREDITS.md).
   What plays follows what is happening: the farms by day, the tavern in the evening, quiet at night, winter's own, something low when
   raiders are on the road, drums in the fight and a trumpet when they are beaten. A calm piece plays through once and then the land is
   left to itself for a while. Nothing is fetched until he turns it on, and the browser streams it: a whole track is never held in memory. */
const DIR = new URL("../../../../audio/fort/", import.meta.url).href;
const OL = "Omri Lahav", AD = "the 0 A.D. music team";
export const TRACKS = {
  "highland-mist": ["Highland Mist", OL], "old-warhorse": ["An Old Warhorse Goes to Pasture", OL], "harvest-festival": ["Harvest Festival", OL], "waters-edge": ["Water's Edge", OL], celtica: ["Celtica", OL], "seasons-change": ["As Seasons Change", AD], sunrise: ["Sunrise", OL],
  tavern: ["Tavern in the Mist", "Mike Skalandunas"], "harvest-moon": ["Harvest Moon", AD], nocturne: ["Albian Nocturne", AD], "mountain-idyll": ["Mountain Idyll", AD], midwinter: ["Midwinter", AD], solstice: ["Solstice Festival", AD],
  "calm-before-storm": ["Calm Before the Storm", AD], "taiko-1": ["Taiko, the first", "Jeff Willet"], "taiko-2": ["Taiko, the second", "Jeff Willet"], victorious: ["You Are Victorious!", OL],
};
export const PLAYS = {
  dawn: ["sunrise"], day: ["highland-mist", "old-warhorse", "harvest-festival", "waters-edge", "celtica", "seasons-change"], dusk: ["tavern", "harvest-moon"], night: ["nocturne", "mountain-idyll"],
  "winter day": ["midwinter", "solstice", "waters-edge", "highland-mist"], "winter night": ["midwinter", "nocturne"], danger: ["calm-before-storm"], battle: ["taiko-1", "taiko-2"], won: ["victorious"],
};
const LOUD = new Set(["danger", "battle", "won"]);

/* v: {hour, winter 0-1, scouts, raid, blow} · blow: seconds since anyone was last struck, for a fight that has only drawn breath */
export function mood(v) {
  if (v.raid && v.blow < 9) return "battle"; if (v.raid || v.scouts) return "danger"; const h = (v.hour % 24 + 24) % 24, day = h >= 8 && h < 17;
  if (v.winter > .5) return h >= 6 && h < 18.5 ? "winter day" : "winter night"; return day ? "day" : h >= 5 && h < 8 ? "dawn" : h >= 17 && h < 20.6 ? "dusk" : "night";
}
/* the next piece for a mood: one not heard lately, if there is one */
export function pick(k, heard = [], rnd = Math.random) { const all = PLAYS[k]; let left = all.filter((n) => !heard.includes(n)); if (!left.length) left = all.filter((n) => n !== heard[heard.length - 1]); return left.length ? left[Math.floor(rnd() * left.length)] : all[0]; }

const player = (url) => { const a = new Audio(); a.preload = "auto"; a.src = url; return a; };

export class Music {
  constructor({ rnd = Math.random, make = player, now = () => performance.now() / 1000 } = {}) { this.on = false; this.rnd = rnd; this.make = make; this.now = now; this.v = .85; this.cur = null; this.k = ""; this.rest = 0; this.heard = []; this.told = null; }
  /* ac: the page's one AudioContext, running from his tap */
  turn(on, ac) {
    this.on = on; if (ac && ac !== this.ac) { this.ac = ac; this.out = ac.createGain(); this.out.gain.value = 0; this.out.connect(ac.destination); } if (!this.ac) return; const t = this.ac.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(on ? this.gain() : 0, t, on ? .3 : .2);
    if (!on) this.stop(.6); this.k = ""; this.rest = 0;
  }
  gain() { return this.v * this.v; }
  volume(v) { this.v = Math.max(0, Math.min(1, v)); if (this.ac && this.on) this.out.gain.setTargetAtTime(this.gain(), this.ac.currentTime, .06); }
  /* over: how long it takes to go */
  stop(over = 2) { const p = this.cur; this.cur = null; if (!p) return; p.gone = true; const t = this.ac.currentTime; p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, over / 4); setTimeout(() => this.free(p), over * 1000 + 200); this.tell(); }
  free(p) { try { p.a.pause(); p.s.disconnect(); p.g.disconnect(); p.a.removeAttribute("src"); p.a.load(); } catch (_) { /* already gone */ } }
  play(n, over = 2) {
    this.stop(over); this.heard.push(n); if (this.heard.length > 4) this.heard.shift(); const A = this.ac, a = this.make(DIR + n + ".webm"), s = A.createMediaElementSource(a), g = A.createGain(), t = A.currentTime, p = this.cur = { n, a, s, g };
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + Math.max(.05, over * .7)); s.connect(g); g.connect(this.out);
    const end = (wait) => { if (p.gone) return; p.gone = true; this.cur = null; this.rest = this.now() + wait; this.free(p); this.tell(); }; a.onended = () => end(LOUD.has(this.k) && this.k !== "won" ? 0 : this.k === "won" ? 8 : 15 + this.rnd() * 30); a.onerror = () => end(30);
    Promise.resolve(a.play()).then(() => this.tell(), (e) => { if (e && e.name === "NotSupportedError") this.deaf = true; end(30); });
  }
  /* he wants a different one */
  skip() { if (!this.on || !this.ac || !this.k) return; const k = this.k === "won" ? "day" : this.k; this.play(pick(k, this.heard, this.rnd), 1.2); }
  /* a raid is over. won: beaten, not merely gone */
  over(won) { if (!this.on || !this.ac || !won) return; this.k = "won"; this.play("victorious", .8); }
  /* called a few times a second with what is going on */
  hear(v) {
    if (!this.on || !this.ac || this.ac.state !== "running") return; const k = mood(v), was = this.k; if (was === "won" && !LOUD.has(k) && this.cur) return;
    if (k !== was) { this.k = k; if (LOUD.has(k)) { this.play(pick(k, this.heard, this.rnd), k === "battle" ? 1 : 3); return; } /* an hour passing never cuts a tune short; a danger that has passed does */ if (was === "danger" || was === "battle") { this.stop(4); this.rest = this.now() + 7; return; } }
    if (!this.cur && this.now() >= this.rest) this.play(pick(k, this.heard, this.rnd), LOUD.has(k) ? 1 : 1.6);
  }
  /* the phone's own player shows what is on, and can stop it */
  tell() { const [t, by] = this.cur ? TRACKS[this.cur.n] : ["", ""]; this.title = t; this.by = by; this.told?.(); const M = typeof navigator !== "undefined" && navigator.mediaSession; if (!M || typeof MediaMetadata === "undefined") return; M.metadata = t ? new MediaMetadata({ title: t, artist: by + " · 0 A.D.", album: "The Fort" }) : null; }
  hush(hidden) { const p = this.cur; if (!p) return; if (hidden) p.a.pause(); else if (this.on) Promise.resolve(p.a.play()).catch(() => {}); }
}
