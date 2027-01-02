/* What the builders are doing, and what each building works waits for (Joseph's homework FD-23, from Muse's round of 24 Dec 2026: "Waiting, 11%", a time that didn't fit, "Both builders busy" when he had asked for three,
   "0 builders" at night with no reason). Every word about them comes from here: the badge over a site, the line under the stores, the page of everything being built, the card, and what he hears when he gives the word.
   So they can't say different things. Only words and numbers, for the tests; nothing here changes a rule. */
import { TYPES } from "./pieces.js"; import { sequence } from "./raising.js"; import { sum, CALL } from "./goods.js"; import { used as usedGoods, haulSpeed } from "./haul.js";
const WORDS = "no one two three four five six seven eight nine ten eleven twelve".split(" "), big = (n) => Math.round(n).toLocaleString("en-US");
export const CALLED = CALL; /* a small number is a word, a large one is digits */ export const say = (n) => (n >= 0 && n <= 12 && Number.isInteger(n) ? WORDS[n] : big(n)), Cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t), many = (n, w) => `${say(n)} ${w}${n === 1 ? "" : "s"}`, and = (L) => (L.length > 1 ? `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}` : L[0] || "");
/* all of them, as he would say it */ export const all = (n, w = "builder") => (n === 1 ? `your ${w}` : n === 2 ? `both ${w}s` : `all ${say(n)} ${w}s`);
const label = (type) => (type === "beacon" ? "Beacon" : (TYPES[type] ? TYPES[type].label : type || "").toLowerCase()), LOTS = { farm: "the fields", quarry: "the quarry", road: "the road", street: "the street" };
/* what a job is called in a sentence */ export function called(R, id, w = R.works[id]) { const b = R.about(id, w); return b ? LOTS[b.type] || `the ${label(b.type)}` : "the site"; }
/* seconds, in words he can wait by. Under twenty there is no point in counting */ export const soon = (s) => (s < 20 ? "in a moment" : s < 90 ? `in about ${Math.max(20, Math.round(s / 10) * 10)} seconds` : `in about ${say(Math.round(s / 60))} minutes`);
const lasts = (s) => (s < 90 ? `about ${Math.max(5, Math.round(s / 5) * 5)} seconds` : `about ${say(Math.round(s / 60))} minutes`);

