/* Chronicle · Life story (V4.2): draft a private dated memory, attach an existing source and find it by period.
   Memories live in prometheus.chronicle.memories (private: no search, nothing published); the one being written autosaves as a
   draft. A source is a record reference into another pillar, resolved through the kit's record resolver (kit/records.js, PRec)
   when shown and never copied. Find by period: decades, then years, from the memories' date ranges. Room actions: the story
   book #write, the keepsake chest #attach, the three skies #periods. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const C = window.CHRONICLE_MEMORIES, R = window.PRec;
  const S = store("chronicle"), app = $("#app");
  const memories = () => S.list("memories"), byId = (id) => memories().find((m) => m.id === id);
  const put = (m) => S.set("memories", byId(m.id) ? memories().map((x) => (x.id === m.id ? m : x)) : memories().concat(m));
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NAMES = { records: "Records", kin: "Kin", athenaeum: "Athenaeum", calliope: "Calliope", argus: "Argus", odyssey: "Odyssey", hermes: "Hermes", kairos: "Kairos", aesthetica: "Aesthetica", dionysia: "Dionysia", orpheus: "Orpheus", demeter: "Demeter", artemis: "Artemis", ambrosia: "Ambrosia", daedalus: "Daedalus", garage: "Garage", hearth: "Hearth", titan: "Titan" };
  const nameOf = (p) => NAMES[p] || p.charAt(0).toUpperCase() + p.slice(1);

  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Chronicle">
      <button class="tab" type="button" role="tab" data-tab="write" aria-selected="true">Write</button>
      <button class="tab" type="button" role="tab" data-tab="periods" aria-selected="false">Find by period</button>
    </div>
    <section id="ch-write" class="ch-pane" role="tabpanel" aria-label="Write"></section>
    <section id="ch-periods" class="ch-pane" role="tabpanel" aria-label="Find by period" hidden></section>`;
  let tab = "write", reading = null, picking = false, nudge = "", asked = null;
  function switchTab(next, quiet) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    $("#ch-write").hidden = next !== "write"; $("#ch-periods").hidden = next !== "periods";
    const want = next === "periods" && reading ? "#memory=" + reading : "#" + next;
    if (!quiet && location.hash !== want) history.replaceState(null, "", want);      /* quiet: the page was opened at its own address, and a reload should open on the windows again */
    paint();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { if (b.dataset.tab === "periods") reading = null; switchTab(b.dataset.tab); }));
  function paint() { if (tab === "write") paintWrite(); else paintPeriods(); }

  /* ---------- the memory being written ---------- */
  function editingId() { const id = S.get("editing", null); return id && byId(id) ? id : null; }
  /* an untouched draft is not kept once another one is started: nothing written, nothing lost */
  const empty = (m) => m.draft && !m.title && !m.when && !m.place && !m.people && !m.text && !m.sources.length;
  function fresh() { const m = C.draft({}); S.set("memories", memories().filter((x) => !empty(x)).concat(m)); S.set("editing", m.id); return m; }
  function current() { const id = editingId(); return id ? byId(id) : fresh(); }
  let saveT = 0;
  function paintWrite() {
    const box = $("#ch-write"), m = current();
    const w = h("p.ch-when", { role: "status" });
    const sayWhen = (v) => { const x = C.when(v); w.textContent = !String(v).trim() ? "A date, a month, a year, about a year, a decade or a span." : x ? `Understood as ${x.label} (${x.from === x.to ? x.from : `${x.from} to ${x.to}`}).` : "Not understood yet: try 1998-06-14, June 1998, 1998, about 1998, the 1990s or 1996-1999."; w.classList.toggle("bad", !!String(v).trim() && !x); };
    const f = h("form.glass.ch-form", { id: "ch-form", onsubmit: (e) => { e.preventDefault(); keep(); } },
      h("p.kicker", null, m.draft ? (byId(m.id) && memories().some((x) => x.id === m.id && !x.draft) ? "Editing" : "A draft, saved as you write") : "Editing a kept memory"),
      h("div.ch-fields", null,
        h("label.f.wide", null, "Title", h("input", { name: "title", maxlength: String(C.LIMIT.title), value: m.title, placeholder: "The summer we moved to the coast" })),
        h("label.f", null, "When", h("input", { name: "when", maxlength: "40", value: m.when, placeholder: "about 1998", oninput: (e) => sayWhen(e.target.value) })),
        h("label.f", null, "Where", h("input", { name: "place", maxlength: String(C.LIMIT.place), value: m.place })),
        h("label.f.wide", null, "Who was there", h("input", { name: "people", maxlength: String(C.LIMIT.people), value: m.people })),
        h("label.f.wide", null, "What you remember", h("textarea.ta.ch-text", { name: "text", rows: "9", placeholder: nudge || "Start anywhere. One line is enough for today." }, m.text))),
      w,
      h("section.ch-sources", null, h("h3.ch-h", null, `Sources · ${m.sources.length}`), sourceList(m, true),
        h("button.btn.quiet.small", { type: "button", id: "ch-attach", "aria-expanded": String(picking), onclick: () => { picking = !picking; paintWrite(); if (picking) { const q = $("#ch-q"); if (q) q.focus(); } } }, picking ? "Close the sources" : "Attach a source"),
        picking ? picker(m) : null),
      h("div.ch-acts", null, h("button.btn", { type: "submit", id: "ch-keep" }, "Keep the memory"), h("button.btn.quiet", { type: "button", onclick: () => newDraft() }, "Start another"),
        h("button.btn.quiet", { type: "button", onclick: () => discard(m) }, m.draft ? "Discard the draft" : "Remove")));
    sayWhen(m.when);
    f.addEventListener("input", () => { clearTimeout(saveT); saveT = setTimeout(() => saveDraft(f), 400); });
    const drafts = memories().filter((x) => x.draft && x.id !== m.id && (x.title || x.text));
    box.replaceChildren(f, ...(drafts.length ? [h("div.glass.ch-drafts", null, h("h3.ch-h", null, "Other drafts"), h("ul", null, ...drafts.map((d) => h("li", null, h("button.btn.quiet.small", { type: "button", onclick: () => { saveDraft(f); S.set("editing", d.id); picking = false; paintWrite(); } }, d.title || "Untitled draft")))))] : []));
  }
  function saveDraft(f) {
    const m = byId(editingId()); if (!m || !f.isConnected) return;
    const o = Object.fromEntries(new FormData(f).entries());
    const wasKept = !m.draft;
    const next = { ...C.draft({ ...m, ...o, sources: m.sources, draft: true }, m.id), at: m.at };
    if (wasKept) { const k = C.keep({ ...next }); if (!k.error) { put({ ...k.memory, at: m.at }); return; } }
    put(next);
  }
  window.addEventListener("pagehide", () => { const f = $("#ch-form"); if (f) saveDraft(f); });
  function keep() {
    const f = $("#ch-form"); saveDraft(f);
    const m = byId(editingId()), k = C.keep(m);
    if (k.error) { toast(k.error); return; }
    put({ ...k.memory, at: m.at }); S.set("editing", null); picking = false;
    toast(`Kept “${k.memory.title}” (${k.memory.range.label}).`); reading = k.memory.id; switchTab("periods");
  }
  function newDraft() { const f = $("#ch-form"); if (f) saveDraft(f); fresh(); picking = false; paintWrite(); const t = $("#ch-form input[name=title]"); if (t) t.focus(); }
  function discard(m) {
    const before = memories();
    S.set("memories", before.filter((x) => x.id !== m.id)); S.set("editing", null); picking = false; paint();
    const bar = h("div.ch-undo", { role: "status" }, h("span", null, m.draft ? "Draft discarded." : `Removed “${m.title}”.`), h("button.btn.small", { type: "button", onclick: () => { S.set("memories", before); S.set("editing", m.id); bar.remove(); switchTab("write"); } }, "Undo"));
    document.body.append(bar); setTimeout(() => bar.remove(), 9000);
  }

  /* ---------- sources: records already in other pillars, resolved when shown ---------- */
  function sourceList(m, editable) {
    if (!m.sources.length) return h("p.fine", null, editable ? "No sources yet. Attach a record you already keep: a document, a family record, an idea, a photo, a passage." : "No sources.");
    return h("ul.ch-srclist", null, ...m.sources.map((ref) => {
      const r = R ? R.resolve(ref) : { found: false, title: null, pillar: ref.split("/")[0] };
      return h("li.ch-src" + (r.found ? "" : ".gone"), { "data-ref": ref },
        h("span.ch-srcp", null, nameOf(r.pillar || ref.split("/")[0])),
        r.found && r.route ? h("a", { href: "../../" + r.route, title: ref }, r.title || ref) : h("span", null, r.found ? r.title || ref : "No longer on this device"),
        editable ? h("button.btn.quiet.small", { type: "button", "aria-label": `Detach ${r.title || ref}`, onclick: () => { const x = byId(m.id); put({ ...x, sources: x.sources.filter((s) => s !== ref) }); paintWrite(); } }, "×") : null);
    }));
  }
  function candidates() {
    const map = (window.PK_RECORDS || { pillars: {} }).pillars, out = [];
    for (const [p, d] of Object.entries(map)) {
      if (p === "chronicle") continue;
      for (const [c, decl] of Object.entries(d.collections || {})) {
        if (decl.storage === "static") continue;
        let rows = []; try { rows = R.rows(p, c); } catch (_) { rows = []; }
        for (const x of rows.slice(0, 300)) {
          if (x == null || x.id == null) continue;
          const ref = R.ref(p, c, x.id), r = R.resolve(ref);
          if (r.found && r.title) out.push({ ref, pillar: p, kind: decl.kind || c, title: r.title });
        }
      }
    }
    return out;
  }
  function picker(m) {
    const all = candidates(), list = h("ul.ch-pick"), q = h("input.ch-search", { id: "ch-q", type: "search", placeholder: "Search your records", "aria-label": "Search your records", autocomplete: "off" });
    const run = () => {
      const words = q.value.toLowerCase().split(/\s+/).filter(Boolean), have = new Set(byId(m.id).sources);
      const hits = all.filter((x) => words.every((w) => (x.title + " " + x.kind + " " + nameOf(x.pillar)).toLowerCase().includes(w))).slice(0, 40);
      list.replaceChildren(...(hits.length ? hits.map((x) => h("li", null, h("button.ch-cand", { type: "button", disabled: have.has(x.ref) ? "" : null, "data-ref": x.ref, onclick: () => { const cur = byId(m.id); if (cur.sources.length >= C.LIMIT.sources) { toast("Up to 24 sources a memory."); return; } put({ ...cur, sources: cur.sources.concat(x.ref) }); toast(`Attached “${x.title}”.`); picking = false; paintWrite(); } },
        h("span.ch-srcp", null, `${nameOf(x.pillar)} · ${x.kind}`), h("span", null, x.title)))) : [h("li.fine", null, all.length ? "Nothing matches." : "No records on this device yet. Documents in Records, family in Kin, ideas in Athenaeum, photos in Argus and passages in Calliope can all be sources.")]));
    };
    q.addEventListener("input", run); run();
    return h("div.ch-picker", null, q, list);
  }

  /* ---------- find by period ---------- */
  let pick = null;   /* { decade } or { year } */
  function paintPeriods() {
    const box = $("#ch-periods"), all = memories();
    if (reading && byId(reading) && !byId(reading).draft) { box.replaceChildren(readView(byId(reading))); return; }
    reading = null;
    const P = C.periods(all), q = h("input.ch-search", { type: "search", id: "ch-find", placeholder: "Words in a memory", "aria-label": "Words in a memory" });
    const results = h("ol.ch-results");
    const run = () => {
      const f = !pick ? { q: q.value } : pick.year ? { from: `${pick.year}-01-01`, to: `${pick.year}-12-31`, q: q.value } : { from: `${pick.decade}-01-01`, to: `${pick.decade + 9}-12-31`, q: q.value };
      const hits = C.find(all, f);
      results.replaceChildren(...(hits.length ? hits.map((m) => h("li", null, h("button.glass.ch-card", { type: "button", "data-memory": m.id, onclick: () => { reading = m.id; history.replaceState(null, "", "#memory=" + m.id); paint(); } },
        h("span.ch-whenl", null, m.range.label), h("b", null, m.title), h("span.fine", null, [m.place, m.people].filter(Boolean).join(" · ") || " "), m.sources.length ? h("span.fine", null, `${m.sources.length} source${m.sources.length === 1 ? "" : "s"}`) : null)))
        : [h("li.fine", null, all.some((m) => !m.draft) ? "No memory in that period." : "No kept memories yet. Write one and keep it.")]));
    };
    q.addEventListener("input", run);
    const decades = h("div.ch-decades", { role: "group", "aria-label": "Decades" }, h("button.btn.quiet.small", { type: "button", "aria-pressed": String(!pick), onclick: () => { pick = null; paintPeriods(); } }, "All"),
      ...P.map((d) => h("button.btn.quiet.small", { type: "button", "data-decade": String(d.decade), "aria-pressed": String(!!pick && (pick.decade === d.decade || (pick.year && Math.floor(pick.year / 10) * 10 === d.decade))), onclick: () => { pick = { decade: d.decade }; paintPeriods(); } }, `${d.decade}s · ${d.count}`)));
    const dsel = pick && P.find((d) => d.decade === (pick.decade != null ? pick.decade : Math.floor(pick.year / 10) * 10));
    const years = dsel ? h("div.ch-years", { role: "group", "aria-label": "Years" }, ...dsel.years.map((y) => h("button.btn.quiet.small", { type: "button", "data-year": String(y.year), "aria-pressed": String(!!pick.year && pick.year === y.year), onclick: () => { pick = { year: y.year }; paintPeriods(); } }, `${y.year} · ${y.count}`))) : null;
    box.replaceChildren(h("div.glass.ch-find", null, h("h2.ch-h", null, "Find by period"), decades, ...(years ? [years] : []), q), results);
    run();
  }
  function readView(m) {
    return h("article.glass.ch-read", null,
      h("button.btn.quiet.small", { type: "button", id: "ch-back", onclick: () => { reading = null; history.replaceState(null, "", "#periods"); paint(); } }, "‹ Back to the periods"),
      h("p.ch-whenl", null, `${m.range.label}${m.place ? ` · ${m.place}` : ""}`), h("h2.ch-title", null, m.title, h("span.ch-private", null, "Private")),
      m.people ? h("p.fine", null, `With ${m.people}`) : null,
      h("div.ch-body", null, ...m.text.split(/\n{2,}/).map((p) => h("p", null, p))),
      h("section.ch-sources", null, h("h3.ch-h", null, "Sources"), sourceList(m, false)),
      h("div.ch-acts", null, h("button.btn.quiet", { type: "button", id: "ch-edit", onclick: () => { S.set("editing", m.id); reading = null; switchTab("write"); } }, "Edit")));
  }

  /* ---------- export and import ---------- */
  $("#ch-export").addEventListener("click", () => {
    if (!confirm("The file will hold your private memories. Keep it somewhere private.")) return;
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(C.envelope(memories().filter((m) => m.title || m.text)), null, 1)], { type: "application/json" })), download: `chronicle-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#ch-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't a Chronicle file."); return; }
    const p = C.plan(memories(), file); if (p.error) { toast(p.error); return; }
    if (!p.add.length) { toast("Every memory in that file is already here."); return; }
    if (!confirm(`Add ${p.add.length} memories? Nothing here is replaced.`)) return;
    S.set("memories", memories().concat(p.add)); paint(); toast("Imported.");
  });

  /* ---------- arriving ---------- */
  /* bring something into view, and again once the pictures above it have settled, unless he has moved the page himself */
  let later = 0; const bring = (el, block) => { el.scrollIntoView({ block, behavior: reduce() ? "auto" : "smooth" }); clearTimeout(later); later = setTimeout(() => { const t = el.getBoundingClientRect().top; if (el.isConnected && (t < 50 || t > innerHeight * 0.62)) el.scrollIntoView({ block }); }, 900); }; for (const n of ["touchstart", "wheel", "keydown"]) addEventListener(n, () => clearTimeout(later), { passive: true });
  function route() {
    const hsh = location.hash, mm = /^#memory=([\w-]+)$/.exec(hsh);
    if (mm && byId(mm[1]) && !byId(mm[1]).draft) { reading = mm[1]; switchTab("periods"); }
    else if (hsh === "#periods") { reading = null; switchTab("periods"); }
    else if (hsh === "#attach") { picking = true; switchTab("write"); const q = $("#ch-q"); if (q) q.focus({ preventScroll: true }); }
    else switchTab("write", !hsh);
    if (hsh) { const q = hsh === "#attach" && $(".ch-sources"); bring(q || app, "start"); }
  }
  window.addEventListener("hashchange", route);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.ch-room", { href: ref.href }, "The stair of hours"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  /* ---------- for the place: start one, carry on with one, read one ---------- */
  const unfinished = () => memories().filter((m) => m.draft && (m.text || m.title)).sort((a, b) => !!b.text - !!a.text || String(b.edited).localeCompare(String(a.edited)));
  function toForm() { switchTab("write"); const f = $("#ch-form"); if (!f) return; f.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); const t = f.querySelector(f.elements.title.value ? "textarea" : "input[name=title]"); t.focus({ preventScroll: true }); setTimeout(() => { if (f.isConnected && Math.abs(f.getBoundingClientRect().top - 112) > 30 && scrollY > 0) f.scrollIntoView({ block: "start" }); }, 750); }      /* pictures above may have arrived while it was scrolling */
  function write(o = {}) {
    const f = $("#ch-form"); if (f) saveDraft(f); const mine = o.id ? byId(o.id) : o.title ? memories().find((m) => m.draft && m.title === o.title) : null;
    if (asked && (!mine || mine.id !== asked)) { const a = byId(asked); if (a && a.draft && !a.text && !a.people) S.set("memories", memories().filter((x) => x.id !== asked)); }      /* a question looked at and left alone leaves nothing behind */
    asked = null; if (mine) S.set("editing", mine.id); else { const m = C.draft(o); S.set("memories", memories().filter((x) => !empty(x)).concat(m)); S.set("editing", m.id); if (o.title) asked = m.id; }
    nudge = o.nudge || ""; reading = null; picking = false; toForm();
  }
  function openMemory(id) { const m = byId(id); if (!m || m.draft) return; reading = id; switchTab("periods"); $("#ch-periods").scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); }
  window.CHRONICLE = { memories, get reading() { return reading; }, unfinished, write, openMemory, nameOf, has: (ref) => { try { return !!(R && R.resolve(ref).found); } catch (_) { return false; } } };
  route();
})();
