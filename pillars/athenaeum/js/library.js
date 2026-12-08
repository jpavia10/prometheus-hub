/* Athenaeum Library (Grok, 2026-12-07): every idea in one reading room. The curated catalog (data/ideas-curated.js: chats with his
   Grok bots, his Nov 9 brief, his Drive Ideas folder, the built pillars) sits beside the ideas kept in this browser. Filters by theme,
   status and source, one search, featured picks with why, a timeline by month, links to the pillars, and the knowledge shelf (the
   chronicle by era). Pure reading: nothing here writes storage. */
const THEMES = ["AI systems & agents", "Collecting & history", "Apps & interfaces", "Games & stories", "Energy & climate", "Infrastructure & transport", "Space & frontier tech", "Society & policy", "Mind & worldview", "Home & life systems", "Money & work"];
const STATUS = ["idea", "in progress", "built", "dropped"];
const TAGMAP = [[/\b(ai|agent|llm|model|compute|automation|verification|audit)/i, 0], [/coin|numism|collect|history|provenance/i, 1], [/ui|3d|theme|design|software|app|interface|photo/i, 2], [/game|story|fiction|world/i, 3], [/energy|climate|environment|ocean|geoeng|nano|agri|farm|food|water/i, 4], [/road|traffic|freight|car|vehicle|infrastructure|highway|safety/i, 5], [/space|hypersonic|aircraft|propulsion|physics/i, 6], [/policy|tariff|tax|law|justice|govern|politic|geopolit|homeless|student|school|religion|gene|ethic/i, 7], [/philosoph|worldview|conscious|simulation|self|meaning|method|communication/i, 8], [/home|renovation|privacy|health|parent|digital/i, 9], [/finance|money|income|budget|debt/i, 10]];
export const themeOf = (i) => { if (i.theme) return i.theme; const s = (i.tags || []).join(" ") + " " + i.title; for (const [re, k] of TAGMAP) if (re.test(s)) return THEMES[k]; return THEMES[8]; };
export function libraryItems(curated, vault) {
  const out = (curated || []).map((c) => ({ ...c, kind: c.source.startsWith("Drive · Ideas") ? "list" : c.source.startsWith("prometheus-hub") ? "pillar" : c.source.startsWith("Drive · Prometheus") ? "brief" : "chat" }));
  const seen = new Set(out.map((c) => c.title.toLowerCase()));
  for (const i of vault || []) { if (seen.has(String(i.title).toLowerCase())) continue;
    out.push({ id: "v-" + i.id, vaultId: i.id, title: i.title, summary: /^Example note/.test(i.body || "") ? "" : (i.why || i.body || ""), theme: themeOf(i), status: i.status && STATUS.includes(i.status) ? i.status : i.status === "live" || i.status === "parked" ? "idea" : i.status === "done" ? "built" : i.status === "merged" ? "built" : "idea",
      dev: Math.max(1, Math.min(5, Math.round(((i.chain || []).length + 1) / 3))), next: i.origin === "typed" ? "Add a refinement when it moves." : "Revisit and add a refinement.", source: i.origin === "typed" ? "Typed here" : "ChatGPT export (2023–2026)", date: String(i.created || "").slice(0, 10), pillars: [], kind: i.origin === "typed" ? "mine" : "seed", tags: i.tags || [] }); }
  return out;
}
export function filterItems(items, f) {
  const q = String(f.q || "").toLowerCase().trim();
  return items.filter((i) => (!f.theme || i.theme === f.theme) && (!f.status || i.status === f.status) && (!f.kind || i.kind === f.kind) && (!f.month || String(i.date).slice(0, 7) === f.month)
    && (!q || JSON.stringify([i.title, i.summary, i.next, i.theme, i.source, i.tags || []]).toLowerCase().includes(q)));
}
export function byMonth(items) { const m = new Map(); for (const i of items) { const k = String(i.date || "").slice(0, 7); if (!/^\d{4}-\d{2}$/.test(k)) continue; m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])); }
export function eras(chron) {
  const name = (y) => y == null ? "Undated" : y < -500 ? "Deep antiquity" : y < 500 ? "The classical world" : y < 1450 ? "The middle ages" : y < 1750 ? "Early modern" : y < 1900 ? "Revolutions and empires" : y < 1946 ? "The world wars era" : "The modern world";
  const g = new Map(); for (const e of chron) { const n = name(e.year); if (!g.has(n)) g.set(n, []); g.get(n).push(e); } return [...g.entries()];
}
const KINDS = [["chat", "From our chats"], ["brief", "His brief"], ["list", "Top 100 list"], ["pillar", "Built pillars"], ["seed", "ChatGPT export"], ["mine", "Typed here"]];
const MON = (k) => { const d = new Date(k + "-15T12:00:00"); return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }); };

