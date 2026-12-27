/* The parts of his two pages that say why (homework FD-23): under each store where it came from and where it went, how many beds there are for how many people, and the page of everything that is being built. The words come from
   account.js and foreman.js; this only lays them out, and keeps the building works true while the page is open. */
import { fullSay, holds } from "./account.js"; import { gardenTiles, HOME_GOODS, HOME_ICONS, HOME_LABELS } from "./homestores.js"; import { crew, crewCount, crewSay, carriers, stateOf, beds, bedsLine, bedsSay, many, say, Cap } from "./foreman.js";
const big = (n) => Math.abs(Math.round(n)).toLocaleString("en-US");
/* one store: what a minute brings, beside its name */ export const storeRate = (R, r) => { const v = (R.rate && R.rate[r]) || 0; return Math.abs(v) < .05 ? "Nothing coming in" : `About ${v > 0 ? "+" : "−"}${Math.abs(v) < 10 ? Math.abs(v).toFixed(1) : big(v)} a minute`; };
const DISH_NAME = { fruit: "apples", bread: "bread" };
/* full single-resource breakdown for hover tooltip and phone tap popover: cap, kinds, rate/min, last-5m */
export function storeBreakdown(R, r) {
  const res = R.res || {}, cap = R.cap || {}, n = Math.floor(res[r] || 0), c = Math.floor(cap[r] || 0);
  const title = r[0].toUpperCase() + r.slice(1);
  const state = c > 0 && n >= c ? " (full)" : c > 0 && n >= c * 0.8 ? " (near cap)" : "";
  const summary = `${n.toLocaleString("en-US")} of ${c.toLocaleString("en-US")} ${r}${state}`;
  let kinds = "";
  if (r === "wood") {
    const fw = Math.floor(res.firewood || 0), fwCap = Math.floor(cap.firewood || 0);
    kinds = `${Math.floor(res.logs || 0).toLocaleString("en-US")} timber, ${Math.floor(res.beams || 0).toLocaleString("en-US")} beams, ${Math.floor(res.planks || 0).toLocaleString("en-US")} planks, ${fw.toLocaleString("en-US")} firewood${fwCap ? ` (of ${fwCap.toLocaleString("en-US")})` : ""}`;
  } else if (r === "food") {
    if (R.pantry) R.pantry();
    const L = Object.entries(R.larder || {}).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${Math.floor(v).toLocaleString("en-US")} ${DISH_NAME[k] || k}`);
    kinds = L.length ? L.join(", ") : "No food in the larder";
  }
  const rate = storeRate(R, r);
  const L = R.books ? R.books.told(r) : [], m = R.books ? R.books.minutes() : 0;
  const recent = L.length ? `Last ${m > 1 ? `${m}m` : "1m"}: ${L.map(([t, v]) => `${v > 0 ? "+" : "−"}${big(v)} ${t}`).join(", ")}` : "Last 5m: no change yet";
  let inHomes = "";
  if (R.homes && (r === "food" || r === "wood")) {
    const t = R.homes.totals();
    if (t.count > 0) {
      const k = r === "food" ? "food" : "firewood", lbl = r === "food" ? "food" : "firewood";
      inHomes = `In ${t.count} ${t.count === 1 ? "home" : "homes"}: ${Math.floor(t.have[k] || 0).toLocaleString("en-US")}/${Math.floor(t.cap[k] || 0).toLocaleString("en-US")} ${lbl}`;
    }
  }
  const lines = [summary, ...(kinds ? [kinds] : []), ...(inHomes ? [inHomes] : []), rate, recent];
  return { title, summary, kinds, rate, recent, lines, text: lines.join("\n") };
}
/* and under it, across the page: whether it is full and what then, and the two or three reasons it has risen or fallen lately */
export function storeWhy(el, R, r) {
  const over = R.res[r] - R.cap[r], L = R.books ? R.books.told(r) : [], m = R.books ? R.books.minutes() : 0, full = over > 1 ? `${big(over)} more than your stores hold, so no more is kept. ${holds(R, r)}` : fullSay(R, r); if (!full && !L.length) return [];
  return [el("div", { class: "why" }, full ? el("p", { class: "full" }, full) : null, L.length ? el("i", {}, m > 1 ? `In the last ${say(m)} minutes` : "In the last minute") : null, ...L.map(([t, n]) => el("span", { class: n > 0 ? "up" : "down" }, el("b", {}, `${n > 0 ? "+" : "−"}${big(n)}`), " " + t)))];
}
/* the people and their beds, with a bar that is red beyond the last bed */
export function bedsRow(el, R) { const b = beds(R), full = b.n > b.all, i = el("i", { role: "img", "aria-label": bedsLine(R) }); i.style.setProperty("--w", Math.round(100 * Math.min(1, b.n / Math.max(1, full ? b.n : b.all))) + "%"); i.style.setProperty("--f", Math.round(100 * Math.min(1, b.all / Math.max(1, full ? b.n : b.all))) + "%"); return el("div", { class: "beds" + (b.out ? " out" : "") }, el("b", {}, bedsLine(R)), i, el("p", {}, bedsSay(R))); }
export const crewLine = (R) => (R.free ? crewSay(R) : `${crewSay(R)}${R.has && R.has.workshop ? "" : " A workshop brings two more."}`);

/* ---------- everything that is being built ---------- */
const head = (R) => { const c = carriers(R); return R.free ? crewSay(R) : `${crewCount(R)} ${crew(R).jobs ? crewSay(R) : ""}`.trim() + (c.n ? ` ${Cap(many(c.n, "carrier"))} and ${c.carts === 1 ? "one cart" : `${say(c.carts)} carts`} fetch what is needed.` : ""); };
/* o: { el, R, order: () => [[id, w]], go: (b) => he wants to see it, first: (id, w) => do this one first, name: (id, w) => what it is called in a list } */
export const goalText = (R) => { const g = !R.free && R.goal && R.goal(); const label = g && (g.say || g.t); if (!label) return ""; const prog = g.n ? ` · ${g.now || 0} of ${g.n}` : ""; return `Current goal: ${label}${prog}${g.why ? ` — ${g.why}` : ""}`; };
export function worksPage({ el, R, order, go, first, hold, name }) {
  const L = order(), g = goalText(R), goalNode = g ? [el("p", { class: "goalsay" }, g)] : [];
  if (!L.length) return [...goalNode, el("p", {}, "Nothing is being built."), el("p", {}, crewLine(R))];
  return [...goalNode, el("p", { class: "crewsay" }, head(R)), el("p", { class: "fine" }, "A workshop brings builders, and a warehouse brings carts."), ...L.map(([id, w], i) => {
    const s = stateOf(R, id, w), bar = el("i"), label = name(id, w);
    bar.style.setProperty("--w", s.pct + "%");
    const rankCls = "q-rank" + (w.held ? " held" : w.pri ? " pri" : "");
    const acts = [
      el("button", { type: "button", class: "first", disabled: i === 0 && !w.held, "aria-label": `Do ${label} first`, onclick: () => first(id, w) }, i === 0 && !w.held ? "First" : "Do first"),
      ...(hold ? [el("button", { type: "button", class: "hold", "aria-pressed": String(!!w.held), "aria-label": `${w.held ? "Resume" : "Pause"} ${label}`, onclick: () => hold(id, w) }, w.held ? "Resume" : "Pause")] : []),
    ];
    return el("div", { class: "row work" + (w.held ? " is-held" : w.pri ? " is-pri" : ""), "data-id": id, "data-rank": String(i + 1) },
      el("button", { type: "button", class: "go", onclick: () => go(R.about(id, w)) },
        el("b", {}, el("span", { class: rankCls }, `#${i + 1}`), label, el("em", {}, s.badge)),
        bar, el("small", {}, s.line), el("small", { class: "but" }, s.more)),
      el("div", { class: "q-acts" }, ...acts));
  })];
}
/* while the page is open. Returns false when it has to be laid out afresh, because something was finished or begun */
export function worksLive(root, R, order) {
  const rows = [...root.querySelectorAll(".row.work[data-id]")], L = order(); if (rows.length !== L.length || rows.some((q, i) => q.dataset.id !== L[i][0])) return false; const put = (e, t) => { if (e && e.textContent !== t) e.textContent = t; }; put(root.querySelector(".goalsay"), goalText(R)); put(root.querySelector(".crewsay"), head(R));
  rows.forEach((q, i) => {
    const [id, w] = L[i], s = stateOf(R, id, w), t = q.querySelectorAll("small");
    put(q.querySelector(".q-rank"), `#${i + 1}`);
    put(q.querySelector("em"), s.badge);
    put(t[0], s.line); put(t[1], s.more);
    const bar = q.querySelector("i"); if (bar) bar.style.setProperty("--w", s.pct + "%");
    const hb = q.querySelector(".hold"); if (hb) { put(hb, w.held ? "Resume" : "Pause"); hb.setAttribute("aria-pressed", String(!!w.held)); }
  });
  return true;
}

