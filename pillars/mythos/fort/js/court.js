/* Lord Joseph's court (approved by Joseph, 23 Dec 2026: "Now and then somebody brings him a quarrel or a wish; he decides, and it is remembered. The steward settles it when he is away, so it is never a chore").
   Whoever comes is one of his people, and what they come about is so: these two are really unmarried and of age, that family really has no well near by, this young man's father really is a tanner. They stand before his own door
   until he has heard them; if he doesn't, the steward settles it after a while in the mildest way. What he decides is done, they are glad of it or not for some days, and it is written in the chronicle. No drawing here but holding(). */
import { TYPES } from "./pieces.js"; import { forecourt } from "./hero.js";
const DAY = 864e5, hyp = Math.hypot; export const EVERY = [1100, 1900], WAITS = 720, KEEP = 80;
const SUBJECT = [["a hen", "{a} says {b} ate her. {b} says she walked in by herself."], ["a fence", "{a} says it moved an arm's length in the night. {b} says fences don't walk."], ["a ladder", "{b} borrowed it and it came back with a rung missing. {b} says it was missing before."], ["a pear tree", "It stands on {a}'s side and the pears fall on {b}'s."], ["a song", "{b} sings it at dawn. {a} would like to sleep."], ["a pig", "It got into {a}'s cabbages. {b} says the gate was {a}'s to shut."]];
const WANTS = { Water: { types: ["well", "fountain", "watermill", "dock"], far: 14, ask: "carry every bucket from the other end of town, and ask for a well near by", thing: "a well", near: "by their house" }, Faith: { types: ["chapel", "shrine"], far: 30, ask: "ask for a chapel, or only a shrine, on their side of town", thing: "a chapel or a shrine", near: "near them" }, Company: { types: ["tavern", "market", "theater", "bathhouse", "plaza", "inn"], far: 24, ask: "say there is nowhere to meet anybody, and ask for a tavern or a market on their side of town", thing: "a tavern or a market", near: "near them" }, Health: { types: ["healer"], far: 40, ask: "had a child with a fever and a long way to go for help, and ask for a healer nearer by", thing: "a healer", near: "near them" } };
// Restored petitions use the same decisions, prices and steward response as
// new ones. Save the chosen story once, never reroll people or draw randomness.
const RULES = {
  wed: { mild: "yes", options: [["feast", { food: 80 }], ["yes"], ["no"]] },
  lack: { mild: "no", options: [["promise"], ["no"]] },
  quarrel: { mild: "both", options: [["a"], ["b"], ["both", { gold: 12 }]] },
  trade: { mild: "new", options: [["new"], ["old"]] },
  widow: { mild: "words", options: [["keep", { gold: 60 }], ["words"]] },
  child: { mild: "no", options: [["look"], ["no"]] },
  kin: { mild: "no", options: [["yes"], ["no"]] },
};
function choices(k, labels) {
  const {mild,options}=RULES[k];
  return {mild,opts:options.map(([key,cost],i)=>({k:key,t:labels[i],...(cost?{cost:{...cost}}:{})}))};
}

