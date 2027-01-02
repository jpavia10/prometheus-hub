/* The Fort's sun and moon switch (js/daynight.js, js/eclipse.js) and the watch's lanterns (js/nightwatch.js). What it looks like is judged by eye, beside the reel; here is what it does. */
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const at = (p) => new URL("../../pillars/mythos/fort/" + p, import.meta.url), read = (p) => fs.readFileSync(at(p), "utf8");
/* a page just good enough for it: every drawing call is taken and forgotten */
const g2d = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
class El { showPopover() {} constructor(tag, a = {}, ...kids) { this.tag = tag; this.on = {}; this.kids = kids; this.dataset = {}; this.at = { ...a }; this.width = this.height = 1; this.live = false; } addEventListener(k, f) { (this.on[k] = this.on[k] || []).push(f); } fire(k, e) { for (const f of this.on[k] || []) f(e); } setAttribute(k, v) { this.at[k] = v; } getAttribute(k) { return this.at[k]; } append(...k) { this.kids.push(...k); for (const q of k) q.live = true; } remove() { this.live = false; } getContext() { return this.g = this.g || g2d(); } getBoundingClientRect() { return { left: 286, top: 149, width: 88, height: 46 }; } setPointerCapture() {} get clientWidth() { return 88; } get clientHeight() { return 46; } }
let frames = []; const body = new El("body"); Object.assign(globalThis, { innerWidth: 384, innerHeight: 832, devicePixelRatio: 3, addEventListener() {}, document: { createElement: (t) => new El(t), body }, Image: class { set src(u) { this.u = u; } }, requestAnimationFrame: (f) => frames.push(f), cancelAnimationFrame: (n) => { frames[n - 1] = null; } });
const M = await import(at("js/daynight.js")), E = await import(at("js/eclipse.js")), { skyAt } = await import(at("js/sky.js")), { after } = await import(at("js/hours.js"));
let clock = 1000; const run = (secs, each) => { for (let t = 0; t < secs; t += .02) { const L = frames; frames = []; clock += 20; for (const f of L) if (f) f(clock); if (each) each(); } };
const make = (o = {}) => { frames = []; const did = []; let hour = o.hour ?? 14; const D = new M.DayNight({ el: (t, a, ...k) => new El(t, a, ...k), base: "", hour: () => hour, turn: (h) => { hour = h; did.push(["turn", h, D.run && D.run.t]); }, go: (h) => { hour = h; did.push(["go", h]); }, calm: () => !!o.calm, cue: (w) => did.push(["cue", w]), veil: () => {}, ...(o.away ? { away: o.away, back: o.back } : {}) }); return { D, did, hour: () => hour, over: () => body.kids.some((k) => k.live && k.at.id === "eclipse") }; };