/* fort119: Home storage summary for ledger sheet and per-home card */
export function homesRow(el, R) {
  if (!R || !R.homes) return [];
  const t = R.homes.totals();
  if (!t.count) return [];
  const fmt = (g) => `${Math.floor(t.have[g] || 0).toLocaleString("en-US")}/${Math.floor(t.cap[g] || 0).toLocaleString("en-US")}`;
  const ic = (g) => HOME_ICONS[g]
    ? el("svg", { class: "hs-ic", viewBox: "0 0 24 24", width: "14", height: "14", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "aria-hidden": "true" }, el("path", { d: HOME_ICONS[g] }))
    : null;
  return [
    el("h3", {}, "Home storage"),
    el("p", { class: "homesay" }, `Across ${t.count} ${t.count === 1 ? "home" : "homes"}: Food ${fmt("food")}, Firewood ${fmt("firewood")}, Spare clothes ${fmt("clothes")}, Water ${fmt("water")}, Tools ${fmt("tools")}, Blankets ${fmt("blankets")}.`),
    el("div", { class: "homes-grid", role: "list", "aria-label": "Home storage totals" },
      ...HOME_GOODS.map((g) => el("span", { class: "homes-pill", role: "listitem", "data-good": g, "aria-label": `${HOME_LABELS[g]} ${fmt(g)}` },
        ic(g), el("span", {}, HOME_LABELS[g]), el("b", {}, fmt(g))))),
  ];
}
export function homeCardBlock(el, homes, b) {
  if (!homes || !b) return [];
  const rows = homes.cardRows(b);
  if (!rows.length) return [];
  const ic = (g) => HOME_ICONS[g]
    ? el("svg", { class: "hs-ic", viewBox: "0 0 24 24", width: "14", height: "14", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "aria-hidden": "true" }, el("path", { d: HOME_ICONS[g] }))
    : null;
  const beds=gardenTiles(b);
  return [
    ...(beds?[el("p",{class:"garden-yield"},beds+" garden "+(beds===1?"tile":"tiles")+" · "+beds+" food per day when the pantry has room")]:[]),
    el("div", { class: "facts homestores", "data-home-stores": b.id },
      ...rows.map((r) => el("div", { "data-good": r.g },
        el("span", {}, ic(r.g), r.label),
        el("b", {}, `${r.have}/${r.cap}${r.incoming ? ` (+${r.incoming} coming)` : ""}`))))
  ];
}