function resumeCase(R,c) {
  if(!c || R.siege || !R.people || typeof c.k!=="string" || !Object.hasOwn(RULES,c.k))return null;
  const text=s=>typeof s==="string" && s.length>0 && s.length<=600;
  if(!text(c.t) || !text(c.say) || !Number.isFinite(c.t0) || c.t0<0 || c.t0>R.t+.01)return null;
  if(!Array.isArray(c.labels) || c.labels.length!==RULES[c.k].options.length || !c.labels.every(text))return null;
  if(!Array.isArray(c.who) || c.who.length<1 || c.who.length>2 || !c.who.every(Number.isSafeInteger))return null;
  const [a,b]=c.who.map(id=>R.people.by(id));
  if(!a || (c.who.length===2 && (!b || a===b)))return null;
  if(["wed","quarrel","trade"].includes(c.k) && !b)return null;
  if(c.k==="wed" && (a.wed || b.wed || a.f===b.f || [a,b].some(p=>R.people.age(p)<18)))return null;
  const data={};
  if(c.k==="lack"){
    if(typeof c.need!=="string" || !Object.hasOwn(WANTS,c.need))return null;
    data.need=c.need;
  }
  if(c.k==="quarrel"){
    if(!SUBJECT.some(([subject])=>subject===c.what))return null;
    data.what=c.what;
  }
  if(c.k==="trade"){
    if(!text(c.from) || !text(c.to) || !R.people.block(c.from) || !R.people.block(c.to))return null;
    data.from=c.from;data.to=c.to;
  }
  if(c.k==="child"){
    if(!text(c.well) || R.people.block(c.well)?.type!=="well")return null;
    data.well=c.well;
  }
  return {k:c.k,t:c.t,say:c.say,t0:c.t0,who:[...c.who],...data,...choices(c.k,c.labels)};
}
export class Court {
  constructor(R, save, now = Date.now()) { this.R = R; R.court = this; this.on = null; this.next = 420; this.feel = new Map(); this.owed = []; this.fell = []; this.history = []; this.heard = 0; this.last = ""; this.now = now; if (save && typeof save === "object") { this.next = Math.max(60, +save.next || 420); this.heard = save.heard | 0; this.last = typeof save.last === "string" ? save.last : ""; for (const e of Array.isArray(save.feel) ? save.feel.slice(-KEEP) : []) if (Array.isArray(e) && typeof e[0] === "string" && Number.isFinite(e[1]) && e[2] > now) this.feel.set(e[0], { v: e[1], till: e[2], t: String(e[3] || "").slice(0, 160) }); for (const o of Array.isArray(save.owed) ? save.owed.slice(-8) : []) if (o && WANTS[o.k] && typeof o.h === "string" && Number.isFinite(o.by)) this.owed.push({ k: o.k, h: o.h, by: o.by, name: String(o.name || "") }); for (const f of Array.isArray(save.fell) ? save.fell.slice(-8) : []) if (f && Number.isFinite(f.w)) this.fell.push({ w: f.w, name: String(f.name || "") }); for (const h of Array.isArray(save.history) ? save.history.slice(-40) : []) if (h && typeof h.k === "string") this.history.push({ at: +h.at || now, k: h.k, title: String(h.title || ""), detail: String(h.detail || ""), choice: String(h.choice || ""), by: String(h.by || "lord"), outcome: String(h.outcome || ""), who: Array.isArray(h.who) ? h.who.map(String) : [] });
      this.on=resumeCase(R,save.pending);
      if(this.on)this.place=forecourt(R,.8);
    }
  }
  pending() { return this.on ? { ...this.on } : null; }
  get P() { return this.R.people; }
  /* people remember for a few days. who: "p12" one person, "hhouse3" a household */
  mark(who, v, days, t) { this.feel.delete(who); this.feel.set(who, { v, till: this.now + days * DAY, t }); while (this.feel.size > KEEP) this.feel.delete(this.feel.keys().next().value); }
  of(p) { for (const k of ["p" + p.id, p.h ? "h" + p.h : ""]) { const f = k && this.feel.get(k); if (f && f.till > this.now) return f; } return null; }
  glad(p) { const f = this.of(p); return f ? f.v : 0; }
  memory(p) { const f = this.of(p); return f ? f.t : ""; }
  /* somebody fell: whoever they were married to is remembered here (villagers.js, gone) */
  lost(p) { if (p.wed) this.fell.push({ w: p.wed, name: this.P.name(p), age: this.P.age(p), work: this.P.trade(p) }); if (this.fell.length > 8) this.fell.shift(); }
  adults() { return this.P.L.filter((p) => !p.m && p.h && this.P.age(p) >= 17); }
  any(L) { return L[Math.floor(this.R.rnd() * L.length)]; }
  /* what somebody could come about today: each is null when it isn't so of anybody */
  cases() {
    const P = this.P, R = this.R, A = this.adults(), any = (L) => this.any(L), nm = (p) => P.name(p), o = {}, he = (p) => (p.s ? "she" : "he"), him = (p) => (p.s ? "her" : "him"), his = (p) => (p.s ? "her" : "his");
    { const S = A.filter((p) => !p.wed && P.age(p) < 36 && P.age(p) >= 18), a = any(S.filter((p) => !p.s)), L = a ? S.filter((p) => p.s && p.f !== a.f && Math.abs(P.age(p) - P.age(a)) < 9) : [], b = any(L); if (a && b) o.wed = { who: [a.id, b.id], t: `${nm(a)} and ${nm(b)} want to marry.`, say: `He is ${P.age(a)}, she is ${P.age(b)}. ${any(["They have been seen by the mill, twice.", "Her people think it's too soon.", "He has built her a chest, and it nearly shuts.", "They finish each other's sentences already."])}`, ...choices("wed", ["Marry them, with a feast", "Marry them", "Tell them to wait"]) }; }
    { const L = []; for (const p of A) for (const n of P.needs(p)) if (WANTS[n.k] && n.v === 0 && !this.owed.some((q) => q.h === p.h || q.k === n.k)) L.push([p, n.k]); const q = any(L); if (q) { const [p, k] = q, w = WANTS[k], b = P.by(p.wed) || null, fam = P.name(p).split(" ").pop(); o.lack = { need: k, who: [p.id, ...(b && b.h === p.h ? [b.id] : [])], t: `The ${fam} family has a wish.`, say: `They ${w.ask}.`, ...choices("lack", [`They'll have it within a week`, "Not this year"]) }; } }
    { const a = any(A), L = a ? A.filter((p) => p.h !== a.h && p.f !== a.f && hyp(P.at(p)[0] - P.at(a)[0], P.at(p)[1] - P.at(a)[1]) < 13) : [], b = any(L); if (a && b) { const i = Math.floor(R.rnd() * SUBJECT.length), [what, how] = SUBJECT[i]; o.quarrel = { what, who: [a.id, b.id], t: `${nm(a)} and ${nm(b)} have fallen out over ${what}.`, say: how.replaceAll("{a}", P.first(a)).replaceAll("{b}", P.first(b)), ...choices("quarrel", [`${P.first(a)} is right`, `${P.first(b)} is right`, "Shake hands, and drink on it"]) }; } }
    { const L = []; for (const p of P.L) { const g = P.age(p); if (p.m || g < 14 || g > 19 || !p.h) continue; const q = [P.by(p.pa), P.by(p.ma)].find((x) => x && x.w && x.w !== "crew" && P.block(x.w)); if (!q) continue; const from = P.block(q.w), T = R.w.town().filter((b) => b.type !== from.type && P.staff(b.id).some((x) => !x.serve) && TYPES[b.type] && !["redlantern"].includes(b.type)); if (T.length) L.push([p, q, from, any(T)]); } const q = any(L); if (q) { const [p, e, from, to] = q, w = (b) => TYPES[b.type].label.toLowerCase(); o.trade = { from: from.id, to: to.id, who: [p.id, e.id], t: `${nm(p)}, ${P.age(p)}, is to follow ${his(p)} ${e.s ? "mother" : "father"} to the ${w(from)}.`, say: `${P.first(p)} would rather learn at the ${w(to)}, and ${e.s ? "she" : "he"} won't hear of it.`, ...choices("trade", [`Let ${him(p)} go to the ${w(to)}`, `${he(p) === "she" ? "She" : "He"} stays at the ${w(from)}`]) }; } }
    { const f = this.fell.find((q) => P.by(q.w)), p = f && P.by(f.w); if (p) { const n = P.kin(p).filter(([q, w]) => /Son|Daughter/.test(w) && P.age(q) < 14).length; o.widow = { who: [p.id], t: `${nm(p)}'s ${p.s ? "husband" : "wife"} ${f.name}${f.age != null ? `, ${f.age}` : ""}${f.work ? `, the ${f.work.toLowerCase()}` : ""}, fell fighting for the town.`, say: n ? `There ${n === 1 ? "is a child" : `are ${n} children`} at home.` : `The house is very quiet.`, ...choices("widow", ["The town will look after " + him(p), "Only a kind word"]) }; } }
    { const p = any(P.L.filter((q) => !q.m && P.age(q) >= 5 && P.age(q) <= 11 && q.h)), w = p && R.w.town().find((b) => b.type === "well" && !(R.works[b.id] && R.works[b.id].k === "up")); if (p && w) o.child = { well: w.id, who: [p.id], t: `${nm(p)}, ${P.age(p)}, has a question.`, say: `${he(p) === "she" ? "She" : "He"} wants to know whether the well has a bottom.`, ...choices("child", ["Let's go and look", "Ask your mother"]) }; }
    { const Q = R.pact, S = Q && Q.asks(this.now) ? A.filter((p) => P.block(p.h)) : [], p = any(S); if (p) o.kin = { who: [p.id], t: "A family from the camp would like to live in your town.", say: `${nm(p)} speaks for them, and has room for three. ${any(["They have a little girl who has never slept under a roof.", "The father can mend a wheel. The mother can mend anything.", "They have asked twice already, very quietly."])}`, ...choices("kin", ["Let them come", "Not now"]) }; }
    return o;
  }
  open(k) { const o = this.cases(), all = Object.keys(o), other = all.filter((q) => q !== this.last), K = other.length ? other : all, W = { widow: 5, wed: 2, lack: 2, quarrel: 2, trade: 1.5, child: .7, kin: 4 }; if (!k) { let s = K.reduce((a, q) => a + W[q], 0) * this.R.rnd(); k = K.find((q) => (s -= W[q]) <= 0) || K[0]; } const c = o[k]; if (!c) return null; this.on = { k, ...c, t0: this.R.t }; this.last = k; this.place = forecourt(this.R, .8); this.R.say("court", { c: this.on, n: c.who.length }); this.call(); return this.on; }
  /* he goes to hear them, unless he has something else to do */
  call() { const R = this.R, h = R.hero, p = this.place; if (!h || !h.m || h.m.lead > 0 || h.m.spent > 0 || h.m.st === "hunt") return; const b = R.beside(p[0] + .62, p[1] + .5, h.m); if (!b) return; h.goal = [1, "Holding court before his door", b[0], b[1], Math.atan2(p[0] - b[0], p[1] - b[1]), 11, null, 60]; h.doing = "Going to hear what they want"; h.pose = 0; h.m.keen = null; h.stay = 90; R.go(h.m, b[0], b[1]); }
  why(o) { const R = this.R; if (R.free || !o.cost) return ""; for (const g in o.cost) if ((R.res[g] || 0) < o.cost[g]) return `${o.cost[g]} ${g} needed`; return ""; }
  /* what he decides is done. by: "" himself, "steward" when he never came */
  decide(k, by = "") {
    const c = this.on, R = this.R, P = this.P; if (!c) return ""; const o = c.opts.find((q) => q.k === k), no = o ? by && this.why(o) ? "" : this.why(o) : "?"; if (!o || no) return no || "?"; const [a, b] = c.who.map((i) => P.by(i)); this.on = null; this.next = EVERY[0] + R.rnd() * (EVERY[1] - EVERY[0]); this.heard++; if (!a) return ""; if (!R.free && o.cost && !this.why(o)) for (const g in o.cost) R.res[g] -= o.cost[g]; const who = by ? "The steward" : "Lord Joseph", A = P.name(a), B = b ? P.name(b) : "", you = by ? "your steward" : "you", M = (p, v, d, t) => p && this.mark("p" + p.id, v, d, t), H = (p, v, d, t) => p && p.h && this.mark("h" + p.h, v, d, t); let say = "", note = "";
    if (c.k === "wed") { if (k === "no") { M(a, -.10, 4, `Is waiting to marry ${P.first(b)}, because ${you} said so.`); M(b, -.10, 4, `Is waiting to marry ${P.first(a)}, because ${you} said so.`); say = `${A} and ${B} will wait.`; } else { this.join(a, b); const f = k === "feast"; for (const [p, q] of [[a, b], [b, a]]) H(p, f ? .12 : .07, f ? 5 : 3, f ? "Still talks about the wedding feast." : `Was glad of the wedding.`); for (const [p, q] of [[a, b], [b, a]]) M(p, f ? .22 : .16, 7, `Married ${P.first(q)}, with ${by ? "the steward's" : "your"} blessing${f ? " and a feast" : ""}.`); say = `${A} and ${B} are married.`; note = `${A} and ${B} were married${f ? ", and there was a feast" : ""}.`; } }
    else if (c.k === "lack") { const w = WANTS[c.need], fam = A.split(" ").pop(); if (k === "promise") { this.owed.push({ k: c.need, h: a.h, by: this.now + 7 * DAY, name: fam }); H(a, .05, 7, `Is waiting for ${w.thing}, as ${you} promised.`); say = `You gave your word: ${w.thing} ${w.near}, within a week.`; note = `${who} promised the ${fam} family ${w.thing}.`; } else { H(a, -.06, 3, `Asked ${you} for ${w.thing}, and was told not this year.`); say = `The ${fam} family went home.`; } }
    else if (c.k === "quarrel") { if (k === "both") { for (const p of [a, b]) M(p, .05, 3, `Made peace over ${c.what}, over a drink ${you} paid for.`); say = "They shook hands. One of them even smiled."; } else { const [w, l] = k === "a" ? [a, b] : [b, a]; M(w, .09, 4, `Was right about ${c.what}. ${by ? "The steward" : "You"} said so.`); M(l, -.09, 4, `Still thinks ${you} got it wrong about ${c.what}.`); say = `${P.first(w)} went off humming. ${P.first(l)} didn't.`; } note = `${A} and ${B} quarreled over ${c.what}, and ${who === "Lord Joseph" ? "Lord Joseph" : "the steward"} settled it.`; }
    else if (c.k === "trade") { const fresh = k === "new", to = fresh ? c.to : c.from, T = P.block(to), lab = T ? TYPES[T.type].label.toLowerCase() : "workshop"; this.learn(a, to); M(a, fresh ? .20 : -.10, 6, fresh ? `Is learning at the ${lab}, because ${you} let ${a.s ? "her" : "him"}.` : `Would rather have learned something else.`); M(b, fresh ? -.05 : .05, 3, fresh ? `Wanted ${P.first(a)} to take over the old trade.` : `Is glad ${P.first(a)} keeps the trade.`); say = `${P.first(a)} starts at the ${lab} tomorrow.`; note = `${A} was sent to learn at the ${lab}.`; }
    else if (c.k === "widow") { const f = this.fell.find((q) => q.w === a.id); this.fell = this.fell.filter((q) => q !== f); if (k === "keep") { H(a, .16, 14, `Is looked after by the town, since ${f ? f.name : "the raid"}.`); say = `${P.first(a)} will want for nothing.`; note = `The town took it on itself to look after ${A}, whose ${a.s ? "husband" : "wife"} had fallen.`; } else { M(a, .02, 3, `Was glad of a kind word.`); say = `${P.first(a)} thanked ${by ? "him" : "you"}, and went home.`; } }
    else if (c.k === "child") { if (k === "look") { M(a, .25, 7, "Looked down the well with Lord Joseph himself."); const w = P.block(c.well), h = R.hero; if (w && h && !by) { const s = h.spot(w, .45); h.goal = [1, `Looking down the well with ${P.first(a)}`, s[0], s[1], s[2], 0, null, 60]; h.doing = "On his way to the well, with company"; h.pose = 0; h.stay = 0; R.go(h.m, s[0], s[1]); } say = "It has. You dropped a pebble and counted to three."; note = `Lord Joseph and ${A}, ${P.age(a)}, found that the well has a bottom.`; } else { M(a, -.03, 1, "Still wonders about the well."); say = `${P.first(a)} went to ask ${a.s ? "her" : "his"} mother.`; } }
    else if (c.k === "kin") { const Q = R.pact; if (Q) Q.answer(k === "yes", a.h, by, this.now); if (k === "yes") { H(a, .08, 7, `Has a family from the camp under the same roof, and is glad of the company.`); say = `They live with ${P.first(a)} now, three of them.`; note = `A family from the camp came to live in the town. ${A} took them in.`; } else say = `${P.first(a)} went to tell them.`; }
    this.history.push({ at: this.now, k: c.k, title: c.t || "", detail: c.say || "", choice: o.t || k, by: by || "lord", outcome: say, who: [A, B].filter(Boolean) }); if (this.history.length > 40) this.history.shift(); if (note && R.annals) R.annals.write(note, c.k === "wed" || c.k === "widow" ? 2 : 1); R.say("judged", { say, by, k: c.k, title: c.t, choice: o.t }); P.feel(); return "";
  }
  /* two become one household, where there is a bed for it */
  join(a, b) { const P = this.P, R = this.R; a.wed = b.id; b.wed = a.id; const cap = new Map((R.rooms || []).map((r) => [r.b.id, r.n])), n = (h) => P.L.filter((p) => p.h === h).length; for (const [p, q] of [[b, a], [a, b]]) if (p.h !== q.h && q.h && n(q.h) < (cap.get(q.h) || 0)) { p.h = q.h; break; } P.stamp++; }
  /* he takes somebody's place there, and that one takes his: as many hands as before in both */
  learn(p, to) { const P = this.P; if (p.w === to) return; const old = p.w, q = P.staff(to).filter((x) => !x.serve).sort((a, b) => P.age(a) - P.age(b))[0]; if (!q) return; q.w = old && old !== "crew" ? old : null; p.w = to; p.serve = 0; P.stamp++; }
  second() {
    const R = this.R, P = this.P; if (!P) return; this.now = P.now; for (const o of [...this.owed]) { const p = P.L.find((q) => q.h === o.h); if (!p) { this.owed.splice(this.owed.indexOf(o), 1); continue; } if (P.near(p, WANTS[o.k].types, WANTS[o.k].far) === 1) { this.owed.splice(this.owed.indexOf(o), 1); this.mark("h" + o.h, .18, 7, `You promised ${WANTS[o.k].thing}, and there it is.`); if (R.annals) R.annals.write(`Lord Joseph kept his word to the ${o.name} family, and ${WANTS[o.k].thing} stood ${WANTS[o.k].near}.`, 2); R.say("kept", { name: o.name, thing: WANTS[o.k].thing }); } else if (this.now > o.by) { this.owed.splice(this.owed.indexOf(o), 1); this.mark("h" + o.h, -.12, 4, `Was promised ${WANTS[o.k].thing}, and is still waiting.`); R.say("broken", { name: o.name, thing: WANTS[o.k].thing }); } }
    const c = this.on; if (c) { if (!P.by(c.who[0]) || c.who[1] && !P.by(c.who[1])) { this.on = null; this.next = 200; return; } if (R.siege) { this.on = null; this.next = 400; return; } /* he stays with them until they have been heard */ { const h = R.hero, p = this.place; if (h && p && h.m.st === "stand" && !(h.m.lead > 0)) { if (hyp(h.m.x - p[0], h.m.y - p[1]) < 1.3) h.stay = Math.max(h.stay, 6); else if (!h.goal) this.call(); } } const reach = typeof R.eventActionReachable === "function" ? R.eventActionReachable("court", c) : true; if (reach === true) c.seenReachable = true; if (R.t - c.t0 > WAITS) { if (reach === "open" || (!reach && !c.seenReachable) || reach === false) { c.t0 = Math.max(c.t0, R.t - WAITS + 30); } else { const o = c.opts.find((q) => q.k === c.mild); this.decide(this.why(o) ? c.opts.find((q) => !this.why(q)).k : c.mild, "steward"); } } return; }
    const h = R.hour ?? 12; if (R.siege || R.hungry || R.asleep || (R.free && !R.army) || (R.folk || 0) < 12 || h < 7 || h > 20.5 || --this.next > 0) return; this.next = 120; this.open();
  }
  /* he was away: whatever was waiting has been settled */
  away(mins) { if (this.on && mins > 3) { const c = this.on, o = c.opts.find((q) => q.k === c.mild); this.decide(this.why(o) ? c.opts.find((q) => !this.why(q)).k : c.mild, "steward"); } }
  save() {
    let pending;
    if(this.on){
      const {opts,mild,...facts}=this.on;
      pending={...facts,who:[...facts.who],labels:opts.map(o=>o.t)};
    }
    return { ...(pending?{pending}:{}),next: Math.round(this.on ? 200 : this.next), heard: this.heard, last: this.last, feel: [...this.feel].filter(([, f]) => f.till > this.now).map(([k, f]) => [k, f.v, Math.round(f.till), f.t]), owed: this.owed, fell: this.fell, history: this.history.slice(-40) }; }
}
/* they stand before his door and look for him. c: the crowd (crowd.js) */
export function holding(c, T, t, size, big, night, put, shown) {
  const R = c.realm, C = R && R.court, o = C && C.on, P = R && R.people; if (!o || !P || !C.place) return; const [x, y] = C.place, H = (u, v) => c.L.heightAt(u, v); if (!shown(c.S.project(x, H(x, y), y), 40)) return; const J = R.hero;
  o.who.forEach((id, i) => { const p = P.by(id); if (!p) return; if (c.cast) for (const [r, q] of c.cast) if (q === p && r !== "court" + id) { c.cast.delete(r); c.free.add(p); } const q = c.part("court" + id, (z) => z === p); if (q !== p) return; const n = o.who.length, X = x + (n > 1 ? (i ? .20 : -.20) : 0), Y = y + (n > 1 ? (i ? -.20 : .20) : 0), near = J && hyp(J.x - X, J.y - Y) < 3, a = near ? Math.atan2(J.x - X, J.y - Y) : Math.PI / 4, talk = Math.sin(t * .5 + i * Math.PI) > 0; put("man", X, Y, H(X, Y), a + (o.k === "quarrel" && !talk ? (i ? -.7 : .7) : 0), near && talk ? 11 : 0, t * 1.5 + i, .3 + i * .4, [.12, .08, .05], null, 1, p); });
}
