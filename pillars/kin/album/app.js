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
  const items = A.items.slice();
  const byId = Object.fromEntries(items.map((it) => [it.id, it]));
  const drive = (id) => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
  /* Wave 5 pictures live in the Kin Drive archive (the repo push path is text-only), so they are served by Drive thumbnails; every other item uses its repo-local webp. */
  const fullSrc = (it) => it.src === "S-wave5-gemini" && it.drive ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(it.drive)}&sz=w1400` : DOCS + it.img + ".webp";
  const thumbSrc = (it) => it.src === "S-wave5-gemini" && it.drive ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(it.drive)}&sz=w480` : DOCS + "t/" + it.img + ".webp";
  const shortCap = (s) => { const m = s.match(/^(.+?[.!?])(\s|$)/); return m && m[1].length > 40 ? m[1] : s; };

  /* ---------- hero ---------- */
  const autumn = (() => { const d = new Date(); return d.getMonth() === 10 && d.getDate() >= 20; })();
  $("#al-kick").textContent = autumn ? `Thanksgiving ${new Date().getFullYear()} · the family album` : "Kin · the family album";
  const people = [...new Set(items.flatMap((it) => it.ppl))].filter((id) => P[id]);
  const years = items.filter((it) => it.kind !== "doc").map((it) => it.y);
  $("#al-lede").textContent = `${items.length} pictures, ${Math.min(...years)} to ${Math.max(...years)}, in ${A.chapters.length} chapters. Every one opened and checked by hand; the captions are the family's own words, or what is printed on the print. ${people.length} people in the tree are in them, and every face links back to its place on the tree.`;
  const who = items.filter((it) => it.who);
  $("#al-whob").innerHTML = `Who is this? <b>${who.length}</b>`;
  const heroPick = ["M-bill-culberson-family-1902", "M-convoy-1917", "M-peter-family-postcard", "M-ada-charlie-callie-1988", "M-culberson-boys", "M-charlie-and-aunt-callie", "M-bill-mary-portrait"].map((id) => byId[id]).filter(Boolean);
  const hero = $(".al-heroimgs");
  heroPick.forEach((it, i) => { const im = new Image(); im.alt = ""; im.decoding = "async"; if (i) im.loading = "lazy"; im.src = fullSrc(it); if (!i) im.className = "on"; hero.appendChild(im); });
  if (!RM && heroPick.length > 1) {
    let h = 0; setInterval(() => { if (document.hidden) return; const ims = hero.querySelectorAll("img"); ims[h].classList.remove("on"); h = (h + 1) % ims.length; ims[h].classList.add("on"); }, 7000);
  }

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
    const el = $("#al-note-count");
    if (el) el.textContent = String(Object.keys(readNotes()).length);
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
    { id: "", lbl: "All Eras", fn: () => true },
    { id: "1800s", lbl: "1870–99", fn: (y) => y < 1900 },
    { id: "1900s", lbl: "1900s", fn: (y) => y >= 1900 && y < 1910 },
    { id: "1910s", lbl: "1910s", fn: (y) => y >= 1910 && y < 1920 },
    { id: "1920s", lbl: "1920–39", fn: (y) => y >= 1920 && y < 1940 },
    { id: "1940s", lbl: "1940–59", fn: (y) => y >= 1940 && y < 1960 },
    { id: "1960s", lbl: "1960–89", fn: (y) => y >= 1960 && y < 1990 },
    { id: "1990s", lbl: "1990+", fn: (y) => y >= 1990 },
  ];
  const decBox = $("#al-decades");
  if (decBox) {
    const counts = ERAS.map((er) => er.id ? items.filter((it) => er.fn(it.y || 1950)).length : items.length);
    const maxC = Math.max(1, ...counts.slice(1));
    decBox.innerHTML = ERAS.map((er, idx) => {
      const n = counts[idx];
      const bh = er.id ? Math.max(5, Math.round((n / maxC) * 20)) : 14;
      return `<button type="button" class="al-dec${!er.id ? " on" : ""}" data-era="${er.id}"><i style="height:${bh}px"></i><span>${er.lbl}</span><small>${n}</small></button>`;
    }).join("");
    decBox.addEventListener("click", (e) => {
      const b = e.target.closest("[data-era]"); if (!b) return;
      state.era = b.dataset.era || null;
      decBox.querySelectorAll(".al-dec").forEach((x) => x.classList.toggle("on", x === b));
      render();
      if (state.era) $("#al-toc").scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
    });
  }

  const count = {}; for (const it of items) for (const id of it.ppl) count[id] = (count[id] || 0) + 1;
  const ppl = people.sort((a, b) => count[b] - count[a] || nm(P[a]).localeCompare(nm(P[b])));
  const face = (id, cls = "") => FACE[id] ? `<img class="${cls}" src="${DOCS + FACE[id]}.webp" alt="" loading="lazy">` : `<span class="al-ini ${cls}">${esc((nm(P[id]).match(/\b\w/g) || []).slice(0, 2).join(""))}</span>`;
  $("#al-people").innerHTML = `<button class="al-chip plain" type="button" data-p="" aria-pressed="true">Everyone <small>${items.length}</small></button>` +
    ppl.map((id) => `<button class="al-chip" type="button" data-p="${id}" aria-pressed="false">${face(id)}${esc(nm(P[id]))} <small>${count[id]}</small></button>`).join("");
  $("#al-people").addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b) return; setPerson(b.dataset.p || null, true); });
  function setPerson(id, push) {
    state.person = id && P[id] ? id : null;
    for (const b of document.querySelectorAll("#al-people [data-p]")) { const on = (b.dataset.p || null) === state.person; b.setAttribute("aria-pressed", String(on)); if (on && state.person) b.scrollIntoView({ inline: "center", block: "nearest" }); }
    if (push) history.replaceState(null, "", state.person ? "#" + state.person : location.pathname + location.search);
    render();
    if (state.person) $("#al-toc").scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
  }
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
    const badge = saved ? '<span class="al-badge noted">✓ Noted</span>' : it.who ? '<span class="al-badge">Who?</span>' : it.kind === "doc" || it.kind === "clip" ? '<span class="al-badge doc">Paper</span>' : "";
    return `<button class="al-card" type="button" data-id="${it.id}"><figure><span class="al-print"><img src="${thumbSrc(it)}" alt="${esc(shortCap(it.cap))}" width="${it.w}" height="${it.h}" style="aspect-ratio:${it.w}/${it.h}" loading="lazy" decoding="async">${badge}</span><figcaption><span class="al-when">${esc(it.when)}</span><span class="al-cap">${esc(saved && saved.who ? `[${saved.who}] ` + it.cap : it.cap)}</span></figcaption></figure></button>`;
  };
  let shown = [];
  function render() {
    const main = $("#al-main"), toc = [];
    shown = [];
    main.innerHTML = A.chapters.map((c) => {
      const list = items.filter((it) => it.ch === c.id && match(it)).sort((a, b) => a.y - b.y);
      if (!list.length) return "";
      shown.push(...list); toc.push(`<a href="#ch-${c.id}">${esc(c.title)}<span>${list.length}</span></a>`);
      return `<section class="al-sec" id="ch-${c.id}" aria-labelledby="h-${c.id}"><header class="al-chh"><p class="al-chn">Chapter ${CH[c.id].n}</p><h2 id="h-${c.id}">${esc(c.title)}</h2><p class="al-chi">${esc(c.intro)}</p></header><div class="al-grid">${list.map(card).join("")}</div></section>`;
    }).join("") || `<p class="al-sec al-empty">No picture matches. Clear the search or pick Everyone.</p>`;
    $("#al-toc").innerHTML = toc.join("");
  }
  render();
  $("#al-who").innerHTML = who.map(card).join("");
  document.addEventListener("click", (e) => { const c = e.target.closest(".al-card"); if (!c) return; const inWho = !!c.closest("#al-who"); openLb(c.dataset.id, inWho ? who : shown); });

  /* ---------- the viewer (with Darkroom Loupe, Photo Restorer & Family Memory Recorder) ---------- */
  const lb = $("#al-lb"); let lbList = [], lbI = 0, lbBack = null;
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
    const img = $("#al-lbimg"); img.src = fullSrc(it); img.alt = shortCap(it.cap);
    $("#al-lbwhen").textContent = it.when; $("#al-lbcap").textContent = it.cap;
    { /* the family blog's own caption, where Gemini matched the picture to the blog (KIN-GEM-45) */
      const B = (window.KIN_BLOG_CAPS || {})[it.file], cap = $("#al-lbcap"); let p = $("#al-lbblog");
      if (!p) { p = document.createElement("p"); p.id = "al-lbblog"; p.className = "al-lbblog"; cap.after(p); }
      p.textContent = ""; p.hidden = !B;
      if (B) { p.append("On the family blog: \u201c" + B.cap + "\u201d" + (B.date ? " (" + B.date + ")" : "") + " ");
        if (/^https:\/\//.test(B.url)) { const a = document.createElement("a"); a.href = B.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = "the post \u2197"; p.append(a); } }
    }
    $("#al-lbppl").innerHTML = it.ppl.filter((id) => P[id]).map((id) => `<a class="al-chip" href="../tree/#${id}" title="Open ${esc(nm(P[id]))} in the family tree">${face(id)}${esc(nm(P[id]))}</a>`).join("") + (it.who ? `<span class="al-chip plain">Mystery picture — recognize someone?</span>` : "");
    const saved = readNotes()[it.id] || {};
    const noteBox = $("#al-lbnote");
    if (noteBox) {
      noteBox.innerHTML = `<details class="al-note-det"${it.who || saved.who || saved.memory ? " open" : ""}>
        <summary>${saved.who || saved.memory ? "✓ Family identification / memory saved" : (it.who ? "+ Identify who is in this picture" : "+ Add a family memory or story")}</summary>
        <form class="al-note-form" id="al-note-form">
          <input type="text" name="who" maxlength="100" value="${esc(saved.who || "")}" placeholder="Who is pictured? (e.g. Aunt Betty & Uncle Tom, told by Mom)">
          <textarea name="memory" rows="2" maxlength="400" placeholder="Add a date, place, or memory told at the table…">${esc(saved.memory || "")}</textarea>
          <div class="al-note-btns"><button type="submit" class="al-btn primary small">Save to browser</button><span class="al-note-msg" id="al-note-msg"></span></div>
        </form>
      </details>`;
      const form = noteBox.querySelector("#al-note-form");
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        saveNote(it.id, { who: form.who.value.trim(), memory: form.memory.value.trim() });
        noteBox.querySelector("#al-note-msg").textContent = "Saved locally ✓";
        render();
        $("#al-who").innerHTML = who.map(card).join("");
      });
    }
    $("#al-lbsrc").innerHTML = `${esc(s.short || "")} · ${lbI + 1} of ${lbList.length} · <a href="${drive(it.drive)}" target="_blank" rel="noopener">The original in Drive</a>`;
    const nx = lbList[(lbI + 1) % lbList.length]; if (nx) { const pre = new Image(); pre.src = fullSrc(nx); }
  }
  const step = (d) => { lbI = (lbI + d + lbList.length) % lbList.length; paintLb(); };
  lb.addEventListener("click", (e) => {
    const lbt = e.target.closest("[data-lbt]");
    if (lbt) {
      const act = lbt.dataset.lbt;
      if (act === "restore") { lbState.restore = !lbState.restore; lbt.classList.toggle("on", lbState.restore); }
      else if (act === "silver") { lbState.silver = !lbState.silver; lbt.classList.toggle("on", lbState.silver); }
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
    img.addEventListener("pointerdown", (e) => {
      if (lbState.s <= 1.02) return;
      try { img.setPointerCapture(e.pointerId); } catch (_) {}
      drag = { x: e.clientX - lbState.x, y: e.clientY - lbState.y };
    });
    img.addEventListener("pointermove", (e) => {
      if (!drag) return;
      lbState.x = e.clientX - drag.x; lbState.y = e.clientY - drag.y;
      applyLbTransform();
    });
    img.addEventListener("pointerup", () => { drag = null; });
    img.addEventListener("dblclick", () => { lbState.s = lbState.s > 1.2 ? 1 : 2.5; lbState.x = 0; lbState.y = 0; applyLbTransform(); });
  })();
  let tx = null; lb.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => { if (tx == null || lbState.s > 1.1) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); tx = null; });

  /* ---------- the show ---------- */
  const show = $("#al-show"), stage = $("#al-sstage"), scard = $("#al-scard");
  const reel = [];
  const yrs = items.filter((it) => it.kind !== "doc").map((it) => it.y);
  reel.push({ card: true, kick: $("#al-kick").textContent, title: "The family album", text: `${items.filter((it) => it.show).length} pictures, ${Math.min(...yrs)} to ${Math.max(...yrs)}. From Peter Culberson's cavalry company to Ada at ninety-six, and the faces around them.` });
  for (const c of A.chapters) {
    const list = items.filter((it) => it.ch === c.id && it.show).sort((a, b) => a.y - b.y);
    if (!list.length) continue;
    reel.push({ card: true, kick: `Chapter ${CH[c.id].n}`, title: c.title, text: c.intro });
    for (const it of list) reel.push(it);
  }
  if (who.length) reel.push({ card: true, kick: "Before you go", title: "Who is this?", text: `${who.length} pictures are still waiting for a name. If you know one, say so: it goes into Kin with you as the source.` });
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
      $("#al-scap").textContent = r.who ? r.cap + " Who is this?" : r.cap;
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
    const dqEl = $("#al-dq"); if (dqEl) dqEl.placeholder = `Search the ${F.length} files`;
    const st = (s) => F.filter((f) => f[5] === s).length;
    const mb = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";
    $("#al-drivei").textContent = `The Kin media folder in your Drive holds ${F.length} files (${mb(F.reduce((s, f) => s + f[4], 0))}), gathered by Gemini on 24 November and listed here on ${D.listed}. The family pictures are all placed: in this album, already in Kin's records, or set aside with the reason. The book pages and the places-and-times pictures are listed so nothing is lost; the links open in Drive for your account.`;
    $("#al-dsum").innerHTML = D.groups.map((g) => `<div><b>${F.filter((f) => f[2] === g.id).length}</b><span>${esc(g.title)}</span></div>`).join("") +
      `<div><b>${st("album")}</b><span>in this album (with copies)</span></div><div><b>${st("in-kin") + st("dropped")}</b><span>already in Kin, or set aside</span></div>`;
    let dg = "", dq = "", lim = 120;
    $("#al-dseg").innerHTML = [["", "All"]].concat(D.groups.map((g) => [g.id, g.title])).map(([id, t]) => `<button type="button" data-g="${id}" aria-pressed="${id === dg}">${esc(t)}</button>`).join("");
    const drow = (f) => `<li><span class="al-dname">${esc(f[0])}</span><span class="al-dmeta">${esc(f[3])} · ${mb(f[4])}</span>${f[5] ? `<span class="al-dstate ${f[5]}">${esc({ album: "in the album", "in-kin": "in Kin", dropped: "set aside" }[f[5]] || f[5])}</span>` : `<span class="al-dstate">${esc(G[f[2]] ? G[f[2]].split(" ")[0] : "")}</span>`}<a href="${drive(f[1])}" target="_blank" rel="noopener">Open in Drive</a></li>`;
    const paintD = () => {
      const list = F.filter((f) => (!dg || f[2] === dg) && (!dq || f[0].toLowerCase().includes(dq)));
      $("#al-dlist").innerHTML = list.slice(0, lim).map(drow).join("") || '<li class="al-empty">No file matches.</li>';
      const more = $("#al-dmore"); more.hidden = list.length <= lim; more.textContent = `Show more (${list.length - lim} left)`;
    };
    $("#al-dseg").addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (!b) return; dg = b.dataset.g; lim = 120; for (const x of document.querySelectorAll("#al-dseg [data-g]")) x.setAttribute("aria-pressed", String(x.dataset.g === dg)); paintD(); });
    let dt; $("#al-dq").addEventListener("input", (e) => { clearTimeout(dt); dt = setTimeout(() => { dq = e.target.value.trim().toLowerCase(); lim = 120; paintD(); }, 150); });
    $("#al-dmore").addEventListener("click", () => { lim += 200; paintD(); });
    paintD();
  } else {
    const di = $("#al-drivei"); if (di) di.textContent = "No entries yet.";
  }
  $("#al-dropped").innerHTML = (A.dropped || []).map((d) => `<li><b>${esc(d.file)}</b>: ${esc(d.why)}.</li>`).join("");
  $("#al-foot").textContent = `${items.length} pictures in the album · ${(A.dropped || []).length} set aside · built ${A.built}`;

  /* deep links: #show plays, #P-id filters to one person */
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === "show") openShow(0); else if (P[h]) setPerson(h, false);
  addEventListener("hashchange", () => { const x = decodeURIComponent(location.hash.slice(1)); if (x === "show") openShow(0); else if (P[x]) setPerson(x, false); });
  window.KIN_ALBUM = { ready: true, items: () => items.length, reel: () => reel.length, open: (id) => openLb(id, shown), play: openShow, close: () => { closeShow(); closeLb(); }, state: () => ({ shown: shown.length, show: !show.hidden, si, lb: !lb.hidden, person: state.person }) };
})();
