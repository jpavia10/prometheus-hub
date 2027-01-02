/* The sun and moon switch (Joseph, 31 Dec 2026: "One tap day↔night with eclipse transition, real Fort UI, lanterns/guards/
   night behavior, no dev-cheat look. Respect clock/speed/pause", and: "pretty much exact to Joseph's reference").
   A tap lets the Moon roll over the Sun while the switch comes up large over the darkening town; the moment it is covered the sparks fly, and under
   them the town's own hour goes to the evening. A second tap takes the Moon off again and it is morning. He can also take the Moon and move it
   himself: everything follows his finger, and it goes on by itself once he has gone far enough. What it looks like is in eclipse.js.
   Only the hour changes, by the same way the slider in "Hour and season" takes: a standing clock stays standing, a passing one passes on from there,
   and how fast the town lives is left alone. Goes the sun down by itself, the Moon in the little switch slides over by itself.
   It stood under the little map until Joseph, 1 Jan 2027: "Move the sun and moon thing into the settings so it doesnt take up so much space". Now it is on the page
   that a tap on the hour opens, with the town's speed, the season, the weather and the picture. */
import { SIZE, NIGHT, DAYBREAK, Ball, moonFrom, atNight, atDay, sparks, drawPage, drawStars, drawSwitch, drawSparks } from "./eclipse.js";
/* lamps lit and the taverns full, before he and his household go to bed; and a morning with everybody at work */
export const EVENING = 21.4, MORNING = 8.8;
/* the sun is up between these two (sky.js) */
export const isNight = (h) => { h = ((h % 24) + 24) % 24; return h < 5.35 || h >= 19.35; };
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, ease = (k) => (k = clamp(k), k * k * (3 - 2 * k));
/* how long it takes to come up, and when it goes back into its place */
export const COME = .42, GO = .50;
export const WAYS = { night: { at: atNight, ...NIGHT, home: 2.80 }, day: { at: atDay, ...DAYBREAK, home: 2.42 } };
/* at which moment of a way the Moon is so far along (p: 0 on its own side, 1 over the Sun) */
export function momentOf(to, p) { const W = WAYS[to]; let a = 0, b = to === "night" ? 1.36 : 1.42; const up = to === "night"; for (let i = 0; i < 22; i++) { const m = (a + b) / 2, v = W.at(m).p; if (up ? v < p : v > p) a = m; else b = m; } return (a + b) / 2; }
/* where the large switch stands on a screen of this size: across most of a phone, in its upper third, no larger than the reel's on anything wider */
export function stage(w, h) { const u = Math.min((w - 52) / SIZE.w, (h - 60) / SIZE.h / 1.5, 1.25); return { x: (w - SIZE.w * u) / 2, y: clamp(h * .36 - SIZE.h * u / 2, 20, h - SIZE.h * u - 20), u }; }