/* ---------- the builders ---------- */
/* how many there are, how many are free, and where the others are: [{ id, n, st: "walk" | "wait" | "work" }] */
export function crew(R) { const L = []; let on = 0; for (const id in R.works) { const w = R.works[id]; if (!(w.hands > 0)) continue; on += w.hands; L.push({ id, w, n: w.hands, st: w.eta > 0 ? "walk" : w.wait ? "wait" : "work" }); } return { n: R.crew, on, free: Math.max(0, R.crew - on), L, jobs: Object.keys(R.works).length }; }
/* where they are, in one sentence, and why nobody is working when nobody is */
export function crewSay(R) {
  if (R.free) return "As many builders as it takes."; const c = crew(R), A = Cap(all(c.n)), are = c.n === 1 ? "is" : "are"; if (!c.jobs) return `${A} ${are} free.`;
  if (!c.on) return Object.values(R.works).every((w) => w.held) ? `${A} ${are} free, because everything is set aside.` : `${A} ${are} free. ${c.n === 1 ? "He starts" : "They start"} as soon as the first load is there.`;
  /* the same place is named once */ const at = new Map(); for (const q of c.L) { const k = called(R, q.id, q.w), o = at.get(k) || { n: 0, walk: 0, wait: 0, w: q.w }; o.n += q.n; if (q.st === "walk") o.walk += q.n; if (q.st === "wait") o.wait += q.n; at.set(k, o); } const P = [...at].sort((a, b) => b[1].n - a[1].n), [k, o] = P[0];
  const rest = c.free ? `, and ${say(c.free)} ${c.free === 1 ? "is" : "are"} free` : ""; if (P.length === 1) return `${c.free ? Cap(many(o.n, "builder")) : A} ${o.n === 1 ? "is" : "are"} ${o.walk === o.n ? "on the way to" : "at"} ${k}${o.wait === o.n ? `, waiting for ${CALL[lacks(o.w)] || "the next load"}` : ""}${rest}.`;
  const more = P.length > 3 ? P.slice(2).reduce((a, q) => a + q[1].n, 0) : 0, L = (more ? P.slice(0, 2) : P).map(([k, o], i) => `${i ? say(o.n) : Cap(many(o.n, "builder")) + (o.n === 1 ? " is" : " are")} at ${k}`); if (more) L.push(`${say(more)} elsewhere`); return `${rest ? L.join(", ") : and(L)}${rest}.`;
}
/* how many are at work out of how many there are, for the top of the page */ export const crewCount = (R) => { const c = crew(R); return R.free || !c.on ? "" : c.on === c.n ? `${Cap(all(c.n))} ${c.n === 1 ? "is" : "are"} at work.` : `${Cap(say(c.on))} of ${say(c.n)} builders ${c.on === 1 ? "is" : "are"} at work.`; };
/* what he hears when he gives the word. n: how many jobs he has just given; down: something is coming down, which needs nothing fetched */
export function given(R, n = 1, down = false) {
  if (R.free) return ""; const c = crew(R), L = Object.values(R.works).filter((w) => !w.held), fetch = !!R.haul && !down, ahead = L.filter((w) => !w.hands).length - n, it = n > 1 ? "These are" : "This is";
  if (c.free > 0 && ahead <= 0) return fetch ? `Marked out. ${carriers(R).n > 1 ? "Your carriers bring" : "Your carrier brings"} the first load, and then the builders start.` : `${c.free === 1 ? "One builder is" : `${Cap(many(c.free, "builder"))} are`} on the way${down ? " to take it down" : ""}.`;
  return `${crewSay(R)} ${it} next in line.${R.has && R.has.workshop ? "" : " A workshop brings more builders."}`;
}

/* ---------- the carriers ---------- */
/* those who fetch and bring, and how many of them have something to do */
export function carriers(R) { const H = R.haul; if (!H) return { n: 0, carts: 0, busy: 0 }; const L = H.hands.filter((h) => !h.of); return { n: H.porters(), carts: H.carts(), busy: L.filter((h) => !h.cart && h.st !== "idle").length }; }
const who = (L) => { const c = L.filter((h) => h.cart).length, n = L.length - c; return and([...(n ? [n === 1 ? "one carrier" : `${say(n)} carriers`] : []), ...(c ? [c === 1 ? "a cart" : `${say(c)} carts`] : [])]); };

