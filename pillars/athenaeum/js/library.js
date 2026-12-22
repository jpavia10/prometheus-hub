/* Athenaeum Library (Grok, 2026-12-07): every idea in one reading room. The curated catalog (data/ideas-curated.js: chats with his
   Grok bots, his Nov 9 brief, his Drive Ideas folder, the built pillars) sits beside the ideas kept in this browser. Filters by theme,
   status and source, one search, featured picks with why, a timeline by month, links to the pillars, and the knowledge shelf (the
   chronicle by era). Pure reading: nothing here writes storage. */
const THEMES = ["AI systems & agents", "Collecting & history", "Apps & interfaces", "Games & stories", "Energy & climate", "Infrastructure & transport", "Space & frontier tech", "Society & policy", "Mind & worldview", "Home & life systems", "Money & work"];
const STATUS = ["idea", "in progress", "built", "dropped"];
const TAGMAP = [[/\b(ai|agent|llm|model|compute|automation|verification|audit)/i, 0], [/coin|numism|collect|history|provenance/i, 1], [/ui|3d|theme|design|software|app|interface|photo/i, 2], [/game|story|fiction|world/i, 3], [/energy|climate|environment|ocean|geoeng|nano|agri|farm|food|water/i, 4], [/road|traffic|freight|car|vehicle|infrastructure|highway|safety/i, 5], [/space|hypersonic|aircraft|propulsion|physics/i, 6], [/policy|tariff|tax|law|justice|govern|politic|geopolit|homeless|student|school|religion|gene|ethic/i, 7], [/philosoph|worldview|conscious|simulation|self|meaning|method|communication/i, 8], [/home|renovation|privacy|health|parent|digital/i, 9], [/finance|money|income|budget|debt/i, 10]];
export const themeOf = (i) => { if (i.theme) return i.theme; const s = (i.tags || []).join(" ") + " " + i.title; for (const [re, k] of TAGMAP) if (re.test(s)) return THEMES[k]; return THEMES[8]; };
export function libraryItems(curated, vault, rw = globalThis.ATHENAEUM_REALWORLD) {
  const out = (curated || []).map((c) => ({ ...c, ...((rw && rw[c.id]) || {}), kind: c.source.startsWith("Drive · Ideas") ? "list" : c.source.startsWith("prometheus-hub") ? "pillar" : c.source.startsWith("Drive · Prometheus") ? "brief" : c.source.startsWith("Drive · ") ? "docs" : "chat" }));
  const seen = new Set(out.map((c) => c.title.toLowerCase()));
  for (const i of vault || []) { if (seen.has(String(i.title).toLowerCase())) continue;
    out.push({ id: "v-" + i.id, vaultId: i.id, title: i.title, summary: /^Example note/.test(i.body || "") ? "" : (i.why || i.body || ""), theme: themeOf(i), status: i.status && STATUS.includes(i.status) ? i.status : i.status === "live" || i.status === "parked" ? "idea" : i.status === "done" ? "built" : i.status === "merged" ? "built" : "idea",
      dev: Math.max(1, Math.min(5, Math.round(((i.chain || []).length + 1) / 3))), next: i.origin === "typed" ? "Add a refinement when it moves." : "Revisit and add a refinement.", source: i.origin === "typed" ? "Typed here" : (i.source || "Imported"), date: String(i.created || "").slice(0, 10), pillars: [], kind: i.origin === "typed" ? "mine" : "seed", tags: i.tags || [] }); }
  return out;
}
const hasTag = (i, t) => { const k = String(t).toLowerCase(); return (i.tags || []).some((x) => String(x).toLowerCase() === k) || new RegExp("\\b" + k.replace(/[^a-z0-9 ]/g, "") + "\\b", "i").test(i.title + " " + (i.summary || "")); };
export function filterItems(items, f) {
  const q = String(f.q || "").toLowerCase().trim();
  return items.filter((i) => (!f.theme || i.theme === f.theme) && (!f.status || i.status === f.status) && (!f.kind || i.kind === f.kind) && (!f.month || String(i.date).slice(0, 7) === f.month) && (!f.rw || (f.rw === "researched" ? !!i.realWorld : f.rw === "open" ? !!i.open : (i.feasibility || 0) >= 4)) && (!f.tag || hasTag(i, f.tag))
    && (!q || JSON.stringify([i.title, i.summary, i.next, i.theme, i.source, i.tags || []]).toLowerCase().includes(q)));
}
export function byMonth(items) { const m = new Map(); for (const i of items) { const k = String(i.date || "").slice(0, 7); if (!/^\d{4}-\d{2}$/.test(k)) continue; m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])); }
export function eras(chron) {
  const name = (y) => y == null ? "Undated" : y < -500 ? "Deep antiquity" : y < 500 ? "The classical world" : y < 1450 ? "The middle ages" : y < 1750 ? "Early modern" : y < 1900 ? "Revolutions and empires" : y < 1946 ? "The world wars era" : "The modern world";
  const g = new Map(); for (const e of chron) { const n = name(e.year); if (!g.has(n)) g.set(n, []); g.get(n).push(e); } return [...g.entries()];
}
const STOP = new Set("a an and the of to in for on with as by from is be it its that this into one each every all his not no or at are can more".split(" "));
const words = (i) => new Set(String(i.title + " " + (i.summary || "")).toLowerCase().match(/[a-z0-9]{4,}/g)?.filter((w) => !STOP.has(w)) || []);
const keyOf = (i) => i.vaultId || i.id;
export function related(items, i, n = 4) {
  const idx = new Map(); for (const o of items) { idx.set(o.id, o); if (o.vaultId) idx.set(o.vaultId, o); }
  const hand = new Map(); const bump = (o, w) => { if (o && o !== i) hand.set(o, Math.max(hand.get(o) || 0, w)); };
  for (const l of i.links || []) bump(idx.get(l), 99);
  for (const o of items) if ((o.links || []).some((l) => l === i.id || l === i.vaultId)) bump(o, 98);
  const wi = i._w || (i._w = words(i)), pi = new Set(i.pillars || []), ti = new Set((i.tags || []).map((t) => String(t).toLowerCase()));
  const scored = items.filter((o) => o !== i && !hand.has(o)).map((o) => { const wo = o._w || (o._w = words(o)); let sh = 0; for (const w of wi) if (wo.has(w)) sh++;
    const pp = (o.pillars || []).filter((p) => pi.has(p) && p !== "hub").length, tg = (o.tags || []).filter((t) => ti.has(String(t).toLowerCase())).length;
    return { o, s: tg * 2.2 + pp * 1.6 + sh * 1.1 + (o.theme === i.theme ? 0.9 : 0) + (o.source === i.source ? 0.2 : 0) }; })
    .filter((x) => x.s >= 3.2).sort((a, b) => b.s - a.s).map((x) => x.o);
  return [...[...hand.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]), ...scored].slice(0, n);
}
export function toMarkdown(items, title = "Athenaeum Library") {
  const L = [`# ${title}`, "", `${items.length} ideas · exported ${new Date().toISOString().slice(0, 10)}`, ""]; const by = new Map();
  for (const i of items) { if (!by.has(i.theme)) by.set(i.theme, []); by.get(i.theme).push(i); }
  for (const [t, list] of [...by.entries()].sort()) { L.push(`## ${t}`, ""); for (const i of list) { L.push(`### ${i.title}`, `*${i.status} · developed ${i.dev || 1}/5 · ${i.source}${i.date ? " · " + i.date : ""}*`, ""); if (i.summary) L.push(i.summary, ""); if (i.why) L.push(`**Why it matters:** ${i.why}`, ""); if (i.next) L.push(`**Next:** ${i.next}`, ""); if (i.realWorld) { L.push(`**Real world:** feasibility ${i.feasibility}/5${i.open ? " · open territory" : ""}. ${i.feasibilityWhy || ""}`, ""); if (i.priorArt) L.push(`Closest prior art: ${i.priorArt}`, ""); for (const r of i.realWorld) L.push(`- [${r.name}](${r.url}): ${r.note}`); if (i.lever) L.push("", `Lever: ${i.lever}`); L.push(""); } } }
  return L.join("\n");
}
export function onThisDay(items, today, span = 3) {
  const [, tm, td] = String(today).split("-").map(Number), ty = Number(String(today).slice(0, 4)), base = Date.UTC(2000, tm - 1, td);
  return items.filter((i) => /^\d{4}-\d{2}-\d{2}$/.test(i.date || "") && i.date < today).map((i) => { const [y, m, d] = i.date.split("-").map(Number); let off = Math.round((Date.UTC(2000, m - 1, d) - base) / 864e5); if (off > 182) off -= 366; if (off < -182) off += 366; return { i, off: Math.abs(off), ago: ty - y }; })
    .filter((x) => x.off <= span && x.ago >= 0).sort((a, b) => a.off - b.off || b.ago - a.ago).slice(0, 6);
}
export function themeMap(items) { const m = {}; for (const t of THEMES) m[t] = Object.fromEntries(STATUS.map((s) => [s, 0])); for (const i of items) if (m[i.theme]) m[i.theme][i.status] = (m[i.theme][i.status] || 0) + 1; return m; }
const KINDS = [["chat", "From our chats"], ["brief", "His brief"], ["docs", "His Drive docs"], ["list", "Top 100 list"], ["pillar", "Built pillars"], ["seed", "ChatGPT export"], ["mine", "Typed here"]];
const MON = (k) => { const d = new Date(k + "-15T12:00:00"); return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }); };

