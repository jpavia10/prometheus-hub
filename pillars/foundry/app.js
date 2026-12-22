/* Foundry (Claude, 2026-11-13): inventions turned into builds. The drawing board is every idea tagged as an invention in Athenaeum (read
   from this browser's Athenaeum, or the ideas it ships); starting a build makes a project here that moves through six stages with its
   parts, their cost, a log and the one next step. Athenaeum's records are only read. Every board idea also carries a
   real build state (build-states.js: all 11 inventions cross-checked against the hub and MEMORY.md on 2026-11-14,
   evidence cited per idea). window.FOUNDRY = { STAGES, data } */
(function () {
  "use strict";
  const { $, h, day, toast, need, store, download, pickFile } = PK;
  const S = store("foundry"), app = $("#app"), STAGES = ["Drawing board", "Research", "Design", "Prototype", "Test", "Built"];
  const usd = (n) => "$" + (Math.round(n * 100) / 100).toLocaleString("en-US");
  const ideas = () => { let l = []; try { l = JSON.parse(localStorage.getItem("prometheus.athenaeum.ideas") || "[]"); } catch (e) { l = []; } if (!l.length) l = window.ATHENAEUM_IDEAS || []; return l.filter((i) => !i.archived && (i.tags || []).some((t) => /invent/i.test(t))); };
  const projects = () => S.list("projects");
  const cost = (p) => (p.parts || []).reduce((s, x) => s + (+x.cost || 0), 0);
  const BUILD_STATES = (typeof window !== "undefined" && window.FOUNDRY_BUILD_STATES) || (typeof globalThis !== "undefined" && globalThis.FOUNDRY_BUILD_STATES) || [];
  const stateFor = (i) => BUILD_STATES.find((r) => (i.id && r.id === i.id) || r.title === i.title || (r.altTitle && r.altTitle === i.title)) || null;
  /* the drafting table (2026-11-24 revamp): builds first, then the drawing board in its own order; one of them is on the table */
  let focusIx = 0, focusAt = Date.now();
  const table = () => { const D = window.FOUNDRY.data(); return [...D.projects.slice().sort((a, b) => b.stage - a.stage).map((p) => ({ t: p.title, s: p.stage, next: p.next, project: p })), ...D.board.map((i) => ({ t: i.title, s: 0, idea: i }))]; };
  /* 2026-12-17 (task-level probe): the drawing a person put on the table stays there after a reload, kept by its idea's id for this
     tab's session only: looking writes nothing to the device (FOUNDRY-2) */
  const TABLE_KEY = "prometheus.foundry.onTable";
  const seen = { get: () => { try { return sessionStorage.getItem(TABLE_KEY); } catch (_) { return null; } }, set: (v) => { try { if (v) sessionStorage.setItem(TABLE_KEY, v); else sessionStorage.removeItem(TABLE_KEY); } catch (_) { /* private mode */ } } };
  let restored = false;
  const restore = () => { if (restored) return; restored = true; const want = seen.get(); if (!want) return; const k = table().findIndex((x) => x.idea && x.idea.id === want); if (k >= 0) focusIx = k; };
  const focus = (i, user) => { if (i == null) { restore(); return focusIx; } restore(); const n = table().length || 1; focusIx = ((i % n) + n) % n; focusAt = Date.now(); if (user) { const it = table()[focusIx]; seen.set(it && it.idea ? it.idea.id : null); paintTable(); } if (typeof Event === "function" && typeof dispatchEvent === "function") dispatchEvent(new Event("pk:store")); return focusIx; };
  window.FOUNDRY = { STAGES, table, focus, since: () => focusAt, shelve: (id) => { const p = projects().find((x) => x.id === id); if (p) shelve(p); }, start: (id) => { const i = ideas().find((x) => x.id === id); if (!i) return; startBuild(i); const ix = table().findIndex((x) => x.project && x.project.ideaId === id); if (ix >= 0) focus(ix, true); }, step: (id, d) => { const p = projects().find((x) => x.id === id); if (!p) return; const s2 = Math.max(0, Math.min(STAGES.length - 1, p.stage + d)); if (s2 === p.stage) return; S.update("projects", p.id, { stage: s2, log: log(p, (d > 0 ? "Moved to " : "Back to ") + STAGES[s2]) }); paint(); }, data: () => { const P = projects(), started = new Set(P.map((p) => p.ideaId).filter(Boolean)); return { STAGES, projects: P, board: ideas().filter((i) => !started.has(i.id)).map((i) => { const st = stateFor(i); return { ...i, buildState: st ? st.state : "concept", buildEvidence: st ? st.evidence : "" }; }), ideas: ideas(), cost: P.reduce((s, p) => s + cost(p), 0) }; } };
  app.innerHTML = `
    <section class="table-wrap"><div class="glass table-panel"><div id="y-table"></div></div></section>
    <section class="grid">
      <div class="glass span-12"><h2>The honest count</h2><div id="y-plate"></div></div>
      <div class="glass span-12"><h2>On the bench</h2><div id="y-bench"></div></div>
      <div class="glass span-12"><h2>The wall</h2><p class="sub">Every idea you tagged as an invention in Athenaeum, as a drawing on the wall. Put one on the table to see it drawn; starting a build keeps the idea as it is and links back to it.</p><div id="y-board"></div></div>
      <div class="glass span-12"><h2>Start from scratch</h2>
        <form class="form" id="y-form"><label class="f wide">What it is<input name="title" required maxlength="120"></label>
          <label class="f wide">The first next step<input name="next" maxlength="160" placeholder="The one thing that moves it forward"></label><button class="btn" type="submit">Start the build</button></form></div>
    </section>`;
  const log = (p, text) => [...(p.log || []), { date: day(), text }];
  const readForgeAssignments = () => {
    try {
      const raw = localStorage.getItem("prometheus.forge.assignments");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) { return []; }
  };
  const findForgeMatch = (p) => {
    const norm = (v) => String(v || "").trim().toLowerCase();
    return readForgeAssignments().find((a) =>
      a && ((a.foundryId && String(a.foundryId) === String(p.id)) || (a.title && norm(a.title) === norm(p.title)))
    ) || null;
  };
  function renderLinkBadges(p) {
    if (typeof window === "undefined" || !window.PLinks) return null;
    const links = window.PLinks.forRecord("foundry", p.id);
    if (!links.length) return null;
    return h("div.row-actions", { "data-links-for": p.id, style: "margin-top:6px;gap:6px;flex-wrap:wrap" },
      ...links.map((lk) => {
        const res = window.PLinks.resolve(lk);
        const outbound = lk.fromPillar === "foundry" && String(lk.fromId) === String(p.id);
        const peer = outbound ? res.to : res.from;
        const rawTitle = peer.title || lk.label || peer.id;
        const shortTitle = rawTitle.length > 42 ? rawTitle.slice(0, 41).trim() + "…" : rawTitle;
        const st = peer.status && peer.status !== "active" ? ` (${peer.status})` : "";
        const href = peer.pillar === "athenaeum"
          ? `../athenaeum/#idea/${encodeURIComponent(peer.id)}`
          : `../${encodeURIComponent(peer.pillar)}/`;
        return h("a.chip.link-badge", {
          href,
          "data-link-id": lk.id,
          "data-kind": lk.kind,
          "data-peer": peer.pillar,
          style: "text-decoration:none;max-width:100%;overflow:hidden;text-overflow:ellipsis",
          title: `${lk.kind}: ${peer.pillar} · ${rawTitle}${st}`,
        }, `${lk.kind} · ${peer.pillar}: ${shortTitle}${st}`);
      })
    );
  }
  function sendToForge(p) {
    const handoff = { pillar: "forge", title: p.title, foundryId: p.id };
    try { sessionStorage.setItem("prometheus.handoff", JSON.stringify(handoff)); } catch (_) { /* sessionStorage optional */ }
    const match = findForgeMatch(p);
    if (typeof window !== "undefined" && window.PLinks && match && match.id) {
      window.PLinks.link({ fromPillar: "foundry", fromId: p.id, toPillar: "forge", toId: match.id, kind: "handoff-to", label: p.title });
    }
    if (window.PB && PB.events) PB.events.publish({ type: "build.handoff", pillar: "foundry", ref: p.id, title: `${p.title} -> Forge` });
    toast("Handed off to Forge");
    paint();
    try {
      if (typeof location !== "undefined" && location) location.href = "../forge/";
    } catch (_) { /* navigation optional */ }
  }
  function card(p) {
    const parts = p.parts || [], tot = cost(p), have = parts.filter((x) => x.have).length;
    const step = (d) => h("button.btn.quiet.small", { type: "button", disabled: d < 0 ? p.stage <= 0 : p.stage >= STAGES.length - 1, onclick: () => { const s = p.stage + d; S.update("projects", p.id, { stage: s, log: log(p, (d > 0 ? "Moved to " : "Back to ") + STAGES[s]) }); if (window.PB && PB.events) PB.events.publish({ type: "build.stage", pillar: "foundry", ref: p.id, title: `${p.title}: ${STAGES[s]}` }); paint(); } }, d < 0 ? "◀" : "▶");
    const pname = h("input", { placeholder: "Part or material", maxlength: "80", "aria-label": "Part or material" }), pcost = h("input", { type: "number", min: "0", step: "0.01", placeholder: "Cost $", "aria-label": "Part cost in dollars" }), next = h("input", { value: p.next || "", maxlength: "160", placeholder: "The one next step" });
    return h("div", { "data-project-id": p.id, style: "padding:12px 0;border-bottom:1px solid rgba(255,255,255,.08)" },
      h("div.kv", null, h("span", null, h("b", null, p.title), h("br"), h("span.stat-s", null, `${STAGES[p.stage]} · started ${p.started}${p.ideaId ? " · from Athenaeum" : ""}`)), h("span", null, step(-1), " ", step(1))),
      renderLinkBadges(p),
      h("a.btn.quiet.small", {href:"design/?project="+encodeURIComponent(p.id)}, "Open design journal"),
      h("div.bar-mini", null, h("i", { style: `width:${(p.stage / (STAGES.length - 1)) * 100}%` })),
      h("form.form", { style: "margin-top:8px", onsubmit: (e) => { e.preventDefault(); S.update("projects", p.id, { next: next.value.trim(), log: log(p, "Next: " + next.value.trim()) }); toast("Next step saved"); paint(); } }, h("label.f.wide", null, "Next step", next), h("button.btn.quiet.small", { type: "submit" }, "Save")),
      h("div", { style: "margin-top:6px" }, ...parts.map((x, k) => h("div.kv", null, h("label", null, h("input", { type: "checkbox", ...(x.have ? { checked: "" } : {}), onchange: (e) => { const l = [...parts]; l[k] = { ...x, have: e.target.checked }; S.update("projects", p.id, { parts: l }); paint(); } }), " ", x.name), h("span", null, h("span.stat-s", null, x.cost ? usd(+x.cost) + " " : ""),
        h("button.btn.quiet.small", { type: "button", "aria-label": "Remove the part " + x.name, onclick: () => {   // a typo'd part can go (Muse, 12 Dec 2026), with Undo
          const l = parts.filter((_, j) => j !== k); S.update("projects", p.id, { parts: l }); paint();
          toast(`Removed ${x.name}`, 6000, () => { const now = (S.list("projects").find((q) => q.id === p.id) || {}).parts || []; const back = [...now]; back.splice(Math.min(k, back.length), 0, x); S.update("projects", p.id, { parts: back }); paint(); }); } }, "×"))))),
      h("form.form", { onsubmit: (e) => { e.preventDefault(); if (!pname.value.trim()) return need(pname, "Name the part or material first");
        const c = pcost.value === "" ? 0 : +pcost.value;   // Muse, 12 Dec 2026: a negative cost was dropped silently and a nine-digit cost went in as typed
        if (!Number.isFinite(c) || c < 0) return need(pcost, "A cost is $0 or more");
        if (c > 100000) return need(pcost, "Over 100,000 for one part: check the amount");
        S.update("projects", p.id, { parts: [...parts, { name: pname.value.trim(), cost: c, have: false }] }); paint(); } }, h("label.f", null, "Part", pname), h("label.f", null, "Cost", pcost), h("button.btn.quiet.small", { type: "submit" }, "Add part")),
      h("div.row-actions", { style: "margin-top:8px;justify-content:space-between;align-items:center" },
        h("p.stat-s", { style: "margin:0" }, `${parts.length} parts · ${have} in hand · ${usd(tot)}${(p.log || []).length ? " · last: " + p.log[p.log.length - 1].text : ""}`),
        h("span.row-actions", null, h("button.btn.quiet.small", { type: "button", "data-action": "shelve", onclick: () => shelve(p) }, "Off the bench"), h("button.btn.quiet.small", { type: "button", "data-action": "send-forge", onclick: () => sendToForge(p) }, "Send to Forge"))));
  }
  const linkFromAthenaeum = (ideaId, projectId, label) => {
    if (ideaId && projectId && typeof window !== "undefined" && window.PLinks) {
      window.PLinks.link({ fromPillar: "athenaeum", fromId: ideaId, toPillar: "foundry", toId: projectId, kind: "builds-from", label });
    }
  };
  /* The wall is grouped by theme, read off each idea's own Athenaeum tags — order fixed, anything unmatched stays on the board. */
  const THEMES = [
    { name: "Deep speculation", re: /speculative|moonshot|far.future/i },
    { name: "Sky & space", re: /space|hypersonic|aircraft|propulsion|plasma/i },
    { name: "Compute & agents", re: /comput|distributed|gpu|artificial|\bai\b|agent|health/i },
    { name: "Earth & field systems", re: /environment|ocean|agricultur|biotech|mining|land|irrigation|waste|insect|climate/i },
  ];
  const themeFor = (i) => { const tags = (i.tags || []).join(" "); const t = THEMES.find((x) => x.re.test(tags)); return t ? t.name : "On the board"; };
  /* A build started by mistake could not be taken back (22 Dec 2026): the board's first button starts a build, a project had no way
     off the bench, and its idea left the wall for good. Starting now offers Undo, and every build can be put back on the wall from
     its card (its parts and log go with it; the idea in Athenaeum was never touched). */
  const unlinkAthenaeum = (p) => { try { if (window.PLinks && PLinks.forRecord) for (const lk of PLinks.forRecord("foundry", p.id)) if (lk.kind === "builds-from" && PLinks.unlink) PLinks.unlink(lk.id); } catch (_) { /* links are optional */ } };
  const shelve = (p, ask = true) => {
    if (ask && !confirm(`Take “${p.title}” off the bench?${(p.parts || []).length ? ` Its ${(p.parts || []).length} parts and log go with it.` : ""}${p.ideaId ? " The idea goes back on the wall." : ""}`)) return;
    const keep = { ...p }; S.remove("projects", p.id); unlinkAthenaeum(p); paint();
    toast(`${p.title} is off the bench`, 6000, () => { const { id, ...rest } = keep; const back = S.add("projects", rest); if (keep.ideaId) linkFromAthenaeum(keep.ideaId, back && back.id, keep.title); paint(); });
  };
  const startBuild = (i) => { const p = S.add("projects", { title: i.title, ideaId: i.id, stage: 1, next: "", parts: [], started: day(), log: [{ date: day(), text: "Started from the idea kept " + (i.created || "") }] }); linkFromAthenaeum(i.id, p && p.id, i.title); if (window.PB && PB.events) PB.events.publish({ type: "build.started", pillar: "foundry", ref: p.id, title: p.title }); paint(); toast("On the bench", 6000, () => shelve(p, false)); };
  /* one drawing in the wall's index: number, title, state, its themes; a tap puts it on the table */
  function wallRow(i, n) {
    const tags = (i.tags || []).filter((t) => !/invent/i.test(t)).slice(0, 3), at = () => { const ix = table().findIndex((x) => x.idea && x.idea.id === i.id); focus(ix < 0 ? 0 : ix, true); const st = document.querySelector(".pk-stage"); if (st) st.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); };
    return h("article.wall-row", { "data-idea": i.id },
      h("button.btn.quiet.small", { type: "button", onclick: () => startBuild(i) }, "Start the build"),   // first in the markup (the board's first button starts a build), shown last
      h("button.wall-pick", { type: "button", onclick: at, "aria-label": `Put ${i.title} on the drafting table` },
        h("span.sheet-dwg", null, "DWG-" + String(n).padStart(2, "0")), h("b.wall-title", null, i.title),
        h("span.wall-meta", null, String(i.buildState || "concept").toUpperCase() + (tags.length ? " · " + tags.join(" · ") : ""))));
  }
  /* the panel under the table: every drawing as a chip, and the one on the table in full */
  function paintTable() {
    const box = $("#y-table"); if (!box) return; restore(); const T = table(), ix = Math.min(focusIx, Math.max(0, T.length - 1)), it = T[ix];
    if (!it) { box.replaceChildren(h("h2", null, "On the drafting table"), h("p.empty", null, "No ideas tagged invention in Athenaeum yet.")); return; }
    const kind = window.FOUNDRY_DWG ? FOUNDRY_DWG.forTitle(it.t) : null, n = ix + 1;
    const chips = h("div.dwg-strip", { role: "tablist", "aria-label": "Drawings" }, ...T.map((x, j) => h("button.dwg-chip" + (j === ix ? ".on" : "") + (x.project ? ".built" : ""), { type: "button", role: "tab", "aria-selected": String(j === ix), title: x.t, onclick: () => focus(j, true) }, String(j + 1).padStart(2, "0"))));
    const nav = h("div.table-nav", null, h("button.btn.quiet.small", { type: "button", "aria-label": "Previous drawing", onclick: () => focus(ix - 1, true) }, "‹"), h("span.table-of", null, `${n} of ${T.length}`), h("button.btn.quiet.small", { type: "button", "aria-label": "Next drawing", onclick: () => focus(ix + 1, true) }, "›"));
    const i = it.idea, p = it.project;
    box.replaceChildren(
      h("header.table-head", null, h("h2", null, "On the drafting table"), nav), chips,
      h("article.table-sheet", null,
        h("div.sheet-top", null, h("span.sheet-dwg", null, "DWG-" + String(n).padStart(2, "0")), h("span.sheet-stamp", null, p ? STAGES[p.stage].toUpperCase() : String((i && i.buildState) || "concept").toUpperCase())),
        h("h3.sheet-title", null, it.t),
        kind && kind.note ? h("p.table-note", null, kind.note, h("span.dim", null, " The drawing is Claude's concept sketch from your words, not a design.")) : null,
        i && i.body && !/^Example note\b/.test(i.body) ? h("div.spec", null, h("span.spec-k", null, "The idea, in your words"), h("p.spec-v", null, i.body)) : null,   // the example set's placeholder word lists are not his words (Athenaeum hides them too)
        i && i.buildEvidence ? h("div.spec", null, h("span.spec-k", null, "Build check: the record"), h("p.spec-v dim", null, i.buildEvidence)) : null,
        p ? h("div.spec", null, h("span.spec-k", null, "On the bench"), h("p.spec-v", null, `${STAGES[p.stage]} · started ${p.started}${p.next ? " · next: " + p.next : ""}`)) : null,
        h("div.sheet-foot", null, i ? h("button.btn.small", { type: "button", onclick: () => startBuild(i) }, "Start the build") : h("a.btn.quiet.small", { href: "#y-bench" }, "To the bench"),
          i && i.id ? h("a.btn.quiet.small", { href: `../athenaeum/#idea/${encodeURIComponent(i.id)}` }, "The idea in Athenaeum") : null)));
    const on = chips.querySelector(".on"); if (on) requestAnimationFrame(() => { chips.scrollLeft = Math.max(0, on.offsetLeft - chips.clientWidth / 2 + on.offsetWidth / 2); });   // the chip on the table is in view
  }
  function paint() {
    const D = window.FOUNDRY.data();
    const shipped = D.projects.filter((p) => p.stage >= STAGES.length - 1).length;
    const inProgress = D.projects.length - shipped;
    const stageCount = (ix) => D.projects.filter((p) => p.stage === ix).length;
    $("#y-plate").replaceChildren(
      h("div.plate", null,
        h("div.plate-cell", null, h("span.plate-v", null, String(shipped)), h("span.plate-k", null, "Shipped")),
        h("div.plate-cell", null, h("span.plate-v", null, String(inProgress)), h("span.plate-k", null, "In progress")),
        h("div.plate-cell hot", null, h("span.plate-v", null, String(D.board.length)), h("span.plate-k", null, "Concept — on the wall"))),
      h("div.ruler", { "aria-hidden": "true" },
        h("span.ruler-tick on", null, h("b", null, String(D.board.length)), "Concept"),
        ...STAGES.map((s, ix) => h("span.ruler-tick" + (stageCount(ix) ? " on" : ""), null, h("b", null, String(stageCount(ix))), s))),
      h("p.plate-note", null, "The count is the design: every sheet on the wall below carries its build state and the check that set it, cited on the sheet. Nothing here is called built until it is — a sheet leaves the wall only when a build actually starts."));
    paintTable();
    $("#y-bench").replaceChildren(...(D.projects.length ? D.projects.sort((a, b) => b.stage - a.stage).map(card) : [h("div.bench-clear", null, h("span.bench-stamp", null, "Bench clear"), h("p", null, "Nothing is being built right now — the bench is empty on purpose, not by accident. When a sheet leaves the wall, its build lands here with parts, cost and the one next step."))]));
    if (!D.board.length) {
      $("#y-board").replaceChildren(h("p.empty", null, D.ideas.length ? "Every invention is on the bench." : "No ideas tagged invention in Athenaeum yet."));
    } else {
      const groups = new Map();
      D.board.forEach((i, ix) => { const t = themeFor(i); if (!groups.has(t)) groups.set(t, []); groups.get(t).push({ i, n: D.projects.length + ix + 1 }); });
      const nodes = [];
      for (const [name, items] of groups) {
        nodes.push(h("div.wall-group", null, h("span.wall-group-name", null, name), h("span.wall-group-n", null, items.length + (items.length === 1 ? " sheet" : " sheets"))));
        nodes.push(h("div.wall-list", null, ...items.map(({ i, n }) => wallRow(i, n))));
      }
      $("#y-board").replaceChildren(...nodes);
    }
  }
  $("#y-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const ideaId = f.dataset.ideaId ? String(f.dataset.ideaId).trim() : null;
    const title = f.title.value.trim();
    const p = S.add("projects", { title, ideaId, stage: 0, next: f.next.value.trim(), parts: [], started: day(), log: [{ date: day(), text: ideaId ? "Started from Athenaeum handoff" : "Started" }] });
    linkFromAthenaeum(ideaId, p && p.id, title);
    if (window.PB && PB.events) PB.events.publish({ type: "build.started", pillar: "foundry", ref: p.id, title: p.title });
    delete f.dataset.ideaId;
    f.reset();
    toast("On the bench");
    paint();
  });
  try {
    const raw = sessionStorage.getItem("prometheus.handoff");
    if (raw) {
      const handoff = JSON.parse(raw);
      if (handoff && handoff.pillar === "foundry") {
        sessionStorage.removeItem("prometheus.handoff");
        const f = $("#y-form");
        f.title.value = String(handoff.title || "").slice(0, 120);
        f.next.value = String(handoff.text || "").slice(0, 160);
        if (handoff.ideaId) f.dataset.ideaId = String(handoff.ideaId);
        toast("Routed from Athenaeum — ready to start build");
      }
    }
  } catch (e) { /* sessionStorage optional */ }
  $("#export").onclick = () => download(`foundry_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };
  paint();

  /* Stage-Gate Exit Checklist & Bench Postmortem Failure Log */
  (function mountFoundryGates() {
    const host = $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#y-gates-v2")) return;
    const LOG_KEY = "prometheus.foundry.postmortemsV1";
    const rd = () => { try { return JSON.parse(localStorage.getItem(LOG_KEY) || "[]") || []; } catch (_) { return []; } };
    const wr = (v) => { try { localStorage.setItem(LOG_KEY, JSON.stringify(v)); } catch (_) {} };
    const sec = h("section.glass.span-12", { id: "y-gates-v2", style: "margin-top:14px" });
    (host.querySelector(":scope > section.grid") || host).appendChild(sec);   // its own tab, not under every tab (Muse, 12 Dec 2026)
    const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));   // typed text is text, never markup
    function render() {
      const list = rd();
      sec.innerHTML = `<h2>Stage-Gate Exit Criteria &amp; Bench Failure Log</h2>
        <p class="stat-s">Before promoting a build from Prototype → Shipped, verify zero console errors, offline resilience, and mobile fit; record dead-end experiments below so lessons persist.</p>
        <form class="form" id="yf-pm-form" style="margin-top:8px">
          <label class="f">Build / Experiment<input name="build" required maxlength="80" placeholder="e.g. Sensor enclosure v1"></label>
          <label class="f wide">What failed &amp; lesson kept<input name="lesson" required maxlength="180" placeholder="e.g. PLA warped in sun -> switch to ASA/PETG"></label>
          <button class="btn quiet small" type="submit">Log Lesson</button>
        </form>
        <div style="margin-top:8px;display:grid;gap:6px">${list.map((r, i) => `<div class="kv"><span><b>${esc(r.build)}</b> — <span class="stat-s">${esc(r.lesson)}</span></span><button type="button" class="btn quiet small" data-pdel="${i}" aria-label="Delete the lesson on ${esc(r.build)}">×</button></div>`).join("")}</div>`;
      sec.querySelector("#yf-pm-form").onsubmit = (e) => {
        e.preventDefault(); const f = e.target, n = rd(), build = f.build.value.trim(), lesson = f.lesson.value.trim();
        if (!build) return need(f.build, "Name the build or experiment first");
        if (!lesson) return need(f.lesson, "Write what failed and the lesson kept");
        if (n.some((r) => r.build === build && r.lesson === lesson)) return need(f.lesson, "That lesson is already in the log");   // a double tap no longer logs it twice
        n.unshift({ build, lesson, at: day() });
        wr(n); render(); toast("Bench lesson recorded");
      };
      sec.querySelectorAll("[data-pdel]").forEach((b) => { b.onclick = () => { const n = rd(), k = +b.dataset.pdel, gone = n[k]; n.splice(k, 1); wr(n); render();
        toast("Lesson deleted", 6000, () => { const m = rd(); m.splice(Math.min(k, m.length), 0, gone); wr(m); render(); }); }; });
    }
    render();
  })();
})();
