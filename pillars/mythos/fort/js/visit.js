/* The cards of the three heroes and of the raiders' chief when he comes to ask (24 Dec 2026): who it is, what he is doing at this moment, and what he is good for. The rules are in companions.js and nemesis.js. */
import { WHO, IDS, counsel } from "./companions.js"; import { WHO as ENVOY } from "./envoys.js"; import { U } from "./realm.js"; import { npcIdOf, resolveAgeStage, hydrateNpcPortraits, loadBatchManifestCached } from "./npc-identity.js";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export class Visit {
  /* o: { C, S, el, $, faces, act, closeX, toast, goTo, choose, setMode, wake } */
  constructor(o) { Object.assign(this, o); this.on = null; }
  man(id) { const R = this.C.R; return id === "captain" ? R.men.find((m) => m.u === "captain" && m.hp > 0 && !m.goes) : (R.trio && R.trio.of(id) || {}).m; }
  name(id) { return id === "captain" ? this.C.R.foe.name : WHO[id].name; }
  doing(id) { const R = this.C.R, m = this.man(id); if (id !== "captain") return R.trio.of(id).doing; return m.st === "hunt" || m.act ? "Fighting beside your men" : m.path ? "On his way where you sent him" : m.beat ? "On patrol" : "Waiting for a word from you"; }
  open(id, asked = false) {
    const { C, el, act, S } = this, R = C.R, m = this.man(id); if (!m) return false; if (m.asks) return this.offer(); this.choose(null); const c = this.$("#card"); this.on = id; const k = U[id], L = asked ? counsel(R) : [];
    const tell = id === "sebastian" ? asked ? L.length ? [el("div", { class: "counsel" }, ...L.map((q) => el("div", {}, el("p", {}, q.t), q.at ? act("Show me", () => { this.choose(null); this.goTo(q.at[0], q.at[1], Math.max(24, Math.min(S.cam.z, 46)), 1.2); }) : "")))] : [el("p", {}, "\u201cI have looked, and I found nothing to worry about. Go for a walk.\u201d")] : [el("p", {}, WHO.sebastian.is)] : [el("p", {}, id === "captain" ? k.say : WHO[id].is), ...(id === "sylade" && R.trio.trees ? [el("p", { class: "none" }, `${R.trio.trees.toLocaleString("en-US")} ${R.trio.trees === 1 ? "tree has" : "trees have"} come back since he came.`)] : [])];
    c.replaceChildren(el("div", { class: "r" }, this.faces.bust(C.T, U[id].body), el("div", {}, el("h3", {}, this.name(id)), el("p", { class: "doing", "data-who": id }, `${this.doing(id)}.`)), this.closeX(() => this.choose(null))), ...tell, el("div", { class: "meters" }, el("div", { class: "meter" + (m.hp < m.max * .5 ? " mid" : "") }, el("span", {}, "Strength"), el("i", {}, el("u", { style: `width:${Math.round(100 * m.hp / m.max)}%` })), el("b", {}, m.hp >= m.max * .9 ? "Whole" : m.hp < m.max * .42 ? "Badly hurt" : "Hurt"))), el("p", { class: "none" }, "He can be killed, and then he is gone for good."), el("div", { class: "acts" }, id === "sebastian" ? act(asked ? "Ask him again" : "Ask what the town lacks", () => this.open(id, true), "go") : "", act("Go to him", () => { this.choose(null); this.to(m, .02); }, id === "sebastian" ? "" : "go"), act("Send him", () => { this.choose(null); this.setMode("army"); C.pick([m.id]); this.toast("Tap where he should go."); }))); c.hidden = false; this.wake(1500); return true;
  }
  /* one of the five from the other towns: who it is, what he or she is doing, and what they have to say; asked again they say something else. see: go there first */
  envoy(w, see = false, n = 0) {
    const { C, el, act } = this, V = C.R.envoys, F = ENVOY[w], q = V && V.where(w); if (!q) return false; this.choose(null); this.on = null; this.env = w; const c = this.$("#card"), her = F.she ? "her" : "him"; if (see) this.to({ x: q.x, y: q.y }, innerWidth < 760 ? .19 : .02);
    c.replaceChildren(el("div", { class: "r" }, this.faces.bust(C.T, w), el("div", {}, el("h3", {}, F.name), el("p", { class: "doing" }, `${F.trade} of ${F.of}`), el("p", { class: "doing", "data-env": w }, `${q.doing}.`)), this.closeX(() => this.choose(null))), el("p", {}, q.in ? F.is : `\u201c${V.says(w, n, q)}\u201d`), q.in || n ? "" : el("p", { class: "none" }, F.is), el("div", { class: "acts" }, q.in ? "" : act("Go on listening", () => this.envoy(w, false, n + 1), "go"), act(`Go to ${her}`, () => { this.choose(null); const p = V.where(w); if (p) this.to({ x: p.x, y: p.y }, .02); }))); c.hidden = false; this.wake(1500); return true;
  }
  /* to where he stands; high on the screen, so that a card doesn't lie over him */
  to(m, low = innerWidth < 760 ? .19 : 0) { const S = this.S, z = Math.max(S.cam.z, 96), d = innerHeight * low / z / S.sp; this.goTo((m.rx ?? m.x) - S.fwd[0] * d, (m.ry ?? m.y) - S.fwd[2] * d, z, 1.3); }
  /* he has come alone, without his axe */
  offer() {
    const { C, el, act } = this, F = C.R.foe, q = F.guest; if (!q || F.st !== "offer") return false; this.choose(null); const c = this.$("#card"), end = (yes) => { if(F.guest!==q || F.st!=="offer"){ this.choose(null); return; } const no = F.answer(yes); if (no === "gold") { this.toast("You don't have 150 gold to give him."); return; } this.choose(null); C.keep(); }; this.on = null;
    c.replaceChildren(el("div", { class: "r" }, this.faces.bust(C.T, "bandit"), el("div", {}, el("h3", {}, F.name), el("p", { class: "doing", "data-who": "captain" }, "He has come alone, without his axe.")), this.closeX(() => this.choose(null))), el("p", {}, "\u201cThree times I came for what's yours, and three times I ran. My men are tired of running, and so am I. Pay me what you'd pay a captain, and I'll ride for you.\u201d"), el("p", { class: "none" }, "If you take him, raids are smaller by a third, and he fights for you. If you send him off he will be back, and not alone."), el("div", { class: "acts" }, act("Take him in, 150 gold", () => end(true), "go"), act("Send him off", () => end(false)))); c.hidden = false; this.wake(1500); return true;
  }
  /* somebody has a quarrel or a wish (court.js) */
  court() {
    const { C, el, act } = this, R = C.R, T = R.court, o = T && T.on, P = R.people; if (!o) return false; this.choose(null); this.on = null; this.$("#toast").classList.remove("on"); const c = this.$("#card"), folk = C.folk;
    c.replaceChildren(el("div", { class: "r" }, el("div", {}, el("h3", {}, o.t)), this.closeX(() => this.choose(null))), el("p", {}, o.say), el("div", { class: "kin" }, ...o.who.map((i) => P.by(i)).filter(Boolean).map((p) => folk.chip(p))), el("div", { class: "judge" }, ...o.opts.map((q) => { const no = T.why(q), b = act(q.t, () => { this.choose(null);
      if(T.on!==o){ this.toast("That hearing has ended. See Town news for the outcome."); return; }
      const reason=T.decide(q.k);
      if(reason){ this.toast(reason); this.court(); return; }
      C.keep(); this.wake(2500); }, "", !!no); if (q.cost && !R.free) b.append(el("small", {}, no || Object.entries(q.cost).map(([g, n]) => `${n} ${g}`).join(", "))); return b; })), el("p", { class: "none" }, "They will remember what you decide. If you'd rather not, your steward settles it."));
    c.hidden = false; const z = Math.max(this.S.cam.z, 96), d = innerHeight * (innerWidth < 760 ? .2 : 0) / z / this.S.sp, [x, y] = T.place; this.goTo(x - this.S.fwd[0] * d, y - this.S.fwd[2] * d, z, 1.2); this.wake(1500); return true;
  }
  /* a stone, and what is written on it (graves.js) */
  grave(g, go = false) {
    const { el, act } = this, G = this.C.R.graves, s = G.says(g), c = this.$("#card"); this.choose(null); this.on = null;
    if (go) { const d = innerHeight * (innerWidth < 760 ? .16 : 0) / 130 / this.S.sp; this.goTo(g.x - this.S.fwd[0] * d, g.y - this.S.fwd[2] * d, 130, 1.1); }
    const lifeHost = el("div", { class: "npc-life grave-life" });
    if (s.ev && s.ev.length) lifeHost.append(el("p", { class: "bio" }, `Life in this town: ${s.ev.join("; ")}.`));
    c.replaceChildren(el("div", { class: "r stone" }, el("div", {}, el("h3", {}, s.name), el("p", {}, s.years)), this.closeX(() => this.choose(null))), ...(s.line || s.of ? [el("p", {}, [s.line, s.of].filter(Boolean).join(" "))] : []), ...(s.npc || (s.ev && s.ev.length) ? [lifeHost] : []), el("div", { class: "acts" }, act("Everyone who lies here", () => this.yard())));
    c.hidden = false; this.wake(1200);
    if (s.npc) {
      loadBatchManifestCached(Math.ceil(s.npc / 40)).then((manifest) => {
        const rec = manifest && (manifest.identities || []).find((x) => x.id === npcIdOf(s.npc));
        if (!rec || !lifeHost.isConnected) return;
        const slot = rec.stages[resolveAgeStage(s.ageAtDeath)] || rec.stages.adult;
        const img = el("img", { class: "npc-portrait", alt: `${s.name} (${s.years})`, "data-portrait-path": slot.assetPath, width: 72, height: 72 });
        img.style.cssText = "width:72px;height:72px;object-fit:cover;border-radius:10px;float:left;margin:0 10px 6px 0";
        lifeHost.prepend(img);
        hydrateNpcPortraits(lifeHost);
      }).catch(() => {});
    }
    return true;
  }
  yard() { const { el } = this, G = this.C.R.graves, L = [...G.L].reverse(); this.choose(null); this.sheet("graves", "Who lies here", el("p", {}, L.length ? "The dead of your town, the last first. Tap a name to go to the stone." : "Nobody yet."), el("div", { class: "rolls" }, ...L.map((g) => { const s = G.says(g); return el("button", { type: "button", onclick: () => { this.sheet(); this.grave(g, true); } }, el("b", {}, s.name), el("small", {}, `${s.years}${s.line ? ". " + s.line : ""}`)); }))); }
  /* the stone under his finger */
  stoneAt(p) { const G = this.C.R.graves, S = this.S; if (!G || S.cam.z < 16) return null; let b = null, bd = clamp(S.cam.z * .16, 12, 26); for (const g of G.L) { const s = S.project(g.x, S.land.heightAt(g.x, g.y) + .06, g.y), d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < bd) { bd = d; b = g; } } return b; }
  /* the line about what he is doing, kept true while the card is open */
  frame() { if (this.env) { const d = document.querySelector("#card [data-env]"), q = d && !this.$("#card").hidden && d.dataset.env === this.env && this.C.R.envoys.where(this.env); if (!q) this.env = null; else if (d.textContent !== `${q.doing}.`) d.textContent = `${q.doing}.`; } if (!this.on) return; const d = document.querySelector("#card .doing[data-who]"); if (!d || !this.man(this.on) || this.$("#card").hidden) { this.on = null; return; } const t = `${this.doing(this.on)}.`; if (d.textContent !== t && this.$("#card h3").textContent === this.name(this.on)) d.textContent = t; }
  /* what happens to them is said once */
  heard(e) {
    const { C, toast } = this, see = (m, id) => () => { this.to(m); setTimeout(() => this.open(id), 1500); };
    if (e.type === "court") { toast(e.c.t, 14000, e.n > 1 ? "Hear them" : `Hear ${this.C.R.people.by(e.c.who[0])?.s ? "her" : "him"}`, () => this.C.R.court.on!==e.c ? toast("That hearing has ended. See Town news.") : this.court(), true); return true; } if (e.type === "judged") { if (e.say) toast(e.by ? `Your steward settled it. ${e.say}` : e.say, 6000); return true; } if (e.type === "kept") { toast(`There is ${e.thing} now, as you promised the ${e.name} family. They haven't forgotten who said so.`, 7000); return true; } if (e.type === "broken") { toast(`The ${e.name} family is still waiting for ${e.thing}. A week has gone by.`, 7000); return true; }
    if (e.type === "herocame") toast(WHO[e.id].hail, 11000, "Meet him", see(e.m, e.id), true); else if (e.type === "herohurt") toast(`${WHO[e.id].name} is badly hurt and is getting away. Keep the raiders off him.`, 7000, "Show me", () => this.goTo(e.m.x, e.m.y, 46, .8)); else if (e.type === "herofell") toast(WHO[e.id].fell, 12000); else if (e.type === "chiefruns") toast(`${e.name} is running for it.`, 5000, "Show me", () => this.goTo(e.m.x, e.m.y, 46, .8)); else if (e.type === "chiefdead") toast(`${e.name} is dead. The raiders have nobody to lead them.`, 8000); else if (e.type === "offer") toast(`${e.name} is coming up the road, alone and without his axe.`, 14000, "Hear him out", () => this.C.R.foe.guest!==e.m ? toast("That visit has ended.") : this.offer(), true); else if (e.type === "sworn") toast(`${e.name} rides for you now.`, 7000); else if (e.type === "refused") toast(`${e.name} looked at you for a while, and went.`, 6000); else if (e.type === "captainfell") toast(`${e.name} fell, fighting for you.`, 9000); else return false; return true;
  }
}
/* the buttons in the Army: the three, and the captain */
export const own = (R) => [...IDS.filter((k) => R.trio && R.trio.of(k)).map((k) => [k, WHO[k].name, R.trio.of(k).m]), ...R.men.filter((m) => m.u === "captain" && m.hp > 0 && !m.asks && !m.goes).map((m) => ["captain", R.foe ? R.foe.name : "The captain", m])];
