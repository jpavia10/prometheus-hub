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
  /* Speed (23 Dec 2026, round 2): the room and the table read FOUNDRY.data() on every frame, and each read parsed Athenaeum's whole
     list and every build again. The inventions are read once until something is saved (pk:store), another tab changes them (storage)
     or the page comes back; data() is rebuilt only when that or the builds themselves change. */
  let ver = 0; const bump = () => { ver++; };
  if (typeof addEventListener === "function") { addEventListener("pk:store", bump); addEventListener("storage", bump); addEventListener("pageshow", bump); }
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("visibilitychange", bump);
  let ideasMemo = null, ideasVer = -1;
  const ideas = () => { if (ideasMemo && ideasVer === ver) return ideasMemo; let l = []; try { l = JSON.parse(localStorage.getItem("prometheus.athenaeum.ideas") || "[]"); } catch (e) { l = []; } if (!l.length) l = window.ATHENAEUM_IDEAS || []; ideasVer = ver; return (ideasMemo = l.filter((i) => !i.archived && (i.tags || []).some((t) => /invent/i.test(t)))); };
  const projects = () => S.list("projects");
  const cost = (p) => (p.parts || []).reduce((s, x) => s + (+x.cost || 0), 0);
  const BUILD_STATES = (typeof window !== "undefined" && window.FOUNDRY_BUILD_STATES) || (typeof globalThis !== "undefined" && globalThis.FOUNDRY_BUILD_STATES) || [];
  const stateFor = (i) => BUILD_STATES.find((r) => (i.id && r.id === i.id) || r.title === i.title || (r.altTitle && r.altTitle === i.title)) || null;
  /* the drafting table (2026-11-24 revamp): builds first, then the drawing board in its own order; one of them is on the table */
  let focusIx = 0, focusAt = Date.now();
  /* Round 2 (23 Dec 2026): every invention keeps one drawing number. The table runs in that order: each invention from Athenaeum in its
     own place, as its build once one is started (so a build started from drawing 02 is still drawing 02), then the builds started
     from scratch. Before, builds were moved to the front and renumbered (02 became DWG-01). */
  const table = () => window.FOUNDRY.data().sheets;
  /* 2026-12-17 (task-level probe): the drawing a person put on the table stays there after a reload, kept by its idea's id for this
     tab's session only: looking writes nothing to the device (FOUNDRY-2) */
  const TABLE_KEY = "prometheus.foundry.onTable";
  const seen = { get: () => { try { return sessionStorage.getItem(TABLE_KEY); } catch (_) { return null; } }, set: (v) => { try { if (v) sessionStorage.setItem(TABLE_KEY, v); else sessionStorage.removeItem(TABLE_KEY); } catch (_) { /* private mode */ } } };
  let restored = false;
  const restore = () => { if (restored) return; restored = true; const want = seen.get(), T = table();
    const k = want ? T.findIndex((x) => (x.idea && x.idea.id === want) || (x.project && "p:" + x.project.id === want)) : -1; if (k >= 0) { focusIx = k; return; }
    /* nothing chosen in this tab yet: the build furthest along (and not yet built) is on the table, your own work first */
    let best = -1; T.forEach((x, j) => { if (x.project && x.project.stage < STAGES.length - 1 && (best < 0 || x.project.stage > T[best].project.stage)) best = j; }); if (best >= 0) focusIx = best; };   /* a build on the table is kept too, as "p:" + its id */
  const focus = (i, user) => { if (i == null) { restore(); return focusIx; } restore(); const n = table().length || 1; focusIx = ((i % n) + n) % n; focusAt = Date.now(); if (user) { const it = table()[focusIx]; seen.set(it && it.idea ? it.idea.id : it && it.project ? "p:" + it.project.id : null); paintTable(); } if (typeof Event === "function" && typeof dispatchEvent === "function") dispatchEvent(new Event("pk:store")); return focusIx; };
  /* The second room (22 Dec 2026): every change made on the build sheet under the gold button goes through edit(), which keeps the
     record as it was, writes the change, says in words what changed and offers an Undo that puts the record back exactly. The room
     (room.js) reads FOUNDRY.said() for the line and the gold card. */
  let said = null;
  const remember = (text, undo, ref) => { let used = false; said = { text, ref, at: Date.now(), undo: () => { if (used) return; used = true; said = null; undo(); poke(); } }; return said; };
  const poke = () => { if (typeof Event === "function" && typeof dispatchEvent === "function") dispatchEvent(new Event("pk:store")); };
  const edit = (id, patch, text, ev) => {
    const p = projects().find((x) => x.id === id); if (!p) return null;
    const keep = JSON.parse(JSON.stringify(p));
    S.update("projects", id, patch);
    if (ev && window.PB && PB.events) PB.events.publish({ type: ev, pillar: "foundry", ref: id, title: `${p.title}: ${text}` });
    const follow = () => { const ix = table().findIndex((x) => x.project && x.project.id === id); if (ix >= 0) focusIx = ix; };   // a stage change re-sorts the table: the build stays on it
    remember(text, () => { const { id: _id, ...rest } = keep; if (projects().some((x) => x.id === id)) S.update("projects", id, rest); follow(); paint(); }, id);
    follow(); paint(); poke(); return said;
  };
  const stepTo = (p, d) => { const s2 = Math.max(0, Math.min(STAGES.length - 1, p.stage + d)); if (s2 === p.stage) return null; return edit(p.id, { stage: s2, log: log(p, (d > 0 ? "Moved to " : "Back to ") + STAGES[s2]) }, d > 0 ? (s2 === STAGES.length - 1 ? `${p.title} is built` : `${STAGES[p.stage]} done: on to ${STAGES[s2]}`) : `Back to ${STAGES[s2]}`, "build.stage"); };
  const byId = (id) => projects().find((x) => x.id === id);
  window.FOUNDRY = { STAGES, table, focus, since: () => focusAt, said: () => said, cost, usd,
    shelve: (id) => { const p = byId(id); if (p) shelve(p); },
    start: (id, next) => { const i = ideas().find((x) => x.id === id); if (!i) return null; const p = startBuild(i, next, true); const ix = table().findIndex((x) => x.project && x.project.ideaId === id); if (ix >= 0) focus(ix, true); return p; },
    step: (id, d) => { const p = byId(id); return p ? stepTo(p, d) : null; },
    setNext: (id, text) => { const p = byId(id), t = String(text || "").trim().slice(0, 160); if (!p || !t || t === p.next) return null; return edit(id, { next: t, log: log(p, "Next: " + t) }, `Next step: ${t}`); },
    doneNext: (id) => { const p = byId(id); if (!p || !p.next) return null; return edit(id, { next: "", log: log(p, "Done: " + p.next) }, `Done: ${p.next}. What's next?`); },
    addPart: (id, name, c) => { const p = byId(id), n = String(name || "").trim().slice(0, 80); if (!p || !n) return null; const v = +c || 0; return edit(id, { parts: [...(p.parts || []), { name: n, cost: v, have: false }] }, `Added ${n}${v ? " (" + usd(v) + ")" : ""} to the parts`); },
    havePart: (id, k, have) => { const p = byId(id), x = p && (p.parts || [])[k]; if (!x) return null; const l = [...p.parts]; l[k] = { ...x, have: !!have }; return edit(id, { parts: l }, have ? `${x.name} is in hand` : `${x.name} is back on the list`); },
    dropPart: (id, k) => { const p = byId(id), x = p && (p.parts || [])[k]; if (!x) return null; return edit(id, { parts: p.parts.filter((_, j) => j !== k) }, `Took ${x.name} off the parts`); },
    /* a build that is not on the wall: its name and, if you know it, the first step (the room's "Start from scratch") */
    fresh: (title, next) => { const t = String(title || "").trim().slice(0, 120), n = String(next || "").trim().slice(0, 160); if (!t) return null; const p = S.add("projects", { title: t, ideaId: null, stage: 0, next: n, parts: [], started: day(), log: [{ date: day(), text: "Started" }] }); if (window.PB && PB.events) PB.events.publish({ type: "build.started", pillar: "foundry", ref: p.id, title: p.title }); remember(`Started: ${t} is on the bench`, () => shelve(p, false, true), p.id); paint(); const ix = table().findIndex((x) => x.project && x.project.id === p.id); if (ix >= 0) focus(ix, true); else poke(); return p; },
    data: () => {
      let raw = null; try { raw = localStorage.getItem("prometheus.foundry.projects"); } catch (_) { raw = null; }
      if (dataMemo && dataVer === ver && dataRaw === raw) return dataMemo;
      const P = projects(), all = ideas(), started = new Set(P.map((p) => p.ideaId).filter(Boolean)), have = new Set(all.map((i) => i.id));
      const board = all.filter((i) => !started.has(i.id)).map((i) => { const st = stateFor(i); return { ...i, buildState: st ? st.state : "concept", buildEvidence: st ? st.evidence : "" }; });
      const boardBy = new Map(board.map((i) => [i.id, i])), buildBy = new Map(), extra = [];
      for (const p of P) { if (p.ideaId && have.has(p.ideaId) && !buildBy.has(p.ideaId)) buildBy.set(p.ideaId, p); else extra.push(p); }
      const asBuild = (p) => ({ t: p.title, s: p.stage, next: p.next, project: p });
      const sheets = [...all.map((i) => (buildBy.has(i.id) ? asBuild(buildBy.get(i.id)) : boardBy.has(i.id) ? { t: i.title, s: 0, idea: boardBy.get(i.id) } : null)).filter(Boolean), ...extra.map(asBuild)];
      dataVer = ver; dataRaw = raw;
      return (dataMemo = { STAGES, projects: P, board, sheets, ideas: all, cost: P.reduce((s, p) => s + cost(p), 0) });
    },
    /* the drawing number of a build or an idea (1-based), the same on the table, the sheet, the painting and the wall */
    number: (rec) => { const T = table(); const k = T.findIndex((x) => (rec.ideaId === undefined ? x.idea && x.idea.id === rec.id : x.project && x.project.id === rec.id)); return k + 1; } };
  let dataMemo = null, dataVer = -1, dataRaw = null;
  app.innerHTML = `
    <section class="table-wrap"><div class="glass table-panel"><div id="y-table"></div></div></section>
    <section class="grid">
      <div class="glass span-12"><h2>On the bench</h2><div id="y-bench"></div></div>
      <div class="glass span-12"><h2>The wall</h2><p class="sub">Every idea you tagged as an invention in Athenaeum, as a drawing on the wall. Put one on the table to see it drawn; starting a build keeps the idea as it is and links back to it.</p><div id="y-board"></div>
        <h3 class="y-scratch-h">Start from scratch</h3>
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
  const said$ = (m) => { if (m) toast(m.text, 6000, m.undo); };   // a change made down in the build card says so where the finger is
  function card(p) {
    const parts = p.parts || [], tot = cost(p), have = parts.filter((x) => x.have).length;
    const step = (d) => h("button.btn.quiet.small", { type: "button", disabled: d < 0 ? p.stage <= 0 : p.stage >= STAGES.length - 1, "aria-label": d < 0 ? "Back a stage" : "On to the next stage", onclick: () => said$(stepTo(p, d)) }, d < 0 ? "◀" : "▶");
    const pname = h("input", { placeholder: "Part or material", maxlength: "80", "aria-label": "Part or material" }), pcost = h("input", { type: "number", min: "0", step: "0.01", placeholder: "Cost $", "aria-label": "Part cost in dollars" }), next = h("input", { value: p.next || "", maxlength: "160", placeholder: "The one next step" });
    return h("div", { "data-project-id": p.id, style: "padding:12px 0;border-bottom:1px solid rgba(255,255,255,.08)" },
      h("div.kv", null, h("span", null, h("b", null, p.title), h("br"), h("span.stat-s", null, `${STAGES[p.stage]} · started ${p.started}${p.ideaId ? " · from Athenaeum" : ""}`)), h("span", null, step(-1), " ", step(1))),
      renderLinkBadges(p),
      h("a.btn.quiet.small", {href:"design/?project="+encodeURIComponent(p.id)}, "Open design journal"),
      h("div.bar-mini", null, h("i", { style: `width:${(p.stage / (STAGES.length - 1)) * 100}%` })),
      h("form.form", { style: "margin-top:8px", onsubmit: (e) => { e.preventDefault(); if (!next.value.trim()) return need(next, "Write the next step first"); said$(window.FOUNDRY.setNext(p.id, next.value)); } }, h("label.f.wide", null, "Next step", next), h("button.btn.quiet.small", { type: "submit" }, "Save")),
      h("div", { style: "margin-top:6px" }, ...parts.map((x, k) => h("div.kv", null, h("label", null, h("input", { type: "checkbox", ...(x.have ? { checked: "" } : {}), onchange: (e) => said$(window.FOUNDRY.havePart(p.id, k, e.target.checked)) }), " ", x.name), h("span", null, h("span.stat-s", null, x.cost ? usd(+x.cost) + " " : ""),
        h("button.btn.quiet.small", { type: "button", "aria-label": "Remove the part " + x.name, onclick: () => said$(window.FOUNDRY.dropPart(p.id, k)) }, "×"))))),
      h("form.form", { onsubmit: (e) => { e.preventDefault(); if (!pname.value.trim()) return need(pname, "Name the part or material first");
        const c = pcost.value === "" ? 0 : +pcost.value;   // Muse, 12 Dec 2026: a negative cost was dropped silently and a nine-digit cost went in as typed
        if (!Number.isFinite(c) || c < 0) return need(pcost, "A cost is $0 or more");
        if (c > 100000) return need(pcost, "Over 100,000 for one part: check the amount");
        said$(window.FOUNDRY.addPart(p.id, pname.value, c)); } }, h("label.f", null, "Part", pname), h("label.f", null, "Cost", pcost), h("button.btn.quiet.small", { type: "submit" }, "Add part")),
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
  const shelve = (p, ask = true, quiet = false) => {
    if (ask && !confirm(`Take “${p.title}” off the bench?${(p.parts || []).length ? ` Its ${(p.parts || []).length} parts and log go with it.` : ""}${p.ideaId ? " The idea goes back on the wall." : ""}`)) return;
    const keep = { ...p }; S.remove("projects", p.id); unlinkAthenaeum(p); if (quiet) { said = null; paint(); return; }
    /* back with the same id, so the build's links, its design journal and Forge's hand-off still find it */
    const m = remember(`${p.title} is off the bench${p.ideaId ? " and back on the wall" : ""}`, () => { const l = S.list("projects"); if (!l.some((x) => x.id === keep.id)) { S.add("projects", keep); if (keep.ideaId) linkFromAthenaeum(keep.ideaId, keep.id, keep.title); } paint(); }, p.id);
    paint(); poke(); toast(`${p.title} is off the bench`, 6000, m.undo);
  };
  const startBuild = (i, first, inRoom) => { const nx = String(first || "").trim().slice(0, 160); const p = S.add("projects", { title: i.title, ideaId: i.id, stage: 1, next: nx, parts: [], started: day(), log: [{ date: day(), text: "Started from the idea kept " + (i.created || "") }] }); linkFromAthenaeum(i.id, p && p.id, i.title); if (window.PB && PB.events) PB.events.publish({ type: "build.started", pillar: "foundry", ref: p.id, title: p.title }); const m = remember(`Started: ${p.title} is on the bench, at ${STAGES[1]}${nx ? ". Next: " + nx : ""}`, () => { shelve(p, false, true); const ix = table().findIndex((x) => x.idea && x.idea.id === i.id); if (ix >= 0) focus(ix, true); }, p.id); paint(); poke(); if (!inRoom) toast("On the bench", 6000, m.undo); return p; };   // started in the room: the build sheet and the gold card say it, with Undo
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
    const chips = h("div.dwg-strip", { role: "group", "aria-label": "Drawings" }, ...T.map((x, j) => h("button.dwg-chip" + (j === ix ? ".on" : "") + (x.project ? ".built" : ""), { type: "button", "aria-pressed": String(j === ix), "aria-label": `Drawing ${j + 1}: ${x.t}`, title: x.t, onclick: () => focus(j, true) }, String(j + 1).padStart(2, "0"))));
    const nav = h("div.table-nav", null, h("button.btn.quiet.small", { type: "button", "aria-label": "Previous drawing", onclick: () => focus(ix - 1, true) }, "‹"), h("span.table-of", null, `${n} of ${T.length}`), h("button.btn.quiet.small", { type: "button", "aria-label": "Next drawing", onclick: () => focus(ix + 1, true) }, "›"));
    const i = it.idea, p = it.project;
    box.replaceChildren(
      h("header.table-head", null, h("h2", null, "On the drafting table"), nav), chips,
      h("article.table-sheet", null,
        h("div.sheet-top", null, h("span.sheet-dwg", null, "DWG-" + String(n).padStart(2, "0")), h("span.sheet-stamp", null, p ? STAGES[p.stage].toUpperCase() : String((i && i.buildState) || "concept").toUpperCase())),
        h("h3.sheet-title", null, it.t),
        kind && kind.note ? h("p.table-note", null, kind.note, h("span.dim", null, " The drawing is a rough sketch from your words, not a design.")) : null,
        i && i.body && !/^Example note\b/.test(i.body) ? h("div.spec", null, h("span.spec-k", null, "The idea, in your words"), h("p.spec-v", null, i.body)) : null,   // the example set's placeholder word lists are not his words (Athenaeum hides them too)
        i && i.buildEvidence ? h("div.spec", null, h("span.spec-k", null, "Build check: the record"), h("p.spec-v dim", null, i.buildEvidence)) : null,
        p ? h("div.spec", null, h("span.spec-k", null, "On the bench"), h("p.spec-v", null, `${STAGES[p.stage]} · started ${p.started}${p.next ? " · next: " + p.next : ""}`)) : null,
        h("div.sheet-foot", null, i ? h("button.btn.small", { type: "button", onclick: () => startBuild(i) }, "Start the build") : h("a.btn.quiet.small", { href: "#y-bench" }, "To the bench"),
          i && i.id ? h("a.btn.quiet.small", { href: `../athenaeum/#idea/${encodeURIComponent(i.id)}` }, "The idea in Athenaeum") : null)));
    const on = chips.querySelector(".on"); if (on) requestAnimationFrame(() => { chips.scrollLeft = Math.max(0, on.offsetLeft - chips.clientWidth / 2 + on.offsetWidth / 2); });   // the chip on the table is in view
  }
  function paint() {
    const D = window.FOUNDRY.data();
    paintTable();
    $("#y-bench").replaceChildren(...(D.projects.length ? D.projects.slice().sort((a, b) => b.stage - a.stage).map(card) : [h("div.bench-clear", null, h("span.bench-stamp", null, "Bench clear"), h("p", null, "Nothing on the bench right now. Start a build from the wall and it lands here with its next step, its parts and what they cost."))]));
    if (!D.board.length) {
      $("#y-board").replaceChildren(h("p.empty", null, D.ideas.length ? "Every invention is on the bench." : "No ideas tagged invention in Athenaeum yet."));
    } else {
      const groups = new Map();
      const num = new Map(D.sheets.map((x, j) => [x.idea ? x.idea.id : null, j + 1]));
      D.board.forEach((i) => { const t = themeFor(i); if (!groups.has(t)) groups.set(t, []); groups.get(t).push({ i, n: num.get(i.id) || 0 }); });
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
        toast("From Athenaeum: ready to start the build");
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
      sec.innerHTML = `<h2>What didn't work</h2>
        <p class="stat-s">Write down what failed and what you learned, so the next build starts from there.</p>
        <form class="form" id="yf-pm-form" style="margin-top:8px">
          <label class="f wide">Which build or try<input name="build" required maxlength="80"></label>
          <label class="f wide">What failed, and the lesson<input name="lesson" required maxlength="180"></label>
          <button class="btn quiet small" type="submit">Keep the lesson</button>
        </form>
        <div style="margin-top:8px;display:grid;gap:6px">${list.map((r, i) => `<div class="kv"><span><b>${esc(r.build)}</b> — <span class="stat-s">${esc(r.lesson)}</span></span><button type="button" class="btn quiet small" data-pdel="${i}" aria-label="Delete the lesson on ${esc(r.build)}">×</button></div>`).join("")}</div>`;
      sec.querySelector("#yf-pm-form").onsubmit = (e) => {
        e.preventDefault(); const f = e.target, n = rd(), build = f.build.value.trim(), lesson = f.lesson.value.trim();
        if (!build) return need(f.build, "Name the build or experiment first");
        if (!lesson) return need(f.lesson, "Write what failed and the lesson kept");
        if (n.some((r) => r.build === build && r.lesson === lesson)) return need(f.lesson, "That lesson is already in the log");   // a double tap no longer logs it twice
        n.unshift({ build, lesson, at: day() });
        wr(n); render(); toast("Lesson kept");
      };
      sec.querySelectorAll("[data-pdel]").forEach((b) => { b.onclick = () => { const n = rd(), k = +b.dataset.pdel, gone = n[k]; n.splice(k, 1); wr(n); render();
        toast("Lesson deleted", 6000, () => { const m = rd(); m.splice(Math.min(k, m.length), 0, gone); wr(m); render(); }); }; });
    }
    render();
  })();
})();
