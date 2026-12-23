/* The Fort's fields (fields.js): a field is tiles that touch; it is ploughed, sown, grows, is reaped, and what is reaped is really carried to the stores */
import { test } from "node:test"; import assert from "node:assert/strict";
const { Fields, CROPS, GROUND, patches, strips, STAGES } = await import("../../pillars/mythos/fort/js/fields.js"), { ringsOf } = await import("../../pillars/mythos/fort/js/plan.js");
const rect = (x, y, w, d, o = {}) => Array.from({ length: w * d }, (_, i) => ({ id: `f${x + i % w},${y + (i / w | 0)}`, type: "farm", x: x + i % w, y: y + (i / w | 0), level: 1, ...o }));
const land = (T, work = 1) => { const R = { work, T, said: [], ver: 1, w: { town: () => R.T }, say: (t, o) => R.said.push([t, o]), yards: new Map() }; return R; };
const yards = (R) => { for (const f of R.fields.L) if (!R.yards.has("field|" + f.id)) R.yards.set("field|" + f.id, { goods: {}, kinds: {} }); };
test("tiles that touch are one field, and its outline is its own shape", () => {
  const R = land([...rect(0, 0, 3, 2), ...rect(5, 0, 2, 2), ...rect(0, 2, 1, 2)]), F = new Fields(R, []); assert.deepEqual(F.L.map((f) => f.tiles.length).sort(), [4, 8]); const f = F.at(0, 3); assert.equal(f, F.at(2, 0)); assert.equal(F.shape(f), "111/111/100/100"); assert.equal(ringsOf(F.shape(f)).length, 1); assert.equal(F.at(4, 0), null);
  assert.equal(patches([[0, 0], [1, 1]]).length, 2, "corners don't join");
});
test("the work goes over every tile once, strip by strip, with a turn at each end", () => {
  for (const n of [1, 2, 3, 5]) for (const dir of [0, 1]) { const T = rect(4, 7, 6, 5).map((b) => [b.x, b.y]), p = strips(T, dir, n), done = p.S.flatMap((s) => s.T || []); assert.equal(done.length, 30); assert.equal(new Set(done.map(String)).size, 30); const rows = dir ? 6 : 5; assert.equal(p.S.filter((s) => s.turn).length, Math.ceil(rows / n) - 1); let at = 0; for (const s of p.S) { assert.ok(Math.abs(s.at - at) < 1e-9); at += s.w; } assert.ok(Math.abs(p.W - at) < 1e-9); }
});
test("a year: ploughed, sown, five looks, reaped, and then beans; the harvest is what the card said", () => {
  const R = land(rect(0, 0, 6, 4)), F = new Fields(R, []); yards(R); const f = F.L[0], seen = [], looks = new Set(); assert.equal(f.ph, "plough"); const want = F.next(f).food; for (let i = 0; i < 60 * 30 && !(f.crop === "beans"); i++) { if (seen[seen.length - 1] !== f.ph) seen.push(f.ph); if (f.ph === "grow") looks.add(F.stage(f)); F.step(1); }
  assert.deepEqual(seen, ["plough", "sow", "grow", "reap"]); assert.equal(looks.size, STAGES.length); const y = [...R.yards.values()][0]; assert.ok(Math.abs(y.goods.food - want) < 1.5, `${y.goods.food} of ${want}`); assert.ok(Math.abs(y.kinds.wheat - y.goods.food) < 1e-6); assert.equal(f.ph, "plough"); assert.ok(f.soil < .8); assert.deepEqual(R.said.map((e) => e[0]), ["ripe", "reaped"]);
});
test("the ground changes behind the plough, tile by tile, and is cut tile by tile", () => {
  const R = land(rect(0, 0, 5, 3)), F = new Fields(R, []); yards(R); const f = F.L[0]; const count = (g) => f.tiles.filter((t) => F.ground(f, t) === g).length; let last = 0; while (f.ph === "plough") { const n = count(GROUND.turned); assert.ok(n >= last); last = n; F.step(1); } assert.ok(last >= 14); while (f.ph !== "reap") F.step(5); assert.equal(count(GROUND.gold), 15); while (F.now(f).i < 3) F.step(.5); const cut = count(GROUND.stubble); assert.ok(cut > 0 && cut < 15); assert.equal(cut + count(GROUND.gold), 15);
});
test("soil tires and mends; taking turns, no field is ever worn right out", () => {
  const go = (turn, crop) => { const R = land(rect(0, 0, 4, 4)), F = new Fields(R, []); yards(R); const f = F.L[0]; f.turn = turn; F.choose(f, crop); let low = 1, rests = 0, ph = ""; for (let i = 0; i < 6 * 60 * 12; i++) { F.step(10); low = Math.min(low, f.soil); if (f.ph !== ph) { ph = f.ph; if (ph === "rest") rests++; } } return { low, rests, F, f }; };
  assert.ok(go(true, "wheat").low > .05); assert.ok(go(true, "wheat").rests > 1); const tired = go(false, "wheat"); assert.equal(tired.rests, 0); assert.ok(tired.f.soil < .01); assert.ok(tired.F.yield(tired.f) < CROPS.wheat.get * .32); assert.ok(go(false, "beans").f.soil > .99);
  const a = go(false, "rest"); assert.equal(a.f.ph, "rest"); assert.equal(a.F.next(a.f), null);
});
test("he can change his mind: at once when nothing is up yet, else after the harvest, or it is ploughed in", () => {
  const R = land(rect(0, 0, 4, 3)), F = new Fields(R, []); yards(R); const f = F.L[0]; assert.equal(F.choose(f, "oats"), true); assert.equal(f.crop, "oats"); while (f.ph !== "grow") F.step(1); F.step(200); assert.equal(F.choose(f, "greens"), false); assert.equal(f.crop, "oats"); assert.equal(F.choose(f, "greens", true), true); assert.equal(f.crop, "greens"); assert.equal(f.ph, "plough"); assert.equal(F.choose(f, "rest"), true); assert.equal(f.ph, "rest"); assert.equal(F.choose(f, "rye"), true); assert.equal(f.ph, "plough"); assert.equal(f.crop, "rye");
});
test("a field that grows or falls in two is still the field it was, and it is all there after a reload", () => {
  const R = land(rect(0, 0, 5, 2)), F = new Fields(R, []); yards(R); const f = F.L[0]; F.choose(f, "barley"); while (f.ph !== "grow") F.step(1); F.step(120); const t = f.t; R.T = [...R.T, ...rect(0, 2, 5, 1)]; F.look(); assert.equal(F.L.length, 1); assert.equal(F.L[0], f); assert.equal(f.t, t); assert.equal(f.tiles.length, 15);
  R.T = R.T.filter((b) => b.x !== 2); F.look(); assert.equal(F.L.length, 2); for (const g of F.L) { assert.equal(g.crop, "barley"); assert.equal(g.ph, "grow"); assert.equal(g.t, t); } assert.notEqual(F.L[0], F.L[1]);
  const save = JSON.parse(JSON.stringify(F.save())), R2 = land(R.T), G = new Fields(R2, save); assert.deepEqual(G.save(), save);
});
test("fields from before there were crops are in the middle of their year; broken saves do no harm", () => {
  const F = new Fields(land(rect(0, 0, 4, 4)), null); assert.equal(F.L[0].ph, "grow"); for (const bad of [[["0,0", "gold", "gold", 1, "x", NaN]], [[1, 2]], ["x"], [["0,0", "wheat", "nothing", 1, "dance", "a", "b"]], {}]) { const G = new Fields(land(rect(0, 0, 4, 4)), bad); G.step(1); assert.ok(CROPS[G.L[0].crop] && CROPS[G.L[0].want]); assert.ok(Number.isFinite(G.L[0].t) && Number.isFinite(G.L[0].soil)); }
});
test("while he is away the year goes on and nothing is lost", () => {
  const R = land(rect(0, 0, 6, 5)), F = new Fields(R, []); yards(R); const f = F.L[0], per = F.rate(f); F.away(120); const y = [...R.yards.values()][0]; assert.ok(Math.abs(y.goods.food - per * 120) < 1); assert.equal(R.said.length, 0, "no word of it"); assert.ok(Number.isFinite(f.t) && f.t >= 0);
});
test("in a real town the harvest is carried to the stores by kind, and the books agree to the last sheaf", async () => {
  const { Realm } = await import("../../pillars/mythos/fort/js/realm.js"), { Haul } = await import("../../pillars/mythos/fort/js/haul.js"); const T = [...rect(110, 110, 5, 4), ...[0, 1, 2, 3].map((i) => ({ id: "h" + i, type: "house", x: 118 + i * 2, y: 110, level: 1 })), { id: "g", type: "granary", x: 118, y: 114, level: 1 }], at = new Map(T.map((b) => [b.x + "," + b.y, b.type]));
  const R = new Realm({ plot: { x0: 0, y0: 0 }, town: () => T, name: (x, y) => at.get(x + "," + y) || "", bigAt: () => null, stack: () => 0, steps: () => 0, h: () => 0, top: () => 0, wet: () => false, steep: () => false, camp: [116, 113] }, null); R.peace = true; new Haul(R); new Fields(R, []); R.census(); const f = R.fields.L[0]; R.res.food = 100; R.pantry(); f.ph = "reap"; f.t = 0; const due = R.fields.yield(f) * 20; const eaten = R.folk * .32;
  let mins = 0; for (let i = 0; i < 4000 && !(f.crop === "beans" && ![...R.yards.values()].some((y) => (y.goods.food || 0) > .5) && !R.haul.hands.some((h) => h.load && h.of)); i++) { R.step(.1); mins += .1 / 60; }
  assert.ok(f.crop === "beans", f.ph); assert.ok(R.larder.wheat > due * .5, JSON.stringify(R.larder)); const sum = Object.values(R.larder).reduce((a, v) => a + v, 0); assert.ok(Math.abs(sum - R.res.food) < .5, `${sum} on the shelves, ${R.res.food} in the books`); assert.ok(Math.abs(R.res.food - (100 + due - eaten * mins)) < 12, `${R.res.food} against ${100 + due - eaten * mins}`); assert.equal(R.kinds(), 2);
  const S = JSON.parse(JSON.stringify(R.save())); assert.equal(S.fields.length, 1); assert.ok(S.larder.wheat > 0);
});