test("its evening has the lamps lit, its morning has them out, and it knows night from day as the sky does", () => {
  assert.ok(skyAt(M.EVENING).lamp > .9 && skyAt(M.EVENING).glow > .9); assert.ok(skyAt(M.MORNING).lamp < .1);
  for (let h = 0; h < 24; h += .25) assert.equal(M.isNight(h), !skyAt(h).day, "at " + h); assert.ok(M.isNight(M.EVENING) && !M.isNight(M.MORNING)); assert.ok(M.EVENING < 22, "he and his household aren't in bed yet");
});
test("the hour turns only while nobody can see the town, with the Sun wholly covered or wholly free of the night", () => {
  for (const to of ["night", "day"]) { const W = M.WAYS[to], q = W.at(W.turn); assert.ok(q.cover > .999, to); assert.ok(to === "night" ? q.p === 1 && q.ring > .5 : q.p < .5); assert.ok(W.at(W.turn + .1).cover > .99, "the town has time to be drawn afresh"); assert.equal(W.at(0).cover, 0); assert.ok(W.at(W.home + M.GO).cover < .02); }
});
test("the Moon goes one way and never jumps, and the way back ends where the way there began", () => {
  for (const to of ["night", "day"]) { let last = M.WAYS[to].at(0).p; for (let t = .01; t < 3.4; t += .01) { const p = M.WAYS[to].at(t).p; assert.ok(to === "night" ? p >= last - 1e-9 : p <= last + 1e-9); assert.ok(Math.abs(p - last) < .035, `${to} at ${t.toFixed(2)}`); last = p; } }
  assert.equal(E.atNight(0).p, 0); assert.equal(E.atDay(3).p, 0); assert.equal(E.atNight(3).p, 1); assert.equal(E.atDay(0).p, 1); assert.equal(E.atNight(0).m, 0); assert.equal(E.atDay(3).m, 0); assert.equal(E.atNight(3).m, 1); assert.equal(E.atDay(0).m, 1);
});
test("under his finger the Moon is where the finger is", () => { for (const to of ["night", "day"]) for (let p = .05; p < .96; p += .05) assert.ok(Math.abs(M.WAYS[to].at(M.momentOf(to, p)).p - p) < .002); });
test("large, it fits on his phone upright and on its side, and on a desk it is no larger than in the reel", () => {
  for (const [w, h] of [[384, 832], [832, 384], [1440, 900]]) { const s = M.stage(w, h), W = E.SIZE.w * s.u, H = E.SIZE.h * s.u; assert.ok(s.x >= 20 && s.x + W <= w - 20 && s.y >= 20 && s.y + H <= h - 20, `${w} x ${h}`); assert.ok(s.u <= 1.25); } assert.ok(E.SIZE.w * M.stage(384, 832).u > 384 * .8);
});
test("one tap makes it evening, the next one morning; each turns the hour once and leaves the screen as it was", () => {
  const { D, did, hour, over } = make(); assert.equal(D.button.getAttribute("aria-label"), "Let night fall"); D.button.onclick({ stopPropagation() {} }); assert.ok(over()); run(4); assert.equal(hour(), M.EVENING); assert.equal(did.filter((d) => d[0] === "turn").length, 1); assert.equal(did.filter((d) => d[0] === "cue").length, 1); assert.ok(!over() && !D.run); assert.equal(D.button.getAttribute("aria-label"), "Let day break"); assert.equal(D.q.p, 1);
  D.button.onclick({ stopPropagation() {} }); run(4); assert.equal(hour(), M.MORNING); assert.equal(did.filter((d) => d[0] === "turn").length, 2); assert.ok(!over()); assert.equal(D.button.getAttribute("aria-label"), "Let night fall"); assert.equal(D.q.p, 0);
});
test("a second tap before the Sun is covered takes it back, and the hour stays what it was", () => {
  const { D, did, hour, over } = make({ hour: 15.2 }); D.button.onclick({ stopPropagation() {} }); run(.7); D.toggle(); run(2); assert.equal(hour(), 15.2); assert.equal(did.filter((d) => d[0] === "turn").length, 0); assert.ok(!over() && !D.run && !D.night);
});
test("a tap once the hour has turned only hurries it along", () => { const a = make(); a.D.toggle(); run(1.7); assert.ok(a.D.run.turned); a.D.toggle(); run(.9); assert.ok(!a.D.run); assert.equal(a.hour(), M.EVENING); });
test("he can take the Moon himself: let go too early it rolls back, past the middle it goes on", () => {
  const ev = (x) => ({ pointerId: 1, clientX: x, button: 0, stopPropagation() {} }), drag = (to) => { const a = make(), b = a.D.button; b.fire("pointerdown", ev(300)); for (let x = 302; x <= to; x += 2) { b.fire("pointermove", ev(x)); run(.02); } run(.3); const p = a.D.run.held ? a.D.grip.now : 1; b.fire("pointerup", ev(to)); b.onclick(ev(to)); run(4); return { ...a, p }; };
  const little = drag(318); assert.ok(little.p > 0 && little.p < .4); assert.equal(little.hour(), 14); assert.ok(!little.D.run && !little.over()); const far = drag(345); assert.ok(far.p > .5); assert.equal(far.hour(), M.EVENING); assert.equal(far.did.filter((d) => d[0] === "turn").length, 1, "the tap that ends a pull is no second tap");
});
test("for whoever wants little movement nothing opens: the sun goes there and the small Moon is over", () => { const { D, did, over } = make({ calm: true }); D.toggle(); for (const h of [14, 16, 19]) { D.see(h); assert.ok(D.night, "the sun is still on its way down"); } assert.ok(!over()); assert.deepEqual(did, [["go", M.EVENING]]); run(.1); assert.equal(D.q.p, 1); D.see(M.EVENING); D.see(M.MORNING); assert.ok(!D.night, "and then it goes by the sun again"); });
test("the sun goes down by itself: the small Moon follows, and nothing opens", () => { const { D, did, over } = make({ hour: 19.2 }); D.see(19.3); assert.ok(!D.night); D.see(19.4); assert.ok(D.night && !over()); run(2.6); assert.deepEqual(did, []); assert.equal(D.button.dataset.now, "night"); D.see(5.4); assert.ok(!D.night); });
test("the game sets the hour the way its slider does, and leaves his clock and his speed alone", () => {
  const m = read("js/main.js"), i = m.indexOf("const sunAndMoon"), w = m.slice(i, m.indexOf("\n", i)); assert.ok(i > 0); assert.match(w, /prefs\.clock = after\(prefs\.clock\)/); assert.match(w, /prefs\.hour = h/); assert.match(w, /keepPrefs\(\)/); assert.ok(!/townSpeed/.test(w)); assert.equal(after("hold"), "hold"); assert.equal(after("slow"), "slow"); assert.match(m, /\.see\(S\.hour\)/);
  assert.ok(!/^import/m.test(read("js/eclipse.js")), "the picture knows nothing of the game");
});
test("it is in the settings and nowhere else, so it takes no room beside the little map (Joseph, 1 Jan 2027)", () => {
  const m = read("js/main.js"), css = read("fort.css"), i = m.indexOf("function skySheet"), w = m.slice(i, m.indexOf("sky.small()", i)); assert.match(w, /sky\.button/); assert.equal(m.split("sky.button").length, 2); assert.ok(!/#daynight\{[^}]*position:fixed/.test(css)); assert.match(m, /away: \(\) => \$\("#sheet"\)\.close\(\)/);
});
test("the settings stay open until the sky hides them, and then it goes home to where the hour is told", () => {
  let shut = 0; const { D, hour, over } = make({ away: () => { shut++; assert.ok(D.run.turned && M.WAYS[D.run.to].at(D.run.t).cover > .99, "nobody sees them close"); }, back: () => ({ left: 280, top: 104, width: 90, height: 44 }) });
  D.toggle(); run(.5); assert.equal(shut, 0); D.toggle(); run(2); assert.equal(shut, 0, "taken back: he is still in the settings"); assert.ok(!D.run); D.toggle(); run(1.6); assert.equal(shut, 1); const q = D.run.small; assert.ok(Math.abs(q.x + E.SIZE.w * q.u / 2 - 325) < 1 && Math.abs(q.y + E.SIZE.h * q.u / 2 - 126) < 1); run(3); assert.ok(!over()); assert.equal(hour(), M.EVENING);
});
test("it plays without a signal, and the Moon is a small picture", () => { const sw = fs.readFileSync(new URL("../../sw.js", import.meta.url), "utf8"); for (const f of ["js/daynight.js", "js/eclipse.js", "js/nightwatch.js", "art/moon.webp"]) assert.ok(sw.includes(`"./pillars/mythos/fort/${f}"`), f); assert.ok(fs.statSync(at("art/moon.webp")).size < 40e3); });
test("lanterns: whoever walks a beat has one, nobody from outside, on a horse, hurt or indoors, and not the lord", async () => {
  const { carries, MOST } = await import(at("js/nightwatch.js")), man = (o) => ({ u: "spear", id: 1, hp: 90, ...o }), beat = [[0, 0], [3, 0]]; assert.ok(carries(man({ beat }))); assert.ok(carries(man({ id: 3 }))); assert.ok(!carries(man({ id: 1 }))); for (const o of [{ side: 1 }, { hp: 0 }, { inn: 1 }, { u: "knight" }, { u: "rider" }, { u: "lamp" }, { u: "nobody" }]) assert.ok(!carries(man({ beat, ...o })), JSON.stringify(o)); assert.ok(MOST <= 60);
});
