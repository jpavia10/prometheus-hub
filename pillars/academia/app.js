/* Academia · Practice (V4.2): turn a cited passage into a practice exercise, attempt it, resume what was missed.
   Sources are read, never written: Calliope's marked passages (prometheus.calliope.marks with its shelf for titles) and the
   clippings of Athenaeum's question desk (prometheus.athenaeum.desk), or a passage typed with its citation. Academia keeps its
   own exercises, attempts and the session in progress (prometheus.academia.*). Room actions: #practise, #make, #missed. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const P = window.ACADEMIA_PRACTICE;
  const S = store("academia"), app = $("#app");
  const exs = () => S.list("exercises"), atts = () => S.list("attempts");
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FROM = { calliope: "Calliope", athenaeum: "Athenaeum", typed: "Typed in" };
  const readJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (_) { return d; } };

  /* ---------- sources (read only) ---------- */
  function calliopePassages() {
    const marks = readJSON("prometheus.calliope.marks", []), shelf = readJSON("prometheus.calliope.shelf", []);
    if (!Array.isArray(marks)) return [];
    const title = (tid) => ((Array.isArray(shelf) ? shelf : []).find((s) => s && s.textId === tid) || {}).title || "A text in Calliope";
    return marks.filter((m) => m && typeof m.quote === "string" && m.quote.trim()).map((m) => ({ id: m.id, text: m.quote.replace(/…$/, ""), title: title(m.textId), locator: (m.chapter ? m.chapter + " · " : "") + "paragraph " + (m.b + 1), note: m.note }));
  }
  function athenaeumClippings() {
    const d = readJSON("prometheus.athenaeum.desk", null);
    return d && Array.isArray(d.slips) ? d.slips.filter((s) => s && typeof s.quote === "string" && s.quote.trim()).map((s) => ({ id: s.id, text: s.quote, title: s.title || "An idea in Athenaeum", locator: s.locator, note: s.note })) : [];
  }

  /* ---------- tabs ---------- */
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Academia">
      <button class="tab" type="button" role="tab" data-tab="practise" aria-selected="true">Practise</button>
      <button class="tab" type="button" role="tab" data-tab="make" aria-selected="false">Make an exercise</button>
      <button class="tab" type="button" role="tab" data-tab="list" aria-selected="false">Exercises</button>
    </div>
    <section id="ac-practise" class="ac-pane" role="tabpanel" aria-label="Practise"></section>
    <section id="ac-make" class="ac-pane" role="tabpanel" aria-label="Make an exercise" hidden></section>
    <section id="ac-list" class="ac-pane" role="tabpanel" aria-label="Exercises" hidden></section>`;
  let tab = "practise";
  function switchTab(next, quiet) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    for (const k of ["practise", "make", "list"]) $("#ac-" + k).hidden = k !== next;
    if (!quiet && location.hash !== "#" + next) history.replaceState(null, "", "#" + next);   /* a reload comes back to the same tab */
    paint();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  function paint() { if (tab === "practise") paintPractise(); else if (tab === "make") paintMake(); else paintList(); }

  /* ---------- make ---------- */
  let draft = null;   /* { text, cite, title, blanks: Set, note } */
  let source = "calliope";
  function paintMake() {
    const box = $("#ac-make");
    if (draft) { paintDraft(box); return; }
    const lists = { calliope: calliopePassages(), athenaeum: athenaeumClippings() };
    const seg = h("div.ac-seg", { role: "radiogroup", "aria-label": "Where the passage comes from" },
      ...[["calliope", `Marked in Calliope · ${lists.calliope.length}`], ["athenaeum", `Clipped in Athenaeum · ${lists.athenaeum.length}`], ["typed", "Type or paste"]].map(([k, v]) =>
        h("button.btn.quiet.small", { type: "button", role: "radio", "aria-checked": String(source === k), onclick: () => { source = k; paintMake(); } }, v)));
    let body;
    if (source === "typed") {
      body = h("form.glass.ac-typed", { onsubmit: (e) => { e.preventDefault(); const f = e.target;
        if (!f.ctitle.value.trim()) return PK.need(f.ctitle, "Name the source, so the exercise can be cited");
        if (!f.text.value.trim()) return PK.need(f.text, "Paste the passage");
        startDraft({ text: f.text.value, cite: { from: "typed", title: f.ctitle.value.trim(), locator: f.loc.value.trim() } }); } },
        h("label.f.wide", null, "Source", h("input", { name: "ctitle", maxlength: "160", placeholder: "Book, article or lecture" })),
        h("label.f.wide", null, "Where in it (optional)", h("input", { name: "loc", maxlength: "200", placeholder: "Chapter, page or time" })),
        h("label.f.wide", null, "Passage", h("textarea.ta", { name: "text", rows: "6", maxlength: String(P.LIMIT.text) })),
        h("button.btn", { type: "submit" }, "Choose the words to recall"));
    } else {
      const list = lists[source];
      body = list.length ? h("ul.ac-src", null, ...list.map((x) => h("li.glass.ac-srcrow", null,
          h("blockquote", null, x.text.length > 240 ? x.text.slice(0, 240) + "…" : x.text),
          h("p.fine", null, x.title + (x.locator ? " · " + x.locator : "")),
          h("button.btn.small", { type: "button", onclick: () => startDraft({ text: x.text, cite: { from: source, id: x.id, title: x.title, locator: x.locator }, note: x.note }) }, "Make an exercise"))))
        : h("div.glass.ac-empty", null, h("p", null, source === "calliope" ? "No marked passages in Calliope yet. Mark one while reading and it appears here." : "No clippings at Athenaeum's question desk yet. Clip a passage there and it appears here."),
          h("a.btn.quiet.small", { href: source === "calliope" ? "../calliope/" : "../athenaeum/#questions" }, source === "calliope" ? "Open Calliope" : "Open the question desk"));
    }
    box.replaceChildren(h("div.ac-head", null, h("h2.ac-h", null, "Choose a passage"), seg), body);
  }
  function startDraft({ text, cite, note }) {
    const t = String(text).trim().slice(0, P.LIMIT.text);
    draft = { text: t, cite, title: cite.title, blanks: new Set(P.suggest(t, Math.min(6, Math.max(2, Math.round(P.tokens(t).filter((x) => x.w).length / 12))))), note };
    switchTab("make");
  }
  function paintDraft(box) {
    const tk = P.tokens(draft.text);
    const words = h("p.ac-words", { role: "group", "aria-label": "Tap the words to recall" }, ...tk.map((x) => x.w
      ? h("button.ac-w" + (draft.blanks.has(x.i) ? ".on" : ""), { type: "button", "aria-pressed": String(draft.blanks.has(x.i)), onclick: (e) => { draft.blanks.has(x.i) ? draft.blanks.delete(x.i) : draft.blanks.add(x.i); const b = e.currentTarget; b.classList.toggle("on"); b.setAttribute("aria-pressed", String(draft.blanks.has(x.i))); count(); } }, x.t)
      : document.createTextNode(x.t)));
    const n = h("span.fine");
    const count = () => { n.textContent = `${draft.blanks.size} word${draft.blanks.size === 1 ? "" : "s"} to recall`; };
    count();
    box.replaceChildren(h("div.glass.ac-draft", null,
      h("p.kicker", null, `From ${FROM[draft.cite.from]} · ${draft.cite.title}` + (draft.cite.locator ? ` · ${draft.cite.locator}` : "")),
      h("label.f.wide", null, "Exercise title", h("input", { id: "ac-title", maxlength: "160", value: draft.title })),
      h("p.sub", null, "Tap the words you want to recall. The highlighted ones become blanks."), words,
      h("div.ac-acts", null, n,
        h("button.btn.quiet.small", { type: "button", onclick: () => { draft.blanks = new Set(P.suggest(draft.text, 6)); paintMake(); } }, "Suggest words"),
        h("button.btn.quiet.small", { type: "button", onclick: () => { draft = null; paintMake(); } }, "Choose another passage"),
        h("button.btn", { type: "button", id: "ac-save", onclick: saveDraft }, "Save and practise"))));
  }
  function saveDraft() {
    const r = P.make({ title: $("#ac-title").value, text: draft.text, cite: draft.cite, blanks: [...draft.blanks], note: draft.note });
    if (r.error) { toast(r.error); return; }
    S.set("exercises", exs().concat(r.exercise));
    draft = null;
    toast("Saved. It's ready to practise.");
    startSession([{ exId: r.exercise.id, blanks: r.exercise.blanks }], "new");
  }

  /* ---------- practise: a session is a queue of exercises, saved after every check, so it resumes ---------- */
  function startSession(queue, kind) { S.set("session", { queue, pos: 0, kind, at: new Date().toISOString() }); switchTab("practise"); }
  function session() { const s = S.get("session", null); return s && Array.isArray(s.queue) && s.queue.length && s.pos < s.queue.length ? s : null; }
  function paintPractise() {
    const box = $("#ac-practise"), all = exs(), st = P.state(all, atts()), miss = P.missed(all, atts());
    const newOnes = all.filter((ex) => [...st.get(ex.id).values()].some((v) => v === "new"));
    const s = session();
    if (s) { paintCard(box, s); return; }
    const missN = miss.reduce((a, x) => a + x.blanks.length, 0);
    box.replaceChildren(h("div.glass.ac-home", null,
      h("h2.ac-h", null, all.length ? "What to practise" : "Learn a passage by heart"),
      all.length ? h("p.sub", null, `${all.length} exercise${all.length === 1 ? "" : "s"} · ${missN} word${missN === 1 ? "" : "s"} still missed · ${newOnes.length} not tried yet`)
        : h("p.sub", null, "Take a passage you marked in Reading, one you clipped in Ideas, or anything you paste. Choose the words to recall, and the ones you miss come back."),
      h("div.ac-acts", null,
        missN ? h("button.btn", { type: "button", id: "ac-missed", onclick: () => startSession(miss.map((x) => ({ exId: x.ex.id, blanks: x.blanks })), "missed") }, `Practise the missed ones (${missN})`) : null,
        newOnes.length ? h("button.btn" + (missN ? ".quiet" : ""), { type: "button", onclick: () => startSession(newOnes.map((ex) => ({ exId: ex.id, blanks: ex.blanks })), "new") }, `Practise the new ones (${newOnes.length})`) : null,
        all.length ? h("button.btn.quiet", { type: "button", onclick: () => startSession(all.map((ex) => ({ exId: ex.id, blanks: ex.blanks })), "all") }, "Practise everything") : null,
        h("button.btn.quiet", { type: "button", onclick: () => switchTab("make") }, "Make an exercise"))));
  }
  function paintCard(box, s) {
    const item = s.queue[s.pos], ex = exs().find((x) => x.id === item.exId);
    if (!ex) { s.pos++; S.set("session", s); paint(); return; }
    const tk = P.tokens(ex.text), ask = new Set(item.blanks), fields = [];
    const passage = h("p.ac-passage", null, ...tk.map((x) => {
      if (!(x.w && ask.has(x.i))) return document.createTextNode(x.t);
      const inp = h("input.ac-blank", { "data-i": String(x.i), autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": `Blank ${fields.length + 1} of ${ask.size}`, style: `--n:${Math.max(3, x.t.length)}` });
      inp.addEventListener("input", () => inp.style.setProperty("--n", Math.max(3, x.t.length, inp.value.length)));   /* a longer answer stays readable */
      fields.push(inp); return inp;
    }));
    const done = h("div.ac-result", { role: "status", "aria-live": "polite" });
    const check = h("button.btn", { type: "button", id: "ac-check", onclick: () => {
      const answers = {}; for (const f of fields) answers[f.dataset.i] = f.value;
      const a = P.grade(ex, answers);
      S.set("attempts", atts().concat(a));   /* a log of checks, not a record collection */
      for (const f of fields) { const ok = a.right.includes(+f.dataset.i); f.classList.add(ok ? "ok" : "no"); f.readOnly = true; if (!ok) f.after(h("span.ac-fix", null, tk[+f.dataset.i].t)); }
      s.pos++; S.set("session", s);
      done.replaceChildren(h("p", null, a.missed.length ? `${a.right.length} of ${a.right.length + a.missed.length} right. The missed words come back in "Practise the missed ones".` : `All ${a.right.length} right.`),
        h("button.btn", { type: "button", id: "ac-next", onclick: () => paint() }, s.pos < s.queue.length ? "Next exercise" : "Finish"));
      check.hidden = true; const nx = done.querySelector("#ac-next"); if (nx) nx.focus({ preventScroll: true });
    } }, "Check");
    box.replaceChildren(h("div.glass.ac-card", null,
      h("p.kicker", null, `${{ missed: "Missed words", new: "New", all: "Everything" }[s.kind] || "Practice"} · ${s.pos + 1} of ${s.queue.length}`),
      h("h2.ac-h", null, ex.title),
      passage,
      h("p.fine.ac-cite", null, `From ${FROM[ex.cite.from]} · ${ex.cite.title}` + (ex.cite.locator ? ` · ${ex.cite.locator}` : "")),
      h("div.ac-acts", null, check, h("button.btn.quiet.small", { type: "button", onclick: () => { S.set("session", null); paint(); } }, "Stop for now")), done));
    fields.forEach((f, k) => f.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); if (fields[k + 1]) fields[k + 1].focus(); else check.click(); } }));
    if (fields[0]) fields[0].focus({ preventScroll: true });
  }

  /* ---------- the list ---------- */
  function paintList() {
    const box = $("#ac-list"), all = exs().slice().reverse(), st = P.state(exs(), atts());
    if (!all.length) { box.replaceChildren(h("div.glass.ac-empty", null, h("p", null, "Every passage you turn into practice is kept here, with what you know and what you still miss."), h("button.btn.small", { type: "button", onclick: () => switchTab("make") }, "Make the first one"))); return; }
    box.replaceChildren(h("ul.ac-exlist", null, ...all.map((ex) => {
      const v = [...st.get(ex.id).values()], k = (s) => v.filter((x) => x === s).length;
      const open = ex.cite.from === "calliope" ? "../calliope/#marks" : ex.cite.from === "athenaeum" ? "../athenaeum/#questions" : null;
      return h("li.glass.ac-ex", { "data-ex": ex.id },
        h("p.kicker", null, `${k("known")} known · ${k("missed")} missed · ${k("new")} new`),
        h("h3.ac-h", null, ex.title),
        h("p.fine", null, `From ${FROM[ex.cite.from]} · ${ex.cite.title}` + (ex.cite.locator ? ` · ${ex.cite.locator}` : "")),
        h("div.ac-acts", null,
          h("button.btn.quiet.small", { type: "button", onclick: () => startSession([{ exId: ex.id, blanks: ex.blanks }], "all") }, "Practise this"),
          open ? h("a.btn.quiet.small", { href: open }, "Open the source") : null,
          h("button.btn.quiet.small", { type: "button", onclick: () => removeEx(ex) }, "Remove")));
    })));
  }
  function removeEx(ex) {
    const keepAt = atts().filter((a) => a.exId === ex.id);
    S.set("exercises", exs().filter((x) => x.id !== ex.id)); S.set("attempts", atts().filter((a) => a.exId !== ex.id)); paintList();
    const t = h("div.ac-undo", { role: "status" }, h("span", null, "Exercise removed with its attempts."), h("button.btn.small", { type: "button", onclick: () => { S.set("exercises", exs().concat(ex)); S.set("attempts", atts().concat(keepAt)); t.remove(); paintList(); } }, "Undo"));
    document.body.append(t); setTimeout(() => t.remove(), 9000);
  }

  /* ---------- export and import ---------- */
  $("#ac-export").addEventListener("click", () => {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify({ schema: "academia-practice/1", exported: new Date().toISOString(), exercises: exs(), attempts: atts(), review: S.get("review", {}) || {} }, null, 1)], { type: "application/json" })), download: `academia-practice-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#ac-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't an Academia practice file."); return; }
    const p = P.plan({ exercises: exs(), attempts: atts() }, file);
    if (p.error) { toast(p.error); return; }
    /* what the lessons know: for each question, whichever was seen last */
    const here = S.get("review", {}) || {}, news = Object.entries(file.review && typeof file.review === "object" ? file.review : {}).filter(([k, v]) => /^[a-z]+:[\w-]+$/.test(k) && v && /^\d{4}-\d{2}-\d{2}$/.test(v.due) && [v.n, v.i, v.e].every(Number.isFinite) && (!here[k] || String(v.at) > String(here[k].at)));
    if (!p.addEx.length && !p.addAt.length && !news.length) { toast("Everything in that file is already here."); return; }
    if (!confirm(`Add ${p.addEx.length} exercises and ${p.addAt.length} attempts${news.length ? `, and what you know of ${news.length} lesson questions` : ""}? The ${p.kept} exercises already here are kept as they are.`)) return;
    S.set("exercises", exs().concat(p.addEx)); S.set("attempts", atts().concat(p.addAt)); if (news.length) S.set("review", { ...here, ...Object.fromEntries(news) }); paint(); toast("Imported. Nothing already here was replaced.");
  });

  /* ---------- arriving ---------- */
  let booted = false;
  function route() {
    const hsh = location.hash, go = (el, block) => { if (hsh && el) el.scrollIntoView({ block, behavior: reduce() ? "auto" : "smooth" }); };
    if (!hsh || /^#(lesson=|today$)/.test(hsh)) { if (!booted) switchTab("practise", true); booted = true; return; }   /* the painting, or a lesson over it (shelf.js) */
    booted = true;
    if (hsh === "#make") switchTab("make");
    else if (hsh === "#list") switchTab("list");
    else {
      switchTab("practise");
      if (hsh === "#missed") { const b = $("#ac-missed"); if (b) { b.focus({ preventScroll: true }); go(b, "center"); return; } if (!session()) toast("Nothing missed right now."); }
    }
    go(app, "start");   /* arriving from the room or a link: the work, not the hero, is in view */
  }
  window.addEventListener("hashchange", route);
  window.addEventListener("storage", (e) => { if (e.key && (e.key.startsWith("prometheus.academia.") || e.key === "prometheus.calliope.marks" || e.key === "prometheus.athenaeum.desk") && !session()) paint(); });
  const toDesk = () => { const el = $(".place-desk") || app; el.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); };
  window.ACADEMIA = { get draft() { return draft; }, session, exercises: exs, passages: () => [...calliopePassages().map((x) => ({ ...x, from: "calliope" })), ...athenaeumClippings().map((x) => ({ ...x, from: "athenaeum" }))],
    practise(id) { const x = exs().find((e) => e.id === id); if (!x) return; startSession([{ exId: x.id, blanks: x.blanks }], "all"); toDesk(); },
    makeFrom(p) { startDraft({ text: p.text, cite: { from: p.from, id: p.id, title: p.title, locator: p.locator }, note: p.note }); toDesk(); },
    makeTyped() { draft = null; source = "typed"; switchTab("make"); toDesk(); } };
  route();
})();
