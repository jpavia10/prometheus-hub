/* Mythos · Creative & Lore Studio (Worldbuilding, Story Arcs, Guitar/Lyric Notebooks, Sylade Lore).
   window.MYTHOS = { ARCS, KINDS, data } */
(function () {
  "use strict";
  const { $, h, day, toast, need, store, download, pickFile } = PK;
  const S = store("mythos"), app = $("#app");

  const ARCS = ["Spark", "Threshold", "Ordeal", "Revelation", "Return"];
  const KINDS = ["World / Setting", "Character / Archetype", "Faction / Order", "Sylade Lore", "Guitar / Lyric Notebook", "Essay / Draft"];

  /* Canon-wall presentation helpers (design pass, 2026-11-14): kind accents come from kit
     tokens only; rich() styles the verbatim "..." runs inside a body without altering a
     single character of the text. */
  const KIND_CLASS = { "World / Setting": "k-world", "Character / Archetype": "k-character", "Faction / Order": "k-faction", "Sylade Lore": "k-lore", "Guitar / Lyric Notebook": "k-guitar", "Essay / Draft": "k-essay" };
  const KIND_HEX = { "World / Setting": "#9fd4e6", "Character / Archetype": "#c9b8ea", "Faction / Order": "#748ffc", "Sylade Lore": "#e599f7", "Guitar / Lyric Notebook": "#e7c4d8", "Essay / Draft": "#f4f7fb" };
  function kindClass(k) { return KIND_CLASS[k] || "k-essay"; }
  const ROMAN_TXT = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
  const ARC_X = [40, 180, 320, 460, 600], ARC_Y = [150, 88, 38, 88, 150];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function parseDay(s) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "")); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function rich(text) {
    return String(text || "").split(/"([^"]*)"/g).map((part, i) => (i % 2 ? h("span.q", null, '"' + part + '"') : part)).filter((x) => x !== "");
  }

  // No automatic seeding, deletion or replacement. Old flags and records stay intact.
  const readAthenaeum = () => {
    try { return JSON.parse(localStorage.getItem("prometheus.athenaeum.ideas") || "[]").filter((x) => !x.archived); } catch (e) { return []; }
  };

  window.MYTHOS = {
    ARCS,
    KINDS,
    data: () => ({
      entries: S.list("entries"),
      beats: S.list("beats"),
      motifs: S.list("motifs"),
    }),
  };

  let tab = "lore";
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Mythos views">
      <button class="tab" type="button" role="tab" data-tab="lore" aria-selected="true">Lore &amp; Drafts</button>
      <button class="tab" type="button" role="tab" data-tab="arcs" aria-selected="false">Story Arc Board</button>
      <button class="tab" type="button" role="tab" data-tab="motifs" aria-selected="false">Guitar, Lyrics &amp; Motifs</button>
      <button class="tab" type="button" role="tab" data-tab="table" aria-selected="false">Living Table</button>
    </div>
    <section id="my-pane-table" hidden></section>
    <section id="my-pane-lore" class="grid">
      <div class="glass lit span-12">
        <h2>The Canon Wall</h2>
        <p class="sub">Search lore, prompts and saved drafts on this device. Copy a passage to reuse it at the Living Table.</p>
        <div class="my-find"><input type="search" id="my-search" aria-label="Search lore" placeholder="Find a title, tag or passage…" autocomplete="off"><button type="button" class="btn quiet" id="my-files">Open private archive</button></div>
        <p id="my-count" aria-live="polite"></p>
        <div class="my-legend">${KINDS.map((k) => `<span class="pill ${kindClass(k)}">${k}</span>`).join("")}</div>
        <div id="my-ath-row" style="margin-top:10px"></div>
        <div id="my-entries" class="my-wall"></div>
      </div>
      <div class="glass span-6">
        <h2>Write Lore, Essay or Draft</h2>
        <form class="form" id="my-eform">
          <label class="f">Category<select name="kind">${KINDS.map((k) => `<option>${k}</option>`).join("")}</select></label>
          <label class="f wide">Title<input name="title" required maxlength="120" placeholder="Character, realm, Sylade myth, or chapter title..."></label>
          <label class="f">Tag<input name="tag" maxlength="40" placeholder="canon, draft-1, folk..."></label>
          <label class="f wide">Body<textarea class="ta" name="body" required maxlength="2500" placeholder="Keep voice raw and vivid..."></textarea></label>
          <button class="btn" type="submit">Commit Entry</button>
        </form>
      </div>
      <div class="glass span-6">
        <h2>Lore &amp; Motif Relationship Constellation</h2>
        <p class="sub">Maps entries, story beats, and motifs with resonance links across shared tags and keywords.</p>
        <canvas id="my-graph" style="width:100%;height:260px;display:block;margin-top:8px"></canvas>
      </div>
    </section>
    <section id="my-pane-arcs" class="grid" hidden>
      <div class="glass lit span-12">
        <h2>Dramatic Arc &amp; Scene Beats</h2>
        <p class="sub">Five-movement narrative spine (${ARCS.join(" \u2192 ")}).</p>
        <div class="my-arcbox">
          <svg id="my-arc" viewBox="0 0 640 196" role="img" aria-label="Five-act story arc: Spark, Threshold, Ordeal, Revelation, Return">
            <defs>
              <linearGradient id="my-arc-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#9fd4e6"/><stop offset=".5" stop-color="#e599f7"/><stop offset="1" stop-color="#748ffc"/>
              </linearGradient>
            </defs>
            <path class="my-arc-path" d="M40,150 C150,146 190,50 320,38 C450,26 490,140 600,150" fill="none"/>
            ${ARCS.map((a, i) => `<g class="my-node a${i}"><circle cx="${ARC_X[i]}" cy="${ARC_Y[i]}" r="15"/><text class="my-node-n" x="${ARC_X[i]}" y="${ARC_Y[i] + 4}" text-anchor="middle">${ROMAN_TXT[i]}</text><text class="my-node-t" x="${ARC_X[i]}" y="${ARC_Y[i] + 34}" text-anchor="middle">${a}</text></g>`).join("")}
            <g id="my-arc-dots"></g>
          </svg>
        </div>
        <div id="my-beats" class="my-acts"></div>
      </div>
      <div class="glass span-12">
        <h2>Add a Beat</h2>
        <form class="form" id="my-bform">
          <label class="f">Movement<select name="arc">${ARCS.map((a, idx) => `<option value="${idx}">${idx + 1}. ${a}</option>`).join("")}</select></label>
          <label class="f wide">Scene Beat<input name="title" required maxlength="120" placeholder="What irreversible shift occurs in this scene?"></label>
          <label class="f wide">Summary<input name="summary" maxlength="220" placeholder="Stakes, sensory detail, or emotional turn"></label>
          <button class="btn" type="submit">Add Beat</button>
        </form>
      </div>
    </section>
    <section id="my-pane-motifs" class="grid" hidden>
      <div class="glass span-12">
        <h2>Guitar Tunings, Lyric Hooks &amp; Symbolic Motifs</h2>
        <form class="form" id="my-mform">
          <label class="f">Symbol / Chord / Key<input name="key" required maxlength="60" placeholder="DADGAD \u00b7 Em9, Silver Lantern..."></label>
          <label class="f wide">Fragment / Resonance<input name="note" required maxlength="220" placeholder="Stanza line, capo position, or recurring symbol across chapters"></label>
          <button class="btn" type="submit">Keep Motif</button>
        </form>
        <div id="my-motifs" class="my-motifgrid" style="margin-top:12px"></div>
      </div>
    </section>`;

  function switchTab(next) {
    const was = tab;
    tab = next;
    /* the table's scene is the invented world's own: leaving the table gives the shared atmosphere back to Prometheus */
    try { if (window.MYTHOS_STAGE && was === "table" && next !== "table") window.MYTHOS_STAGE.release(); else if (window.MYTHOS_STAGE && next === "table" && was !== "table") window.MYTHOS_STAGE.resume(); } catch (_) { /* the stage's own problem */ }
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    ["lore", "arcs", "motifs", "table"].forEach((k) => { $("#my-pane-" + k).hidden = k !== next; });
    document.body.classList.toggle("my-table", next === "table");   // the Living Table (table.js) widens on a desk and hides the stage on a phone
    if ((next === "table") !== (location.hash === "#table")) history.replaceState(null, "", next === "table" ? "#table" : location.pathname + location.search);
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  if (location.hash === "#table") { switchTab("table"); requestAnimationFrame(() => { const t = $(".tabs"); if (t) t.scrollIntoView({ block: "start" }); }); }
  window.addEventListener("hashchange", () => { if (location.hash === "#table" && tab !== "table") switchTab("table"); });

  /* V4.2: a lore entry becomes the Living Table's draft (draft.js); the entry itself is not changed. */
  async function draftFrom(e) {
    const DR = window.MythosDraft;
    if (!DR) return toast("The draft reader isn't loaded.");
    const m = await DR.make(e, { origin: "lore", collection: "entries" });
    if (m.error) return toast(m.error);
    const cur = DR.read(localStorage);
    if (cur.draft && cur.draft.id !== m.draft.id && !confirm(`Replace the draft from “${cur.draft.title}” with this one?`)) return;
    const w = DR.write(localStorage, m.draft, cur.damaged ? undefined : (cur.raw ?? null));
    if (!w.ok) return toast(w.error);
    switchTab("table");
    window.dispatchEvent(new Event("mythos:draft"));
    toast(`“${e.title}” is in the table's composer as a draft.`);
  }
  /* The path back from a turn: show this entry on the Lore wall. False when it is no longer there. */
  window.MYTHOS_SHOW_ENTRY = (id) => {
    if (!S.list("entries").some((x) => x.id === id)) return false;
    switchTab("lore");
    const q = $("#my-search");
    if (q && q.value) { q.value = ""; q.dispatchEvent(new Event("input")); }
    const card = [...document.querySelectorAll("[data-entry]")].find((n) => n.dataset.entry === id);
    if (!card) return false;
    card.classList.add("my-found");
    card.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    card.focus({ preventScroll: true });
    setTimeout(() => card.classList.remove("my-found"), 2400);
    return true;
  };
  function emitStore() {
    window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "mythos", k: "entries" } }));
  }

  function paint() {
    const D = window.MYTHOS.data();
    const cv = document.getElementById("my-graph");
    if (cv) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.max(240, cv.clientWidth || 440), H = cv.clientHeight || 260;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const all = [
        ...D.entries.map((e) => ({ label: e.title, text: (e.title + " " + e.tag + " " + e.body).toLowerCase(), col: KIND_HEX[e.kind] || "#e599f7" })),
        ...D.beats.map((b) => ({ label: b.title, text: (b.title + " " + (b.summary || "")).toLowerCase(), col: "#748ffc" })),
        ...D.motifs.map((m) => ({ label: m.key, text: (m.key + " " + m.note).toLowerCase(), col: "#ffd43b" }))
      ].slice(0, 14);
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.36;
      const pts = all.map((n, i) => {
        const a = -Math.PI / 2 + (i / Math.max(1, all.length)) * Math.PI * 2;
        return { ...n, x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R };
      });
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const wi = pts[i].text.split(/\W+/).filter((w) => w.length > 3);
          const shared = wi.some((w) => pts[j].text.includes(w));
          if (shared || (i + j) % 5 === 0) {
            g.strokeStyle = shared ? "rgba(229,153,247,0.45)" : "rgba(116,143,252,0.14)";
            g.lineWidth = shared ? 1.6 : 0.8;
            g.beginPath(); g.moveTo(pts[i].x, pts[i].y); g.lineTo(pts[j].x, pts[j].y); g.stroke();
          }
        }
      }
      g.font = "10.5px system-ui, sans-serif";
      pts.forEach((p) => {
        g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#eef4ff"; g.fillText(p.label.slice(0, 18), Math.max(6, Math.min(W - 90, p.x - 24)), p.y - 9);
      });
    }
    const ideas = readAthenaeum().slice(0, 12);
    if (ideas.length) {
      const sel = h("select", { "aria-label": "Import Athenaeum idea" }, ...ideas.map((i) => h("option", { value: i.id }, i.title.slice(0, 64))));
      $("#my-ath-row").replaceChildren(h("div.kv", null,
        h("span.stat-s", null, "Seed from Athenaeum without altering it:"),
        h("span", { style: "display:flex;gap:8px;flex-wrap:wrap" }, sel, h("button.btn.quiet.small", { type: "button", onclick: () => {
          const hit = ideas.find((i) => i.id === sel.value);
          if (!hit) return;
          if (S.list("entries").some(e => e.sourceIdea === hit.id || (e.tag === "from-athenaeum" && e.title === hit.title && e.body === (hit.body || "")))) return toast("Already in Mythos");
          S.add("entries", { kind: "Essay / Draft", title: hit.title, body: hit.body || "", tag: "from-athenaeum", sourceIdea: hit.id, updated: day() });
          toast("Imported into Mythos draft");
          paint();
          emitStore();
        } }, "Copy to Mythos"))
      ));
    } else {
      $("#my-ath-row").replaceChildren();
    }

    const term=$("#my-search").value.trim().toLocaleLowerCase();
    const matches=D.entries.filter(e=>[e.title,e.tag,e.body,e.kind].some(v=>String(v??"").toLocaleLowerCase().includes(term)));
    $("#my-count").textContent=matches.length+" of "+D.entries.length+" entries";
    const wall = matches.map((e, i) => ({ e, i, d: parseDay(e.updated) }))
      .sort((a, b) => (a.d && b.d ? a.d - b.d : a.d ? -1 : b.d ? 1 : a.i - b.i));
    const wallKids = [];
    if (!wall.length) wallKids.push(h("p.empty", null, term?"No matching passages. Try a different name or tag.":"No lore or drafts yet."));
    let lastYear = null, chNum = 0;
    for (const { e, d } of wall) {
      const yr = d ? String(d.getFullYear()) : "Undated";
      if (yr !== lastYear) { wallKids.push(h("div.my-year", null, h("span", null, yr))); lastYear = yr; }
      chNum += 1;
      wallKids.push(h("article.my-card " + kindClass(e.kind), { "data-entry": e.id, tabindex: "-1" },
        h("div.my-rail", null,
          h("span.my-md", null, d ? MONTHS[d.getMonth()] + " " + d.getDate() : "No date"),
          h("span.my-ch", null, "Chapter " + (ROMAN_TXT[chNum - 1] || chNum)),
          h("span.my-dot", null)),
        h("div.my-main", null,
          h("div.my-meta", null, h("span.pill " + kindClass(e.kind), null, e.kind), e.tag ? h("span.my-tag", null, e.tag) : null),
          h("h3.my-title", null, e.title),
          h("p.my-body", null, ...rich(e.body)),
          h("div.my-actions", null,
            h("button.btn.quiet.small", { type: "button", onclick: () => download(`${e.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`, `# ${e.title}\n_${e.kind} · ${e.updated || day()}_\n\n${e.body}\n`) }, ".md"),
            h("button.btn.quiet.small",{type:"button",onclick:async()=>{
              try{await navigator.clipboard.writeText(e.body);toast("Copied to clipboard");}
              catch{toast("Select the passage to copy it manually.");}
            }},"Copy text"),
            h("button.btn.quiet.small", { type: "button", onclick: () => draftFrom(e) }, "Use in the table"),
            h("button.btn.quiet.small", { type: "button", onclick: () => gone("entries", e, `“${e.title}” deleted`) }, "Delete")))));
    }
    $("#my-entries").replaceChildren(...wallKids);

    const byArc = ARCS.map(() => []);
    for (const b of [...D.beats].sort((a, b) => (+a.arc || 0) - (+b.arc || 0))) byArc[Math.min(ARCS.length - 1, Math.max(0, +b.arc || 0))].push(b);
    $("#my-beats").replaceChildren(...ARCS.map((name, ai) => h("div.my-act a" + ai, null,
      h("div.my-act-h", null, h("span.my-act-n", null, ROMAN_TXT[ai]), h("span.my-act-name", null, name), byArc[ai].length ? h("span.my-act-c", null, String(byArc[ai].length)) : null),
      ...(byArc[ai].length ? byArc[ai].map((b) => h("div.my-beat", null,
        h("b.my-beat-t", null, b.title),
        b.summary ? h("p.my-beat-s", null, ...rich(b.summary)) : null,
        h("span.my-beat-a", null,
          ai < ARCS.length - 1 ? h("button.btn.quiet.small", { type: "button", onclick: () => { S.update("beats", b.id, { arc: ai + 1 }); paint(); emitStore(); } }, "Next Act →") : null,   // none on the last act (Muse, 12 Dec 2026)
          h("button.btn.quiet.small", { type: "button", onclick: () => gone("beats", b, `Beat “${b.title}” removed`) }, "Remove"))))
        : [h("p.my-act-empty", null, "No beats yet")]))));
    const dotsG = document.getElementById("my-arc-dots");
    if (dotsG) {
      const NS = "http://www.w3.org/2000/svg";
      dotsG.replaceChildren();
      byArc.forEach((list, ai) => list.forEach((b, j) => {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", String(ARC_X[ai] + (j - (list.length - 1) / 2) * 13));
        c.setAttribute("cy", String(ARC_Y[ai] - 26));
        c.setAttribute("r", "3.5");
        c.setAttribute("class", "my-dot-c");
        dotsG.appendChild(c);
      }));
    }

    $("#my-motifs").replaceChildren(...(D.motifs.length ? [...D.motifs].reverse().map((m) => h("div.my-motif", null,
      h("b.my-motif-k", null, m.key),
      h("p.my-motif-n", null, m.note),
      h("button.btn.quiet.small", { type: "button", onclick: () => gone("motifs", m, "Motif removed") }, "Remove")
    )) : [h("p.empty", null, "No guitar tunings, lyrics or motifs captured yet.")]));
  }

  /* One tap deleted canon for good (Muse's phone walks, 12 Dec 2026): every delete and remove now offers Undo for six seconds */
  function gone(coll, item, msg) {
    const all = S.list(coll), at = all.findIndex((x) => x.id === item.id);
    S.remove(coll, item.id); paint(); emitStore();
    toast(msg, 6000, () => { const now = S.list(coll); if (!now.some((x) => x.id === item.id)) { now.splice(Math.min(at, now.length), 0, item); S.set(coll, now); paint(); emitStore(); } });
  }
  $("#my-eform").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const title = f.title.value.trim();
    if (!title) return need(f.title, "Give the entry a title");
    if (S.list("entries").some((x) => x.title === title && x.body === f.body.value.trim())) return need(f.title, "That entry is already on the wall");
    S.add("entries", { kind: f.kind.value, title, tag: f.tag.value.trim(), body: f.body.value.trim(), updated: day() });
    if (window.PB && PB.events) PB.events.publish({ type: "mythos.updated", pillar: "mythos", title });
    f.reset();
    toast("Entry committed");
    paint();
    emitStore();
  });

  $("#my-bform").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const title = f.title.value.trim();
    if (!title) return need(f.title, "Name the beat first");
    S.add("beats", { arc: +f.arc.value || 0, title, summary: f.summary.value.trim() });
    if (window.PB && PB.events) PB.events.publish({ type: "mythos.updated", pillar: "mythos", title: "Beat: " + title });
    f.reset();
    toast("Beat added");
    paint();
    emitStore();
  });

  $("#my-mform").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const key = f.key.value.trim();
    if (!key) return need(f.key, "Write the motif first");
    S.add("motifs", { key, note: f.note.value.trim() });
    if (window.PB && PB.events) PB.events.publish({ type: "mythos.updated", pillar: "mythos", title: "Motif: " + key });
    f.reset();
    toast("Motif saved");
    paint();
    emitStore();
  });

  $("#export").onclick = () => download(`mythos_${day()}.json`, S.dump());
  $("#my-files").onclick=()=>$("#import").click();
  $("#my-search").addEventListener("input",paint);
  window.addEventListener("mythos:archive", paint);

  paint();

  /* [[Canon Wiki]] Backlink Index + 6-String Guitar Fretboard & Plucked Audio Preview + Zenith Mode */
  (function mountMythosStudio() {
    const host = $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#my-studio-v2")) return;
    const SHAPES = {
      Cmaj7: [-1, 3, 2, 0, 0, 0], Am7: [-1, 0, 2, 0, 1, 0], Dm7: [-1, -1, 0, 2, 1, 1],
      G7: [3, 2, 0, 0, 0, 1], Em7: [0, 2, 2, 0, 3, 0], Fmaj7: [1, 3, 3, 2, 1, 0]
    };
    const OPEN_MIDI = [40, 45, 50, 55, 59, 64];
    let ac = null, zenith = false;
    const sec = h("section.glass", { id: "my-studio-v2", style: "margin-top:14px" });
    host.appendChild(sec);

    function strum(chordName) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ac) ac = new AC();
      if (ac.state === "suspended") ac.resume();
      const shape = SHAPES[chordName] || SHAPES.Cmaj7;
      let delay = 0;
      shape.forEach((f, idx) => {
        if (f < 0) return;
        const freq = 440 * Math.pow(2, (OPEN_MIDI[idx] + f - 69) / 12);
        const t = ac.currentTime + 0.01 + delay;
        const o = ac.createOscillator(), flt = ac.createBiquadFilter(), g = ac.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(freq, t);
        flt.type = "lowpass"; flt.frequency.setValueAtTime(2200, t); flt.frequency.exponentialRampToValueAtTime(420, t + 1.4);
        g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        o.connect(flt); flt.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + 1.65);
        delay += 0.035;
      });
    }

    function renderStudio() {
      const all = [...S.list("scenes"), ...S.list("chars"), ...S.list("motifs")];
      const backlinks = Object.create(null);
      const re = /\[\[([^\]]+)\]\]/g;
      all.forEach((e) => {
        const body = String(e.text || e.note || e.role || "");
        const src = String(e.title || e.name || e.key || "Entry");
        let m;
        while ((m = re.exec(body)) !== null) {
          const k = m[1].trim();
          if (k) { backlinks[k] = backlinks[k] || []; if (!backlinks[k].includes(src)) backlinks[k].push(src); }
        }
      });
      const escapeText = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
      const bkEntries = Object.entries(backlinks);
      sec.innerHTML = `<div class="row-actions" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <h2 style="margin:0">6-String Songwriter Fretboard &amp; [[Canon Wiki]] Backlinks</h2>
          <button type="button" class="btn quiet small" id="my-zenith">${zenith ? "Exit Zenith Room" : "Zenith Focus Mode"}</button>
        </div>
        <p class="stat-s" style="margin:6px 0 10px">Audition warm acoustic voicings for lyric/motif sketches, and link characters or places anywhere with <code>[[Name]]</code> brackets.</p>
        <div class="row-actions" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">
          ${Object.entries(SHAPES).map(([ch, fr]) => `<button type="button" class="btn quiet small" data-strum="${ch}">♪ ${ch} (${fr.map((x) => x < 0 ? "x" : x).join("")})</button>`).join("")}
        </div>
        <div class="stat-s">${bkEntries.length ? bkEntries.map(([k, srcs]) => `<div class="kv"><span><b>[[${escapeText(k)}]]</b></span><span>Referenced in: ${srcs.map(escapeText).join(", ")}</span></div>`).join("") : "No [[Wiki Links]] yet — wrap any name in [[double brackets]] inside a scene or motif note to auto-build canon backlinks."}</div>`;
      sec.querySelectorAll("[data-strum]").forEach((b) => { b.onclick = () => strum(b.dataset.strum); });
      sec.querySelector("#my-zenith").onclick = () => {
        zenith = !zenith;
        const stg = document.querySelector(".pk-stage");
        if (stg) stg.style.display = zenith ? "none" : "";
        renderStudio();
      };
    }
    renderStudio();
    window.addEventListener("pk:store", renderStudio);
  })();
})();
