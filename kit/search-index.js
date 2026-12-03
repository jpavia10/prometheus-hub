/* Prometheus Universal Cross-Pillar Search & Command Indexer (Expedition WP3 / IMP-09)
   Client-side, zero-dependency search engine indexing pillars.json, pillar.json manifests,
   PB.deadlines, PB.events, and PLinks for instant Cmd+K Hub navigation. */
(function () {
  "use strict";

  function norm(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function buildIndex(opts) {
    const o = opts || {};
    const items = [];

    // 1. Registry pillars
    const pillars = Array.isArray(o.pillars) ? o.pillars : [];
    for (const p of pillars) {
      if (!p || !p.id) continue;
      items.push({
        kind: "pillar",
        id: `pillar:${p.id}`,
        pillar: p.id,
        title: p.name || p.id,
        subtitle: p.what || "",
        route: p.route || p.home || p.live || "",
        keywords: norm([p.id, p.name, p.shortName, p.category, p.what].join(" ")),
      });
    }

    // 2. Pillar manifests (commands, records, owns)
    const manifests = Array.isArray(o.manifests) ? o.manifests : [];
    for (const m of manifests) {
      if (!m || !m.id) continue;
      for (const cmd of m.commands || []) {
        items.push({
          kind: "command",
          id: `cmd:${m.id}:${cmd.id || cmd.label}`,
          pillar: m.id,
          title: `${m.name || m.id}: ${cmd.label || cmd.id}`,
          subtitle: m.mission || "",
          route: (m.route || `pillars/${m.id}/`) + (cmd.open ? `#${cmd.open}` : ""),
          keywords: norm([m.id, m.name, cmd.id, cmd.label, ...(cmd.words || [])].join(" ")),
        });
      }
    }

    // 3. Runtime deadlines (PB.deadlines)
    const deadlines = Array.isArray(o.deadlines) ? o.deadlines : [];
    for (const d of deadlines) {
      if (!d || !d.title) continue;
      items.push({
        kind: "deadline",
        id: `deadline:${d.id || d.title}`,
        pillar: d.pillar || d.source || "kairos",
        title: d.title,
        subtitle: d.due ? `Due ${d.due}` : "Deadline",
        route: d.href || `pillars/${d.pillar || "kairos"}/`,
        keywords: norm([d.title, d.pillar, d.source, d.due, d.note].join(" ")),
      });
    }

    // 4. Runtime events (PB.events)
    const events = Array.isArray(o.events) ? o.events : [];
    for (const e of events) {
      if (!e || !e.title) continue;
      items.push({
        kind: "event",
        id: `event:${e.id || e.at}`,
        pillar: e.pillar || "hub",
        title: e.title,
        subtitle: `${e.type || "event"} · ${(e.at || "").slice(0, 10)}`,
        route: `pillars/${e.pillar || ""}/`,
        keywords: norm([e.title, e.type, e.pillar, e.ref].join(" ")),
      });
    }

    // 5. Cross-pillar links (PLinks)
    const links = Array.isArray(o.links) ? o.links : [];
    for (const l of links) {
      if (!l) continue;
      items.push({
        kind: "link",
        id: `link:${l.id || `${l.fromPillar}:${l.toPillar}`}`,
        pillar: l.fromPillar || "hub",
        title: l.label || `${l.fromPillar} -> ${l.toPillar}`,
        subtitle: `${l.fromPillar}/${l.fromId || ""} ↔ ${l.toPillar}/${l.toId || ""}`,
        route: `pillars/${l.toPillar || l.fromPillar}/`,
        keywords: norm([l.label, l.kind, l.fromPillar, l.toPillar, l.fromId, l.toId].join(" ")),
      });
    }

    return items;
  }

  function query(index, rawQuery, limit = 12) {
    const q = norm(rawQuery);
    if (!q) return (index || []).slice(0, limit);
    const tokens = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const item of index || []) {
      const titleN = norm(item.title);
      const hay = item.keywords || `${titleN} ${norm(item.subtitle)}`;
      let score = 0;
      let matchedAll = true;
      for (const tok of tokens) {
        if (titleN === tok) score += 100;
        else if (titleN.startsWith(tok)) score += 60;
        else if (titleN.includes(tok)) score += 35;
        else if (hay.includes(tok)) score += 15;
        else { matchedAll = false; break; }
      }
      if (!matchedAll) continue;
      if (item.kind === "pillar") score += 12;
      else if (item.kind === "command") score += 8;
      else if (item.kind === "deadline") score += 6;
      scored.push({ ...item, score });
    }
    scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
    return scored.slice(0, limit);
  }

  const PSearch = { buildIndex, query, norm };
  if (typeof window !== "undefined") window.PSearch = PSearch;
  if (typeof globalThis !== "undefined") globalThis.PSearch = PSearch;
})();
