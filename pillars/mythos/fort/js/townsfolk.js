import { detailArtNode, getLoadedManifest, villagerEntityId } from "./detailpanel.js";
/* The people of the town on the screen: tap one and see who it is, follow them, or open the whole list (Joseph, 23 Dec: "I should be able to tap all the
   different villagers too"). Who they are and how they do is villagers.js; where they stand this moment is what crowd.js and sites.js put in S.hits. */
import { TYPES } from "./pieces.js"; import { bedsRow } from "./ledger.js"; import { npcIdOf, resolveAgeStage, ageAwareBio, hydrateNpcPortraits, loadBatchManifestCached } from "./npc-identity.js";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, COAT = ["#8a4a3a", "#3f5f7a", "#9a7a3c", "#587046", "#9c8f74", "#6a4a78", "#7c5c44", "#4c7068"];
const MOOD = (v) => v >= .8 ? ["Happy", "good"] : v >= .6 ? ["Content", "good"] : v >= .4 ? ["Uneasy", "mid"] : ["Unhappy", "bad"], WELL = (v) => v >= 80 ? ["Strong", "good"] : v >= 55 ? ["Fair", "good"] : v >= 30 ? ["Weak", "mid"] : ["Very weak", "bad"];
const face = (p, V) => { const a = V.age(p), o = V.look(p), kid = a < 14, infant = a < 4, c = COAT[o.coat % COAT.length], old = a > 55, hair = old ? "#cfc8bc" : ["#3a2a1e", "#6b4526", "#20191a", "#94602e", "#54402c"][p.id % 5], k = infant ? .64 : kid ? .80 : 1; return `<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="translate(20 40) scale(${k}) translate(-20 -40)"><path d="M5 40c0-9 6-14 15-14s15 5 15 14z" fill="${c}"/>${p.s && !infant ? `<path d="M10 27V16C10 8 14 5 20 5s10 3 10 11v11l-5-3H15z" fill="${hair}"/>` : ""}<circle cx="20" cy="17" r="7.500" fill="#d9ad86"/><path d="${p.s ? "M12.500 15c1-6 4-7.500 7.500-7.500s6.500 1.500 7.500 7.500c-3-1-5-3-6-4.500-1.500 2.500-5 4-9 4.500z" : "M12.500 15c0-6 3-8 7.500-8s7.500 2 7.500 8c-1-2-2-3-3-3.500H15.500c-1 .500-2 1.500-3 3.500z"}" fill="${hair}"/>${!p.s && a >= 16 && o.who === "bearded" ? `<path d="M13 18c0 6 3 9 7 9s7-3 7-9c-2 3-4 3-7 3s-5 0-7-3z" fill="${hair}"/>` : ""}</g></svg>`; };
export class Townsfolk {
  constructor(o) { Object.assign(this, o); this.eye = null; this.follow = false; this.tag = this.el("div", { id: "eye", hidden: true, "aria-hidden": "true" }); this.$("#view").after(this.tag); }
  get V() { return this.C.R.people; }
  /* who is under his finger */
  under(p) { const S = this.S; if (S.cam.z < 15 || !S.hits) return null; const r = clamp(S.cam.z * .17, 13, 28); let best = null, bd = r; for (const [q, x, h, y, k] of S.hits) { const s = S.project(x, h + .10 * k, y), d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < bd) { bd = d; best = q; } } return best; }
  hit() { const e = this.eye; return e && this.S.hits ? this.S.hits.find((h) => h[0] === e) : null; }
  close() { this.$("#card").classList.remove("person"); this.eye = null; this.follow = false; this.tag.hidden = true; }
  meter(t, v, [w, c]) { const { el } = this; return el("div", { class: "meter " + c }, el("span", {}, t), el("i", {}, el("u", { style: `width:${Math.round(clamp(v, .03, 1) * 100)}%` })), el("b", {}, w)); }
  /* near: his own face, painted; the long list of everybody keeps the small drawing */
  chip(p, say, near) { const { el, V } = this, b = el("button", { type: "button", class: "chip", onclick: () => this.show(p, true) }); if (near && this.C.faces) b.append(this.C.faces.bust(this.C.T, V.look(p).who, this.C.T.town.clothOf(p))); else b.innerHTML = face(p, V); b.append(el("span", {}, el("b", {}, V.first(p)), el("small", {}, say || V.trade(p)))); return b; }
  /* the card. go: bring the picture to them */
  show(p, go) {
    const { el, V, C } = this, c = this.$("#card"); const going = this.follow && this.eye === p; this.choose(null); this.eye = p; this.follow = going; this.at = this.S.time; const age = V.age(p), home = V.block(p.h), work = p.w && p.w !== "crew" ? V.block(p.w) : null, N = V.needs(p).sort((a, b) => (a.v - b.v) * 1.0 || b.w - a.w), want = N.filter((n) => n.v < 1).slice(0, 3), place = (b, t) => { const q = el("button", { type: "button", class: "chip place", onclick: () => { this.goTo(b.x + .5, b.y + .5, Math.max(this.S.cam.z, 34)); this.choose({ x: b.x, y: b.y }); } }, el("span", {}, el("b", {}, TYPES[b.type].label), el("small", {}, t))); return q; };
    const li = (n) => el("li", { class: n.v > 0 ? "mid" : "bad" }, el("b", {}, n.t), el("span", {}, n.d)), av = C.faces ? C.faces.bust(C.T, V.look(p).who, C.T.town.clothOf(p)) : el("i", { class: "face" }); const kin = V.kin(p);
    c.replaceChildren(el("div", { class: "r" }, detailArtNode(el, { entity: villagerEntityId(p, V), label: V.name(p), manifest: getLoadedManifest(), fallbackNode: av }), el("div", {}, el("h3", {}, V.name(p)), el("p", {}, `${age < 1 ? "Born this year" : `Age ${age}`} · ${age < 14 ? "Child" : "Adult"} · ${V.trade(p)}`)), el("button", { type: "button", class: "ib x", "aria-label": "Close", onclick: () => this.choose(null) }, this.icon("M6 6l12 12M18 6L6 18"))),
      el("p", { class: "habit" }, V.habit(p)), el("div", { class: "npc-life", "data-npc-life": p.id }), ...(C.R.court && C.R.court.memory(p) ? [el("p", { class: "none" }, C.R.court.memory(p))] : []), el("div", { class: "meters" }, this.meter("Happiness", V.happy(p), MOOD(V.happy(p))), this.meter("Health", p.hp / 100, WELL(p.hp))),
      el("ul", { class: "needs" }, ...(want.length ? want.slice(0, 1).map(li) : [el("li", { class: "good" }, el("b", {}, "Has everything a person could want."))])), ...(want.length > 1 ? [el("details", { class: "more" }, el("summary", {}, `${want.length - 1} more ${want.length > 2 ? "wishes" : "wish"}`), el("ul", { class: "needs" }, ...want.slice(1).map(li)))] : []),
      el("div", { class: "kin" }, ...(home ? [place(home, "Home")] : []), ...(work ? [place(work, "Work")] : []), ...kin.map(([q, w]) => this.chip(q, w, true))),
      el("div", { class: "acts" }, el("button", { type: "button", class: "act go", "aria-pressed": String(this.follow), onclick: () => { if (this.follow) { this.follow = false; this.show(p); } else { this.follow = true; this.find(p); this.follow = true; this.show(p); } } }, this.follow ? "Stop following" : "Follow"))); c.hidden = false; c.classList.add("person"); this.life(p, age); if (go) this.find(p); else this.clear(c); this.wake(400); void C;
  }
  /* portrait at the age they are now + age-aware biography (Neon identity assets).
     Identity assignment is persistent on the person (villagers.js); the manifest
     batch loads lazily, portrait stage follows current age as they grow older. */
  async life(p, age) {
    const host = this.$("#card .npc-life"); if (!host) return;
    const stage = resolveAgeStage(age);
    this._eyeStage = stage;
    /* Reserve fixed 96x96 box with drawn-face fallback immediately so async portrait load causes zero layout jump */
    const frame = this.el("div", { class: "npc-portrait-frame", "data-stage": stage });
    frame.style.cssText = "width:96px;height:96px;border-radius:10px;overflow:hidden;float:left;margin:0 10px 6px 0;position:relative;flex:0 0 96px";
    frame.innerHTML = face(p, this.V);
    const bioNode = this.el("p", { class: "bio" }, (p.ev && p.ev.length) ? `In this town: ${p.ev.slice(-4).join("; ")}.` : "");
    host.replaceChildren(frame, bioNode);
    if (!p.npc) return;
    const npcId = npcIdOf(p.npc);
    try {
      const manifest = await loadBatchManifestCached(Math.ceil(p.npc / 40));
      if (!manifest) return;
      const rec = (manifest.identities || []).find((x) => x.id === npcId);
      if (!rec || this.eye !== p || !host.isConnected) return;
      const slot = rec.stages[stage] || rec.stages.adult;
      const img = this.el("img", { class: "npc-portrait", alt: `${this.V.name(p)} at ${age}`, "data-portrait-path": slot.assetPath, width: 96, height: 96 });
      img.style.cssText = "width:96px;height:96px;object-fit:cover;display:block;position:absolute;inset:0";
      frame.append(img);
      const ctx = typeof this.V.liveBioContext === "function" ? this.V.liveBioContext(p) : null;
      bioNode.textContent = ageAwareBio(rec, age, p.ea ?? age, p.ev || [], ctx);
      hydrateNpcPortraits(frame);
    } catch { /* drawn-face fallback remains visible without layout jump */ }
  }
  /* the card must not lie over the one it is about */
  clear(c) { const h = this.hit(), S = this.S; if (!h) return; const s = S.project(h[1], h[2], h[3]), box = c.getBoundingClientRect(), top = box.top; if (innerWidth > 760) { /* beside the card, not under it */ if (s[0] < box.left - 40) return; const d = (s[0] - box.left * .55) / S.cam.z; this.goTo(S.cam.x + S.right[0] * d, S.cam.y + S.right[2] * d, S.cam.z, .45); return; } const want = Math.max(150, (120 + top) / 2 + 20); if (s[1] < top - 46 && s[1] > 150) return; const d = (want - s[1]) / S.cam.z / S.sp; this.goTo(S.cam.x + S.fwd[0] * d, S.cam.y + S.fwd[2] * d, S.cam.z, .45); }
  find(p) { const keep = this.follow; this.eye = p; const h = this.hit(), z = Math.max(this.S.cam.z, 46), q = h ? [h[1], h[3]] : this.V.at(p), low = innerWidth < 760 ? innerHeight * .19 / z / this.S.sp : 0; this.goTo(q[0] - this.S.fwd[0] * low, q[1] - this.S.fwd[2] * low, z); if (!h && !keep) this.toast(this.V.block(p.h) ? "Indoors just now. This is where they live." : "Not about just now."); this.follow = keep; }
  /* every frame: the name over the one he picked, and the picture going with them */
  frame() {
    const e = this.eye, t = this.tag; if (!e) { if (!t.hidden) t.hidden = true; return; } if (!this.V.L.includes(e)) { this.close(); this.$("#card").hidden = true; return; } const h = this.hit(); if (!h) { t.hidden = true; } else { const s = this.S.project(h[1], h[2] + .27 * h[4], h[3]); const n = this.V.first(e); if (t.textContent !== n) t.textContent = n; t.hidden = false; t.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-100%)`; if (this.follow && !this.busy()) { const c = this.S.cam, k = .10, dx = h[1] - c.x, dy = h[3] - c.y, low = innerWidth < 760 ? innerHeight * .19 / c.z / this.S.sp : 0; c.x += (dx - this.S.fwd[0] * low) * k; c.y += (dy - this.S.fwd[2] * low) * k; } if (this.follow) this.wake(400); }
    if (this.S.time - this.at > 4 && !this.$("#card").hidden && !this.$("#card").matches(":active")) { this.at = this.S.time; const v = this.V.happy(e), m = this.$("#card .meters"); if (m) m.replaceChildren(this.meter("Happiness", v, MOOD(v)), this.meter("Health", e.hp / 100, WELL(e.hp))); const curAge = this.V.age(e), curStage = resolveAgeStage(curAge); if (curStage !== this._eyeStage) this.life(e, curAge); }
  }
  /* on a home's card, who lives there; on a workplace's, who works there */
  of(b) { const { el, V } = this; if (!V || !b) return []; const L = V.home(b.id), W = V.staff(b.id), row = (t, Q, say) => Q.length ? [el("div", { class: "kin", role: "group", "aria-label": t }, el("span", { class: "more" }, t), ...Q.slice(0, 12).map((p) => this.chip(p, say(p))), ...(Q.length > 12 ? [el("span", { class: "more" }, `and ${Q.length - 12} more`)] : []))] : []; return [...row("Lives here", L, (p) => { const a = V.age(p); return a < 1 ? "newborn" : `${a}`; }), ...row("Works here", W, (p) => V.trade(p))]; }
  /* everyone, the ones who are worst off first, and what has happened to them */
  list() { const { el, V } = this, L = V.L.map((p) => [V.happy(p), p]).sort((a, b) => a[0] - b[0]), n = L.filter(([, p]) => p.m > 0).length, kids = L.filter(([, p]) => V.age(p) < 14).length, lack = new Map(); for (const [, p] of L) for (const q of V.needs(p)) if (q.v < 1 && !p.m) { const o = lack.get(q.k) || { n: 0, d: q.d, k: q.k, w: 0 }; o.n++; o.w += q.w * (1 - q.v); lack.set(q.k, o); } const top = [...lack.values()].sort((a, b) => b.w - a.w).slice(0, 3), [w, c] = MOOD(V.mood);
    this.sheet("people", "Your people", el("p", {}, `${V.L.length} people: ${kids} ${kids === 1 ? "child" : "children"}, ${n} ${n === 1 ? "soldier" : "soldiers"}. A year here is a week for you.`), bedsRow(el, this.C.R), el("div", { class: "meters" }, this.meter("The town", V.mood, [w, c])), el("p", {}, `Happy people get more done: work goes at ${Math.round(this.C.R.joy * 100)}% just now.`), ...(top.length ? [el("h3", {}, "What would help most"), el("ul", { class: "needs" }, ...top.map((o) => el("li", { class: "mid" }, el("b", {}, `${o.k}: ${o.n} ${o.n === 1 ? "person goes" : "people go"} short`), el("span", {}, o.d))))] : []), el("h3", {}, "Everyone"), el("div", { class: "folks" }, ...L.slice(0, 240).map(([v, p]) => { const b = el("button", { type: "button", class: "row " + MOOD(v)[1], onclick: () => { this.$("#sheet").close(); if (p.m > 0) { const m = this.C.R.by(p.m); if (m) { this.goTo(m.x, m.y, Math.max(this.S.cam.z, 40)); this.army([m.id]); return; } } this.show(p, true); } }), i = el("i"); i.innerHTML = face(p, V); b.append(i, el("span", {}, el("b", {}, V.name(p)), el("small", {}, `${V.age(p) < 1 ? "Newborn" : V.age(p)} · ${V.trade(p)}`)), el("em", {}, MOOD(v)[0])); return b; })), el("h3", {}, "The town's chronicle"), ...(this.C.book ? [el("div", { class: "acts" }, el("button", { type: "button", class: "act go", onclick: () => { this.$("#sheet").close(); this.C.book(); } }, "Open the book"))] : []), ...(V.log.length ? [el("ul", { class: "log" }, ...[...V.log].reverse().slice(0, 12).map(([y, t]) => el("li", {}, el("b", {}, String(Math.floor(y))), el("span", {}, t))))] : []));
  }
  /* what has just happened to someone is said once */
  news() { const V = this.V; if (!V || !V.news.length) return; const L = V.news.splice(0), fell = L.filter((e) => e.k === "fell"), born = L.filter((e) => e.k === "born"), rest = L.filter((e) => e.k === "rest"), came = L.filter((e) => e.k === "came"); if (fell.length) this.toast(fell.length < 3 ? `${fell.map((e) => `${e.name}, ${e.age}${e.work ? `, ${e.work.toLowerCase()}` : ""}`).join(", and ")}, fell in battle.` : `${fell.length} of your people fell in battle.`, 5000); else if (rest.length) this.toast(rest.length > 1 ? `${rest.map((e) => e.name).slice(0, 3).join(", ")}${rest.length > 3 ? ` and ${rest.length - 3} more` : ""} died, all of them old.` : `${rest[0].name} died in ${rest[0].s ? "her" : "his"} sleep, ${rest[0].age} years old.${rest[0].heir ? ` ${rest[0].heir} takes over at the ${rest[0].at}.` : ""}`, 6500); else if (born.length) this.toast(`${born[0].name} was born.`, 3600); else if (came.length) { const n = came.reduce((a, e) => a + e.n, 0), mode = came[0].mode || "caravan"; this.toast(came.length === 1 && came[0].f ? `The ${came[0].f} family came by ${mode}, ${n} of them, and unloaded their supplies.` : n === 1 ? `${came[0].name} came by ${mode} and unloaded supplies.` : `${n} people came by ${mode} and unloaded their supplies.`, 4200); } }
}
