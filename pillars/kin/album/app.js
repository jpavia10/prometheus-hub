/* Kin · the family album (Claude, 2026-11-25; owner: "Comprehensively catalog and integrate all media so its ready to show off for
   Thanksgiving tomorrow"). Reads window.KIN_LINEAGE (data.js + album.js) and window.KIN_DRIVE (catalog.js). Three views: the chapters to
   browse, a viewer for one picture with its people linked into the tree, and the show: full screen, chapter cards, slow pans, for the TV. */
(function () {
  "use strict";
  const L = window.KIN_LINEAGE, A = L && L.album, D = window.KIN_DRIVE;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DOCS = "../lineage/docs/";
  if (!A) { $("#al-main").innerHTML = '<p class="al-sec al-empty">The album did not load. Reload the page.</p>'; return; }

  const P = Object.fromEntries(L.people.map((p) => [p.id, p]));
  const SRC = Object.fromEntries(L.sources.map((s) => [s.id, s]));
  const CH = Object.fromEntries(A.chapters.map((c, i) => [c.id, Object.assign({ n: i + 1 }, c)]));
  const FACE = {}; for (const m of L.media || []) if (m.face && m.person && !FACE[m.person]) FACE[m.person] = m.face;
  const nm = (p) => { if (!p) return ""; const n = (p.names || []).find((x) => x.type === "birth") || (p.names || [])[0] || {}; return `${n.given || ""} ${n.surname || ""}`.trim(); };
  const K = window.KINFAM, say = (t) => (K ? K.plain(t) : String(t || "")), called = (id) => (K && K.known(id) ? K.first(id) : nm(P[id]).split(" ")[0] || nm(P[id]));
  /* the chapter gathered last keeps its place, under words a reader can use */
  const NAMED = { wave5: { title: "The places themselves", intro: "The ships that carried the family, the harbour towns they left, the courthouses that hold their records, and the Michigan and Tennessee places they came to. These are period or modern views, not family photographs; each caption names the record it stands for." } };
  A.chapters.forEach((c) => { const n = NAMED[c.id]; if (n) { CH[c.id].title = c.title = n.title; CH[c.id].intro = c.intro = n.intro; } });
  const items = A.items.map((it) => (/^\d{4}s?\?$/.test(it.when) ? Object.assign({}, it, { when: "perhaps " + it.when.slice(0, -1) }) : it));
  const byId = Object.fromEntries(items.map((it) => [it.id, it]));
  const drive = (id) => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
  /* Wave 5 pictures live in the Kin Drive archive (the repo push path is text-only), so they are served by Drive thumbnails; every other item uses its repo-local webp. */
  const fullSrc = (it) => it.src === "S-wave5-gemini" && it.drive ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(it.drive)}&sz=w1400` : DOCS + it.img + ".webp";
  const thumbSrc = (it) => it.src === "S-wave5-gemini" && it.drive ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(it.drive)}&sz=w480` : DOCS + "t/" + it.img + ".webp";
  const shortCap = (s) => { const m = s.match(/^(.+?[.!?])(\s|$)/); return m && m[1].length > 40 ? m[1] : s; };

  /* ---------- hero ---------- */
  const autumn = (() => { const d = new Date(); return d.getMonth() === 10 && d.getDate() >= 20; })(), KICK = autumn ? `Thanksgiving ${new Date().getFullYear()}` : "Kin";
  const people = [...new Set(items.flatMap((it) => it.ppl))].filter((id) => P[id]);
  const years = items.filter((it) => it.kind !== "doc").map((it) => it.y);
  $("#al-lede").textContent = `${items.length} pictures of the family, their papers and their places, from ${Math.min(...years)} to ${Math.max(...years)}.`;
  const who = items.filter((it) => it.who);
  $("#al-whob").textContent = `Help put a name to ${who.length} of them`;
  /* prints on the table: the top one is always whole, and the next is laid over it every few seconds */
  const TOP = [["M-bill-culberson-family-1902", "Bill and Mary with their family"], ["M-ada-charlie-callie-1988", "Ada, Charlie and Callie"], ["M-peter-family-postcard", "Peter, seated at right, and his family"], ["M-culberson-boys", null], ["M-charlie-and-aunt-callie", "Charlie and Callie"], ["M-bill-mary-portrait", "Bill and Mary"]].map(([id, t]) => byId[id] && [byId[id], t]).filter(Boolean), table = $("#al-table"), TILT = [-1.6, 1.2, -0.7, 1.8, -1.1, 0.8]; let ti = 0;
  function lay(first) {
    const [it, t] = TOP[ti % TOP.length], b = document.createElement("button"); b.type = "button"; b.className = "al-top1" + (first ? " still" : ""); b.style.setProperty("--tilt", TILT[ti % TILT.length] + "deg"); b.style.setProperty("--ar", (it.w / it.h).toFixed(4)); b.setAttribute("aria-label", "Open this picture: " + (t || shortCap(say(it.cap))));
    b.innerHTML = `<img src="${fullSrc(it)}" alt="" width="${it.w}" height="${it.h}"><span>${esc(t || shortCap(say(it.cap)))}${it.when ? `<i>${esc(it.when)}</i>` : ""}</span>`; b.addEventListener("click", () => openLb(it.id, items)); const put = () => { [...table.children].slice(0, -2).forEach((x) => x.remove()); for (const x of table.children) { x.tabIndex = -1; x.setAttribute("aria-hidden", "true"); } table.append(b); }; const im = b.querySelector("img"); if (first || im.complete) put(); else { im.onload = put; }
  }
  if (TOP.length > 2) { ti = TOP.length - 2; lay(true); ti = TOP.length - 1; lay(true); ti = 0; lay(true); } if (!RM && TOP.length > 2) setInterval(() => { if (document.hidden || !show.hidden || !lb.hidden || scrollY > innerHeight) return; ti = (ti + 1) % TOP.length; lay(); }, 6500);

  /* ---------- local family memory & "who is this?" identification notes ---------- */
  const NOTE_KEY = "prometheus.kin.albumNotes";
  const readNotes = () => { try { return JSON.parse(localStorage.getItem(NOTE_KEY) || "{}") || {}; } catch (_) { return {}; } };
  const saveNote = (id, obj) => {
    const all = readNotes();
    if (!obj || (!obj.who && !obj.memory)) delete all[id];
    else all[id] = Object.assign({ updated: new Date().toISOString().slice(0, 10) }, obj);
    try { localStorage.setItem(NOTE_KEY, JSON.stringify(all)); } catch (_) {}
    syncNoteCount();
  };
  function syncNoteCount() {
    const el = $("#al-note-count"), n = Object.keys(readNotes()).length;
    if (el) { el.textContent = String(n); $("#al-export-notes").hidden = !n; }
  }
  syncNoteCount();
  const expBtn = $("#al-export-notes");
  if (expBtn) {
    expBtn.addEventListener("click", () => {
      const notes = readNotes();
      const blob = new Blob([JSON.stringify({ kind: "kin-album-memories", exported: new Date().toISOString(), count: Object.keys(notes).length, notes }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `kin-album-memories-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    });
  }

  /* ---------- filters & century decade histogram ---------- */
  const state = { person: null, q: "", era: null };
  const ERAS = [
    { id: "", lbl: "All", fn: () => true },
    { id: "1800s", lbl: "To 1899", fn: (y) => y < 1900 },
    { id: "1900s", lbl: "1900s", fn: (y) => y >= 1900 && y < 1910 },
    { id: "1910s", lbl: "1910s", fn: (y) => y >= 1910 && y < 1920 },
    { id: "1920s", lbl: "1920–39", fn: (y) => y >= 1920 && y < 1940 },
    { id: "1940s", lbl: "1940–59", fn: (y) => y >= 1940 && y < 1960 },
    { id: "1960s", lbl: "1960–89", fn: (y) => y >= 1960 && y < 1990 },
    { id: "1990s", lbl: "Since 1990", fn: (y) => y >= 1990 },
  ];
  const decBox = $("#al-decades");
  if (decBox) {
    const counts = ERAS.map((er) => er.id ? items.filter((it) => er.fn(it.y || 1950)).length : items.length);
    const maxC = Math.max(1, ...counts.slice(1));
    decBox.innerHTML = ERAS.map((er, idx) => {
      const n = counts[idx];
      const bh = er.id ? Math.max(4, Math.round((n / maxC) * 44)) : 0;
      return `<button type="button" class="al-dec${!er.id ? " on" : ""}" aria-pressed="${!er.id}" aria-label="${er.lbl}, ${n} pictures" data-era="${er.id}">${er.id ? `<i style="height:${bh}px"></i>` : ""}<span>${er.lbl}</span></button>`;
    }).join("");
    decBox.addEventListener("click", (e) => {
      const b = e.target.closest("[data-era]"); if (!b) return;
      state.era = b.dataset.era || null;
      decBox.querySelectorAll(".al-dec").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      render();
      if (state.era) $("#al-now").scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
    });
  }

  const count = {}; for (const it of items) for (const id of it.ppl) count[id] = (count[id] || 0) + 1;
  const ppl = people.sort((a, b) => !!FACE[b] - !!FACE[a] || count[b] - count[a] || nm(P[a]).localeCompare(nm(P[b])));
  const twice = new Set(ppl.map(called).filter((n, i, l) => l.indexOf(n) !== i));
  const face = (id, cls = "") => FACE[id] ? `<img class="${cls}" src="${DOCS + FACE[id]}.webp" alt="" loading="lazy">` : `<span class="al-ini ${cls}">${esc((nm(P[id]).match(/\b\w/g) || []).slice(0, 2).join(""))}</span>`;
  $("#al-people").innerHTML = `<button class="al-face" type="button" data-p="" aria-pressed="true"><span class="al-ini all" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="9" cy="9" r="3.2"/><circle cx="16.5" cy="10" r="2.5"/><path d="M3.5 19c.4-3.6 2.4-5.4 5.5-5.4s5.1 1.8 5.5 5.4M15.6 14.6c2.7-.2 4.4 1.3 4.9 4.4"/></svg></span>Everyone</button>` +
    ppl.map((id) => `<button class="al-face" type="button" data-p="${id}" aria-pressed="false" aria-label="${esc(nm(P[id]))}, ${count[id]} pictures">${face(id)}${esc(called(id) + (twice.has(called(id)) ? " " + ((P[id].names || [])[0] || {}).surname : ""))}</button>`).join("");
  $("#al-people").addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b) return; setPerson(b.dataset.p || null, true); });
  function setPerson(id, push) {
    state.person = id && P[id] ? id : null;
    for (const b of document.querySelectorAll("#al-people [data-p]")) { const on = (b.dataset.p || null) === state.person; b.setAttribute("aria-pressed", String(on)); if (on && state.person) b.scrollIntoView({ inline: "center", block: "nearest" }); }
    if (push) history.replaceState(null, "", state.person ? "#" + state.person : location.pathname + location.search);
    render();
    if (state.person) $("#al-now").scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
  }
  $("#al-now").addEventListener("click", (e) => { if (!e.target.closest("#al-clear")) return; state.q = ""; $("#al-q").value = ""; state.era = null; document.querySelectorAll("#al-decades .al-dec").forEach((x) => { const on = !x.dataset.era; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); }); setPerson(null, true); $(".al-filter").scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" }); });
  let qt; $("#al-q").addEventListener("input", (e) => { clearTimeout(qt); qt = setTimeout(() => { state.q = e.target.value.trim().toLowerCase(); render(); }, 120); });
  const hay = (it) => (it.cap + " " + it.when + " " + it.ppl.map((id) => nm(P[id])).join(" ") + " " + (CH[it.ch] || {}).title + " " + it.file).toLowerCase();
  const match = (it) => {
    if (state.person && !it.ppl.includes(state.person)) return false;
    if (state.era) {
      const er = ERAS.find((x) => x.id === state.era);
      if (er && !er.fn(it.y || 1950)) return false;
    }
    return !state.q || state.q.split(/\s+/).every((w) => hay(it).includes(w));
  };

  /* ---------- chapters ---------- */
  const card = (it) => {
    const saved = readNotes()[it.id];
    const badge = saved ? '<span class="al-badge noted">You named it</span>' : it.who ? '<span class="al-badge">Who is it?</span>' : it.kind === "doc" || it.kind === "clip" ? '<span class="al-badge doc">Paper</span>' : "";
    return `<button class="al-card" type="button" data-id="${it.id}"><figure><span class="al-print"><img src="${thumbSrc(it)}" alt="${esc(shortCap(say(it.cap)))}" width="${it.w}" height="${it.h}" style="aspect-ratio:${it.w}/${it.h}" loading="lazy" decoding="async">${badge}</span><figcaption><span class="al-when">${esc(it.when)}</span><span class="al-cap">${esc(saved && saved.who ? `${saved.who}. ` + say(it.cap) : say(it.cap))}</span></figcaption></figure></button>`;
  };
  const FEW = 6, opened = new Set(); let shown = [];
  function render() {
    const main = $("#al-main"), toc = [];
    shown = [];
    main.innerHTML = A.chapters.map((c) => {
      const list = items.filter((it) => it.ch === c.id && match(it)).sort((a, b) => a.y - b.y);
      if (!list.length) return "";
      shown.push(...list); const cover = list.find((x) => x.kind === "photo") || list[0]; toc.push(`<a href="#ch-${c.id}"><img src="${thumbSrc(cover)}" alt="" loading="lazy" decoding="async"><b>${esc(c.title)}</b><small>${list.length === 1 ? "1 picture" : list.length + " pictures"}</small></a>`);
      const some = !state.person && !state.era && !state.q && list.length > FEW + 2 && !opened.has(c.id);
      return `<section class="al-sec${some ? " some" : ""}" id="ch-${c.id}" aria-labelledby="h-${c.id}"><header class="al-chh"><h2 id="h-${c.id}">${esc(c.title)}</h2><p class="al-chi">${esc(say(c.intro))}</p></header><div class="al-grid">${list.map(card).join("")}</div>${some ? `<button class="al-btn al-all" type="button" data-all="${c.id}">Show all ${list.length}</button>` : ""}</section>`;
    }).join("");
    $("#al-toc").innerHTML = toc.join("");
    /* what has been picked, in words, and the way back to everything */
    const on = !!(state.person || state.era || state.q), er = ERAS.find((x) => x.id === state.era), t = shown.length, bits = [state.person ? `with ${nm(P[state.person])}` : "", er ? (er.id === "1800s" ? "before 1900" : er.id === "1990s" ? "since 1990" : /–/.test(er.lbl) ? `from ${er.lbl.replace("–", " to 19")}` : `from the ${er.lbl}`) : "", state.q ? `for "${$("#al-q").value.trim()}"` : ""].filter(Boolean).join(", ");
    $(".al-chapters").hidden = on; $("#who").hidden = on; $("#drive").hidden = on; $("#al-now").hidden = !on; $("#al-now").innerHTML = on ? `<p>${t ? `${t} picture${t === 1 ? "" : "s"}` : "No picture"} ${esc(bits)}.</p><button class="al-btn" type="button" id="al-clear">Show everything</button>` : "";
  }
  render();
  $("#al-main").addEventListener("click", (e) => { const b = e.target.closest("[data-all]"); if (!b) return; opened.add(b.dataset.all); const s = b.closest(".al-sec"), next = s.querySelectorAll(".al-card")[FEW]; s.classList.remove("some"); b.remove(); if (next) next.focus({ preventScroll: true }); });
  $("#al-who").innerHTML = who.map(card).join("");
  document.addEventListener("click", (e) => { const c = e.target.closest(".al-card"); if (!c) return; const inWho = !!c.closest("#al-who"); openLb(c.dataset.id, inWho ? who : shown); });

  /* ---------- the viewer (with Darkroom Loupe, Photo Restorer & Family Memory Recorder) ---------- */
  const lb = $("#al-lb"); let lbList = [], lbI = 0, lbBack = null, pinched = false;
  const lbState = { s: 1, x: 0, y: 0, restore: false, silver: false };
  function applyLbTransform() {
    const img = $("#al-lbimg");
    if (!img) return;
    img.style.transform = `translate(${lbState.x}px, ${lbState.y}px) scale(${lbState.s})`;
    const flt = [];
    if (lbState.restore) flt.push("contrast(1.28) brightness(1.06) saturate(1.08)");
    if (lbState.silver) flt.push("grayscale(1) contrast(1.22)");
    img.style.filter = flt.join(" ");
  }
  function resetLbTransform() {
    lbState.s = 1; lbState.x = 0; lbState.y = 0; lbState.restore = false; lbState.silver = false;
    document.querySelectorAll("#al-lbtools .al-lbt").forEach((b) => b.classList.toggle("on", b.dataset.lbt === "z1"));
    applyLbTransform();
  }
  function openLb(id, list) { lbList = list.length ? list : items; lbI = Math.max(0, lbList.findIndex((x) => x.id === id)); lbBack = document.activeElement; lb.hidden = false; document.body.style.overflow = "hidden"; paintLb(); lb.querySelector("[data-lb=close]").focus(); }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ""; if (lbBack && lbBack.focus) lbBack.focus(); }
  function paintLb() {
    resetLbTransform();
    const it = lbList[lbI], s = SRC[it.src] || {};
    const img = $("#al-lbimg"); img.src = fullSrc(it); img.alt = shortCap(say(it.cap));
    $("#al-lbwhen").textContent = it.when; $("#al-lbcap").textContent = say(it.cap); $(".al-lbtext").scrollTop = 0;
    { /* the family blog's own caption, where Gemini matched the picture to the blog (KIN-GEM-45) */
      const B = (window.KIN_BLOG_CAPS || {})[it.file], cap = $("#al-lbcap"); let p = $("#al-lbblog");
      if (!p) { p = document.createElement("p"); p.id = "al-lbblog"; p.className = "al-lbblog"; cap.after(p); }
      p.textContent = ""; p.hidden = !B;
      if (B) { p.append("On the family blog: \u201c" + B.cap + "\u201d" + (B.date ? " (" + B.date + ")" : "") + " ");
        if (/^https:\/\//.test(B.url)) { const a = document.createElement("a"); a.href = B.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = "the post \u2197"; p.append(a); } }
    }
    $("#al-lbppl").innerHTML = it.ppl.filter((id) => P[id]).map((id) => `<a class="al-chip" href="../tree/#${id}" title="Open ${esc(nm(P[id]))} in the family tree">${face(id)}${esc(nm(P[id]))}</a>`).join("") + (it.who ? "" : "");
    const saved = readNotes()[it.id] || {};
    const noteBox = $("#al-lbnote");
    if (noteBox) {
      noteBox.innerHTML = `<details class="al-note-det"${it.who || saved.who || saved.memory ? " open" : ""}>
        <summary>${saved.who || saved.memory ? "What you wrote" : (it.who ? "Do you know who this is?" : "Add what you remember")}</summary>
        <form class="al-note-form" id="al-note-form">
          <input type="text" name="who" maxlength="100" value="${esc(saved.who || "")}" aria-label="Who is it?" placeholder="Who is it, and who told you?">
          <textarea name="memory" rows="2" maxlength="400" aria-label="What you remember" placeholder="When, where, or a story about it">${esc(saved.memory || "")}</textarea>
          <div class="al-note-btns"><button type="submit" class="al-btn primary small">Save</button><span class="al-note-msg" id="al-note-msg"></span></div>
        </form>
      </details>`;
      const form = noteBox.querySelector("#al-note-form");
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        saveNote(it.id, { who: form.who.value.trim(), memory: form.memory.value.trim() });
        noteBox.querySelector("#al-note-msg").textContent = "Saved.";
        render();
        $("#al-who").innerHTML = who.map(card).join("");
      });
    }
    $("#al-lbsrc").innerHTML = `${esc(say(s.short || ""))}${s.short ? ". " : ""}<a href="${drive(it.drive)}" target="_blank" rel="noopener">The original in Drive</a>`;
    const nx = lbList[(lbI + 1) % lbList.length]; if (nx) { const pre = new Image(); pre.src = fullSrc(nx); }
  }
  const step = (d) => { lbI = (lbI + d + lbList.length) % lbList.length; paintLb(); };
  lb.addEventListener("click", (e) => {
    const lbt = e.target.closest("[data-lbt]");
    if (lbt) {
      const act = lbt.dataset.lbt;
      if (act === "restore") { lbState.restore = !lbState.restore; lbt.classList.toggle("on", lbState.restore); lbt.setAttribute("aria-pressed", String(lbState.restore)); }
      else if (act === "silver") { lbState.silver = !lbState.silver; lbt.classList.toggle("on", lbState.silver); lbt.setAttribute("aria-pressed", String(lbState.silver)); }
      else {
        lbState.s = act === "z4" ? 4 : act === "z2" ? 2.4 : 1;
        if (lbState.s === 1) { lbState.x = 0; lbState.y = 0; }
        document.querySelectorAll('#al-lbtools [data-lbt^="z"]').forEach((x) => x.classList.toggle("on", x === lbt));
      }
      applyLbTransform();
      return;
    }
    const b = e.target.closest("[data-lb]");
    if (b) { if (b.dataset.lb === "close") closeLb(); else step(b.dataset.lb === "next" ? 1 : -1); }
    else if (e.target === lb || (e.target.classList.contains("al-lbimg") && lbState.s <= 1.02)) closeLb();
  });
  (() => {
    const wrap = lb.querySelector(".al-lbimg"), img = $("#al-lbimg");
    let drag = null;
    wrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      lbState.s = Math.max(1, Math.min(5, lbState.s * Math.exp(-e.deltaY * 0.0018)));
      if (lbState.s <= 1.02) { lbState.s = 1; lbState.x = 0; lbState.y = 0; }
      applyLbTransform();
    }, { passive: false });
    /* one finger moves a picture that has been brought closer, two bring it closer or send it back */
    const at = new Map(); let pin = null; const mark = () => document.querySelectorAll('#al-lbtools [data-lbt^="z"]').forEach((x) => x.classList.toggle("on", x.dataset.lbt === (lbState.s < 1.1 ? "z1" : lbState.s < 3.2 ? "z2" : "z4")));
    img.addEventListener("pointerdown", (e) => { try { img.setPointerCapture(e.pointerId); } catch (_) { /* made by a script */ } at.set(e.pointerId, [e.clientX, e.clientY]); drag = at.size === 1 && lbState.s > 1.02 ? { x: e.clientX - lbState.x, y: e.clientY - lbState.y } : null; if (at.size === 2) { const [p, q] = [...at.values()]; pin = { d: Math.hypot(p[0] - q[0], p[1] - q[1]), s: lbState.s }; pinched = true; } });
    img.addEventListener("pointermove", (e) => {
      if (!at.has(e.pointerId)) return; at.set(e.pointerId, [e.clientX, e.clientY]);
      if (pin && at.size === 2) { const [p, q] = [...at.values()]; lbState.s = Math.max(1, Math.min(5, pin.s * Math.hypot(p[0] - q[0], p[1] - q[1]) / pin.d)); if (lbState.s === 1) lbState.x = lbState.y = 0; img.style.transition = "none"; applyLbTransform(); mark(); }
      else if (drag) { lbState.x = e.clientX - drag.x; lbState.y = e.clientY - drag.y; img.style.transition = "none"; applyLbTransform(); }
    });
    const lift = (e) => { at.delete(e.pointerId); if (at.size < 2) pin = null; drag = null; img.style.transition = ""; }; img.addEventListener("pointerup", lift); img.addEventListener("pointercancel", lift);
    img.addEventListener("dblclick", () => { lbState.s = lbState.s > 1.2 ? 1 : 2.5; lbState.x = 0; lbState.y = 0; applyLbTransform(); });
  })();
  let tx = null; lb.addEventListener("touchstart", (e) => { if (e.touches.length === 1) pinched = false; tx = e.touches.length === 1 && !e.target.closest(".al-lbtext, .al-lbtools") ? e.touches[0].clientX : null; }, { passive: true });
  lb.addEventListener("touchend", (e) => { if (tx == null || pinched || lbState.s > 1.1) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); tx = null; });

  /* ---------- the show ---------- */
  const show = $("#al-show"), stage = $("#al-sstage"), scard = $("#al-scard");
  const reel = [];
  const yrs = items.filter((it) => it.kind !== "doc").map((it) => it.y);
  reel.push({ card: true, kick: KICK, title: "The family album", text: `${items.filter((it) => it.show).length} pictures, ${Math.min(...yrs)} to ${Math.max(...yrs)}. From Peter Culberson's cavalry company to Ada at ninety-six, and the faces around them.` });
  for (const c of A.chapters) {
    const list = items.filter((it) => it.ch === c.id && it.show).sort((a, b) => a.y - b.y);
    if (!list.length) continue;
    reel.push({ card: true, kick: `Chapter ${CH[c.id].n}`, title: c.title, text: say(c.intro) });
    for (const it of list) reel.push(it);
  }
  if (who.length) reel.push({ card: true, kick: "Before you go", title: "Who is this?", text: `${who.length} pictures are still waiting for a name. If you know one, say so.` });
  let si = 0, playing = true, timer = null, t0 = 0, dur = 0, raf = 0, wakeT = null;
  const PHOTO = 8000, CARD = 6500;
  /* Procedural Documentary Felt-Piano & Warm Strings Score for TV Show */
  let showAc = null, showScoreTimer = 0, showChordIdx = 0, musicOn = false;
  const SHOW_VOICES = [
    [146.83, 220.00, 293.66, 369.99, 440.00], // Dmaj7
    [110.00, 164.81, 220.00, 277.18, 329.63], // A
    [123.47, 185.00, 246.94, 293.66, 369.99], // Bm7
    [98.00,  196.00, 246.94, 293.66, 392.00], // Gmaj7
  ];
  function strikeShowChord() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!showAc) showAc = new AC();
    if (showAc.state === "suspended") showAc.resume().catch(() => {});
    const ch = SHOW_VOICES[showChordIdx % SHOW_VOICES.length]; showChordIdx++;
    const now = showAc.currentTime + 0.04;
    ch.forEach((f, idx) => {
      const o = showAc.createOscillator(), g = showAc.createGain(), lp = showAc.createBiquadFilter();
      o.type = idx < 2 ? "triangle" : "sine";
      o.frequency.value = f;
      lp.type = "lowpass"; lp.frequency.value = idx === 0 ? 480 : 1080;
      const st = now + idx * 0.18;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.036 : 0.018, st + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 5.0);
      o.connect(lp); lp.connect(g); g.connect(showAc.destination);
      o.start(st); o.stop(st + 5.1);
    });
  }
  function setShowMusic(next) {
    musicOn = typeof next === "boolean" ? next : !musicOn;
    clearInterval(showScoreTimer); showScoreTimer = 0;
    const mb = $("#al-smusic");
    if (mb) { mb.classList.toggle("on", musicOn); mb.setAttribute("aria-pressed", String(musicOn)); }
    if (musicOn && !show.hidden) {
      strikeShowChord();
      showScoreTimer = setInterval(() => { if (!document.hidden && playing && !show.hidden) strikeShowChord(); }, 4800);
    }
  }

  function openShow(at, withMusic) {
    show.hidden = false; document.body.style.overflow = "hidden"; si = at || 0; playing = true; setPause();
    if (withMusic) setShowMusic(true); else if (musicOn) setShowMusic(true);
    const fs = show.requestFullscreen || show.webkitRequestFullscreen; if (fs) { try { const r = fs.call(show); if (r && r.catch) r.catch(() => {}); } catch (_) { /* full screen is a nicety */ } }
    wake(); paintShow();
  }
  function closeShow() {
    clearTimeout(timer); cancelAnimationFrame(raf); clearInterval(showScoreTimer); showScoreTimer = 0;
    show.hidden = true; stage.innerHTML = ""; document.body.style.overflow = "";
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    if (location.hash === "#show") history.replaceState(null, "", location.pathname + location.search);
  }
  function paintShow() {
    clearTimeout(timer); cancelAnimationFrame(raf);
    const r = reel[si];
    $("#al-scount").textContent = `${si + 1} / ${reel.length}`;
    if (r.card) {
      scard.innerHTML = `<p>${esc(r.kick)}</p><h2>${esc(r.title)}</h2><div>${esc(r.text)}</div>`; scard.hidden = false;
      scard.style.animation = "none"; void scard.offsetWidth; scard.style.animation = "";
      $("#al-stext").style.opacity = "0"; dur = CARD;
    } else {
      scard.hidden = true; $("#al-stext").style.opacity = "1";
      const sl = document.createElement("div"); sl.className = "al-sslide";
      const kz = (1.06 + Math.random() * 0.06).toFixed(3), kx = ((Math.random() - 0.5) * 3).toFixed(2) + "%", ky = ((Math.random() - 0.5) * 3).toFixed(2) + "%";
      sl.style.cssText = `--dur:${PHOTO + 1600}ms;--kz:${kz};--kx:${kx};--ky:${ky}`;
      sl.innerHTML = `<img class="bg" src="${thumbSrc(r)}" alt=""><img class="fg" src="${fullSrc(r)}" alt="${esc(shortCap(r.cap))}">`;
      stage.appendChild(sl);
      const go = () => requestAnimationFrame(() => sl.classList.add("on"));
      const fg = sl.querySelector(".fg"); if (fg.complete) go(); else { fg.onload = go; fg.onerror = go; }
      const old = [...stage.children].slice(0, -1); setTimeout(() => old.forEach((o) => o.remove()), 1800);
      $("#al-sch").textContent = (CH[r.ch] || {}).title || "";
      $("#al-swhen").textContent = r.when;
      $("#al-scap").textContent = r.who ? say(r.cap) + " Who is this?" : say(r.cap);
      const sppl = $("#al-sppl");
      if (sppl) {
        sppl.innerHTML = (r.ppl || []).filter((id) => P[id]).slice(0, 4).map((id) => `<span class="al-sppill">${face(id)}${esc(nm(P[id]))}</span>`).join("");
      }
      dur = PHOTO;
      const nx = reel.slice(si + 1).find((x) => !x.card); if (nx) { const pre = new Image(); pre.src = fullSrc(nx); }
    }
    t0 = performance.now();
    const bar = $("#al-sprog");
    const tick = () => { const f = Math.min(1, (si + Math.min(1, (performance.now() - t0) / dur)) / reel.length); bar.style.width = (f * 100).toFixed(2) + "%"; if (playing) raf = requestAnimationFrame(tick); };
    tick();
    if (playing) timer = setTimeout(() => { if (si < reel.length - 1) { si++; paintShow(); } else { playing = false; setPause(); } }, dur);
  }
  function setPause() {
    const b = $("#al-spause"); b.setAttribute("aria-label", playing ? "Pause" : "Play");
    b.innerHTML = playing ? '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><rect x="6.5" y="5" width="3.6" height="14" rx="1"/><rect x="13.9" y="5" width="3.6" height="14" rx="1"/></svg>' : '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
  }
  const sstep = (d) => { si = Math.max(0, Math.min(reel.length - 1, si + d)); paintShow(); wake(); };
  function toggle() { playing = !playing; setPause(); paintShow(); wake(); }
  function wake() { show.classList.add("awake"); clearTimeout(wakeT); wakeT = setTimeout(() => show.classList.remove("awake"), 2600); }
  show.addEventListener("pointermove", wake);
  show.addEventListener("click", (e) => {
    const b = e.target.closest("[data-s]");
    if (b) {
      const a = b.dataset.s;
      if (a === "close") closeShow();
      else if (a === "pause") toggle();
      else if (a === "music") setShowMusic();
      else sstep(a === "next" ? 1 : -1);
      return;
    }
    if (!show.classList.contains("awake")) { wake(); return; }
    sstep(e.clientX < innerWidth * 0.3 ? -1 : 1);
  });
  $("#al-play").addEventListener("click", () => openShow(0, false));
  const pmBtn = $("#al-play-music");
  if (pmBtn) pmBtn.addEventListener("click", () => openShow(0, true));

  document.addEventListener("keydown", (e) => {
    if (!show.hidden) {
      if (e.key === "Escape") closeShow(); else if (e.key === "ArrowRight") sstep(1); else if (e.key === "ArrowLeft") sstep(-1); else if (e.key === " " || e.key === "k") { e.preventDefault(); toggle(); }
      return;
    }
    if (!lb.hidden) {
      if (e.key === "Escape") closeLb();
      else if (!e.target.closest("input, textarea")) {
        if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
      }
    }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && !show.hidden && playing) { playing = false; setPause(); clearTimeout(timer); cancelAnimationFrame(raf); } });

  /* ---------- everything in Drive ---------- */
  if (D && D.files && D.files.length) {
    const F = D.files, G = Object.fromEntries(D.groups.map((g) => [g.id, g.title]));
    const st = (s) => F.filter((f) => f[5] === s).length;
    const mb = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";
    $("#al-dq").placeholder = `Search the ${F.length} files`;
    $("#al-drivei").textContent = `Your Kin folder in Drive holds ${F.length} files, ${mb(F.reduce((s, f) => s + f[4], 0))} in all. Every family picture in it is in this album, already in the records, or left out for a reason given below. The links open in Drive with your own account.`;
    $("#al-dsum").innerHTML = D.groups.map((g) => `<div><dt>${esc(g.title)}</dt><dd>${F.filter((f) => f[2] === g.id).length}</dd></div>`).join("") +
      `<div><dt>In this album, copies counted</dt><dd>${st("album")}</dd></div><div><dt>Already in the records, or left out</dt><dd>${st("in-kin") + st("dropped")}</dd></div>`;
    let dg = "", dq = "", lim = 120;
    $("#al-dseg").innerHTML = [["", "All"]].concat(D.groups.map((g) => [g.id, g.title])).map(([id, t]) => `<button type="button" data-g="${id}" aria-pressed="${id === dg}">${esc(t)}</button>`).join("");
    const drow = (f) => `<li><span class="al-dname">${esc(f[0])}</span><span class="al-dmeta">${esc(f[3])} · ${mb(f[4])}</span>${f[5] ? `<span class="al-dstate ${f[5]}">${esc({ album: "in the album", "in-kin": "in the records", dropped: "left out" }[f[5]] || f[5])}</span>` : `<span class="al-dstate">${esc(G[f[2]] ? G[f[2]].split(" ")[0] : "")}</span>`}<a href="${drive(f[1])}" target="_blank" rel="noopener">Open in Drive</a></li>`;
    const paintD = () => {
      const list = F.filter((f) => (!dg || f[2] === dg) && (!dq || f[0].toLowerCase().includes(dq)));
      $("#al-dlist").innerHTML = list.slice(0, lim).map(drow).join("") || '<li class="al-empty">No file matches.</li>';
      const more = $("#al-dmore"); more.hidden = list.length <= lim; more.textContent = `Show more (${list.length - lim} left)`;
    };
    $("#al-dseg").addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (!b) return; dg = b.dataset.g; lim = 120; for (const x of document.querySelectorAll("#al-dseg [data-g]")) x.setAttribute("aria-pressed", String(x.dataset.g === dg)); paintD(); });
    let dt; $("#al-dq").addEventListener("input", (e) => { clearTimeout(dt); dt = setTimeout(() => { dq = e.target.value.trim().toLowerCase(); lim = 120; paintD(); }, 150); });
    $("#al-dmore").addEventListener("click", () => { lim += 200; paintD(); });
    paintD();
  } else $("#al-drivei").textContent = "No entries yet.";
  $("#al-dropped").innerHTML = (A.dropped || []).map((d) => `<li><b>${esc(d.file)}</b>: ${esc(d.why)}.</li>`).join("");
  $("#al-foot").textContent = "What you write here stays on this phone.";

  /* deep links: #show plays, #P-id filters to one person */
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === "show") openShow(0); else if (P[h]) setPerson(h, false); else if (h === "drive") $("#al-drivebox").open = true;
  addEventListener("hashchange", () => { const x = decodeURIComponent(location.hash.slice(1)); if (x === "show") openShow(0); else if (P[x]) setPerson(x, false); else if (x === "drive") $("#al-drivebox").open = true; });
  window.KIN_ALBUM = { ready: true, items: () => items.length, reel: () => reel.length, open: (id) => openLb(id, shown), play: openShow, close: () => { closeShow(); closeLb(); }, state: () => ({ shown: shown.length, show: !show.hidden, si, lb: !lb.hidden, person: state.person }) };
})();
