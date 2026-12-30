/* Lord Joseph's court (js/court.js). Approved by Joseph, 23 Dec 2026: "somebody brings him a quarrel or a wish; he decides, and it is remembered. The steward settles it when he is away, so it is never a chore." */
import test from "node:test"; import assert from "node:assert/strict"; const J = "../../pillars/mythos/fort/js/"; const { Realm } = await import(J + "realm.js"), { Court, WAITS_ } = await import(J + "court.js").then((m) => ({ ...m, WAITS_: 720 })), { Hero } = await import(J + "hero.js"), { Villagers, YEAR } = await import(J + "villagers.js"), { Annals } = await import(J + "annals.js"), { tilesOf, footFor } = await import(J + "pieces.js"), { says } = await import(J + "talk.js");
const T0 = Date.UTC(2026, 11, 24), B = (type, x, y, level = 2) => { const f = footFor(type, 0); return { id: type + x + "_" + y, type, x, y, level, rotation: 0, owner: "joseph", placed_at: new Date(T0).toISOString(), ...(f ? { foot: f } : {}) }; }, TOWN = () => [B("keep", 2500, 2500), B("smithy", 2486, 2500, 3), B("bakery", 2478, 2512), B("weaver", 2516, 2500, 3), ...Array.from({ length: 21 }, (_, i) => B("house", 2482 + (i % 7) * 5, 2514 + Math.floor(i / 7) * 5))];
const world = (list) => { const m = new Map(); for (const b of list) for (const [a, c] of tilesOf(b)) m.set(a + "," + c, b.type); return { plot: { x0: 2125, y0: 2125 }, town: () => list, name: (a, c) => m.get(Math.floor(a) + "," + Math.floor(c)) || null, get: () => [], stack: () => 1, steps: () => 0, h: () => 0, top: () => 1, climb: () => 0, wet: () => false, steep: () => false, camp: [2500, 2508] }; };
const made = (save = null, list = TOWN(), seed = 11) => { const r = new Realm(world(list), save, T0); r.raid.at = 1e9; Object.assign(r.res, { logs: 500, gold: 900, food: 4000 }); new Hero(r); r.people = new Villagers(r, save && save.people, T0, seed); r.annals = new Annals(r, null, T0); const c = new Court(r, save && save.court, T0); r.census(); r.hour = 11; return [r, c, r.people]; };
const run = (r, s, f) => { for (let i = 0; i < s * 5; i++) { r.step(.2); if (f && f()) return true; } return false; }, said = (r, t) => r.events.filter((e) => e.type === t);
/* one of each that can be, over a few towns */
const find = (k, f = () => {}) => { for (let s = 3; s < 60; s++) { const [r, c, P] = made(null, TOWN(), s * 97); f(r, c, P); const o = c.cases()[k]; if (o) { c.on = null; for (let i = 0; i < 30; i++) if (c.open(k)) return [r, c, P, c.on]; } } assert.fail("nobody ever comes about " + k); };
test("whoever comes is somebody who lives there, and what they say of themselves is so", () => { let n = 0; for (let s = 1; s < 14; s++) { const [r, c, P] = made(null, TOWN(), s * 131), o = c.cases(); for (const k in o) { n++; const q = o[k], w = q.who.map((i) => P.by(i)); assert.ok(w.every(Boolean), k); assert.ok(!/undefined|NaN|\{/.test(q.t + q.say + q.opts.map((e) => e.t).join()), k + q.t + q.say); assert.ok(q.opts.length > 1 && q.opts.some((e) => e.k === q.mild) && new Set(q.opts.map((e) => e.k)).size === q.opts.length); if (k === "wed") { assert.ok(!w[0].wed && !w[1].wed && w[0].f !== w[1].f && !w[0].s && w[1].s && w.every((p) => P.age(p) >= 18 && !p.m)); assert.ok(q.say.includes(String(P.age(w[0])))); } if (k === "lack") assert.equal(P.needs(w[0]).find((e) => e.k === q.need).v, 0); if (k === "quarrel") assert.notEqual(w[0].h, w[1].h); if (k === "trade") assert.ok(w[0].pa === w[1].id || w[0].ma === w[1].id); assert.notEqual(k, "widow", "nobody has fallen"); assert.notEqual(k, "child", "there is no well"); } void r; } assert.ok(n > 20); });
test("somebody comes now and then by day, never in a raid, and he goes to hear them", () => { const [r, c] = made(); assert.equal(run(r, 300, () => c.on), false); assert.ok(run(r, 400, () => c.on), "within twelve minutes"); assert.equal(said(r, "court").length, 1); assert.ok(run(r, 90, () => r.hero.doing === "Holding court before his door" && r.hero.m.st === "stand"), r.hero.doing); assert.ok(Math.hypot(r.hero.m.x - c.place[0], r.hero.m.y - c.place[1]) < 1.6); const [q, d] = made(); q.hour = 2; assert.equal(run(q, 900, () => d.on), false, "nobody comes at night"); });
test("a wedding: they are married, live under one roof when there is a bed, are happier, and it is written down", () => { const [r, c, P, o] = find("wed"), [a, b] = o.who.map((i) => P.by(i)), food = r.res.food, h0 = P.happy(a), n = r.annals.L.length; assert.equal(c.decide("feast"), ""); assert.equal(a.wed, b.id); assert.equal(b.wed, a.id); assert.equal(r.res.food, food - 80); assert.ok(P.happy(a) > h0); assert.match(c.memory(a), /^Married .* with your blessing and a feast\.$/); assert.equal(r.annals.L.length, n + 1); assert.match(r.annals.L.at(-1).s, /were married, and there was a feast/); assert.equal(c.on, null); assert.ok(c.next > 900); });
test("a feast nobody can pay for isn't given, and nothing else happens", () => { const [r, c, P, o] = find("wed"); r.res.food = 10; assert.match(c.decide("feast"), /80 food needed/); assert.ok(c.on === o); assert.equal(P.by(o.who[0]).wed, 0); assert.equal(r.res.food, 10); });
test("a promise is a promise: kept when it stands there, held against him when a week goes by", () => { const [r, c, P, o] = find("lack", (r, c) => { const f = c.cases.bind(c); c.cases = () => { const q = f(); if (q.lack && q.lack.need !== "Water") delete q.lack; return q; }; }), p = P.by(o.who[0]), T = r.w.town(); c.decide("promise"); assert.equal(c.owed.length, 1); r.events = []; c.second(); assert.equal(said(r, "kept").length, 0); const [x, y] = P.at(p); T.push(B("well", Math.floor(x) + 2, Math.floor(y) + 3)); r.census(); P.places = null; c.second(); assert.equal(said(r, "kept").length, 1); assert.match(c.memory(p), /You promised a well, and there it is/); assert.equal(c.owed.length, 0);
  const [q, d, V, e] = find("lack"); d.decide("promise"); const h = V.by(e.who[0]); V.now = T0 + 8 * 864e5; q.events = []; d.second(); assert.equal(said(q, "broken").length, 1); assert.ok(d.glad(h) < 0); });
test("a quarrel: one is glad of it and the other isn't, for some days and no longer", () => { const [r, c, P, o] = find("quarrel"), [a, b] = o.who.map((i) => P.by(i)); c.decide("a"); assert.ok(c.glad(a) > 0 && c.glad(b) < 0); assert.match(c.memory(b), /got it wrong/); c.now = T0 + 5 * 864e5; assert.equal(c.glad(a), 0); assert.equal(c.memory(b), ""); void r; });
test("another trade: he learns there, and no workshop is a hand short", () => { const [, c, P, o] = find("trade", (r, c, P) => { for (const q of P.L) if (P.age(q) < 14 && q.pa) q.b -= 15 - P.age(q); /* the first children of the town grow up in a week or two */ }), p = P.by(o.who[0]), n = (id) => P.staff(id).length, was = [n(o.from), n(o.to)], old = p.w; c.decide("new"); assert.equal(p.w, o.to); assert.equal(n(o.to), was[1]); assert.equal(n(o.from), was[0]); void old; });
test("who loses somebody in the fighting can be looked after", () => { const [r, c, P, o] = find("widow", (r, c, P) => { const p = P.L.find((q) => q.wed && P.by(q.wed)); c.lost(p); }), p = P.by(o.who[0]), g = r.res.gold; assert.match(o.t, /fell fighting for the town/); c.decide("keep"); assert.equal(r.res.gold, g - 60); assert.ok(c.glad(p) > .1); assert.equal(c.fell.length, 0); });
test("a child's question takes Lord Joseph to the well", () => { const list = TOWN().concat(B("well", 2512, 2510)); let r, c, P, o; for (let s = 1; s < 40 && !o; s++) { [r, c, P] = made(null, list, s * 53); o = c.open("child"); } assert.ok(o); c.decide("look"); assert.match(r.hero.doing, /to the well/); assert.ok(run(r, 90, () => /^Looking down the well with/.test(r.hero.doing) && r.hero.m.st === "stand")); void P; });
test("if he never comes the steward settles it in the mildest way, also while he is away", () => { const [r, c] = made(); run(r, 700, () => c.on); assert.ok(c.on); const o = c.on; run(r, WAITS_ + 3, () => !c.on); assert.equal(c.on, null); const e = said(r, "judged"); assert.equal(e.length, 1); assert.equal(e[0].by, "steward"); const [q, d] = made(); d.open(); assert.ok(d.on); d.away(2); assert.ok(d.on, "two minutes is nothing"); d.away(60); assert.equal(d.on, null); void o; void q; });
test("a raid sends them home, and they come again another day", () => { const [r, c] = made(); c.open(); r.siege = { n: 3, down: 0, took: {}, gold: 0 }; c.second(); assert.equal(c.on, null); assert.ok(c.next > 60); });
test("what they remember is saved, and what is spoiled is left out; old memories go", () => { const [r, c, P, o] = find("quarrel"); c.decide("a"); const w = JSON.parse(JSON.stringify(r.save(T0))), [, d, V] = made(w); const a = V.by(o.who[0]); assert.ok(a && d.glad(a) > 0); for (const bad of [4, { feel: [["p1", "x"], 7], owed: [{ k: "Nope" }], fell: "no" }, { next: "z" }]) { const [, e] = made({ ...w, court: bad }); assert.equal(e.feel.size, 0); assert.equal(e.owed.length, 0); } for (let i = 0; i < 200; i++) c.mark("p" + (1000 + i), .1, 3, "x"); assert.ok(c.feel.size <= 80); void P; });
test("in the street they say so", () => { const [r, c, P] = made(), p = P.L.find((q) => P.age(q) > 20 && !q.m); c.mark("p" + p.id, .2, 5, "x"); const L = Array.from({ length: 24 }, (_, h) => says(r, p, h)); assert.ok(L.some((s) => /haven't forgotten/.test(s))); assert.ok(L.some((s) => !/haven't forgotten/.test(s))); void YEAR; });
/* 24 Dec 2026: a family from the camp (js/peace.js) */
const { Peace } = await import(J + "peace.js"), { Lair } = await import(J + "lair.js"); test("a family from the camp asks to live in his town only when they are good neighbors; let in, there are three more people and it is written down; put off by the steward, nobody minds", () => { const settle = (trust) => (r, c) => { r.raid.n = 5; const d = new Lair(r); d.second(); assert.equal(d.on, true); new Peace(r, null, T0).trust = trust; c.now = T0; }, [r, c, P, o] = find("kin", settle(85)), n = P.L.length, a = P.by(o.who[0]); assert.match(o.t, /family from the camp/); assert.ok(o.say.startsWith(P.name(a))); assert.equal(c.decide("yes"), ""); assert.equal(r.pact.trust, 89); assert.equal(P.L.length, n + 3); assert.match(c.memory(a), /family from the camp under the same roof/); assert.match(r.annals.L.at(-1).s, /came to live in the town/); assert.equal(c.cases().kin, undefined, "one a day"); const s = JSON.parse(JSON.stringify(r.save(T0))); assert.deepEqual(s.pact.kin, [[a.h, 3]]); const [r2, c2] = find("kin", settle(85)); assert.equal(c2.decide("no", "steward"), ""); assert.equal(r2.pact.trust, 85); for (let k = 3; k < 20; k++) { const [q, e] = made(null, TOWN(), k * 97); settle(79)(q, e); assert.equal(e.cases().kin, undefined); } });

test("A quick reload keeps the same hearing, people, prices and remaining game time",()=>{
  for(const kind of ["quarrel","wed","lack","trade"]){
    const [r,c]=find(kind);
    r.t+=550;
    const old=JSON.parse(JSON.stringify(c.on)),[,again]=made(JSON.parse(JSON.stringify(r.save(T0))));
    assert.deepEqual(again.pending(),old);
    assert.ok(again.place.every(Number.isFinite));
    assert.equal(again.R.t-again.on.t0,550);
    again.R.t+=171;
    again.second();
    assert.equal(again.on,null);
    assert.equal(again.history.length,1);
    assert.equal(again.history[0].by,"steward");
    assert.equal(again.history[0].title,old.t);
    const [,last]=made(JSON.parse(JSON.stringify(again.R.save(T0))));
    assert.equal(last.pending(),null);
    assert.deepEqual(last.history,again.history);
  }
});

test("Returning after a longer absence settles once and uses the town’s prices",()=>{
  const [r]=find("quarrel");
  const save=JSON.parse(JSON.stringify(r.save(T0)));
  save.court.pending.opts=[{k:"both",cost:{gold:-45}}];
  save.court.pending.mild="a";
  const [town,c]=made(save),was=town.res.gold;
  c.away(2);
  assert.equal(c.on.k,"quarrel");
  c.away(4);c.away(5);
  assert.equal(town.res.gold,was-12);
  assert.equal(c.pending(),null);
  assert.equal(c.history.length,1);
  assert.equal(c.history[0].by,"steward");
});

test("Discard stale or malformed petitions without changing older save data",()=>{
  const [r]=find("wed"),save=JSON.parse(JSON.stringify(r.save(T0))),good=save.court.pending;
  for(const bad of [undefined,{}, {k:"constructor"}, {k:"unknown"}, {labels:[]}, {t0:1e6}, {who:[good.who[0]]}, {who:[1e9,12]}, {who:[good.who[0],good.who[0]]}]){
    save.court.pending=bad===undefined?undefined:{...good,...bad};
    if(bad && !Object.keys(bad).length)save.court.pending={};
    const [town,c]=made(save);
    assert.equal(c.pending(),null);
    assert.equal(town.res.gold,900);
    assert.equal(c.history.length,0);
  }
});