export class DayNight {
  /* o: { el, hour(): the hour he sees, turn(h): make it that hour at once, go(h): let the sun go there, calm(): no great movement, cue(to): a sound, veil(on): the town needn't be drawn finely, away(): what it stands on can go, nobody sees it, back(): where it goes then, a rectangle on the screen, base }. Whoever wants it puts this.button where he likes (main.js, skySheet) */
  constructor(o) {
    this.o = o; this.night = isNight(o.hour()); this.p = +this.night; this.q = this.rest(this.night); this.run = null; this.glide = null; this.make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    this.cv = o.el("canvas", { "aria-hidden": "true" }); this.button = o.el("button", { id: "daynight", type: "button" }, this.cv); this.say(); const b = this.button;
    b.onclick = (e) => { if (this.dragged) { this.dragged = false; return; } e.stopPropagation(); this.toggle(); };
    b.addEventListener("pointerdown", (e) => { if (this.run || e.button) return; this.grip = { id: e.pointerId, x: e.clientX, p: this.p, moved: false }; this.dragged = false; }); b.addEventListener("pointermove", (e) => this.move(e)); for (const k of ["pointerup", "pointercancel"]) b.addEventListener(k, (e) => this.release(e)); b.addEventListener("lostpointercapture", (e) => this.release(e));
    const im = new Image(); im.onload = () => { try { moonFrom(im, this.make); } catch (_) { /* a plain Moon does it too */ } this.small(); }; im.src = o.base + "art/moon.webp"; this.small(); addEventListener("resize", () => this.small());
  }
  /* how it lies there when nothing moves. So small, the ring by night has to be brighter to be seen */ rest(night) { const W = WAYS[night ? "night" : "day"], q = W.at(W.len); return { ...q, total: night ? .78 : q.total, cover: 0, stars: 0, s: 0 }; }
  say() { const t = this.night ? "Let day break" : "Let night fall"; this.button.setAttribute("aria-label", t); this.button.title = t; this.button.dataset.now = this.night ? "night" : "day"; }
  /* the little one. It is drawn when something about it changes, and costs nothing otherwise */
  small(q = this.q) {
    const b = this.button, w = b.clientWidth || 88, h = b.clientHeight || 46, d = Math.min(4, Math.max(2, devicePixelRatio || 1)), c = this.cv; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const u = Math.min((w - 4) / SIZE.w, (h - 4) / SIZE.h), g = c.getContext("2d"); if (!g) return;
    this.at = { x: (w - SIZE.w * u) / 2, y: (h - SIZE.h * u) / 2, u }; if (!this.ball || this.ballFor !== u * d) { this.ball = new Ball(this.make, SIZE.moon * u * d); this.ballFor = u * d; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); if (this.run) return; this.rim(g, this.at, 1); g.save(); this.clip(g, this.at, 1.2); g.clip(); drawSwitch(g, { ...this.at, ...q, ball: this.ball }); g.restore();
  }
  clip(g, { x, y, u }, out) { const r = SIZE.h * u / 2; g.beginPath(); g.arc(x + r, y + r, r + out, Math.PI / 2, Math.PI * 1.5); g.arc(x + SIZE.w * u - r, y + r, r + out, -Math.PI / 2, Math.PI / 2); g.closePath(); }
  /* the brass it is set in, like everything else on his screen. It melts away while the sky takes the screen */
  rim(g, at, k) { if (k <= .01) return; g.save(); g.globalAlpha *= k; this.clip(g, at, 2); g.fillStyle = "#1b140d"; g.fill(); this.clip(g, at, 1.1); g.strokeStyle = "#b98b3a"; g.lineWidth = 1; g.stroke(); this.clip(g, at, 1.7); g.strokeStyle = "#f1dca066"; g.lineWidth = .5; g.stroke(); g.restore(); }
  /* the hour went on by itself */
  see(h) { if (this.run) return; const n = isNight(h); /* on the way to where he sent it: the small Moon is there already */ if (this.due) { if (n === this.night || performance.now() > this.due) this.due = 0; else return; } if (n === this.night) return; this.night = n; this.say(); this.slide(n); }
  /* only the little one moves: when the hour does it by itself, or when he wants little movement */
  slide(n) { const W = WAYS[n ? "night" : "day"], from = this.glide, t0 = performance.now(), calm = this.o.calm(); this.p = +n; if (from) cancelAnimationFrame(from); const step = (now) => { const t = calm ? 9 : (now - t0) / 1000; this.q = t > 2 ? this.rest(n) : { ...W.at(t), total: Math.max(.78, W.at(t).total), cover: 0, stars: 0, s: 0 }; this.small(); this.glide = t > 2 ? null : requestAnimationFrame(step); }; this.glide = requestAnimationFrame(step); }
  toggle() {
    const r = this.run; if (r) { /* once more while it goes: back, as long as the hour hasn't turned; after that, on to its end a little sooner */ if (!r.turned && !r.held) r.way = -r.way; else r.rate = 2.4; return; }
    const to = this.night ? "day" : "night"; if (this.o.calm()) { this.night = !this.night; this.due = performance.now() + 5000; this.say(); this.o.go(this.night ? EVENING : MORNING); this.slide(this.night); return; } this.start(to, 0);
  }
  start(to, t) {
    if (this.glide) { cancelAnimationFrame(this.glide); this.glide = null; } const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1), c = this.o.el("canvas", { id: "eclipse", "aria-hidden": "true" }); c.width = Math.round(w * d); c.height = Math.round(h * d); const g = c.getContext("2d"); if (!g) { this.night = to === "night"; this.say(); this.o.turn(this.night ? EVENING : MORNING); this.slide(this.night); return null; }
    const B = this.button.getBoundingClientRect(), to0 = { x: B.left + this.at.x, y: B.top + this.at.y, u: this.at.u }, big = stage(w, h); c.onpointerdown = (e) => { e.preventDefault(); if (this.run && !this.run.held) this.run.rate = 2.4; };
    /* over the open settings too: a page that is open as they are lies above everything else there is */ c.popover = "manual";
    this.run = { to, t, way: 1, rate: 1, held: false, turned: false, cv: c, g, d, w, h, small: to0, big, up: 0, L: sparks(w, h, big.x + SIZE.to * big.u, big.y + SIZE.mid * big.u, big.u), ball: new Ball(this.make, SIZE.moon * big.u * Math.min(d, 1.6)), last: 0 }; document.body.append(c); try { c.showPopover(); } catch (_) { /* an older browser: then the settings close first */ this.o.away?.(); } this.small(); const step = (now) => { const r = this.run; if (!r || r.cv !== c) return; const dt = r.last ? Math.min(.05, (now - r.last) / 1000) : 0; r.last = now; this.step(dt); if (this.run) requestAnimationFrame(step); }; this.step(0); requestAnimationFrame(step); return this.run;
  }
  /* one picture further */
  step(dt) {
    const r = this.run, W = WAYS[r.to]; if (r.held) { const a = momentOf(r.to, this.grip ? this.grip.now : 0), full = r.to === "night" ? this.grip.now > .985 : this.grip.now < .02; if (full) { r.held = false; r.t = a; } else r.t += (a - r.t) * Math.min(1, dt * 18); } else r.t += dt * r.way * r.rate;
    r.up = clamp(r.up + (r.way < 0 && r.t < .30 ? -dt / .30 : dt / COME)); if (r.t <= 0 && r.way < 0 && r.up <= 0) { this.end(); return; } r.t = Math.max(0, r.t);
    if (!r.turned && r.t >= W.turn) { r.turned = true; r.way = 1; this.night = r.to === "night"; this.p = +this.night; this.say(); this.o.turn(this.night ? EVENING : MORNING); /* behind the sky the settings close, and it goes home to where the hour is told */ if (this.o.away) { this.o.away(); const b = this.o.back(), u = this.at.u * .3; r.small = { x: b.left + b.width / 2 - SIZE.w * u / 2, y: b.top + b.height / 2 - SIZE.h * u / 2, u }; } } if (!r.sung && r.t >= (r.to === "night" ? 1.26 : .30) && !r.held) { r.sung = true; this.o.cue(r.to); }
    const q = W.at(r.t); this.o.veil(q.cover > .985); this.paint(r, q); if (r.turned && r.t >= W.home + GO + .02) this.end();
  }
  paint(r, q) {
    const { g, d, w, h, L, ball } = r, W = WAYS[r.to], k = ease(r.up) * (1 - ease((r.t - W.home) / GO)), bump = r.to === "night" ? .055 * ease((r.t - 1.18) / .22) * (1 - ease((r.t - 1.55) / .9)) : .03 * ease((r.t - 1.5) / .5) * (1 - ease((r.t - 2.05) / .35)), A = r.small, B = r.big; let u = mix(A.u, B.u, k), x = mix(A.x, B.x, k), y = mix(A.y, B.y, k); { const sx = x + SIZE.to * u, sy = y + SIZE.mid * u, z = 1 + bump; u *= z; x = sx - SIZE.to * u; y = sy - SIZE.mid * u; }
    if (r.to === "night" && r.t > W.home) q = { ...q, total: mix(q.total, .78, ease((r.t - W.home) / GO)) }; else if (r.to === "day" && r.t < COME) q = { ...q, total: mix(.78, q.total, ease(r.t / COME)) }; const cover = q.cover, cx = x + SIZE.to * u, cy = y + SIZE.mid * u, at = { x, y, u }; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); drawPage(g, [0, 0, w, h], x, y, u, q.m, cover); if (cover > .02) { /* a fine grain, or the sky comes out in stripes on a phone */ g.save(); g.globalAlpha = cover; g.fillStyle = this.grain(g); g.fillRect(0, 0, w, h); g.restore(); } drawStars(g, L, cx, cy, q.stars * cover, r.t); this.rim(g, at, 1 - cover); drawSwitch(g, { ...at, ...q, ball, part: "bed" }); drawSparks(g, L, cx, cy, q.s, { light: ease((.58 - q.m) / .24), alpha: cover, u, share: q.share ?? 1 }); drawSwitch(g, { ...at, ...q, ball, part: "moon" });
  }
  grain(g) { if (!this.sand) { const c = this.sand = this.make(160, 160), q = c.getContext("2d"), im = q.createImageData(160, 160), D = im.data; for (let i = 0; i < D.length; i += 4) { const v = Math.random() + Math.random() - 1; D[i] = D[i + 1] = D[i + 2] = v < 0 ? 0 : 255; D[i + 3] = Math.abs(v) * 9; } q.putImageData(im, 0, 0); } return g.createPattern(this.sand, "repeat"); }
  end() { const r = this.run; this.run = null; this.o.veil(false); this.q = this.rest(this.night); this.small(); r.cv.remove(); this.grip = null; }
  /* his finger on the Moon */
  move(e) {
    const G = this.grip; if (!G || e.pointerId !== G.id) return; const dx = e.clientX - G.x; if (!G.moved) { if (Math.abs(dx) < 6 || (G.p ? dx > 0 : dx < 0) || this.o.calm()) return; G.moved = this.dragged = true; G.x = e.clientX; try { this.button.setPointerCapture(G.id); } catch (_) { /* it has gone already */ } G.now = G.p; const r = this.start(G.p ? "day" : "night", 0); if (!r) { this.grip = null; return; } r.held = true; return; }
    G.now = clamp(G.p + dx / 62);
  }
  release(e) { const G = this.grip, r = this.run; if (!G || e.pointerId !== G.id) return; if (!G.moved || !r) { this.grip = null; return; } if (r.held) { const far = Math.abs(G.now - G.p); r.held = false; r.way = far > .42 ? 1 : -1; } this.grip = null; setTimeout(() => { this.dragged = false; }, 60); }
}

