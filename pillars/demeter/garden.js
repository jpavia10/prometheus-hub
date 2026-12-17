/* Demeter · the garden ledger (V4.2). Pure: no DOM, no storage. window.DEMETER_GARDEN in the page; require() in Node.
   A bed is a place things grow (name, where, light, soil, size). A planting puts a plant in a bed on a date (sown or planted,
   how many, days to harvest if known) and later ends (harvested or cleared). Care is dated: watered, fed, mulched, pruned,
   weeded, a pest seen, harvested, a note; it belongs to a bed and, when it was for one planting, to that planting too. A bed's
   history is its plantings and care in date order, with what they add up to: what is growing, when it was last watered and fed,
   and when each planting should be ready. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.DEMETER_GARDEN = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LIGHT = { full: "Full sun", part: "Part shade", shade: "Shade" };
  const METHODS = { seed: "Sown from seed", seedling: "Planted as seedlings", cutting: "From cuttings", bulb: "Bulbs or tubers", division: "Divided" };
  const CARE = { water: "Watered", feed: "Fed", mulch: "Mulched", prune: "Pruned", weed: "Weeded", pest: "Pest or disease", harvest: "Harvested", note: "Note" };
  const LIMIT = { name: 80, field: 120, note: 1200, beds: 200, plantings: 3000, care: 20000 };
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  const clean = (v, n) => String(v == null ? "" : v).replace(ctrl, "").trim().slice(0, n);
  const isoDay = (v) => { const s = clean(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z")) ? s : ""; };
  const uid = (p) => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const addDays = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const daysBetween = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
  function bed(o, id) {
    const b = { id: id || o.id || uid("b"), name: clean(o.name, LIMIT.name), place: clean(o.place, LIMIT.field), light: LIGHT[o.light] ? o.light : "", soil: clean(o.soil, LIMIT.field), size: clean(o.size, 40), notes: clean(o.notes, LIMIT.note), at: o.at || new Date().toISOString() };
    if (!b.name) return { error: "Give the bed a name." };
    return { bed: b };
  }
  function planting(o, id) {
    const p = { id: id || o.id || uid("p"), bed: clean(o.bed, 64), plant: clean(o.plant, LIMIT.name), variety: clean(o.variety, LIMIT.field), date: isoDay(o.date), method: METHODS[o.method] ? o.method : "seed",
      count: Math.max(0, Math.min(100000, Math.round(+o.count || 0))) || null, days: Math.max(0, Math.min(1000, Math.round(+o.days || 0))) || null, note: clean(o.note, LIMIT.note), at: o.at || new Date().toISOString() };
    if (o.ended) { p.ended = isoDay(o.ended); p.outcome = o.outcome === "harvested" ? "harvested" : "cleared"; }
    if (!p.bed) return { error: "Choose the bed it went into." };
    if (!p.plant) return { error: "Say what was planted." };
    if (!p.date) return { error: "Give the date it was sown or planted." };
    if (p.ended && p.ended < p.date) return { error: "A planting can't end before it began." };
    return { planting: p };
  }
  function care(o, id) {
    const c = { id: id || o.id || uid("c"), bed: clean(o.bed, 64), planting: clean(o.planting, 64) || null, date: isoDay(o.date), type: CARE[o.type] ? o.type : "", amount: clean(o.amount, 60), note: clean(o.note, LIMIT.note), at: o.at || new Date().toISOString() };
    if (!c.bed) return { error: "Choose the bed." };
    if (!c.date) return { error: "Give the date." };
    if (!c.type) return { error: "Say what was done." };
    return { care: c };
  }
  const ready = (p) => (p.days ? addDays(p.date, p.days) : null);
  /* history(bed, plantings, care, today) -> { entries: [{ date, kind: "planted"|"ended"|"care", ... }] newest first, growing,
     lastWater, lastFeed, sinceWater (days), next (the soonest planting due to be ready) } */
  function history(b, plantings, cares, today) {
    const day = today || new Date().toISOString().slice(0, 10), ps = plantings.filter((p) => p.bed === b.id), cs = cares.filter((c) => c.bed === b.id);
    const entries = [];
    for (const p of ps) { entries.push({ date: p.date, kind: "planted", planting: p, at: p.at }); if (p.ended) entries.push({ date: p.ended, kind: "ended", planting: p, at: p.at + "~" }); }
    for (const c of cs) entries.push({ date: c.date, kind: "care", care: c, planting: c.planting ? ps.find((p) => p.id === c.planting) || null : null, at: c.at });
    entries.sort((a, b) => b.date.localeCompare(a.date) || String(b.at).localeCompare(String(a.at)));
    const last = (t) => entries.find((e) => e.kind === "care" && e.care.type === t);
    const growing = ps.filter((p) => !p.ended && p.date <= day).sort((a, b) => a.date.localeCompare(b.date));
    const due = growing.filter((p) => ready(p)).map((p) => ({ planting: p, ready: ready(p), inDays: daysBetween(day, ready(p)) })).sort((a, b) => a.ready.localeCompare(b.ready));
    const w = last("water");
    return { entries, growing, lastWater: w ? w.care : null, lastFeed: (last("feed") || {}).care || null, sinceWater: w ? daysBetween(w.care.date, day) : null, next: due[0] || null, due };
  }
  /* end(planting, day, outcome) -> the planting marked harvested or cleared */
  const end = (p, day, outcome) => ({ ...p, ended: isoDay(day) || new Date().toISOString().slice(0, 10), outcome: outcome === "harvested" ? "harvested" : "cleared" });
  function envelope(beds, plantings, cares) { return { schema: "demeter-garden/1", exported: new Date().toISOString(), beds, plantings, care: cares }; }
  function plan(here, file) {
    if (!file || file.schema !== "demeter-garden/1" || !Array.isArray(file.beds) || !Array.isArray(file.plantings) || !Array.isArray(file.care)) return { error: "That isn't a Demeter garden file." };
    const bs = file.beds.map((b) => bed(b, b.id)), ps = file.plantings.map((p) => planting(p, p.id)), cs = file.care.map((c) => care(c, c.id));
    const bad = bs.concat(ps, cs).find((r) => r.error); if (bad) return { error: `Something in that file isn't complete (${bad.error}), so nothing was imported.` };
    const bedIds = new Set(bs.map((r) => r.bed.id).concat(here.beds.map((b) => b.id)));
    if (!ps.every((r) => bedIds.has(r.planting.bed)) || !cs.every((r) => bedIds.has(r.care.bed))) return { error: "Something in that file belongs to a bed it doesn't have, so nothing was imported." };
    const hb = new Set(here.beds.map((x) => x.id)), hp = new Set(here.plantings.map((x) => x.id)), hc = new Set(here.care.map((x) => x.id));
    return { beds: bs.map((r) => r.bed).filter((x) => !hb.has(x.id)), plantings: ps.map((r) => r.planting).filter((x) => !hp.has(x.id)), care: cs.map((r) => r.care).filter((x) => !hc.has(x.id)) };
  }
  return Object.freeze({ LIGHT, METHODS, CARE, LIMIT, bed, planting, care, ready, history, end, envelope, plan, clean, addDays, daysBetween });
});