/* ---------- a building works ---------- */
/* the first good that is missing: they use them in this order, so it is what they stop for */ export const lacks = (w) => sequence(w).find((g) => (w.need && w.need[g] || 0) - (w.got && w.got[g] || 0) > .5) || "";
const FALL = { up: "Going up", grow: "Being changed", down: "Coming down", move: "Being taken down, to go up again where you want it", lay: "Being laid", pull: "Being taken up" };
/* What a site really waits for, in a few words. "Waits for stone" with a thousand stone in the store was not true (Joseph, 31 Dec 2026): it waited for somebody to bring it. So: how much of it is on its way, is being fetched, or that nobody has a hand free; and only when there is none, that it waits for the stuff itself. short: without the numbers, for the sign over the site */
export function waitsFor(R, id, w, g, short = false) {
  const H = R.haul; if (!g) return "Waits for a load"; const thing = CALL[g], amt = (h) => (h.drops && h.drops.length ? h.drops.reduce((a, d) => a + (d.id === id ? d.load?.[g] || 0 : 0), 0) : h.w === id && h.load ? h.load[g] || 0 : 0), L = H && H.hands ? H.hands.filter((h) => amt(h) > 0) : [], n = short ? "" : `, ${big(Math.floor(w.got && w.got[g] || 0))} of ${big(w.need && w.need[g] || 0)} there`;
  if (L.some((h) => h.st === "carry" || h.st === "drop")) return `${Cap(thing)} on the way${n}`; if (L.some((h) => h.st === "go" || h.st === "load")) return `${Cap(thing)} being fetched${n}`; const shortBy = Math.max(0, (w.need && w.need[g] || 0) - (w.got && w.got[g] || 0)), inStore = ((H && typeof H.left === "function" ? (H.left(id, w)?.[g] || 0) : 0) + (R.res && R.res[g] || 0)) >= shortBy - .5; /* fort238: 1 stone in store is not "waits for a carrier" for a 60-stone house */ return H && inStore ? `Waits for a carrier${n}` : `Waits for ${thing}${n}`;
}
/* everything there is to say about one: k says which kind of waiting it is (held, line, load, walk, short, work), badge is the word over the site, line the sentence on the card and the page, more what else he may want to know,
   men who is at it, and left the seconds of work, only when they can be known: when nothing is missing and somebody is at it. brief: only the badge is wanted, and there may be hundreds */