/* a breath of air, a low swell as it closes, and glass far up as the sparks fly; backwards for the morning. Only when his sound is on */
export function sing(sound, to) {
  if (!sound.on || !sound.ac || sound.ac.state !== "running") return false; const A = sound.ac, t = A.currentTime + .01, night = to === "night", bus = A.createGain(); bus.gain.value = .9; bus.connect(sound.out); const end = [];
  const len = 2.2, n = Math.floor(A.sampleRate * len), buf = A.createBuffer(1, n, A.sampleRate), D = buf.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * .6 + (Math.random() * 2 - 1) * .4; D[i] = v; } const air = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); air.buffer = buf; f.type = "bandpass"; f.Q.value = .8; f.frequency.setValueAtTime(night ? 2600 : 320, t); f.frequency.exponentialRampToValueAtTime(night ? 260 : 2400, t + 1.7); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + (night ? .10 : 1.1)); g.gain.exponentialRampToValueAtTime(.0006, t + len); air.connect(f); f.connect(g); g.connect(bus); air.start(t); end.push(air);
  const tone = (hz, at, hold, vol, slide = 1) => { const o = A.createOscillator(), e = A.createGain(); o.type = "sine"; o.frequency.setValueAtTime(hz, t + at); o.frequency.exponentialRampToValueAtTime(hz * slide, t + at + hold); e.gain.setValueAtTime(.0001, t + at); e.gain.exponentialRampToValueAtTime(vol, t + at + .03); e.gain.exponentialRampToValueAtTime(.0004, t + at + hold); o.connect(e); e.connect(bus); o.start(t + at); o.stop(t + at + hold + .05); };
  if (night) { tone(98, 0, 1.9, .20, .5); tone(146.8, .02, 1.6, .08, .5); [1760, 2349, 2637, 3520, 2093].forEach((hz, i) => tone(hz, .10 + i * .11, 1.1, .020)); } else { tone(98, .1, 1.5, .10, 1.5); [1046.5, 1318.5, 1568, 2093].forEach((hz, i) => tone(hz, .85 + i * .13, 1.2, .026)); } air.onended = () => bus.disconnect(); return true;
}
