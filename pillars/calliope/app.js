/* Calliope · Reading Room (V4.2, FX-20261216-CLAUDE-JOURNEYS CHECK-2): the first reserved destination promoted to a working room.

   Open a local text (plain text, Markdown or HTML), read it in the type and light you choose, mark a passage, close it and
   come back to the same line. The original file is kept byte for byte in this browser's IndexedDB (prometheus-calliope);
   the shelf, the places and the marks are small records under prometheus.calliope.* (PK.store). Athenaeum's shelf is read,
   never copied or changed; a passage goes to Athenaeum only through its own capture form, where the owner keeps it by hand.
   No network, no account. Room actions arrive as #read (the book on the lectern), #marks and #open. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const R = window.CALLIOPE_READER;
  const S = store("calliope"), app = $("#app");
  const speech = "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function" ? window.speechSynthesis : null;
  const DB = "prometheus-calliope", TEXTS = "texts";
  const PREFS = { size: 19, lead: 1.7, width: 36, face: "serif", light: "night" };
  const LIGHTS = { night: "Night", lamp: "Lamplight", paper: "Paper" };
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const when = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " · " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); };

  /* ---------- the original files (IndexedDB) ---------- */
  let dbp = null, memory = null;   /* memory: a text read this visit when the browser won't keep it */
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      let r;
      try { r = indexedDB.open(DB, 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(TEXTS)) r.result.createObjectStore(TEXTS, { keyPath: "id" }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error || Error("IndexedDB refused"));
      r.onblocked = () => rej(Error("IndexedDB blocked"));
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(TEXTS, mode), st = t.objectStore(TEXTS);
      let out;
      Promise.resolve(fn(st)).then((v) => { out = v; });
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error || Error("transaction failed"));
      t.onabort = () => rej(t.error || Error("transaction aborted"));
    });
  }
  const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const getText = (id) => (memory && memory.id === id ? Promise.resolve(memory) : tx("readonly", (st) => req(st.get(id))));
  const allTexts = () => tx("readonly", (st) => req(st.getAll()));

  async function sha256(buf) {
    if (!crypto.subtle) throw Error("This page needs a secure address (https) to fingerprint texts.");
    return [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function blocksOf(rec) {
    const buf = await rec.original.arrayBuffer();
    const text = R.decode(new Uint8Array(buf));
    if (rec.kind === "html") return R.blocksFromHtml(new DOMParser().parseFromString(text, "text/html"));
    return R.blocks(text, rec.kind);
  }

  /* ---------- records ---------- */
  const shelf = () => S.list("shelf");
  const marks = () => S.list("marks");
  const prefs = () => ({ ...PREFS, ...(S.get("prefs") || {}) });
  const shelfFor = (textId) => shelf().find((s) => s.textId === textId);
  function athenaeumShelf() {
    try { const l = JSON.parse(localStorage.getItem("prometheus.athenaeum.shelf") || "[]"); return Array.isArray(l) ? l.filter((b) => b && b.title && b.kind !== "history") : []; }
    catch (_) { return []; }
  }

  /* add(file | {name,type,bytes}) -> the shelf record (existing when the same bytes are already here) */
  async function addFile(name, type, bytes, extra = {}) {
    const k = R.kind(name, type);
    if (!k) { toast("Calliope reads plain text, Markdown and HTML files."); return null; }
    if (bytes.byteLength > R.LIMITS.bytes) { toast("That file is larger than 8 MB. Open a smaller text."); return null; }
    const sha = await sha256(bytes);
    const id = "t-" + sha.slice(0, 20);
    const have = shelfFor(id);
    if (have) { if (extra.lib) { try { await tx("readwrite", (st) => req(st.put({ id, title: have.title, fileName: have.fileName, kind: have.kind, sha, size: bytes.byteLength, addedAt: have.addedAt, original: new Blob([bytes], { type: type || "text/plain" }) }))); } catch (_) { /* kept for this visit below */ } if (!have.lib) S.update("shelf", have.id, extra); return shelfFor(id); } toast("That text is already on your desk."); return have; }
    const rec = { id, title: "", fileName: String(name).slice(0, 260), kind: k, sha, size: bytes.byteLength, addedAt: new Date().toISOString(), original: new Blob([bytes], { type: type || "text/plain" }) };
    const bl = await blocksOf(rec);
    if (!bl.length) { toast("That file has no readable words."); return null; }
    rec.title = R.titleFor(name, bl);
    try { await tx("readwrite", (st) => req(st.put(rec))); memory = null; }
    catch (_) { memory = rec; toast("This browser won't keep texts, so this one is open for this visit only."); }
    const s = S.add("shelf", { textId: id, title: rec.title, fileName: rec.fileName, kind: k, sha, size: rec.size, blocks: bl.length, addedAt: rec.addedAt, ...extra });
    return s;
  }

  /* ---------- tabs: the desk, marked passages, Athenaeum's shelf ---------- */
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Calliope">
      <button class="tab" type="button" role="tab" data-tab="desk" aria-selected="true">Reading desk</button>
      <button class="tab" type="button" role="tab" data-tab="marks" aria-selected="false">Marked passages</button>
      <button class="tab" type="button" role="tab" data-tab="athenaeum" aria-selected="false">From Athenaeum</button>
    </div>
    <section id="cal-desk" class="cal-pane" role="tabpanel" aria-label="Reading desk"></section>
    <section id="cal-marks" class="cal-pane" role="tabpanel" aria-label="Marked passages" hidden></section>
    <section id="cal-ath" class="cal-pane" role="tabpanel" aria-label="From Athenaeum" hidden></section>`;
  let tab = "desk";
  function switchTab(next, focus) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    $("#cal-desk").hidden = next !== "desk"; $("#cal-marks").hidden = next !== "marks"; $("#cal-ath").hidden = next !== "athenaeum";
    paint();
    if (focus) { const t = app.querySelector(`.tab[data-tab="${next}"]`); if (t) t.focus(); }
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { switchTab(b.dataset.tab); history.replaceState(null, "", b.dataset.tab === "desk" ? location.pathname + location.search : "#" + b.dataset.tab); }));

  const picker = h("input", { type: "file", accept: ".txt,.text,.md,.markdown,.html,.htm,text/plain,text/markdown,text/html", hidden: true, "aria-hidden": "true" });
  document.body.append(picker);
  let pickFor = null;   /* an Athenaeum shelf entry the picked file is the copy of */
  picker.addEventListener("change", async () => {
    const f = picker.files[0]; picker.value = "";
    if (!f) return;
    const link = pickFor; pickFor = null;
    try {
      const s = await addFile(f.name, f.type, await f.arrayBuffer(), link ? { athenaeum: link } : {});
      if (s) { paint(); openText(s.textId); }
    } catch (e) { toast(e.message || "That file couldn't be read."); }
  });
  function chooseFile(link) { pickFor = link || null; picker.click(); }

  function progressOf(s) { return s.pct === undefined ? 0 : s.pct; }
  function paintDesk() {
    const box = $("#cal-desk");
    const list = shelf().slice().sort((a, b) => String(b.readAt || b.addedAt).localeCompare(String(a.readAt || a.addedAt)));
    const last = list.find((s) => s.readAt);
    const kids = [];
    if (last) {
      kids.push(h("article.glass.cal-continue", { "aria-label": "Continue reading" },
        h("p.kicker", null, "Continue reading"),
        h("h2.cal-ct", null, last.title),
        h("p.cal-where", null, (last.chapter ? last.chapter + " · " : "") + `${progressOf(last)}% read` + (last.minutesLeft ? ` · about ${last.minutesLeft > 90 ? Math.round(last.minutesLeft / 60) + " hours" : last.minutesLeft + " min"} left` : "") + (last.readAt ? ` · ${when(last.readAt)}` : "")),
        h("div.cal-bar", { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(progressOf(last)), "aria-label": "Read" }, h("span", { style: `width:${progressOf(last)}%` })),
        h("div.cal-acts", null, h("button.btn", { type: "button", "data-resume": last.textId, onclick: () => openText(last.textId) }, "Resume at the same line"))));
    }
    const drop = h("div.glass.cal-open", { id: "cal-open", tabindex: "-1" },
      h("h2.cal-h", null, "Bring a text to the desk"),
      h("p.sub", null, "Plain text, Markdown or HTML from this device. The original file is kept exactly as it is; Calliope only reads it."),
      h("div.cal-acts", null,
        h("button.btn", { type: "button", id: "cal-pick", onclick: () => chooseFile() }, "Open a text file"),
        h("details.cal-paste", null, h("summary.btn.quiet", null, "Paste a passage"),
          h("form", { onsubmit: pasteSubmit },
            h("label.f.wide", null, "Title", h("input", { name: "title", maxlength: "160", required: true, placeholder: "What it's called" })),
            h("label.f.wide", null, "Text", h("textarea.ta", { name: "text", required: true, rows: "6", placeholder: "Paste the words you want to read and mark" })),
            h("button.btn.small", { type: "submit" }, "Keep and read")))),
      h("p.fine.cal-drophint", null, "Or drop a file here."));
    for (const ev of ["dragenter", "dragover"]) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); });
    for (const ev of ["dragleave", "drop"]) drop.addEventListener(ev, () => drop.classList.remove("over"));
    drop.addEventListener("drop", async (e) => {
      e.preventDefault();
      const f = e.dataTransfer && e.dataTransfer.files[0];
      if (!f) return;
      try { const s = await addFile(f.name, f.type, await f.arrayBuffer()); if (s) { paint(); openText(s.textId); } } catch (err) { toast(err.message || "That file couldn't be read."); }
    });
    kids.push(drop);
    const cards = list.map((s) => {
      const n = marks().filter((m) => m.textId === s.textId).length;
      return h("li.glass.cal-book", { "data-text": s.textId },
        h("button.cal-book-open", { type: "button", onclick: () => openText(s.textId), "aria-label": `Read ${s.title}` },
          h("b", null, s.title),
          h("span.cal-meta", null, `${progressOf(s)}% · ${n} mark${n === 1 ? "" : "s"}` + (s.fileName ? ` · ${s.fileName}` : "")),
          h("span.cal-bar", { "aria-hidden": "true" }, h("span", { style: `width:${progressOf(s)}%` }))),
        h("button.btn.quiet.small", { type: "button", onclick: () => removeText(s), "aria-label": `Take ${s.title} off the desk` }, "Remove"));
    });
    kids.push(h("section.cal-shelf", { "aria-label": "On your desk" },
      h("h2.cal-h", null, list.length ? `On your desk · ${list.length}` : "Your desk is empty"),
      list.length ? h("ul.cal-books", null, ...cards) : h("p.sub", null, "Nothing is here yet. Open a text above; it stays on this device, ready where you left it.")));
    box.replaceChildren(...kids);
  }
  async function pasteSubmit(e) {
    e.preventDefault();
    const f = e.target, title = f.title.value.trim(), text = f.text.value;
    if (!title) return PK.need ? PK.need(f.title, "Give it a title") : toast("Give it a title");
    if (!text.trim()) return PK.need ? PK.need(f.text, "Paste some words") : toast("Paste some words");
    const name = title.replace(/[\\/:*?"<>|]+/g, " ").slice(0, 120) + ".txt";
    try {
      const s = await addFile(name, "text/plain", new TextEncoder().encode((text.startsWith(title) ? "" : title + "\n\n") + text).buffer);
      if (s) { f.reset(); paint(); openText(s.textId); }
    } catch (err) { toast(err.message || "That text couldn't be kept."); }
  }
  function removeText(s) {
    if (!confirm(`Take “${s.title}” off the desk? Its place and ${marks().filter((m) => m.textId === s.textId).length} marks go with it. Your original file is not touched.`)) return;
    const gone = { shelf: s, marks: marks().filter((m) => m.textId === s.textId), rec: null };
    getText(s.textId).then((rec) => { gone.rec = rec || null; }).catch(() => {}).finally(async () => {
      S.remove("shelf", s.id);
      S.set("marks", marks().filter((m) => m.textId !== s.textId));
      try { await tx("readwrite", (st) => req(st.delete(s.textId))); } catch (_) { /* nothing kept to remove */ }
      paint();
      undoToast(`“${s.title}” taken off the desk.`, async () => {
        if (gone.rec) { try { await tx("readwrite", (st) => req(st.put(gone.rec))); } catch (_) { memory = gone.rec; } }
        S.set("shelf", shelf().concat(gone.shelf)); S.set("marks", marks().concat(gone.marks)); paint(); toast("Back on the desk.");
      });
    });
  }
  function undoToast(text, undo) {
    const t = h("div.cal-undo", { role: "status" }, h("span", null, text), h("button.btn.small", { type: "button" }, "Undo"));
    document.body.append(t);
    let done = false;
    const close = () => { if (!done) { done = true; t.remove(); } };
    t.querySelector("button").onclick = () => { close(); undo(); };
    setTimeout(close, 9000);
  }

  function paintMarks() {
    const box = $("#cal-marks");
    const all = marks(), books = new Map(shelf().map((s) => [s.textId, s]));
    if (!all.length) { box.replaceChildren(h("div.glass.cal-empty", null, h("h2.cal-h", null, "No marked passages yet"), h("p.sub", null, "While reading, tap a paragraph and choose Mark this passage. Every mark comes back here, with the way into its place."))); return; }
    const groups = new Map();
    for (const m of all) { if (!groups.has(m.textId)) groups.set(m.textId, []); groups.get(m.textId).push(m); }
    box.replaceChildren(...[...groups].map(([tid, ms]) => h("section.glass.cal-markgroup", null,
      h("h2.cal-h", null, (books.get(tid) || {}).title || "A text no longer on the desk"),
      h("ul.cal-marklist", null, ...ms.sort((a, b) => a.b - b.b).map((m) => markRow(m, books.has(tid)))))));
  }
  function markRow(m, open) {
    return h("li.cal-mark", { "data-mark": m.id },
      h("blockquote", null, m.quote),
      m.note ? h("p.cal-note", null, m.note) : null,
      h("p.fine", null, (m.chapter ? m.chapter + " · " : "") + when(m.at)),
      h("div.cal-acts", null,
        open ? h("button.btn.quiet.small", { type: "button", onclick: () => openText(m.textId, { b: m.b, f: 0 }, m.id) }, "Go to the passage") : null,
        h("button.btn.quiet.small", { type: "button", onclick: () => toAthenaeum(m.quote, (shelfFor(m.textId) || {}).title, m.note) }, "Take to Athenaeum"),
        h("button.btn.quiet.small", { type: "button", onclick: () => removeMark(m) }, "Remove")));
  }
  function removeMark(m) {
    S.remove("marks", m.id); paint(); if (reading) paintReaderMarks();
    undoToast("Mark removed.", () => { S.set("marks", marks().concat(m)); paint(); if (reading) { paintReaderMarks(); showMarksInText(); } });
    if (reading) showMarksInText();
  }
  function paintAth() {
    const box = $("#cal-ath"), list = athenaeumShelf();
    const linked = new Map(shelf().filter((s) => s.athenaeum).map((s) => [s.athenaeum, s]));
    box.replaceChildren(h("div.glass.cal-athhead", null,
      h("h2.cal-h", null, "Athenaeum's shelf"),
      h("p.sub", null, "Calliope reads this list and never changes it. Open your own copy of a book and Calliope keeps the place; the shelf stays in Athenaeum."),
      h("a.btn.quiet.small", { href: "../athenaeum/#shelf" }, "Open the shelf in Athenaeum")),
      list.length ? h("ul.cal-books", null, ...list.map((b) => {
        const s = linked.get(b.id);
        return h("li.glass.cal-book", null,
          h("span.cal-book-open", null, h("b", null, b.title), h("span.cal-meta", null, [b.author, b.kind, b.status].filter(Boolean).join(" · "))),
          s ? h("button.btn.small", { type: "button", onclick: () => openText(s.textId) }, `Read · ${progressOf(s)}%`)
            : h("button.btn.quiet.small", { type: "button", onclick: () => chooseFile(b.id) }, "Open my copy"));
      })) : h("p.sub.glass.cal-empty", null, "Athenaeum's shelf has no books on this device yet."));
  }
  function paint() { if (tab === "desk") paintDesk(); else if (tab === "marks") paintMarks(); else paintAth(); }

  /* ---------- the reader ---------- */
  const rd = h("section.cal-reader", { role: "dialog", "aria-modal": "true", "aria-label": "Reader", hidden: true, tabindex: "-1" });
  rd.innerHTML = `
    <header class="cal-rtop">
      <button class="btn quiet small cal-close" type="button" data-r="close" aria-label="Close the book">Close</button>
      <div class="cal-rtitle"><b></b><span></span></div>
      <span class="cal-rpct" aria-live="polite"></span>
      <button class="btn quiet small cal-listen" type="button" data-r="listen" aria-pressed="false" hidden>Listen</button>
      <button class="btn quiet small" type="button" data-r="contents" aria-expanded="false">Contents</button>
      <button class="btn quiet small" type="button" data-r="marks" aria-expanded="false">Marks</button>
      <button class="btn quiet small" type="button" data-r="type" aria-expanded="false" aria-label="Type and light">Aa</button>
    </header>
    <div class="cal-panel" data-panel="type" hidden>
      <div class="cal-row"><span>Size</span><button class="btn quiet small" type="button" data-r="smaller" aria-label="Smaller type">A−</button><output class="cal-size"></output><button class="btn quiet small" type="button" data-r="larger" aria-label="Larger type">A+</button></div>
      <div class="cal-row"><span>Lines</span><button class="btn quiet small" type="button" data-r="tighter">Closer</button><button class="btn quiet small" type="button" data-r="looser">Looser</button></div>
      <div class="cal-row"><span>Width</span><button class="btn quiet small" type="button" data-r="narrower">Narrower</button><button class="btn quiet small" type="button" data-r="wider">Wider</button></div>
      <div class="cal-row" role="radiogroup" aria-label="Face"><span>Face</span><button class="btn quiet small" type="button" role="radio" data-face="serif">Serif</button><button class="btn quiet small" type="button" role="radio" data-face="sans">Sans</button></div>
      <div class="cal-row" role="radiogroup" aria-label="Light"><span>Light</span>${Object.entries(LIGHTS).map(([k, v]) => `<button class="btn quiet small" type="button" role="radio" data-light="${k}">${v}</button>`).join("")}</div>
    </div>
    <div class="cal-panel" data-panel="contents" hidden><ol class="cal-toc"></ol></div>
    <div class="cal-panel" data-panel="marks" hidden><ul class="cal-rmarks"></ul></div>
    <article class="cal-text" lang="en"></article>
    <div class="cal-voice" role="group" aria-label="Reading aloud" hidden>
      <button type="button" data-v="back" aria-label="Back a paragraph"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6v12M19 6l-9 6 9 6z"/></svg></button>
      <button type="button" data-v="play" class="cal-vplay" aria-label="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg></button>
      <button type="button" data-v="on" aria-label="On a paragraph"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 6v12M5 6l9 6-9 6z"/></svg></button>
      <label>Pace<select data-v="rate"><option value="0.8">Slow</option><option value="1">Normal</option><option value="1.2">Brisk</option><option value="1.45">Fast</option></select></label>
      <label class="cal-vwho">Voice<select data-v="voice"></select></label>
      <label>Stop<select data-v="stop"><option value="">Never</option><option value="chapter">End of chapter</option><option value="15">In 15 min</option><option value="30">In 30 min</option><option value="60">In an hour</option></select></label>
      <button type="button" data-v="end" aria-label="Stop reading aloud"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <div class="cal-sel" role="toolbar" aria-label="This passage" hidden>
      <button class="btn small" type="button" data-r="mark">Mark this passage</button>
      <button class="btn quiet small" type="button" data-r="note">Mark with a note</button>
      <button class="btn quiet small" type="button" data-r="athenaeum">Take to Athenaeum</button>
      <button class="btn quiet small" type="button" data-r="unsel" aria-label="Done with this passage">Done</button>
    </div>`;
  document.body.append(rd);
  const article = rd.querySelector(".cal-text");
  let reading = null, pushed = false;   /* reading: { id, s (shelf record), bl (blocks), sel (block index), saveT } */

  function applyPrefs() {
    const p = prefs();
    rd.style.setProperty("--cal-size", p.size + "px"); rd.style.setProperty("--cal-lead", String(p.lead)); rd.style.setProperty("--cal-width", p.width + "em");
    rd.dataset.face = p.face; rd.dataset.light = p.light;
    rd.querySelector(".cal-size").textContent = p.size + " px";
    rd.querySelectorAll("button[data-face]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.face === p.face)));
    rd.querySelectorAll("button[data-light]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.light === p.light)));
  }
  function setPref(k, v) {
    const pos = here();
    const p = prefs(); p[k] = v; S.set("prefs", p); applyPrefs();
    if (pos) requestAnimationFrame(() => goTo(pos));   /* the same words stay at the top after the type changes */
  }

  async function openText(id, at, markId) {
    const s = shelfFor(id);
    if (!s) { toast("That text isn't on this device's desk."); return; }
    let rec;
    try { rec = await getText(id); } catch (_) { rec = null; }
    if (!rec || !rec.original) { toast("This browser no longer holds that text. Open the file again to keep reading; your place and marks are kept."); return; }
    let bl;
    try { bl = await blocksOf(rec); } catch (_) { toast("That text couldn't be read."); return; }
    reading = { id, s, bl, sel: null, saveT: 0 };
    rd.querySelector(".cal-rtitle b").textContent = s.title;
    article.replaceChildren(...bl.map((x, b) => x.k === "h"
      ? h(x.lvl === 1 ? "h2.cal-hd.cal-h1" : x.lvl === 3 ? "h3.cal-hd" : "h2.cal-hd", { "data-b": String(b), id: "b" + b, tabindex: "-1" }, x.t)
      : h("p.cal-p", { "data-b": String(b), tabindex: "-1" }, x.t)));
    rd.querySelector(".cal-toc").replaceChildren(...R.chapters(bl).map((c) => h("li", null, h("button.cal-tocb", { type: "button", "data-go": String(c.b), style: `--lvl:${c.lvl}` }, c.t))));
    if (!rd.querySelector(".cal-toc").children.length) rd.querySelector(".cal-toc").replaceChildren(h("li.fine", null, "This text has no headings. Marks and the progress bar still find your place."));
    applyPrefs();
    closePanels();
    rd.hidden = false;
    document.body.classList.add("cal-reading");
    /* opened here: Back closes the book. Arrived at #read (the loggia's lectern, a link): closing stays on the desk. */
    pushed = location.hash !== "#read";
    if (pushed) history.pushState({ calRead: id }, "", "#read");
    showMarksInText(); paintReaderMarks();
    S.set("last", { textId: id, at: new Date().toISOString() });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (at && at.head) { const c = R.chapters(bl).find((x) => x.t === at.head); at = c ? { b: c.b, f: 0 } : null; }   /* a shelf opens a book at a chapter by its name */
    goTo(at || s.pos || { b: 0, f: 0 });
    if (markId) { const m = marks().find((x) => x.id === markId); if (m) flash(m.b); }
    rd.focus({ preventScroll: true });
    track();
  }
  function closeReader(fromHistory) {
    if (!reading) return;
    hush();
    save(true);
    const id = reading.id;
    reading = null; rd.hidden = true; document.body.classList.remove("cal-reading"); select(null);
    if (!fromHistory && location.hash === "#read") { if (pushed) history.back(); else history.replaceState(null, "", location.pathname + location.search); }
    pushed = false;
    paint();
    const card = app.querySelector(`[data-text="${id}"] .cal-book-open`) || app.querySelector("[data-resume]");
    if (card) card.focus({ preventScroll: false });
  }
  /* where the reader is: the first block whose bottom is below the top of the reading area, and how far down it */
  function here() {
    if (!reading) return null;
    const top = rd.querySelector(".cal-rtop").getBoundingClientRect().bottom + 8;
    for (const n of article.children) {
      const r = n.getBoundingClientRect();
      if (r.bottom > top) return { b: Number(n.dataset.b), f: r.height ? Math.max(0, Math.min(1, (top - r.top) / r.height)) : 0 };
    }
    return { b: reading.bl.length - 1, f: 1 };
  }
  function goTo(pos) {
    if (!reading) return;
    const p = R.clampPos(reading.bl, pos);
    const n = article.querySelector(`[data-b="${p.b}"]`);
    if (!n) return;
    const top = rd.querySelector(".cal-rtop").getBoundingClientRect().bottom + 8;
    rd.scrollTop += n.getBoundingClientRect().top - top + p.f * n.getBoundingClientRect().height;
    status();
  }
  function status() {
    const pos = here();
    if (!pos || !reading) return;
    const pr = R.progress(reading.bl, pos), ch = R.chapterAt(reading.bl, pos.b);
    rd.querySelector(".cal-rpct").textContent = `${Math.round(pr.pct)}%`;
    rd.querySelector(".cal-rtitle span").textContent = ch && ch.t !== reading.s.title ? ch.t : reading.s.author || "";
    return { pos, pr, ch };
  }
  /* the words at a place, for the lectern's open page (stage.js) */
  function placeWords(pos) {
    let t = ""; for (let b = pos.b; b < reading.bl.length && t.length < 420; b++) { const x = reading.bl[b]; if (x.k === "h") { if (t) break; continue; } let s = x.t; if (b === pos.b && pos.f > 0.02) { const k = s.indexOf(". ", Math.floor(s.length * pos.f) - 80); s = k > 0 && k < s.length - 60 ? s.slice(k + 2) : s.slice(s.indexOf(" ", Math.floor(s.length * pos.f)) + 1); } t += (t ? " " : "") + s; }
    return t.replace(/\s+/g, " ").slice(0, 440);
  }
  /* the place is saved as the reader moves (a moment after scrolling stops), on leaving the page and on closing */
  function save(now) {
    if (!reading) return;
    clearTimeout(reading.saveT);
    const run = () => {
      if (!reading) return;
      const st = status();
      if (!st) return;
      const at = new Date().toISOString();
      S.update("shelf", reading.s.id, { pos: st.pos, pct: Math.round(st.pr.pct), minutesLeft: st.pr.minutesLeft, chapter: st.ch ? st.ch.t : "", at: placeWords(st.pos), readAt: at });
      reading.s = shelfFor(reading.id) || reading.s;
    };
    if (now) run(); else reading.saveT = setTimeout(run, 450);
  }
  let ticking = false;
  function track() { rd.onscroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; status(); save(false); }); }; }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(true); });
  window.addEventListener("pagehide", () => save(true));

  function select(b) {
    article.querySelectorAll(".cal-on").forEach((n) => n.classList.remove("cal-on"));
    const bar = rd.querySelector(".cal-sel");
    if (!reading || b === null || b === undefined) { if (reading) reading.sel = null; bar.hidden = true; return; }
    reading.sel = b;
    const n = article.querySelector(`[data-b="${b}"]`);
    if (n) n.classList.add("cal-on");
    bar.hidden = false;
    bar.querySelector("button").focus({ preventScroll: true });
  }
  async function blockSha(t) { try { return await sha256(new TextEncoder().encode(t)); } catch (_) { return undefined; } }
  async function addMark(withNote) {
    if (!reading) return;
    const b = reading.sel ?? (here() || {}).b;
    if (b === undefined) return;
    const blk = reading.bl[b];
    if (marks().some((m) => m.textId === reading.id && m.b === b)) { toast("That passage is already marked."); select(null); return; }
    let note;
    if (withNote) { note = prompt("A note for this passage (optional):", ""); if (note === null) return; note = note.trim().slice(0, R.LIMITS.note) || undefined; }
    const ch = R.chapterAt(reading.bl, b);
    const m = { textId: reading.id, b, quote: R.quote(blk.t), at: new Date().toISOString(), chapter: ch ? ch.t : "" };
    const qsha = await blockSha(blk.t);
    if (qsha) m.qsha = qsha;
    if (note) m.note = note;
    S.add("marks", m);
    select(null); showMarksInText(); paintReaderMarks();
    toast("Marked. It's in Marks and on your desk.");
  }
  function showMarksInText() {
    if (!reading) return;
    const set = new Set(marks().filter((m) => m.textId === reading.id).map((m) => m.b));
    article.querySelectorAll("[data-b]").forEach((n) => n.classList.toggle("cal-marked", set.has(Number(n.dataset.b))));
  }
  async function paintReaderMarks() {
    if (!reading) return;
    const list = marks().filter((m) => m.textId === reading.id).sort((a, b) => a.b - b.b);
    const ul = rd.querySelector(".cal-rmarks");
    if (!list.length) { ul.replaceChildren(h("li.fine", null, "No marks in this text yet. Tap a paragraph to mark it.")); return; }
    const rows = [];
    for (const m of list) {
      const state = R.checkMark(m, reading.bl, m.qsha && reading.bl[m.b] ? await blockSha(reading.bl[m.b].t) : undefined);
      rows.push(h("li.cal-rmark", null,
        h("button.cal-tocb", { type: "button", "data-go": String(m.b), "data-mark": m.id }, m.quote),
        m.note ? h("p.cal-note", null, m.note) : null,
        state !== "ok" ? h("p.fine", null, state === "gone" ? "This mark is past the end of the text as it is now." : "The words here have changed since this was marked.") : null));
    }
    ul.replaceChildren(...rows);
  }
  function flash(b) {
    const n = article.querySelector(`[data-b="${b}"]`);
    if (!n) return;
    n.classList.add("cal-flash");
    setTimeout(() => n.classList.remove("cal-flash"), reduce() ? 1200 : 2400);
  }
  function closePanels() { rd.querySelectorAll(".cal-panel").forEach((p) => { p.hidden = true; }); rd.querySelectorAll("[data-r=contents],[data-r=marks],[data-r=type]").forEach((b) => b.setAttribute("aria-expanded", "false")); }
  function togglePanel(name) {
    const p = rd.querySelector(`[data-panel="${name}"]`), was = !p.hidden;
    closePanels();
    if (!was) { p.hidden = false; rd.querySelector(`[data-r="${name}"]`).setAttribute("aria-expanded", "true"); const f = p.querySelector("button"); if (f) f.focus(); }
  }
  /* a passage goes to Athenaeum through its own capture form: the owner keeps it there by hand */
  function toAthenaeum(text, title, note) {
    const words = `${text}${note ? "\n\n" + note : ""}\n\n— ${title || "a text in Calliope"}`;
    try { sessionStorage.setItem("prometheus.handoff", JSON.stringify({ pillar: "athenaeum", text: words, from: "calliope", at: Date.now() })); }
    catch (_) { toast("This browser won't hand the passage over. Copy it instead."); return; }
    save(true);
    location.href = "../athenaeum/#new";
  }
  rd.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) { closePanels(); goTo({ b: Number(go.dataset.go), f: 0 }); flash(Number(go.dataset.go)); save(false); return; }
    const r = e.target.closest("[data-r]");
    if (r) {
      const a = r.dataset.r, p = prefs();
      if (a === "close") closeReader();
      else if (a === "listen") { if (say.on) hush(); else listen(reading && reading.sel !== null ? reading.sel : undefined); }
      else if (a === "contents" || a === "marks" || a === "type") togglePanel(a);
      else if (a === "smaller") setPref("size", Math.max(14, p.size - 1));
      else if (a === "larger") setPref("size", Math.min(30, p.size + 1));
      else if (a === "tighter") setPref("lead", Math.max(1.3, Math.round((p.lead - 0.1) * 10) / 10));
      else if (a === "looser") setPref("lead", Math.min(2.2, Math.round((p.lead + 0.1) * 10) / 10));
      else if (a === "narrower") setPref("width", Math.max(26, p.width - 2));
      else if (a === "wider") setPref("width", Math.min(52, p.width + 2));
      else if (a === "mark") addMark(false);
      else if (a === "note") addMark(true);
      else if (a === "athenaeum" && reading && reading.sel !== null) toAthenaeum(reading.bl[reading.sel].t, reading.s.title);
      else if (a === "unsel") select(null);
      return;
    }
    const f = e.target.closest("button[data-face]"); if (f) { setPref("face", f.dataset.face); return; }   /* the reader itself carries data-face and data-light */
    const l = e.target.closest("button[data-light]"); if (l) { setPref("light", l.dataset.light); return; }
    const blk = e.target.closest(".cal-text [data-b]");
    if (blk && !getSelection().toString()) select(reading && reading.sel === Number(blk.dataset.b) ? null : Number(blk.dataset.b));
  });
  rd.addEventListener("keydown", (e) => {
    if (e.target.matches("input,textarea")) return;
    if (e.key === "Escape") { e.preventDefault(); if (!rd.querySelector(".cal-panel:not([hidden])") && (!reading || reading.sel === null)) closeReader(); else { closePanels(); select(null); rd.focus(); } return; }
    if (e.key === "b" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); addMark(false); return; }
    if ((e.key === "]" || e.key === "[") && reading) {
      e.preventDefault();
      const cur = (here() || {}).b || 0, chs = R.chapters(reading.bl);
      const t = e.key === "]" ? chs.find((c) => c.b > cur) : chs.slice().reverse().find((c) => c.b < cur);
      if (t) { goTo({ b: t.b, f: 0 }); save(false); }
      return;
    }
    if (e.key === "Enter" && e.target.matches(".cal-text [data-b]")) { select(Number(e.target.dataset.b)); }
  });
  window.addEventListener("popstate", () => { if (reading && location.hash !== "#read") closeReader(true); else route(); });

  /* ---------- reading aloud (21 Dec 2026): the device's own voices, a sentence at a time ----------
     Long paragraphs are spoken sentence by sentence (a browser cuts a long utterance off), the sentence being read is lit in the text,
     the page follows it, and the place is kept as it goes. Pace and voice are remembered; the screen stays awake while it reads. */
  const say = { on: false, paused: false, b: 0, k: 0, list: [], n: 0, until: 0, stop: "", lock: null };
  const vbar = rd.querySelector(".cal-voice"), V = (k) => vbar.querySelector(`[data-v="${k}"]`);
  const sentences = (t) => { const out = []; const re = /[^.!?;:\u2014]+(?:[.!?;:\u2014]+["'\u201d\u2019)\]]*\s*|$)/g; let m, from = 0, buf = ""; while ((m = re.exec(t)) && m[0]) { if (buf && (buf + m[0]).length > 210) { out.push([from, buf]); from += buf.length; buf = ""; } buf += m[0]; if (/[.!?]["'\u201d\u2019)\]]*\s*$/.test(buf) && buf.length > 40) { out.push([from, buf]); from += buf.length; buf = ""; } } if (buf.trim()) out.push([from, buf]); return out; };
  function voices() { const l = speech ? speech.getVoices() : [], en = l.filter((v) => /^en/i.test(v.lang)); return (en.length ? en : l).sort((a, b) => Number(b.localService) - Number(a.localService) || Number(/en[-_]US/i.test(b.lang)) - Number(/en[-_]US/i.test(a.lang)) || a.name.localeCompare(b.name)); }
  function paintVoices() { const l = voices(), sel = V("voice"), cur = prefs().voice; sel.replaceChildren(...l.map((v) => h("option", { value: v.voiceURI }, v.name.replace(/^(Google|Microsoft|Apple)\s+/, "").replace(/\s*\(.*\)$/, "").slice(0, 34) + (v.localService ? "" : " (needs a network)")))); if (cur && l.some((v) => v.voiceURI === cur)) sel.value = cur; vbar.querySelector(".cal-vwho").hidden = l.length < 2; rd.querySelector(".cal-listen").hidden = !speech; }
  if (speech) { try { speech.addEventListener("voiceschanged", paintVoices); } catch (_) { /* older engines */ } }
  function lit(b, from, len) {
    article.querySelectorAll(".cal-say").forEach((n) => { if (Number(n.dataset.b) !== b) n.classList.remove("cal-say"); });
    const n = article.querySelector(`[data-b="${b}"]`); if (!n) return; n.classList.add("cal-say");
    if (window.CSS && CSS.highlights && n.firstChild && len) { const r = new Range(); try { r.setStart(n.firstChild, Math.min(from, n.firstChild.length)); r.setEnd(n.firstChild, Math.min(from + len, n.firstChild.length)); CSS.highlights.set("cal-voice", new Highlight(r)); const q = r.getBoundingClientRect(), top = rd.querySelector(".cal-rtop").getBoundingClientRect().bottom, low = innerHeight - vbar.offsetHeight - 14; if (q.top < top + 12 || q.bottom > low) rd.scrollBy({ top: q.top - top - 70, behavior: reduce() ? "auto" : "smooth" }); } catch (_) { /* the paragraph light is enough */ } }
    else { const q = n.getBoundingClientRect(); if (q.top < 90 || q.top > innerHeight - vbar.offsetHeight - 60) n.scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" }); }
  }
  function next() {
    if (!say.on || say.paused || !reading) return;
    if (say.until && Date.now() > say.until) return hush("That's the time you set.");
    while (say.k >= say.list.length) { say.b++; say.k = 0; const x = reading.bl[say.b]; if (!x) return hush("That's the end of the book."); if (x.k === "h" && say.stop === "chapter") return hush("End of the chapter."); say.list = sentences(x.t); save(false); }
    const [from, t] = say.list[say.k], u = new SpeechSynthesisUtterance(t.trim()), p = prefs(), v = voices().find((x) => x.voiceURI === (p.voice || "")) || voices()[0], n = ++say.n;
    if (v) { u.voice = v; u.lang = v.lang; } u.rate = p.rate || 1; u.onend = () => { if (n !== say.n) return; say.k++; next(); }; u.onerror = (e) => { if (n !== say.n || e.error === "canceled" || e.error === "interrupted") return; hush(e.error === "network" ? "That voice needs a network. Pick another." : "This device couldn't read that aloud."); };
    lit(say.b, from, t.length); speech.speak(u); say.u = u;                         // kept: some browsers drop an utterance nothing holds
  }
  async function awake(on) { try { if (on && navigator.wakeLock) say.lock = await navigator.wakeLock.request("screen"); else if (say.lock) { await say.lock.release(); say.lock = null; } } catch (_) { say.lock = null; } }
  function paintVoice() { vbar.hidden = !say.on; rd.classList.toggle("cal-speaking", say.on); const b = rd.querySelector(".cal-listen"); b.setAttribute("aria-pressed", String(say.on)); b.textContent = say.on ? "Listening" : "Listen"; const pl = V("play"); pl.setAttribute("aria-label", say.paused ? "Go on reading" : "Pause"); pl.querySelector("path").setAttribute("d", say.paused ? "M8 5l11 7-11 7z" : "M8 5v14M16 5v14"); V("rate").value = String(prefs().rate || 1); }
  function listen(b) {
    if (!speech) { toast("This browser has no reading voice."); return; } if (!reading) return;
    const pos = here() || { b: 0 }; say.b = b !== undefined ? b : pos.b; const x = reading.bl[say.b]; say.list = sentences(x ? x.t : ""); say.k = 0;
    if (b === undefined && pos.f > 0.05 && x) { const c = pos.f * x.t.length; say.k = Math.max(0, say.list.findIndex(([f, t]) => f + t.length > c)); }
    closePanels(); select(null); paintVoices(); say.on = true; say.paused = false; say.n++; speech.cancel(); paintVoice(); awake(true); next();
  }
  function hush(why) { if (!say.on) return; say.on = false; say.paused = false; say.n++; say.until = 0; say.stop = ""; V("stop").value = ""; speech.cancel(); paintVoice(); awake(false); article.querySelectorAll(".cal-say").forEach((n) => n.classList.remove("cal-say")); if (window.CSS && CSS.highlights) CSS.highlights.delete("cal-voice"); if (why) toast(why); }
  function jump(d) { say.n++; speech.cancel(); let b = say.b; if (d < 0 && say.k > 0) b++; do { b += d; } while (reading.bl[b] && !reading.bl[b].t); say.b = Math.max(0, Math.min(reading.bl.length - 1, b)); say.k = 0; say.list = sentences(reading.bl[say.b].t); say.paused = false; paintVoice(); next(); save(false); }
  vbar.addEventListener("click", (e) => { const b = e.target.closest("button[data-v]"); if (!b) return; e.stopPropagation(); const a = b.dataset.v; if (a === "end") hush(); else if (a === "back") jump(-1); else if (a === "on") jump(1); else if (a === "play") { say.paused = !say.paused; say.n++; speech.cancel(); paintVoice(); if (!say.paused) next(); } });
  vbar.addEventListener("change", (e) => { const a = e.target.dataset.v, v = e.target.value, p = prefs(); if (a === "stop") { say.stop = v === "chapter" ? v : ""; say.until = Number(v) ? Date.now() + Number(v) * 6e4 : 0; return; } if (a === "rate") p.rate = Number(v); if (a === "voice") p.voice = v; S.set("prefs", p); if (say.on && !say.paused) { say.n++; speech.cancel(); next(); } });
  window.addEventListener("pagehide", () => { if (speech && say.on) speech.cancel(); });
  paintVoices();

  /* ---------- export and import (one file with the originals) ---------- */
  const b64 = (buf) => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  $("#cal-export").addEventListener("click", async () => {
    let texts = [];
    try { texts = await allTexts(); } catch (_) { if (memory) texts = [memory]; }
    const out = { schema: "calliope-room/1", exported: new Date().toISOString(), prefs: prefs(), shelf: shelf(), marks: marks(), texts: [] };
    for (const t of texts) out.texts.push({ id: t.id, title: t.title, fileName: t.fileName, kind: t.kind, sha: t.sha, size: t.size, addedAt: t.addedAt, original: b64(await t.original.arrayBuffer()) });
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" })), download: `calliope-reading-room-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
    toast(`Exported ${out.texts.length} text${out.texts.length === 1 ? "" : "s"}, ${out.marks.length} marks and every place.`);
  });
  $("#cal-import").addEventListener("click", async () => {
    const f = await PK.pickFile();
    if (!f) return;
    let file;
    try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't a Calliope reading-room file."); return; }
    let here0;
    try { here0 = { texts: (await allTexts()).map(({ original, ...t }) => t), shelf: shelf(), marks: marks() }; } catch (_) { toast("This browser won't keep texts, so nothing can be imported here."); return; }
    const p = R.plan(here0, file);
    if (p.error) { toast(p.error); return; }
    for (const t of p.addTexts) { const raw = file.texts.find((x) => x.id === t.id); if (!raw || typeof raw.original !== "string" || (await sha256(unb64(raw.original))) !== t.sha) { toast(`The text “${t.title}” in that file doesn't match its fingerprint. Nothing was imported.`); return; } }
    if (!p.addTexts.length && !p.addShelf.length && !p.moveShelf.length && !p.addMarks.length) { toast("Everything in that file is already here."); return; }
    if (!confirm(`Import ${p.addTexts.length} new text${p.addTexts.length === 1 ? "" : "s"}, ${p.addMarks.length} marks and ${p.moveShelf.length} later reading places? The ${p.kept} texts already here are kept as they are.`)) return;
    try {
      await tx("readwrite", (st) => Promise.all(p.addTexts.map((t) => { const raw = file.texts.find((x) => x.id === t.id); return req(st.put({ ...t, original: new Blob([unb64(raw.original)]) })); })));
    } catch (_) { toast("This browser didn't keep the texts. Nothing else was changed."); return; }
    S.set("shelf", shelf().concat(p.addShelf).map((s) => { const mv = p.moveShelf.find((m) => m.id === s.id); return mv ? { ...s, pos: mv.pos } : s; }));
    S.set("marks", marks().concat(p.addMarks));
    paint(); toast("Imported. Nothing already here was replaced.");
  });

  /* ---------- arriving: #read (the lectern), #marks, #athenaeum, #open; Back closes the book ---------- */
  function route() {
    const hsh = location.hash;
    if (hsh === "#read") {
      const last = S.get("last"), s = last && shelfFor(last.textId);
      if (s) { if (!reading) openText(s.textId); }
      else { history.replaceState(null, "", "#open"); switchTab("desk"); const o = $("#cal-open"); if (o) { o.classList.add("cal-call"); o.focus(); } toast("Nothing open yet: bring a text to the desk."); }
    } else if (hsh === "#marks") switchTab("marks");
    else if (hsh === "#athenaeum") switchTab("athenaeum");
    else if (hsh === "#open") { switchTab("desk"); const o = $("#cal-open"); if (o) { o.classList.add("cal-call"); o.scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" }); $("#cal-pick").focus({ preventScroll: true }); } }
    else if (!reading) switchTab(tab);
  }
  /* back to the room the reader came from: the poet's loggia in the city */
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.cal-room", { href: ref.href }, "The loggia"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  window.addEventListener("storage", (e) => { if (e.key && e.key.startsWith("prometheus.calliope.") && !reading) paint(); if (e.key === "prometheus.athenaeum.shelf" && tab === "athenaeum") paint(); });
  window.CALLIOPE = { openText, closeReader, here, addFile, shelf, listen, hush, canSpeak: () => !!speech, has: (id) => getText(id).then((r) => !!(r && r.original)).catch(() => false), get reading() { return reading; }, get speaking() { return say; } };
  route();
})();