export function stateOf(R, id, w = R.works[id], brief = false) {
  const H = R.haul, need = w.need || {}, missing = H ? lacks(w) : "", pct = Math.floor(Math.max(0, Math.min(1, w.t / Math.max(1, w.T))) * 100), started = !H || !w.need || H.started(id, w), name = Cap(called(R, id, w)), o = { id, k: "work", pct, name, badge: `${pct}%`, line: "", more: "", men: w.hands || 0, left: 0, good: missing, doing: FALL[w.k] || "Going up" };
  const team = w.hands > 0 ? `${Cap(many(w.hands, "builder"))} ${w.hands === 1 ? "is" : "are"} at it.` : "";
  /* the Beacon has words of its own */ if (w.won && R.wonder && R.wonder.w === w) return { ...o, ...R.wonder.words(w) };
  if (brief) return { ...o, ...(w.held ? { k: "held", badge: "Set aside" } : !w.hands && started ? { k: "line", badge: "Next in line" } : w.hands && w.eta > 0 ? { k: "walk", badge: "Builders coming" } : !w.hands || w.wait ? { k: w.hands ? "short" : "load", badge: waitsFor(R, id, w, missing, true) } : {}) };
  const estHands = Math.max(1, Math.min(R.crew || 1, w.hands || (R.hands ? R.hands(w.T) : 1))), est = Math.ceil(Math.max(1, (w.T || 0) - (w.t || 0)) / Math.pow(estHands / Math.max(1, R.hands ? R.hands(w.T) : 1), .8)), estNote = w.T > 0 ? `Est. ${lasts(est)} of work.` : "";
  if (w.held) return { ...o, k: "held", badge: "Set aside", line: "Set aside. Nobody works on it until you say so.", more: estNote, est };
  if (!w.hands && started) return { ...o, k: "line", badge: "Next in line", line: `Waiting its turn. ${crewSay(R)}`, more: estNote, est };
  if (w.hands && w.eta > 0) return { ...o, k: "walk", badge: "Builders coming", line: `${Cap(many(w.hands, "builder"))} ${w.hands === 1 ? "is" : "are"} on the way.`, more: [missing ? bring(R, id, w, missing) : "", estNote].filter(Boolean).join(" "), est };
  if (!w.hands || w.wait) { const n = Math.ceil((need[missing] || 0) - (w.got && w.got[missing] || 0)); return { ...o, k: w.hands ? "short" : "load", badge: waitsFor(R, id, w, missing, true), line: missing ? `Waiting for ${big(n)} ${CALL[missing]}. ${bring(R, id, w, missing)}` : "Waiting for the next load.", more: [w.hands ? `${Cap(many(w.hands, "builder"))} ${w.hands === 1 ? "stands" : "stand"} ready.` : "", estNote].filter(Boolean).join(" "), est }; }
  const whole = !H || !w.need || H.reach(w) >= 1; if (whole) o.left = Math.ceil((w.T - w.t) / Math.pow(Math.max(1, w.hands) / R.hands(w.T), .8)); return { ...o, line: `${o.doing}, ${pct}%. ${team}`, more: whole ? `${Cap(lasts(o.left))} of work left.` : `${Cap(CALL[missing])} still to come. ${bring(R, id, w, missing)}` };
}
/* what keeps the carriers busy: worked out once for a moment, however many sites ask */
function taken(R) { const H = R.haul; if (H.asked && H.asked.t === R.t) return H.asked; const on = new Set(); for (const h of H.hands) { if (h.w) on.add(h.w); if (h.drops) for (const d of h.drops) on.add(d.id); } return (H.asked = { t: R.t, c: carriers(R), first: H.order().find(([i, q]) => !q.held && on.has(i)) }); }
// The path ends at the current stop. Neither a walk to collect a load nor
// time spent unloading somewhere else is an ETA for this building.
function arrival(R,h,id){
  if((h.drops?.[0]?.id??h.w)!==id)return null;
  if(h.st==="drop")return Math.ceil(Math.max(0,h.t||0));
  if(h.st!=="carry" || !Number.isFinite(h.path?.L))return null;
  return Math.ceil(Math.max(0,h.path.L-(h.s||0))/haulSpeed(R,h));
}
/* who is on the way with it, and when they get there if that can be known; or why nobody is */
export function bring(R, id, w, g) {
  const H = R.haul; if (!H || !g) return ""; const amt = (h) => (h.drops && h.drops.length ? h.drops.reduce((a, d) => a + (d.id === id ? d.load[g] || 0 : 0), 0) : h.w === id && h.load ? h.load[g] || 0 : 0), L = H.hands.filter((h) => amt(h) > 0), on = L.filter((h) => h.st === "carry" || h.st === "drop"), off = L.filter((h) => h.st === "go" || h.st === "load"), n = (Q) => Math.round(Q.reduce((a, h) => a + amt(h), 0));
  if (on.length) {
    const times=on.map(h=>arrival(R,h,id)).filter(Number.isFinite);
    const when=times.length?(", first arrival "+soon(Math.min(...times))):
      on.every(h=>h.drops?.length&&h.drops[0].id!==id)?", after earlier stops":"";
    return `${Cap(who(on))} ${on.length===1?"is":"are"} bringing ${big(n(on))}${when}.`;
  }
  if (off.length) return `${Cap(who(off))} ${off.length === 1 ? "is" : "are"} fetching ${big(n(off))} from the stores.`;
  if (sum(H.lies(w)) + sum(H.coming(id)) > 520) return "There is no more room beside the site until they have used some."; const reserved = typeof H.left === "function" ? (H.left(id, w)?.[g] || 0) : 0; const shortfall = Math.max(0, (w.need && w.need[g] || 0) - (w.got && w.got[g] || 0)); if (reserved + (R.res && R.res[g] || 0) + (H.lies(w)?.[g] || 0) < shortfall - .5) return `Not enough ${CALL[g]} yet — waiting for production.`; const { c, first } = taken(R); if (c.busy >= c.n) { return `${Cap(all(c.n, "carrier"))} ${c.n === 1 ? "is" : "are"} busy${first && !first[1].load ? ` with ${called(R, first[0], first[1])}` : first ? " loading a cart" : ""}.`; } return "Somebody is about to fetch it.";
}
/* all of them together, for the line under the stores: one is named, more are counted, and when some of them wait it says so */
export function worksLine(R) {
  const L = Object.entries(R.works); if (!L.length) return ""; if (L.length === 1) { const s = stateOf(R, ...L[0], true); return s.k === "load" || s.k === "short" ? `${s.name}: ${(s.good ? waitsFor(R, L[0][0], L[0][1], s.good) : s.badge).replace(/^./, (c) => c.toLowerCase())}` : `${s.name}, ${s.badge[0].toLowerCase()}${s.badge.slice(1)}`; }
  const S = L.map((e) => stateOf(R, ...e, true)), work = S.filter((s) => s.k === "work" || s.k === "walk").length, rest = L.length - work; return `${L.length} being built${!rest ? "" : work ? `, ${rest} waiting` : ", all waiting"}`;
}