export function paintLibrary(page, ctx) {
  const { h, fill, fmt, go, PILLARS, st } = ctx, f = st.lib || (st.lib = { q: "", theme: "", status: "", kind: "", month: "" });
  const items = libraryItems(window.ATHENAEUM_CURATED, ctx.live), pmap = new Map(PILLARS.map((p) => [p.id, p]));
  /* Questions as ways in (knowledge-api.mjs): ChatGPT's proposed routes from a question to the ideas it reaches, kept or set aside by
     the owner. Read from the knowledge layer; without it the library is exactly as before. */
  const K = ctx.knowledge ? ctx.knowledge() : null;
  const kref = (i) => "athenaeum/" + (i.vaultId ? "idea" : "curated") + "/" + encodeURIComponent(i.vaultId || i.id);
  const goItem = (id) => { const sid = decodeURIComponent(id.split("/").pop()); go("library/" + encodeURIComponent(sid), true); };
  const openQuestion = (qid) => { f.openQ = qid; paintLibrary(page, ctx); const el = page.querySelector("#lib-q-" + CSS.escape(qid.split("/").pop())); if (el) el.scrollIntoView({ block: "start", behavior: ctx.calm ? "auto" : "smooth" }); };
  const qLine = (i) => {
    if (!K) return null;
    const qs = K.connections(kref(i)).filter((c) => c.relation.from.startsWith("athenaeum/inquiry/"));
    return qs.length ? h("p.lib-qs", null, h("b", null, "Questions it answers: "), ...qs.flatMap((c, k) => [k ? " · " : "", h("button.lib-rlink", { type: "button", onclick: () => openQuestion(c.other) }, K.get(c.other).title + (c.relation.status === "confirmed" ? " (kept)" : ""))])) : null;
  };
  const pillLink = (id) => { const p = pmap.get(id) || (id === "hub" ? { name: "Prometheus Hub", route: "" } : null); if (!p) return null; const href = /^https?:/.test(p.route) ? p.route : "../../" + p.route; return h("a.lib-pill", { href }, p.short || p.name); };
  const dots = (n) => h("span.lib-dev", { title: `How developed: ${n} of 5`, "aria-label": `How developed: ${n} of 5` }, ...[1, 2, 3, 4, 5].map((k) => h("i" + (k <= n ? ".on" : ""))));
  const realWorld = (i) => !i.realWorld ? null : h("details.lib-rw", null,
    h("summary", null, h("span", null, "Real world"), h("span.lib-feas", { title: i.feasibilityWhy || "", "aria-label": `Feasibility today: ${i.feasibility} of 5` }, `Feasible ${i.feasibility}/5`), i.open ? h("span.lib-open", { title: "No one seems to be doing this yet" }, "Open territory") : null),
    i.feasibilityWhy ? h("p.lib-rw-why", null, h("b", null, "Why that score: "), i.feasibilityWhy) : null,
    i.priorArt ? h("p.lib-rw-prior", null, h("b", null, "Closest prior art: "), i.priorArt) : null,
    h("ul.lib-rw-list", null, ...i.realWorld.map((r) => h("li", null, h("a", { href: r.url, target: "_blank", rel: "noopener noreferrer" }, r.name), h("span", null, r.note)))),
    i.lever ? h("p.lib-rw-lever", null, h("b", null, "A lever to pull next: "), i.lever) : null);
  const card = (i, opt = {}) => h("article.lib-card", { "data-status": i.status, id: "lib-" + i.id },
    h("div.lib-top", null, h("span.lib-theme", null, i.theme), h("span.lib-status", null, i.status), dots(i.dev || 1), i.score ? h("span.lib-score", { title: "Score on his 2025 list" }, i.score) : null),
    i.vaultId ? h("button.lib-title", { type: "button", onclick: () => go("idea/" + encodeURIComponent(i.vaultId)) }, i.title) : h("h3.lib-title", null, i.title),
    i.summary ? h("p.lib-sum", null, i.summary) : null,
    (i.why || i.featured) ? h("p.lib-why", null, h("b", null, "Why it matters: "), i.why || i.featured) : null,
    opt.feat && i.featured && i.featured !== i.why ? h("p.lib-blurb", null, i.featured) : null,
    i.next ? h("p.lib-next", null, h("b", null, "Next: "), i.next) : null,
    realWorld(i),
    qLine(i),
    h("p.lib-src", null, `${i.source} · ${i.date ? fmt(i.date) : "undated"}`, ...(i.pillars || []).map(pillLink), h("button.lib-perma", { type: "button", "aria-label": `Copy a link to ${i.title}`, title: "Copy a link to this idea", onclick: () => ctx.permalink && ctx.permalink(i.id) }, "Link")),
    (() => { const r = related(items, i); return r.length ? h("p.lib-rel", null, h("b", null, "Related: "), ...r.map((o) => h("button.lib-rlink", { type: "button", onclick: () => ctx.go("library/" + encodeURIComponent(o.id), true) }, o.title))) : null; })());
  const list = h("div.lib-list"), count = h("p.lib-count", { "aria-live": "polite" });
  const chips = (label, opts, key) => h("div.lib-chips", { role: "group", "aria-label": label }, h("button.ath-chip" + (!f[key] ? ".on" : ""), { type: "button", "aria-pressed": String(!f[key]), onclick: () => { f[key] = ""; paintLibrary(page, ctx); } }, "All"),
    ...opts.map(([v, n]) => { const c = items.filter((i) => i[key === "kind" ? "kind" : key] === v).length; return c ? h("button.ath-chip" + (f[key] === v ? ".on" : ""), { type: "button", "aria-pressed": String(f[key] === v), onclick: () => { f[key] = f[key] === v ? "" : v; paintLibrary(page, ctx); } }, n, h("b", null, c)) : null; }));
  const paintList = () => { const r = filterItems(items, f).sort(f.sort === "feas" ? (a, b) => (b.feasibility || 0) - (a.feasibility || 0) || String(b.date).localeCompare(String(a.date)) : (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || String(b.date).localeCompare(String(a.date)));
    count.textContent = `${r.length} of ${items.length} ideas${f.month ? " · " + MON(f.month) : ""}${f.tag ? " · tag “" + f.tag + "”" : ""}`; if (f.tag) count.append(" ", h("button.lib-clear", { type: "button", onclick: () => { f.tag = ""; paintLibrary(page, ctx); } }, "Clear tag ✕")); fill(list, r.length ? r.slice(0, 400).map(card) : [h("p.empty", { role: "status" }, f.q ? `No idea matches “${f.q.trim()}”. ` : "Nothing matches. ", f.q ? h("button.lib-clear", { type: "button", onclick: () => { f.q = ""; paintLibrary(page, ctx); } }, "Clear the search ✕") : null)]);
    /* while searching, the editor's picks step aside so the results (or "no match") come first (Muse's phone walks, 12 Dec 2026) */
    const feat = page.querySelector(".lib-feat"); if (feat) feat.hidden = !!(f.q && f.q.trim()); };
  const rwOpts = [["researched", "Researched"], ["open", "Open territory"], ["easy", "Feasible now (4 to 5)"]], rwCount = (v) => filterItems(items, { rw: v }).length;
  const rwChips = () => h("div.lib-chips", { role: "group", "aria-label": "Real world" }, h("button.ath-chip" + (!f.rw ? ".on" : ""), { type: "button", "aria-pressed": String(!f.rw), onclick: () => { f.rw = ""; paintLibrary(page, ctx); } }, "All"),
    ...rwOpts.map(([v, n]) => rwCount(v) ? h("button.ath-chip" + (f.rw === v ? ".on" : ""), { type: "button", "aria-pressed": String(f.rw === v), onclick: () => { f.rw = f.rw === v ? "" : v; paintLibrary(page, ctx); } }, n, h("b", null, rwCount(v))) : null),
    h("button.ath-chip" + (f.sort === "feas" ? ".on" : ""), { type: "button", "aria-pressed": String(f.sort === "feas"), title: "Order the list by how feasible each idea is today", onclick: () => { f.sort = f.sort === "feas" ? "" : "feas"; paintLibrary(page, ctx); } }, "Sort by feasibility"));
  const q = h("input.lib-q", { type: "search", value: f.q, placeholder: "Search every idea", "aria-label": "Search the library", oninput: (e) => { f.q = e.target.value; paintList(); } });
  const months = byMonth(items), maxM = Math.max(1, ...months.map((m) => m[1]));
  const timeline = h("div.lib-time", { role: "group", "aria-label": "When ideas came up, by month" }, ...months.map(([k, n]) => h("button.lib-bar" + (f.month === k ? ".on" : ""), { type: "button", title: `${MON(k)}: ${n}`, "aria-label": `${MON(k)}: ${n} ideas`, onclick: () => { f.month = f.month === k ? "" : k; paintLibrary(page, ctx); } }, h("i", { style: `height:${Math.max(6, Math.round((n / maxM) * 100))}%` }), h("span", null, MON(k)))));
  const qs = K ? K.questions().sort((a, b) => b.routes.length - a.routes.length || a.title.localeCompare(b.title)) : [];
  const qSec = !qs.length ? null : h("section.lib-questions", { "aria-label": "Questions" }, h("h2", null, "Questions"),
    h("button.ath-chip", { type: "button", onclick: () => ctx.go("questions") }, "Read at the question desk"),
    h("p.lib-lede", null, `${qs.length} questions that run through the ideas, each a way in. They are proposals by ChatGPT: keep a route that fits, set aside one that does not. Nothing here changes an idea, and a route set aside stays on record.`),
    ...qs.map((q) => h("details.lib-q", { id: "lib-q-" + q.id.split("/").pop(), ...(f.openQ === q.id ? { open: "" } : {}) },
      h("summary", null, h("span", null, q.title), h("b", null, q.routes.filter((r) => r.status !== "rejected").length)),
      h("ul.lib-q-routes", null, ...q.routes.map((r) => h("li.lib-q-route", { "data-status": r.status, "data-relation": r.relation },
        h("button.lib-rlink", { type: "button", onclick: () => goItem(r.id) }, r.title),
        r.reason ? h("span.lib-q-why", null, r.reason) : null,
        h("span.lib-q-meta", null, r.status === "confirmed" ? "Kept by you" : r.status === "rejected" ? "Set aside by you" : `Proposed by ${(r.provenance && r.provenance.actor) || "an AI"}`),
        h("span.lib-q-acts", null,
          r.status === "proposed" ? h("button.ath-chip", { type: "button", "data-act": "keep", onclick: () => { f.openQ = q.id; ctx.reviewRoute(r.relation, "confirmed"); } }, "Keep") : null,
          r.status === "proposed" ? h("button.ath-chip", { type: "button", "data-act": "aside", onclick: () => { f.openQ = q.id; ctx.reviewRoute(r.relation, "rejected"); } }, "Set aside") : null,
          r.status !== "proposed" ? h("button.ath-chip", { type: "button", "data-act": "undo", onclick: () => { f.openQ = q.id; ctx.reviewRoute(r.relation, "proposed", "reconsidered"); } }, "Undo") : null)))))));
  const feat = items.filter((i) => i.featured);
  const groups = eras(ctx.chron || []);
  const knowledge = h("section.lib-know", { "aria-label": "Knowledge: the chronicle by era" }, h("h2", null, "Knowledge"), h("p.lib-lede", null, `${(ctx.chron || []).length} history entries as cause, event and consequence, by era. Each opens on the chronicle arm.`),
    ...groups.map(([n, es]) => h("details.lib-era", null, h("summary", null, n, h("b", null, es.length)), h("div.lib-era-list", null, ...es.map((e) => h("button.ath-hit", { type: "button", onclick: () => go("event/" + e.id) }, h("b", null, e.name || e.event), h("small", null, `${e.date || ""}${e.civilization ? " · " + e.civilization : ""}`)))))),
    h("p", null, h("button.ath-chip", { type: "button", onclick: () => go("shelf", true) }, "Reading shelf"), " ", h("button.ath-chip", { type: "button", onclick: () => go("chronicle", true) }, "Walk the chronicle")));
  const sparkBox = h("div.lib-spark", { "aria-live": "polite" });
  const sparkMe = () => { const pool = items.filter((i) => i.status !== "dropped"); if (!pool.length) { fill(sparkBox, h("p.lib-lede", null, "No entries yet.")); return; } const i = pool[Math.floor(Math.random() * pool.length)]; fill(sparkBox, h("p.lib-eyebrow", null, "A spark, at random"), card(i), h("button.ath-chip", { type: "button", onclick: sparkMe }, "Another")); };
  const tday = ctx.today || new Date().toISOString().slice(0, 10); let otd = onThisDay(items, tday), wide = false; if (!otd.length) { otd = onThisDay(items, tday, 21); wide = true; }
  const otdSec = h("section.lib-otd", { "aria-label": "On this day" }, h("h2", null, "On this day"), wide && otd.length ? h("p.lib-lede", null, "Nothing landed on this exact date, so here is what came up around this time in earlier years.") : null,
    otd.length ? h("div.lib-otd-row", null, ...otd.map(({ i, ago, off }) => h("button.lib-otd-card", { type: "button", onclick: () => { f.q = i.title; f.theme = f.status = f.kind = f.month = ""; paintLibrary(page, ctx); } }, h("span.lib-otd-when", null, `${ago > 0 ? `${ago} year${ago === 1 ? "" : "s"} ago` : "this year"} · ${off === 0 ? "this very day" : wide ? `${off} days off` : "this week"}`), h("b", null, i.title), h("small", null, i.theme))))
      : h("p.lib-lede", null, "Nothing came up on this day in earlier years. Try a spark instead."));
  const tm = themeMap(items), tmax = Math.max(1, ...THEMES.flatMap((t) => STATUS.map((s) => tm[t][s])));
  const mapSec = h("section.lib-map", { "aria-label": "Theme map: themes by status" }, h("h2", null, "Theme map"), h("p.lib-lede", null, "Where the ideas cluster, and how far each theme has got. Tap a cell to filter."),
    h("div.lib-grid", { role: "table" }, h("div.lib-gh", { role: "row" }, h("span", { role: "columnheader" }, ""), ...STATUS.map((s) => h("span", { role: "columnheader" }, s))),
      ...THEMES.map((t) => h("div.lib-gr", { role: "row" }, h("span.lib-gt", { role: "rowheader" }, t), ...STATUS.map((s) => { const n = tm[t][s]; return h("button.lib-cell" + (f.theme === t && f.status === s ? ".on" : ""), { type: "button", role: "cell", disabled: !n, "aria-label": `${t}, ${s}: ${n}`, style: `--a:${n ? (0.12 + 0.88 * n / tmax).toFixed(2) : 0}`, onclick: () => { f.theme = t; f.status = s; paintLibrary(page, ctx); } }, n || ""); })))));
  const quotes = (ctx.shelf || []).filter((b) => b.kind === "quote").slice(-5).reverse();
  const qText = h("textarea", { rows: "2", maxlength: "600", placeholder: "A line worth keeping", "aria-label": "Quote" }), qWho = h("input", { maxlength: "120", placeholder: "Who said it, or where it's from", "aria-label": "Source of the quote" });
  const quoteSec = h("section.lib-quotes", { "aria-label": "Quotes" }, h("h2", null, "Quotes"),
    h("form.ath-form.lib-qform", { onsubmit: (e) => { e.preventDefault(); const t = qText.value.trim(); if (!t || !ctx.addQuote) return; ctx.addQuote(t, qWho.value.trim()); } }, qText, h("div.ath-two", null, qWho, h("button.btn", { type: "submit" }, "Keep the quote"))),
    ...quotes.map((b) => h("blockquote.lib-quote", null, h("p", null, b.title), b.author ? h("cite", null, b.author) : null)));
  const built = items.filter((i) => i.status === "built").length, prog = items.filter((i) => i.status === "in progress").length;
  fill(page, h("div.ath-pagehead.lib-head", null, h("h2", null, "The Library"), h("p.lib-lede", null, `Every idea in one room: ${items.length} in all, ${built} built, ${prog} in progress. Curated from the chats with the Grok bots, the Nov 9 brief, the Drive idea lists and the pillars, beside everything kept here.`), q),
    feat.length ? h("section.lib-feat", { "aria-label": "Best ideas" }, h("h2", null, `Best of: the top ${feat.length}`), h("p.lib-lede", null, "Editor's picks, each with a line on why it earns its place."), h("div.lib-feat-row", null, ...feat.map((i, k) => { const c = card(i, { feat: true }); c.prepend(h("span.lib-rank", null, String(k + 1).padStart(2, "0"))); return c; }))) : null,
    h("section.lib-filters", { "aria-label": "Filters" }, chips("Theme", THEMES.map((t) => [t, t]), "theme"), chips("Status", STATUS.map((s) => [s, s]), "status"), chips("Source", KINDS, "kind"), rwChips()),
    h("div.lib-tools", null, h("button.btn.lib-sparkbtn", { type: "button", onclick: sparkMe }, "Spark me"), h("button.btn.quiet", { type: "button", onclick: () => page.querySelector(".lib-otd").scrollIntoView({ behavior: "smooth" }) }, "On this day"), h("button.btn.quiet", { type: "button", onclick: () => { const r = filterItems(items, f); const a = h("a", { href: URL.createObjectURL(new Blob([toMarkdown(r, "Athenaeum Library" + (r.length < items.length ? " (filtered)" : ""))], { type: "text/markdown" })), download: `athenaeum-library_${tday}.md` }); document.body.append(a); a.click(); a.remove(); ctx.toast && ctx.toast(`Exported ${r.length} ideas as Markdown.`); } }, "Export Markdown")), sparkBox,
    qSec, otdSec, mapSec, h("section.lib-when", null, h("h2", null, "When they came up"), timeline), count, list, quoteSec, knowledge);
  paintList();
  if (st.libScroll) { st.libScroll = false; setTimeout(() => page.scrollTo({ top: Math.max(0, page.querySelector(".lib-count").offsetTop - 70), behavior: ctx.calm ? "auto" : "smooth" }), 60); }
  if (st.libFocus) { const id = st.libFocus; st.libFocus = null; const el = page.querySelector("#lib-" + CSS.escape(id)) || page.querySelector("#lib-" + CSS.escape("v-" + id)); if (el) { el.classList.add("lib-hit"); setTimeout(() => el.scrollIntoView({ block: "center", behavior: ctx.calm ? "auto" : "smooth" }), 60); } }
}