export function paintLibrary(page, ctx) {
  const { h, fill, fmt, go, PILLARS, st } = ctx, f = st.lib || (st.lib = { q: "", theme: "", status: "", kind: "", month: "" });
  const items = libraryItems(window.ATHENAEUM_CURATED, ctx.live), pmap = new Map(PILLARS.map((p) => [p.id, p]));
  const pillLink = (id) => { const p = pmap.get(id) || (id === "hub" ? { name: "Prometheus Hub", route: "" } : null); if (!p) return null; const href = /^https?:/.test(p.route) ? p.route : "../../" + p.route; return h("a.lib-pill", { href }, p.short || p.name); };
  const dots = (n) => h("span.lib-dev", { title: `How developed: ${n} of 5`, "aria-label": `How developed: ${n} of 5` }, ...[1, 2, 3, 4, 5].map((k) => h("i" + (k <= n ? ".on" : ""))));
  const card = (i) => h("article.lib-card", { "data-status": i.status },
    h("div.lib-top", null, h("span.lib-theme", null, i.theme), h("span.lib-status", null, i.status), dots(i.dev || 1), i.score ? h("span.lib-score", { title: "Score on his 2025 list" }, i.score) : null),
    i.vaultId ? h("button.lib-title", { type: "button", onclick: () => go("idea/" + encodeURIComponent(i.vaultId)) }, i.title) : h("h3.lib-title", null, i.title),
    i.summary ? h("p.lib-sum", null, i.summary) : null,
    i.featured ? h("p.lib-why", null, h("b", null, "Why it's a pick: "), i.featured) : null,
    i.next ? h("p.lib-next", null, h("b", null, "Next: "), i.next) : null,
    h("p.lib-src", null, `${i.source} · ${i.date ? fmt(i.date) : "undated"}`, ...(i.pillars || []).map(pillLink)));
  const list = h("div.lib-list"), count = h("p.lib-count", { "aria-live": "polite" });
  const chips = (label, opts, key) => h("div.lib-chips", { role: "group", "aria-label": label }, h("button.ath-chip" + (!f[key] ? ".on" : ""), { type: "button", "aria-pressed": String(!f[key]), onclick: () => { f[key] = ""; paintLibrary(page, ctx); } }, "All"),
    ...opts.map(([v, n]) => { const c = items.filter((i) => i[key === "kind" ? "kind" : key] === v).length; return c ? h("button.ath-chip" + (f[key] === v ? ".on" : ""), { type: "button", "aria-pressed": String(f[key] === v), onclick: () => { f[key] = f[key] === v ? "" : v; paintLibrary(page, ctx); } }, n, h("b", null, c)) : null; }));
  const paintList = () => { const r = filterItems(items, f).sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || String(b.date).localeCompare(String(a.date)));
    count.textContent = `${r.length} of ${items.length} ideas${f.month ? " · " + MON(f.month) : ""}`; fill(list, r.length ? r.slice(0, 400).map(card) : [h("p.empty", null, "Nothing matches.")]); };
  const q = h("input.lib-q", { type: "search", value: f.q, placeholder: "Search every idea", "aria-label": "Search the library", oninput: (e) => { f.q = e.target.value; paintList(); } });
  const months = byMonth(items), maxM = Math.max(1, ...months.map((m) => m[1]));
  const timeline = h("div.lib-time", { role: "group", "aria-label": "When ideas came up, by month" }, ...months.map(([k, n]) => h("button.lib-bar" + (f.month === k ? ".on" : ""), { type: "button", title: `${MON(k)}: ${n}`, "aria-label": `${MON(k)}: ${n} ideas`, onclick: () => { f.month = f.month === k ? "" : k; paintLibrary(page, ctx); } }, h("i", { style: `height:${Math.max(6, Math.round((n / maxM) * 100))}%` }), h("span", null, MON(k)))));
  const feat = items.filter((i) => i.featured);
  const groups = eras(ctx.chron || []);
  const knowledge = h("section.lib-know", { "aria-label": "Knowledge: the chronicle by era" }, h("h2", null, "Knowledge"), h("p.lib-lede", null, `${(ctx.chron || []).length} history entries as cause, event and consequence, by era. Each opens on the chronicle arm.`),
    ...groups.map(([n, es]) => h("details.lib-era", null, h("summary", null, n, h("b", null, es.length)), h("div.lib-era-list", null, ...es.map((e) => h("button.ath-hit", { type: "button", onclick: () => go("event/" + e.id) }, h("b", null, e.name || e.event), h("small", null, `${e.date || ""}${e.civilization ? " · " + e.civilization : ""}`)))))),
    h("p", null, h("button.ath-chip", { type: "button", onclick: () => go("shelf", true) }, "Reading shelf"), " ", h("button.ath-chip", { type: "button", onclick: () => go("chronicle", true) }, "Walk the chronicle")));
  const built = items.filter((i) => i.status === "built").length, prog = items.filter((i) => i.status === "in progress").length;
  fill(page, h("div.ath-pagehead.lib-head", null, h("h2", null, "The Library"), h("p.lib-lede", null, `Every idea in one room: ${items.length} in all, ${built} built, ${prog} in progress. Curated from the chats with the Grok bots, the Nov 9 brief, the Drive idea lists and the pillars, beside everything kept here.`), q),
    feat.length ? h("section.lib-feat", { "aria-label": "Best ideas" }, h("h2", null, "Best ideas"), h("div.lib-feat-row", null, ...feat.map(card))) : null,
    h("section.lib-filters", { "aria-label": "Filters" }, chips("Theme", THEMES.map((t) => [t, t]), "theme"), chips("Status", STATUS.map((s) => [s, s]), "status"), chips("Source", KINDS, "kind")),
    h("section.lib-when", null, h("h2", null, "When they came up"), timeline), count, list, knowledge);
  paintList();
}