/* ---------- beds ---------- */
export const CAMP = 6; /* what the settlers' camp holds when nobody says. The town itself says (realm.js: campBeds): nine at first, and one less for every bed at home */
/* how many people there are and how many beds, and where those sleep who have no home */
export function beds(R) {
  const V = R.people, n = V && V.L.length ? V.L.length : (R.folk || 0) + (R.army || 0), all = R.beds || 0, tents = R.campBeds ?? CAMP, homes = Math.max(0, all - tents), out = V && V.L.length ? V.L.filter((p) => !p.h).length : Math.max(0, n - homes); return { n, all, homes, tents, out, camp: Math.min(tents, out), open: Math.max(0, out - tents) };
}
export const bedsLine = (R) => { const b = beds(R); return b.n > b.all ? `${big(b.all)} beds for ${big(b.n)} people` : b.out > 0 ? `${big(b.homes)} home ${b.homes === 1 ? "bed" : "beds"} for ${big(b.n)} people (${b.open ? `${big(b.out)} without a home` : `${big(b.camp)} in camp`})` : `Beds ${big(b.n)} of ${big(b.all)}`; };
/* one sentence when somebody has no home, and what would help. per: how many a small house takes in */
export function bedsSay(R, per = 3) {
  const b = beds(R); if (!b.n) return ""; if (!b.out) return b.all > b.n ? `Everyone has a bed at home, and there is room for ${say(Math.max(1, b.all - b.n))} more.` : "Everyone has a bed at home."; const more = Math.max(1, Math.ceil(b.out / per)), help = `${more === 1 ? "One more house gives" : `${Cap(say(more))} more houses give`} them a roof.`;
  return `${b.open ? `${Cap(say(b.camp))} sleep in the settlers' camp, and ${say(b.open)} ${b.open === 1 ? "has" : "have"} to lie down by the fire.` : `${b.out === 1 ? "One sleeps" : `${Cap(say(b.out))} sleep`} in the settlers' camp.`} ${help}`;
}


// Site cards and the construction camera name the same operation.
const craft = {
  ground:"Preparing the ground", footing:"Laying footings", sill:"Bedding the sill",
  frame:"Building the walls", floor:"Laying the floor", rafters:"Raising the roof frame",
  stakes:"Setting stakes", wattle:"Weaving wattle", panels:"Plastering",
  roof:"Covering the roof", ridge:"Capping the ridge", chimney:"Building the chimney",
  joinery:"Fitting doors and windows", dressing:"Finishing the yard"
};

export function craftAt(w,job){
  if(!w?.hands || w.held || w.eta>0 || !job)return "";
  const p=w.t/w.T;
  const phase=job.phases.find(f=>f.start<=p && p<f.end);
  if(!phase)return "";
  if(phase.removing)return "Dismantling · "+phase.name;
  const model=job.box.plain?.key||"";
  if(job.lifts?.some(l=>l.a<=p && p<l.b)){
    if(w.wait)return "Holding the beam in place";
    if(model.startsWith("big_lumberyard:"))return "Hoisting the shed beam";
    if(model.startsWith("big_sawmillyard:"))return /:[34]$/.test(model)?"Hoisting the pit rail":"Hoisting the drying rack beam";
    if(model.startsWith("big_warehouseyard:"))return "Hoisting the loading bay beam";
    return "Hoisting the wall plate";
  }
  return phase.name==="frame" && job.lifts?.length && model ? "Raising the timber frame" : craft[phase.name];
}

