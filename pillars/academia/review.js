/* Academia · when a thing you learned comes back (21 Dec 2026). Pure: no DOM, no storage. window.ACADEMIA_REVIEW in the page; require() in
   Node. The schedule is SM-2 (P. A. Wozniak, "Optimization of learning", 1990, the algorithm behind SuperMemo 2): a card answered right
   comes back after 1 day, then 6, then each time after its last gap times an ease that starts at 2.5 and moves with how well it went
   (never under 1.3). A wrong answer sends it back to tomorrow. A day missed costs nothing: a card is simply due until it is seen.
   A card's state is { n: right answers in a row, i: gap in days, e: ease, due: "YYYY-MM-DD", at: last day seen, l: times forgotten }.
   A card is { id, t: "choose" | "type" | "order" | "match" | "tap", q, a, … }; right(card, answer) says whether an answer is right. */
(function (root, factory) { const api = factory(); if (typeof module === "object" && module.exports) module.exports = api; else root.ACADEMIA_REVIEW = api; })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const START = 2.5, FLOOR = 1.3;
  const addDays = (day, n) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  /* q: 5 right at once, 4 right after a think, under 3 wrong */
  function next(s, q, day) {
    const o = s || { n: 0, i: 0, e: START, l: 0 }, e = Math.max(FLOOR, Math.round((o.e + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))) * 1000) / 1000);
    if (q < 3) return { n: 0, i: 1, e, due: addDays(day, 1), at: day, l: (o.l || 0) + (o.n ? 1 : 0) };
    const n = o.n + 1, i = n === 1 ? 1 : n === 2 ? 6 : Math.max(o.i + 1, Math.round(o.i * o.e)); return { n, i: Math.min(i, 730), e, due: addDays(day, Math.min(i, 730)), at: day, l: o.l || 0 };
  }
  const due = (states, day) => Object.keys(states).filter((id) => states[id] && states[id].due <= day).sort((a, b) => states[a].due.localeCompare(states[b].due) || states[a].i - states[b].i || a.localeCompare(b));
  /* today's sitting: what is due, longest waiting first, then new cards in the lesson's own order until there are enough */
  function plan({ states, fresh, day, size = 10, most = 14 }) { const d = due(states, day).slice(0, most), room = d.length >= size - 1 ? 0 : Math.max(3, size - d.length); return { due: d, fresh: (fresh || []).filter((id) => !states[id]).slice(0, room) }; }

  const plain = (s) => String(s == null ? "" : s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "").replace(/[^\p{L}\p{N}.%/-]+/gu, " ").trim().replace(/^(the|a|an|el|la|los|las) /, "");
  function right(card, ans) {
    if (card.t === "choose") return ans === card.a;
    if (card.t === "type") return !!plain(ans) && card.a.some((x) => plain(x) === plain(ans));
    if (card.t === "tap") return card.a.includes(ans);
    if (card.t === "order") return Array.isArray(ans) && ans.length === card.a.length && ans.every((x, i) => x === card.a[i]);
    if (card.t === "match") return Array.isArray(ans) && ans.length === card.a.length && card.a.every(([l, r]) => ans.some((p) => p[0] === l && p[1] === r));
    return false;
  }
  /* a card as the lesson files write it, short: [kind, key, question, …] */
  function card(lesson, c) {
    const [t, k, q] = c, o = { id: `${lesson}:${k}`, t, q };
    if (t === "choose") Object.assign(o, { a: c[3], x: c[4], why: c[5], pic: c[6] }); else if (t === "tap") Object.assign(o, { pic: c[3], a: c[4], why: c[5], say: c[6] }); else Object.assign(o, { a: c[3], why: c[4], pic: c[5] });
    if (!o.pic) delete o.pic; return o;
  }
  const answer = (card) => (card.t === "choose" ? card.a : card.t === "type" ? card.a[0] : card.t === "order" ? card.a.join(", ") : card.t === "match" ? card.a.map((p) => `${p[0]}: ${p[1]}`).join("; ") : card.say || card.a[0]);
  /* the same seed gives the same order, so a reload shows the same question */
  function shuffle(list, seed) { let s = 2166136261; for (const c of String(seed)) s = Math.imul(s ^ c.charCodeAt(0), 16777619); const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function check(card) {   // what is wrong with a card, for the tests
    const bad = []; if (!card.id || !card.q) bad.push("no id or question"); if (!card.why) bad.push("no reason");
    if (card.t === "choose") { if (!Array.isArray(card.x) || card.x.length < 1 || card.x.length > 3) bad.push("choices"); else if (new Set([card.a, ...card.x]).size !== card.x.length + 1) bad.push("two choices alike"); }
    else if (card.t === "type") { if (!Array.isArray(card.a) || !card.a.length) bad.push("no answer"); } else if (card.t === "order") { if (!Array.isArray(card.a) || card.a.length < 3 || new Set(card.a).size !== card.a.length) bad.push("order"); }
    else if (card.t === "match") { if (!Array.isArray(card.a) || card.a.length < 3 || new Set(card.a.map((p) => p[0])).size !== card.a.length || new Set(card.a.map((p) => p[1])).size !== card.a.length) bad.push("pairs"); } else if (card.t === "tap") { if (!Array.isArray(card.a) || !card.a.length || !card.pic) bad.push("tap"); } else bad.push("kind");
    return bad;
  }
  /* merge(here, incoming) -> [id, state] entries from an import file that are well-formed and newer than what is already stored */
  const isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
  function merge(here, incoming) {
    const base = here && typeof here === "object" && !Array.isArray(here) ? here : {};
    if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return [];
    const out = [];
    for (const [k, v] of Object.entries(incoming)) {
      if (!/^[a-z]+:[\w-]+$/.test(k) || !v || typeof v !== "object" || Array.isArray(v)) continue;
      if (!isDay(v.due) || !isDay(v.at)) continue;
      if (!Number.isInteger(v.n) || v.n < 0 || !Number.isFinite(v.i) || v.i < 0 || !Number.isFinite(v.e) || v.e < FLOOR) continue;
      if (v.l !== undefined && (!Number.isInteger(v.l) || v.l < 0)) continue;
      const cur = base[k];
      if (cur && isDay(cur.at) && v.at <= cur.at) continue;
      const entry = { n: v.n, i: v.i, e: v.e, due: v.due, at: v.at };
      if (v.l !== undefined) entry.l = v.l;
      out.push([k, entry]);
    }
    return out;
  }
  return Object.freeze({ card, next, due, plan, right, answer, shuffle, check, merge, addDays, plain, START, FLOOR });
});
