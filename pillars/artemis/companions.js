/* Artemis · companions (V4.2). Pure: no DOM, no storage. window.ARTEMIS_COMPANIONS in the page; require() in Node.
   A companion is an animal in the household (name, kind, breed, born, microchip, vet, notes). Care is dated and belongs to one
   companion: a walk, a meal, a vet visit, a vaccine, a medicine, grooming, a weighing, play, a note; a vaccine, medicine or vet
   visit can say when the next one is due. The timeline is a companion's care, newest first by month, with what it adds up to:
   age, the latest weight and how it changed, and what is due or overdue. All of it is private to this browser. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ARTEMIS_COMPANIONS = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const KINDS = { dog: "Dog", cat: "Cat", horse: "Horse", rabbit: "Rabbit", bird: "Bird", fish: "Fish", reptile: "Reptile", other: "Other" };
  const CARE = { walk: "Walk", feed: "Meal", vet: "Vet visit", vaccine: "Vaccine", medicine: "Medicine", groom: "Grooming", weight: "Weighed", play: "Play", note: "Note" };
  const DUES = new Set(["vet", "vaccine", "medicine"]);
  const LIMIT = { name: 60, field: 120, note: 1200 };
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  const clean = (v, n) => String(v == null ? "" : v).replace(ctrl, "").trim().slice(0, n);
  const isoDay = (v) => { const s = clean(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z")) ? s : ""; };
  /* born: a date, a year-month or a year */
  const born = (v) => { const s = clean(v, 10); return isoDay(s) || (/^\d{4}-(0[1-9]|1[0-2])$/.test(s) ? s : /^\d{4}$/.test(s) ? s : ""); };
  const uid = (p) => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  function companion(o, id) {
    const c = { id: id || o.id || uid("a"), name: clean(o.name, LIMIT.name), kind: KINDS[o.kind] ? o.kind : "other", breed: clean(o.breed, LIMIT.field), born: born(o.born), chip: clean(o.chip, 40), vet: clean(o.vet, LIMIT.field), notes: clean(o.notes, LIMIT.note), at: o.at || new Date().toISOString() };
    if (!c.name) return { error: "Give your companion a name." };
    if (c.chip && !/^[0-9A-Za-z .-]{6,40}$/.test(c.chip)) return { error: "A microchip number is letters and digits." };
    return { companion: c };
  }
  function care(o, id) {
    const w = o.weight === "" || o.weight == null ? null : +String(o.weight).replace(",", ".");
    const e = { id: id || o.id || uid("e"), companion: clean(o.companion, 64), date: isoDay(o.date), type: CARE[o.type] ? o.type : "", detail: clean(o.detail, LIMIT.field), weight: Number.isFinite(w) && w > 0 && w < 2000 ? Math.round(w * 100) / 100 : null, due: isoDay(o.due) || null, note: clean(o.note, LIMIT.note), at: o.at || new Date().toISOString() };
    if (!e.companion) return { error: "Choose who it was for." };
    if (!e.date) return { error: "Give the date." };
    if (!e.type) return { error: "Say what kind of care it was." };
    if (e.type === "weight" && e.weight == null) return { error: "A weighing needs the weight." };
    if (e.due && !DUES.has(e.type)) e.due = null;
    if (e.due && e.due < e.date) return { error: "The next one can't be due before this one." };
    return { care: e };
  }
  const months = (a, b) => { const [ay, am = 1, ad = 1] = a.split("-").map(Number), [by, bm, bd] = b.split("-").map(Number); return (by - ay) * 12 + (bm - am) - (bd < ad ? 1 : 0); };
  function ageOf(b, day) {
    if (!b) return null;
    const m = months(b.length === 4 ? b + "-07-01" : b.length === 7 ? b + "-15" : b, day);
    if (m < 0) return null;
    const approx = b.length < 10 ? "about " : "";
    return m < 12 ? `${approx}${m} month${m === 1 ? "" : "s"}` : `${approx}${Math.floor(m / 12)} year${Math.floor(m / 12) === 1 ? "" : "s"}`;
  }
  /* timeline(companion, care, today) -> { months: [{ key "2026-12", events }], age, weight: { now, change, since } | null, due: [], overdue: [] } */
  function timeline(c, cares, today) {
    const day = today || new Date().toISOString().slice(0, 10);
    const ev = cares.filter((e) => e.companion === c.id).sort((a, b) => b.date.localeCompare(a.date) || String(b.at).localeCompare(String(a.at)));
    const byMonth = []; for (const e of ev) { const k = e.date.slice(0, 7); let g = byMonth[byMonth.length - 1]; if (!g || g.key !== k) byMonth.push((g = { key: k, events: [] })); g.events.push(e); }
    const ws = ev.filter((e) => e.weight != null);
    const weight = ws.length ? { now: ws[0].weight, on: ws[0].date, change: ws[1] ? Math.round((ws[0].weight - ws[1].weight) * 100) / 100 : null, since: ws[1] ? ws[1].date : null } : null;
    /* what is due: the latest of each kind with a due date, unless a later one of the same kind was already done */
    const due = [], overdue = [];
    for (const t of DUES) {
      const last = ev.find((e) => e.type === t && e.due);
      if (!last) continue;
      const done = ev.some((e) => e.type === t && e.date > last.date);
      if (done) continue;
      (last.due < day ? overdue : due).push({ type: t, due: last.due, from: last });
    }
    due.sort((a, b) => a.due.localeCompare(b.due)); overdue.sort((a, b) => a.due.localeCompare(b.due));
    return { events: ev, months: byMonth, age: ageOf(c.born, day), weight, due, overdue };
  }
  function envelope(companions, cares) { return { schema: "artemis-companions/1", exported: new Date().toISOString(), companions, care: cares }; }
  function plan(here, file) {
    if (!file || file.schema !== "artemis-companions/1" || !Array.isArray(file.companions) || !Array.isArray(file.care)) return { error: "That isn't an Artemis file." };
    const cs = file.companions.map((c) => companion(c, c.id)), es = file.care.map((e) => care(e, e.id));
    const bad = cs.concat(es).find((r) => r.error); if (bad) return { error: `Something in that file isn't complete (${bad.error}), so nothing was imported.` };
    const ids = new Set(cs.map((r) => r.companion.id).concat(here.companions.map((c) => c.id)));
    if (!es.every((r) => ids.has(r.care.companion))) return { error: "Care in that file belongs to a companion it doesn't have, so nothing was imported." };
    const hc = new Set(here.companions.map((x) => x.id)), he = new Set(here.care.map((x) => x.id));
    return { companions: cs.map((r) => r.companion).filter((x) => !hc.has(x.id)), care: es.map((r) => r.care).filter((x) => !he.has(x.id)) };
  }
  return Object.freeze({ KINDS, CARE, DUES, LIMIT, companion, care, ageOf, timeline, envelope, plan, clean });
});