// The current stop owns a cart in motion. Its other drops cannot be
// counted as receipts, or used to steer a different site's camera.
export function incomingLoad(H,id){
  return H?.hands.find(h=>h.w===id && h.st==="drop") ||
    H?.hands.find(h=>h.w===id && h.st==="carry") ||
    H?.hands.find(h=>h.w===id && h.st==="load") ||
    H?.hands.find(h=>h.w===id && h.st==="go");
}

export function buildReadout(R,id,job,carrier){
  const w=R.works[id];
  if(!w)return ["Construction complete","100%"];
  const s=stateOf(R,id,w,true);
  const trip=carrier && (carrier.cart?"Cart":"Porter")+
    ({go:" going to the stores",load:" loading",carry:" on the way",drop:" unloading"})[carrier.st];
  const action=trip&&!w.held ? trip : s.k==="work" ? craftAt(w,job) || (s.pct>=96?"Clearing the site":"Setting out the site") : s.badge;
  const missing=lacks(w);
  const amount=missing ? big(w.got?.[missing]||0)+" of "+big(w.need[missing])+" "+CALL[missing]+" delivered"
    : w.need?"Materials delivered":"";
  return [action,[s.pct+"%",amount].filter(Boolean).join(" · ")];
}

/* Structured construction delay & logistics transparency report (NEON-FIX-03).
   Exposes missing materials, assigned vs required workers, pending deliveries, cargo in transit,
   staged quantities, and remaining requirements without altering Astra's animations or observation cameras. */
