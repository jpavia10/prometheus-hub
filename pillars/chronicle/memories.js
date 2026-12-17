/* Chronicle · memories (V4.2). Pure: no DOM, no storage. window.CHRONICLE_MEMORIES in the page; require() in Node.
   A memory is a private, dated piece of your own story: a title, when it happened, where, who was there, what you remember, and
   the sources it rests on. "When" can be exact or not: a day (1998-06-14), a month (1998-06), a year (1998), about a year
   (about 1998, c. 1998, ~1998: two years either side), a decade (the 1990s) or a span (1996-1999). It becomes a range of days,
   so a memory can be found by any period it overlaps. A source is a record reference into another pillar ("records/doc/abc",
   docs/architecture/RECORDS.md), resolved when it is shown, never copied. A memory stays a draft until it is kept. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CHRONICLE_MEMORIES = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LIMIT = { title: 140, place: 140, people: 300, text: 20000, sources: 24 };
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  const clean = (v, n) => String(v == null ? "" : v).replace(ctrl, "").trim().slice(0, n);
  const pad = (n) => String(n).padStart(2, "0");
  const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const okDay = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= lastDay(y, m);
  const MONTHS = "january february march april may june july august september october november december".split(" ");
  /* when(text) -> { label, from, to, precision } | null */
  function when(input) {
    const s = clean(input, 40).toLowerCase().replace(/\s+/g, " ");
    if (!s) return null;
    let m;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s))) { const [y, mo, d] = [+m[1], +m[2], +m[3]]; return okDay(y, mo, d) ? { label: s, from: s, to: s, precision: "day" } : null; }
    if ((m = /^(\d{4})-(\d{2})$/.exec(s))) { const [y, mo] = [+m[1], +m[2]]; return mo >= 1 && mo <= 12 ? { label: s, from: `${y}-${pad(mo)}-01`, to: `${y}-${pad(mo)}-${lastDay(y, mo)}`, precision: "month" } : null; }
    if ((m = /^([a-z]+) (\d{4})$/.exec(s)) && MONTHS.includes(m[1])) { const mo = MONTHS.indexOf(m[1]) + 1, y = +m[2]; return { label: `${m[1][0].toUpperCase()}${m[1].slice(1)} ${y}`, from: `${y}-${pad(mo)}-01`, to: `${y}-${pad(mo)}-${lastDay(y, mo)}`, precision: "month" }; }
    if ((m = /^(?:about|around|circa|c\.?|~) ?(\d{4})$/.exec(s))) { const y = +m[1]; return { label: `about ${y}`, from: `${y - 2}-01-01`, to: `${y + 2}-12-31`, precision: "about" }; }
    if ((m = /^(\d{4})$/.exec(s))) { const y = +m[1]; return { label: s, from: `${y}-01-01`, to: `${y}-12-31`, precision: "year" }; }
    if ((m = /^(?:the )?(\d{3})0s$/.exec(s))) { const y = +m[1] * 10; return { label: `the ${y}s`, from: `${y}-01-01`, to: `${y + 9}-12-31`, precision: "decade" }; }
    if ((m = /^(\d{4}) ?(?:-|–|to) ?(\d{4})$/.exec(s))) { const a = +m[1], b = +m[2]; return a <= b ? { label: `${a}–${b}`, from: `${a}-01-01`, to: `${b}-12-31`, precision: "span" } : null; }
    return null;
  }
  const uid = () => "m-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  /* draft(o) -> a memory being written: nothing is required yet */
  function draft(o, id) {
    const w = when(o.when);
    return { id: id || o.id || uid(), title: clean(o.title, LIMIT.title), when: clean(o.when, 40), range: w ? { from: w.from, to: w.to, precision: w.precision, label: w.label } : null,
      place: clean(o.place, LIMIT.place), people: clean(o.people, LIMIT.people), text: clean(o.text, LIMIT.text),
      sources: [...new Set((Array.isArray(o.sources) ? o.sources : []).map((s) => clean(s, 300)).filter((s) => /^[a-z0-9-]+\/[^/]+\/[^/]+$/.test(s)))].slice(0, LIMIT.sources),
      draft: o.draft !== false, at: o.at || new Date().toISOString(), edited: new Date().toISOString() };
  }
  /* keep(memory) -> { memory } or { error }: a kept memory has a title and a when this page understands */
  function keep(o) {
    const m = draft({ ...o, draft: false }, o.id);
    if (!m.title) return { error: "Give the memory a title." };
    if (!m.when) return { error: "Say when it happened: a date, a month, a year, about a year, a decade or a span." };
    if (!m.range) return { error: `“${m.when}” isn't a time this page understands. Try 1998-06-14, June 1998, 1998, about 1998, the 1990s or 1996-1999.` };
    if (!m.text) return { error: "Write what you remember." };
    return { memory: m };
  }
  const overlaps = (m, from, to) => !!m.range && m.range.from <= to && m.range.to >= from;
  /* find(memories, { from, to, q }) -> kept memories overlapping the period and matching every word, oldest first */
  function find(ms, f) {
    const words = clean(f && f.q, 120).toLowerCase().split(/\s+/).filter(Boolean);
    return ms.filter((m) => !m.draft && (!f || !f.from || overlaps(m, f.from, f.to || "9999-12-31")))
      .filter((m) => words.every((w) => [m.title, m.place, m.people, m.text, m.when].join(" ").toLowerCase().includes(w)))
      .sort((a, b) => a.range.from.localeCompare(b.range.from) || a.range.to.localeCompare(b.range.to));
  }
  /* periods(memories) -> [{ decade: 1990, count, years: [{ year, count }] }] for the kept memories, by where each begins
     (a memory spanning several years counts in each year it touches) */
  function periods(ms) {
    const dec = new Map();
    for (const m of ms) {
      if (m.draft || !m.range) continue;
      const a = +m.range.from.slice(0, 4), b = Math.min(+m.range.to.slice(0, 4), a + 60);
      const seenDec = new Set();
      for (let y = a; y <= b; y++) {
        const d = Math.floor(y / 10) * 10; if (!dec.has(d)) dec.set(d, { decade: d, count: 0, years: new Map() });
        const D = dec.get(d); if (!seenDec.has(d)) { D.count++; seenDec.add(d); }
        D.years.set(y, (D.years.get(y) || 0) + 1);
      }
    }
    return [...dec.values()].sort((x, y) => x.decade - y.decade).map((d) => ({ decade: d.decade, count: d.count, years: [...d.years.entries()].sort((a, b) => a[0] - b[0]).map(([year, count]) => ({ year, count })) }));
  }
  function envelope(ms) { return { schema: "chronicle-memories/1", exported: new Date().toISOString(), memories: ms.map((m) => ({ ...m })) }; }
  function plan(here, file) {
    if (!file || file.schema !== "chronicle-memories/1" || !Array.isArray(file.memories)) return { error: "That isn't a Chronicle file." };
    if (!file.memories.every((m) => m && typeof m.id === "string" && typeof m.title === "string")) return { error: "Something in that file isn't complete, so nothing was imported." };
    const ids = new Set(here.map((m) => m.id));
    return { add: file.memories.filter((m) => !ids.has(m.id)).map((m) => ({ ...draft(m, m.id), draft: m.draft !== false, edited: m.edited || m.at })), kept: here.length };
  }
  return Object.freeze({ LIMIT, when, draft, keep, find, periods, overlaps, envelope, plan, clean });
});