export function constructionReport(R, id, w = R.works && R.works[id]) {
  if (!w) {
    return {
      id,
      name: Cap(called(R, id, w)),
      status: "done",
      pct: 100,
      reason: "Construction complete.",
      workers: { assigned: 0, required: 0, totalCrew: R.crew || 0, freeCrew: crew(R).free, walking: false, etaSeconds: 0 },
      materials: [],
      deliveries: [],
      missingMaterials: [],
      summaryLine: "Construction complete."
    };
  }
  const H = R.haul;
  const c = crew(R);
  const name = Cap(called(R, id, w));
  const pct = Math.floor(Math.max(0, Math.min(1, w.t / Math.max(1, w.T))) * 100);
  const need = w.need || {};
  const got = w.got || {};
  const p = w.T > 0 ? Math.max(0, Math.min(1, w.t / w.T)) : 0;
  const consumed = w.need ? usedGoods(need, p, w) : {};
  const coming = H && w.need ? H.coming(id) : {};
  const leftInStore = H && w.need ? H.left(id, w) : {};

  // Active deliveries assigned to this site
  const deliveries = [];
  if (H && H.hands) {
    const stateMap = { go: "going_to_store", load: "loading", carry: "in_transit", drop: "unloading" };
    for (const h of H.hands) {
      if(!Object.hasOwn(stateMap,h.st))continue;
      const stops=h.drops?.length?h.drops:[{id:h.w,load:h.load}];
      const at=stops.findIndex(d=>d.id===id);
      if(at<0)continue;
      const load={};
      for(const d of stops)if(d.id===id && d.load){
        for(const [g,n] of Object.entries(d.load))if(n>0)load[g]=(load[g]||0)+n;
      }
      if(!sum(load))continue;
      const collected=h.st==="carry"||h.st==="drop";
      deliveries.push({
        id:h.id, carrierType:h.cart?"cart":"porter",
        state:collected && at>0?"in_transit":stateMap[h.st],
        load, collected, stopsAhead:at, etaSeconds:arrival(R,h,id)
      });
    }
  }

  // Per-material accounting
  const materials = [];
  const missingMaterials = [];
  for (const g of sequence(w)) {
    const req = need[g] || 0;
    if (!(req > 0.01)) continue;
    const deliv = got[g] || 0;
    const used = Math.min(deliv, consumed[g] || 0);
    const staged = Math.max(0, deliv - used);
    const inTransit = deliveries.reduce((n,d)=>n+(d.collected?(d.load[g]||0):0),0);
    const booked = Math.max(0,(coming[g]||0)-inTransit);
    const pendingPickup = leftInStore[g] || 0;
    const remaining = Math.max(0, req - deliv);
    const item = {
      good: g,
      label: CALL[g] || g,
      required: Math.round(req * 100) / 100,
      delivered: Math.round(deliv * 100) / 100,
      used: Math.round(used * 100) / 100,
      staged: Math.round(staged * 100) / 100,
      inTransit: Math.round(inTransit * 100) / 100,
      booked: Math.round(booked * 100) / 100,
      pendingPickup: Math.round(pendingPickup * 100) / 100,
      remaining: Math.round(remaining * 100) / 100
    };
    materials.push(item);
    if (remaining > 0.5) missingMaterials.push(item);
  }

  const assigned = w.hands || 0;
  const requiredWorkers = Math.max(1,Math.min(8,w.men || R.hands?.(w.T) || 1));
  const walking = assigned > 0 && (w.eta || 0) > 0;
  const started = !H || !w.need || H.started(id, w);
  const firstMissing = missingMaterials[0] || null;
  let status = "work";
  let reason = `${FALL[w.k] || "Going up"} (${pct}%), ${assigned} of ${requiredWorkers} builders assigned.`;

  if (w.held) {
    status = "held";
    reason = "Paused by player (set aside).";
  } else if (!assigned && started) {
    status = "line";
    reason = `Waiting for builders (${crewSay(R)})`;
  } else if (walking) {
    status = "walk";
    reason = `${Cap(many(assigned, "builder"))} walking to site (${soon(w.eta)}).`;
  } else if (!assigned || w.wait) {
    status = assigned ? "short" : "load";
    if (firstMissing) {
      const detail = bring(R, id, w, firstMissing.good);
      reason = `Waiting for ${big(Math.ceil(firstMissing.remaining))} ${firstMissing.label}. ${detail}`.trim();
    } else {
      reason = "Waiting for next material delivery.";
    }
  } else if (firstMissing) {
    reason = `${FALL[w.k] || "Going up"} (${pct}%), ${big(Math.ceil(firstMissing.remaining))} ${firstMissing.label} still to arrive.`;
  }

  const parts = [reason];
  if (deliveries.length) {
    parts.push(`${deliveries.length} ${deliveries.length === 1 ? "delivery" : "deliveries"} active`);
  }
  return {
    id,
    name,
    status,
    pct,
    reason,
    workers: {
      assigned,
      required: requiredWorkers,
      totalCrew: c.n,
      freeCrew: c.free,
      walking,
      etaSeconds: Math.ceil(w.eta || 0)
    },
    materials,
    deliveries,
    missingMaterials,
    summaryLine: parts.join(" · ")
  };
}


// Short text for one site. Never include another site's share of a cart.
export function deliveryLine(d){
  const label=d.carrierType==="cart"?"Cart":"Porter";
  const cargo=Object.entries(d.load).map(([g,n])=>big(n)+" "+(CALL[g]||g)).join(", ");
  const stop=d.stopsAhead>0?d.stopsAhead+" stop"+(d.stopsAhead===1?"":"s")+" first":"";
  const phase=d.state==="going_to_store"?"Fetching":d.state==="loading"?"Loading":
    d.state==="unloading"?"Unloading":stop||"On the way";
  const eta=d.etaSeconds==null?"":d.state==="unloading"?
    " · "+d.etaSeconds+"s left":" · ~"+d.etaSeconds+"s to site";
  return {carrier:label+" "+d.id,phase:phase+eta,cargo};
}
