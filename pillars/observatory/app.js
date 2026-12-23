/* Observatory (Claude, 2026-11-13): the subjects your ideas keep returning to, and what is happening in them. Subjects start from the
   commonest tags in Athenaeum; you can add or drop any. Headlines arrive only when you press Scan: each subject word is sent to the
   public Hacker News search (hn.algolia.com) and nothing else leaves the device. Every headline is marked unverified; your own notes
   are kept apart and marked verified, opinion or question. Subjects ship seeded from the Athenaeum canon
   (subjects-seed.js: the real tag clusters with counts, spans, and the strongest thread's own words), so the dome
   stands on its own; Scan still refreshes signals on top. window.OBSERVATORY = { data, scan, classifySignal, filterView }
   Design (Sebastian, 2026-11-14): the pillar reads as an instrument in two layers — the CANON layer (the Dome
   constellation chart + subject readouts, derived from Athenaeum, stored on-device) and the LIVE SKY (the HN
   scan feed, external and unverified), visually distinct. Subject colors match stage.js so page and dome agree.
   Presentation only: every DOM id, store key, and the API above are unchanged. */
(function () {
  "use strict";
  const { $, h, day, toast, store, download, pickFile } = PK;
  const S = store("observatory"), app = $("#app"), SKIP = new Set(["ideas", "worldview", "philosophy", "software", "systems", "method", "frameworks", "meta", "legacy", "writing", "manifesto"]);
  const API = new URLSearchParams(location.search).get("hn") || "https://hn.algolia.com/api/v1/search_by_date";
  const SCAN_TIMEOUT_MS = 8000;
  const fromIdeas = () => { let l = []; try { l = JSON.parse(localStorage.getItem("prometheus.athenaeum.ideas") || "[]"); } catch (e) { l = []; } if (!l.length) l = window.ATHENAEUM_IDEAS || [];
    const tally = new Map(); for (const i of l) for (const t of new Set((i.tags || []).map((x) => String(x).toLowerCase().trim()))) if (t && !SKIP.has(t)) tally.set(t, (tally.get(t) || 0) + 1);
    return [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([t, n]) => ({ id: "t-" + t, name: t.replace(/-/g, " ").replace(/\bai\b/g, "AI"), q: t.replace(/-/g, " "), ideas: n, from: "athenaeum" })); };
  const subjects = () => S.get("subjects", null) || fromIdeas();
  const signals = () => S.get("signals", []);

  /* Seed-once (Sebastian, 2026-11-14): the shipped canon subjects land in an empty subjects store exactly once.
     A stored list — seeded, derived-and-edited, or hand-built — is never overwritten, and dropping every
     subject sticks (the flag stays set). Guarded so harnesses without the seed file behave as before. */
  const OBS_SEED = (typeof window !== "undefined" && window.OBSERVATORY_SUBJECTS) || (typeof globalThis !== "undefined" && globalThis.OBSERVATORY_SUBJECTS) || null;
  if (Array.isArray(OBS_SEED) && OBS_SEED.length && !S.get("subjectsSeedV1")) {
    if (!S.get("subjects", null)) S.set("subjects", OBS_SEED.map((s) => ({ ...s })));
    S.set("subjectsSeedV1", 1);
  }

  let st = "idle", scanDone = 0, scanTotal = 0;
  let lastError = "";
  /* the chosen filter is view state: kept for this tab across a reload (V4.2 task walk, 18 Dec 2026), never written as a record */
  const FILTER_KEY = "prometheus.observatory.filter";
  let filterMode = (() => { try { return normalizeFilter(sessionStorage.getItem(FILTER_KEY)); } catch (_) { return "all"; } })();

  function classifySignal(item) {
    if (!item || typeof item !== "object") return "unverified-signal";
    const k = String(item.kind || "").toLowerCase().trim();
    if (k === "verified" || k === "verified-fact" || item.verified === true) return "verified-fact";
    if (k === "opinion") return "opinion";
    if (k === "question" || k === "open-question") return "question";
    return "unverified-signal";
  }

  function normalizeFilter(mode) {
    const m = String(mode || "all").toLowerCase().trim();
    if (m === "unverified" || m === "unverified-signals" || m === "unverified-signal" || m === "signals") return "unverified";
    if (m === "verified" || m === "verified-notes" || m === "verified-fact" || m === "notes") return "verified";
    return "all";
  }

  /* The room's log (second room, 22 Dec 2026): after a scan the headlines are gone through in the room itself, one tap to keep one in
     your notes or to let it go, each with Undo. A headline you let go stays out of the log, even after the next scan brings it back;
     its key is its link and title, kept in prometheus.observatory.dismissed. Nothing here leaves the device. */
  const keyOf = (x) => `${(x && x.url) || ""}|${(x && x.title) || ""}`;
  const keptKeys = () => new Set(S.list("notes").filter((n) => n && n.url).map((n) => n.url));
  function fresh(subjectId) {
    const gone = new Set(S.get("dismissed", [])), kept = keptKeys();
    const seen = new Set();   /* one story found under two subjects shows once */
    return signals().filter((x) => (!subjectId || x.subject === subjectId) && !gone.has(keyOf(x)) && !(x.url && kept.has(x.url)) && !seen.has(keyOf(x)) && seen.add(keyOf(x)));
  }
  function keep(x) {
    if (!x || !x.title) return null;
    const r = S.add("notes", { subject: x.subject, kind: "saved", text: String(x.title).slice(0, 240), url: /^https?:\/\//.test(x.url || "") ? x.url : "", from: "headline", source: x.source || "", published: x.at || "" });
    if (!r) return null;
    paint();
    return () => { S.remove("notes", r.id); paint(); };
  }
  function dismiss(x) {
    if (!x) return null;
    const before = S.get("dismissed", []), k = keyOf(x);
    if (!before.includes(k)) S.set("dismissed", [...before, k].slice(-400));
    paint();
    return () => { S.set("dismissed", before); paint(); };
  }
  function addSubject(name) {
    const v = String(name || "").trim().slice(0, 60); if (!v) return null;
    const before = S.get("subjects", null), s = { id: "u-" + Date.now().toString(36), name: v, q: v, from: "you" };
    S.set("subjects", [...subjects(), s]); paint();
    return { subject: s, undo: () => { if (before) S.set("subjects", before); else S.set("subjects", subjects().filter((x) => x.id !== s.id)); paint(); } };
  }
  /* what a note is, in plain words */
  const KIND_WORDS = { "verified-fact": "a fact you checked", opinion: "your opinion", question: "an open question", "unverified-signal": "a headline you kept, not checked" };
  function sayKind(n) { return KIND_WORDS[classifySignal(n)] || "a note"; }

  function getFiltered() {
    const allSig = signals();
    const allNotes = S.list("notes").sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
    if (filterMode === "unverified") {
      return { mode: filterMode, signals: allSig.filter((x) => classifySignal(x) === "unverified-signal"), notes: [] };
    }
    if (filterMode === "verified") {
      return { mode: filterMode, signals: allSig.filter((x) => classifySignal(x) === "verified-fact"), notes: allNotes.filter((n) => classifySignal(n) === "verified-fact") };
    }
    return { mode: filterMode, signals: allSig, notes: allNotes };
  }

  function filterView(mode) {
    if (mode !== undefined) {
      filterMode = normalizeFilter(mode);
      try { sessionStorage.setItem(FILTER_KEY, filterMode); } catch (_) { /* private mode: the filter lasts this page only */ }
      paint();
    }
    return getFiltered();
  }

  const API_OBJ = {
    data: () => ({ subjects: subjects(), signals: signals(), notes: S.list("notes"), scanned: S.get("scanned", null), state: st, error: lastError || null, filter: filterMode, progress: { done: scanDone, total: scanTotal } }),
    scan,
    fresh,
    keep,
    dismiss,
    addSubject,
    sayKind,
    classifySignal,
    filterView,
  };
  if (typeof window !== "undefined") window.OBSERVATORY = API_OBJ;
  if (typeof globalThis !== "undefined") globalThis.OBSERVATORY = API_OBJ;

  app.innerHTML = `
    <section class="grid">
      <div class="glass span-12 o-dome"><h2>Your subjects as a sky</h2>
        <p class="note">Each star is a subject your ideas keep returning to, bigger the more of your ideas it comes from. It comes from your ideas in Athenaeum and stays on this device; the headlines are kept apart.</p>
        <div id="o-chart" role="img" aria-label="Your subjects drawn as stars, bigger the more of your ideas they come from"></div>
        <ul class="o-legend" id="o-legend"></ul>
        <p class="stat-s o-chart-cap" id="o-chart-cap"></p></div>
      <div class="glass span-12"><h2>Your subjects</h2><div id="o-subjects"></div>
        <form class="form" id="o-add"><label class="f wide">Add a subject<input name="name" required maxlength="60" placeholder="A word or two your ideas keep coming back to"></label><button class="btn quiet" type="submit">Watch it</button></form></div>
      <div class="glass span-12 o-live"><h2>Every headline from the last scan</h2>
        <div class="o-livebar"><span class="o-pulse" aria-hidden="true"></span><span>Other people's news</span><span class="o-live-src">Hacker News search</span></div>
        <p class="sub" id="o-state"></p><button class="btn" id="o-scan" type="button">Scan now</button>
        <p class="note" style="margin-top:8px">Scanning sends each subject's words to the public Hacker News search at hn.algolia.com. Nothing else leaves this device. Headlines are other people's claims: unverified until you note them.</p>
        <div id="o-filter" class="row-actions" role="group" aria-label="Filter signals and notes" style="margin:10px 0 8px"><button class="btn small" data-filter="all" type="button" aria-pressed="true">All</button><button class="btn quiet small" data-filter="unverified" type="button" aria-pressed="false">Headlines only</button><button class="btn quiet small" data-filter="verified" type="button" aria-pressed="false">Facts you checked</button></div>
        <div id="o-signals"></div></div>
      <div class="glass span-12"><h2>Your notes</h2>
        <form class="form" id="o-note"><label class="f wide">Your note<input name="text" required maxlength="240" placeholder="What you noticed"></label><label class="f">On<select name="subject"></select></label>
          <details class="o-more" id="o-note-more"><summary>More: what kind, and a link</summary><div class="o-more-in"><label class="f">It is<select name="kind"><option value="opinion">your opinion</option><option value="verified">a fact you checked</option><option value="question">an open question</option></select></label>
          <label class="f wide">Link to where you read it<input name="url" type="url" maxlength="300" placeholder="https://…"></label></div></details><button class="btn" type="submit">Keep it</button></form><p class="o-said" id="o-note-said" role="status" hidden></p><div id="o-notes"></div></div>
    </section>`;

  async function fetchSubjectSignals(s, timeoutMs) {
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ac ? setTimeout(() => ac.abort(), timeoutMs) : null;
    try {
      const url = `${API}?query=${encodeURIComponent(s.q || s.name)}&tags=story&hitsPerPage=6`;
      const r = await fetch(url, ac ? { signal: ac.signal } : undefined);
      if (!r || !r.ok) throw new Error(`HTTP ${r ? r.status : "error"}`);
      const ct = r.headers && typeof r.headers.get === "function" ? String(r.headers.get("content-type") || "") : "";
      if (ct && /html/i.test(ct) && !/json/i.test(ct)) throw new Error("Unexpected HTML response");
      const j = typeof r.json === "function" ? await r.json() : JSON.parse(await r.text());
      if (!Array.isArray(j && j.hits)) throw new Error("Malformed response: missing hits array");
      const items = [];
      for (const x of j.hits) {
        if (x && x.title) {
          items.push({
            subject: s.id,
            title: x.title,
            url: x.url || (x.objectID ? `https://news.ycombinator.com/item?id=${x.objectID}` : "#"),
            at: x.created_at || "",
            points: x.points || 0,
            source: "Hacker News",
            kind: "unverified-signal",
          });
        }
      }
      return items;
    } finally {
      if (timer != null) clearTimeout(timer);
    }
  }

  async function scan(opts) {
    if (st === "scanning") return;
    const timeoutMs = Number(opts && opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : SCAN_TIMEOUT_MS;
    st = "scanning";
    lastError = "";
    paint();
    const subs = subjects();
    if (!subs.length) {
      st = "idle";
      paint();
      toast("Add at least one subject to scan");
      return;
    }
    const got = [];
    let ok = 0;
    scanDone = 0; scanTotal = subs.length;
    let errNote = "";
    try {
      for (const s of subs) {
        try {
          const items = await fetchSubjectSignals(s, timeoutMs);
          ok++;
          got.push(...items);
        } catch (e) {
          errNote = e && e.name === "AbortError" ? "request timed out (8s)" : (e && e.message) || "network error";
        }
        scanDone++;
      }
      if (ok > 0) {
        S.set("signals", got.sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))).slice(0, 80));
        S.set("scanned", new Date().toISOString());
        if (window.PB && PB.events) PB.events.publish({ type: "scan.done", pillar: "observatory", title: `${got.length} signals on ${ok} subjects` });
        st = "idle";
        lastError = "";
      } else {
        st = "failed";
        lastError = errNote || "news search unreachable";
      }
    } catch (e) {
      st = "failed";
      lastError = (e && e.message) || "scan failed";
    }
    paint();
    /* in the room the card and the log under it already say what the scan brought; a toast there sat over them (fresh eyes, 23 Dec) */
    const inRoom = !!(document.body && typeof document.body.hasAttribute === "function" && document.body.hasAttribute("data-place"));
    if (!inRoom) toast(ok > 0 ? `${got.length} headlines on ${ok} of ${subs.length} subjects` : `Scan failed (${lastError}): your last headlines are kept`);
  }

  const ago = (iso) => {
    const t = new Date(iso).getTime();
    if (!Number.isFinite(t)) return "unknown time";
    const m = Math.max(0, Math.round((Date.now() - t) / 6e4));
    return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago";
  };

  /* The Dome chart (design, 2026-11-14): the same palette and sky geometry as stage.js, drawn as a precise
     instrument — concentric dome arcs and spokes, a deterministic starfield, one star per subject placed along
     the arc (alternating radius, as in the stage dome), star size proportional to the idea count, and each star
     labeled with its name, count, and canon span. All figures come straight from the subject records. */
  const COL = ["#9c8cff", "#5ee7ff", "#ffc552", "#ff8fb8", "#7dffc0", "#ff9d5c", "#c9b8ea"];
  const colAt = (i) => COL[((i % COL.length) + COL.length) % COL.length];
  const colOf = (subs, id) => colAt(Math.max(0, subs.findIndex((s) => s.id === id)));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Drawn at the width it is shown at (fresh eyes, 23 Dec 2026): on the phone the old 720-wide drawing shrank its labels to 6 px and
     ran them into each other. A star's name sits by it only where it fits clear of the others; the list under the drawing names every
     star with its ideas and years, at full size. */
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const monthYear = (d) => { const m = /^(\d{4})-(\d{2})/.exec(String(d || "")); return m ? `${MONTHS[+m[2] - 1] || ""} ${m[1]}`.trim() : ""; };
  const years = (s) => { const a = String(s.spanStart || "").slice(0, 4), b = String(s.spanEnd || "").slice(0, 4); return a && b ? (a === b ? a : `${a} to ${b}`) : a || b; };
  function paintChart(subs) {
    const host = $("#o-chart"), cap = $("#o-chart-cap"), legend = $("#o-legend");
    if (!host) return;
    const W = Math.round(Math.min(720, Math.max(300, host.clientWidth || (typeof innerWidth === "number" ? innerWidth - 64 : 720)))), H = Math.round(Math.min(380, W * 0.66));
    const K = 0.86, cx = W / 2, cy = H - 14, R = Math.min(W / 2 - 18, (H - 34) / K), FS = W < 560 ? 13 : 15;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let g = "";
    for (let i = 0; i < 64; i++) { const a = rnd() * Math.PI, rr = 0.12 + rnd() * 0.86, x = cx + Math.cos(a) * R * rr, y = cy - Math.sin(a) * R * K * rr; g += `<circle class="o-field" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + rnd() * 0.9).toFixed(2)}" opacity="${(0.12 + rnd() * 0.3).toFixed(2)}"/>`; }
    for (let j = 1; j <= 3; j++) { const rx = (R * j) / 3, ry = (R * K * j) / 3; g += `<path class="o-arc" d="M ${(cx - rx).toFixed(1)} ${cy} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${(cx + rx).toFixed(1)} ${cy}"/>`; }
    for (let j = 1; j < 6; j++) { const a = (Math.PI * j) / 6; g += `<line class="o-spoke" x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(a) * R).toFixed(1)}" y2="${(cy - Math.sin(a) * R * K).toFixed(1)}"/>`; }
    g += `<line class="o-horizon" x1="6" y1="${cy}" x2="${W - 6}" y2="${cy}"/>`;
    if (!subs.length) {
      g += `<text class="o-chart-empty" x="${cx}" y="${(H * 0.55).toFixed(1)}" text-anchor="middle">Add a subject to start watching</text>`;
    } else {
      const n = subs.length, maxI = Math.max(1, ...subs.map((s) => s.ideas || 1)), big = W < 560 ? 9 : 13;
      const pts = subs.map((s, i) => { const a = Math.PI - ((i + 0.5) / n) * Math.PI, rf = 0.6 + 0.26 * (i % 2); return { s, i, x: cx + Math.cos(a) * R * rf, y: cy - Math.sin(a) * R * K * rf, r: 3 + big * ((s.ideas || 1) / maxI), col: colAt(i) }; });
      g += `<polyline class="o-link" points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}"/>`;
      const placed = pts.map((p) => [p.x - p.r, p.y - p.r, p.r * 2, p.r * 2]);
      const hit = (b) => placed.some((q) => b[0] < q[0] + q[2] + 3 && b[0] + b[2] + 3 > q[0] && b[1] < q[1] + q[3] + 2 && b[1] + b[3] + 2 > q[1]);
      let labels = "";
      /* the biggest stars choose their place first */
      for (const p of [...pts].sort((a, b) => (b.s.ideas || 0) - (a.s.ideas || 0))) {
        const tw = String(p.s.name).length * FS * 0.56 + 4, x = Math.max(4 + tw / 2, Math.min(W - 4 - tw / 2, p.x));
        const spots = [p.y - p.r - 6, p.y + p.r + FS + 4];
        for (const base of spots) { const b = [x - tw / 2, base - FS, tw, FS + 3]; if (b[1] < 2 || b[1] + b[3] > cy - 2 || hit(b)) continue; placed.push(b); labels += `<text class="o-name" x="${x.toFixed(1)}" y="${base.toFixed(1)}" text-anchor="middle" fill="${p.col}" style="font-size:${FS}px">${esc(p.s.name)}</text>`; break; }
      }
      for (const p of pts) g += `<circle class="o-halo" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(p.r * 2.3).toFixed(1)}" fill="${p.col}"/>`
        + `<circle class="o-core" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.r.toFixed(1)}" fill="${p.col}"/>`
        + `<circle class="o-heart" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(p.r * 0.34).toFixed(1)}"/>`;
      g += labels;
    }
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="presentation" aria-hidden="true">${g}</svg>`;
    if (legend) legend.replaceChildren(...subs.map((s, i) => { const y = years(s), n = typeof s.ideas === "number" ? `${s.ideas} idea${s.ideas === 1 ? "" : "s"}` : "added by you";
      return h("li", { style: `--sc:${colAt(i)}` }, h("i", { "aria-hidden": "true" }), h("b", null, s.name), h("span", null, y ? `${n}, ${y}` : n)); }));
    const total = subs.reduce((a, s) => a + (typeof s.ideas === "number" ? s.ideas : 0), 0);
    const starts = subs.map((s) => s.spanStart).filter(Boolean).sort(), ends = subs.map((s) => s.spanEnd).filter(Boolean).sort();
    const from = starts.length ? monthYear(starts[0]) : "", to = ends.length ? monthYear(ends[ends.length - 1]) : "";
    cap.textContent = !subs.length ? "" : `${subs.length} subject${subs.length === 1 ? "" : "s"}${total ? `, from ${total} of your ideas` : ""}${from && to ? `, written between ${from} and ${to}` : ""}.`;
  }

  function paint() {
    const subs = subjects(), sig = signals(), sc = S.get("scanned", null), name = (id) => (subs.find((s) => s.id === id) || {}).name || "—";
    $("#o-state").textContent = st === "scanning"
      ? `Scanning… ${scanDone} of ${scanTotal} subjects`
      : st === "failed"
        ? `Scan failed (${lastError || "news search unreachable"}) — your ${sig.length} headlines from before were preserved.`
        : sc ? `${sig.length} headlines from the last scan, ${ago(sc)}.` : "No scan yet.";
    $("#o-scan").disabled = st === "scanning";
    $("#o-filter").querySelectorAll("[data-filter]").forEach((btn) => {
      const on = btn.dataset.filter === filterMode;
      btn.classList.toggle("quiet", !on);
      btn.setAttribute("aria-pressed", String(on));
    });
    paintChart(subs);
    const view = getFiltered();
    const sigEls = view.signals.slice(0, 24).map((x) => h("div.kv.o-sig", { style: `--sc:${colOf(subs, x.subject)}` }, h("span", null, h("span.o-sig-dot", { style: `background:${colOf(subs, x.subject)};color:${colOf(subs, x.subject)}` }), h("a", { href: x.url, target: "_blank", rel: "noopener" }, x.title), h("br"), h("span.stat-s", null, `${name(x.subject)} · ${x.source}, not checked · ${ago(x.at)}${x.points ? " · " + x.points + " points" : ""}`)), h("button.btn.quiet.small", { type: "button", "aria-label": `Note this headline: ${x.title}`, onclick: () => noteFrom(x) }, "Note it")));
    if (!sigEls.length) {
      const emptyMsg = filterMode === "verified"
        ? (S.list("notes").some((n) => classifySignal(n) === "verified-fact") ? "Headlines are hidden: the facts you checked are in Your notes." : "No facts checked yet.")
        : (st === "failed" ? "No headlines yet; the failed scan changed nothing." : "No headlines yet. Press Scan now.");
      sigEls.push(h("p.empty", null, emptyMsg));
    }
    $("#o-signals").replaceChildren(...sigEls);
    const maxIdeas = Math.max(1, ...subs.map((s) => (typeof s.ideas === "number" ? s.ideas : 0)));
    $("#o-subjects").replaceChildren(...subs.map((s, i) => {
      const col = colAt(i), canon = s.from === "athenaeum";
      return h("div.kv.o-subj", { style: `--sc:${col}` }, h("span.o-subj-main", null,
        h("span.o-subj-head", null,
          h("span.o-dot", { style: `background:${col};color:${col}` }),
          h("b", null, s.name),
          canon ? h("span.o-mag", null, h("b.o-mag-n", null, String(s.ideas)), h("span.o-mag-k", null, "ideas")) : null),
        h("br"), h("span.stat-s", null, canon ? `from ${s.ideas} of your ideas${s.spanStart ? ` · ${s.spanStart} – ${s.spanEnd}` : ""}` : "added by you"),
        canon ? h("span.bar-mini.o-magbar", null, h("i", { style: `width:${Math.max(4, Math.round((s.ideas / maxIdeas) * 100))}%;background:${col}` })) : null,
        ...(s.quote ? [h("span.o-quote", null,
          h("span.o-quote-k", null, "Strongest thread"),
          h("span.o-quote-text", null, `\u201C${s.quote}\u201D`),
          h("span.stat-s.o-quote-attr", null, `— ${s.top || "strongest thread"}${s.quoteDate ? ` · ${s.quoteDate}` : ""}`))] : [])),
        h("button.btn.quiet.small", { type: "button", onclick: () => { const before = subjects(); S.set("subjects", subs.filter((x) => x.id !== s.id)); paint(); toast(`Dropped ${s.name}.`, 9000, () => { S.set("subjects", before); paint(); }); } }, "Drop"));
    }));
    const sel = $("#o-note").subject; sel.replaceChildren(...subs.map((s) => h("option", { value: s.id }, s.name)));
    const noteEls = view.notes.length
      ? view.notes.map((n) => h("div.kv.o-note.o-note-" + classifySignal(n), null, h("span", null, n.text, h("br"), h("span.stat-s", null, `${name(n.subject)} · ${sayKind(n)}${n.url ? " · " : ""}`, n.url ? h("a", { href: n.url, target: "_blank", rel: "noopener" }, "source") : null)),
        h("button.btn.quiet.small", { type: "button", onclick: () => { S.remove("notes", n.id); paint(); toast("Removed the note.", 9000, () => { S.set("notes", [...S.list("notes"), n]); paint(); }); } }, "Remove")))
      : [h("p.empty", null, filterMode === "unverified" ? "Showing headlines only: choose All to see your notes." : filterMode === "verified" ? "No facts checked yet." : "Nothing noted yet.")];
    $("#o-notes").replaceChildren(...noteEls);
  }

  $("#o-scan").addEventListener("click", () => scan());
  $("#o-filter").querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => filterView(btn.dataset.filter));
  });
  $("#o-add").addEventListener("submit", (e) => { e.preventDefault(); const a = addSubject(e.target.name.value); if (!a) return; e.target.reset(); toast(`Now watching ${a.subject.name}.`, 9000, a.undo); });
  try {
    const raw = sessionStorage.getItem("prometheus.handoff");
    if (raw) {
      const handoff = JSON.parse(raw);
      if (handoff && handoff.pillar === "observatory") {
        sessionStorage.removeItem("prometheus.handoff");
        $("#o-add").name.value = String(handoff.title || "").slice(0, 60);
        toast("Your idea from Athenaeum is in the box: press Watch it to add it");
      }
    }
  } catch (e) { /* sessionStorage optional */ }
  /* A headline stays unverified until you note it yourself, but there was no way from a headline to a note: its words and link had to
     be copied by hand (22 Dec 2026). "Note it" fills the observation form with the subject, the headline and its link, as an opinion
     until you change the kind, and takes you there; nothing is kept until you press Keep it. */
  function noteFrom(x) {
    const f = $("#o-note"); if (!f || !x) return null;
    if ([...f.subject.options].some((o) => o.value === x.subject)) f.subject.value = x.subject;
    f.kind.value = "opinion"; f.text.value = String(x.title || "").slice(0, 240); f.url.value = /^https?:\/\//.test(x.url || "") ? x.url : "";
    const more = $("#o-note-more"); if (more && f.url.value) more.open = true;
    if (PK.reveal) PK.reveal(f); else f.scrollIntoView({ block: "center" });
    try { f.text.focus({ preventScroll: true }); } catch (_) {}
    return { subject: f.subject.value, text: f.text.value, url: f.url.value };
  }
  API_OBJ.noteFrom = noteFrom;
  $("#o-note").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target, r = S.add("notes", { subject: f.subject.value, kind: f.kind.value, text: f.text.value.trim(), url: f.url.value.trim() });
    const was = { text: f.text.value, url: f.url.value, kind: f.kind.value }; f.text.value = ""; f.url.value = ""; f.kind.value = "opinion"; paint();
    const said = $("#o-note-said"); said.hidden = false;
    said.replaceChildren(h("span", null, `Kept in your notes, as ${sayKind(r)}.`), h("button", { type: "button", onclick: () => { S.remove("notes", r.id); f.text.value = was.text; f.url.value = was.url; f.kind.value = was.kind; said.replaceChildren(h("span", null, "Taken back out; your words are in the box again.")); paint(); } }, "Undo"));
  });
  $("#export").onclick = () => download(`observatory_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };
  paint();

  /* Your forecasts (second room, 22 Dec 2026): what you expect and by when, the odds under More, Undo after every change. The key and the
     record shape are as they were (prometheus.observatory.predictionsV1: { claim, prob, due, outcome, at }); a forecast logged without
     odds has prob null and is left out of the score, since a score needs odds. Each forecast is written with text nodes, never as markup. */
  (function mountObservatoryBrier() {
    const host = $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#ob-brier-v2")) return;
    const KEY = "prometheus.observatory.predictionsV1";
    const rd = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (_) { return []; } };
    const wr = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} };
    const sec = h("section.glass.o-fore", { id: "ob-brier-v2" });
    host.appendChild(sec);
    let said = null;
    const longDay = (d) => { const t = new Date(d + "T12:00:00"); return Number.isFinite(t.getTime()) ? t.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : d; };
    function change(next, text) { const before = rd(); wr(next); said = { text, undo: () => { wr(before); said = { text: "Put back as it was." }; render(); } }; render(); }
    function render() {
      const list = rd(), res = list.filter((p) => (p.outcome === 0 || p.outcome === 1) && typeof p.prob === "number");
      let score = "No score yet: it comes once a forecast with odds is settled.";
      if (res.length) {
        const b = res.reduce((s, p) => s + Math.pow((p.prob / 100) - p.outcome, 2), 0) / res.length;
        score = `Your score ${b.toFixed(3)}: ${b <= 0.15 ? "well judged" : b <= 0.25 ? "better than a coin flip" : "too sure of yourself"}, from ${res.length} settled. Lower is better; 0.25 is a coin flip.`;
      }
      const claim = h("input", { name: "claim", required: true, maxlength: "140", placeholder: "What do you expect to happen?" });
      const due = h("input", { name: "due", type: "date" });
      const prob = h("input", { name: "prob", type: "number", min: "1", max: "99", inputmode: "numeric", placeholder: "How sure, 1 to 99" });
      const form = h("form.form.o-fore-form", { id: "ob-pred-form", onsubmit: (e) => {
        e.preventDefault(); const c = claim.value.trim(); if (!c) return;
        const pv = prob.value === "" ? null : Math.max(1, Math.min(99, Math.round(+prob.value) || 50));
        change([{ claim: c, prob: pv, due: due.value || "", outcome: null, at: day() }, ...rd()], `Logged: you expect "${c}"${due.value ? ` by ${longDay(due.value)}` : ""}.`);
      } },
        h("label.f.wide", null, "What you expect", claim),
        h("label.f", null, "By when", due),
        h("details.o-more", null, h("summary", null, "More: how sure you are"), h("div.o-more-in", null, h("label.f", null, "How sure, in percent", prob),
          h("p.stat-s", null, "With odds, a settled forecast counts toward your score."))),
        h("button.btn", { type: "submit" }, "Log it"));
      const rows = list.map((p, idx) => h("div.kv.o-fore-row", null,
        h("span", null, h("b", null, typeof p.prob === "number" ? `${p.prob}%` : "No odds"), " · ", p.claim, p.due ? h("span.stat-s", null, ` (by ${longDay(p.due)})`) : null),
        h("span.row-actions", null, p.outcome == null
          ? [h("button.btn.quiet.small", { type: "button", onclick: () => { const n = rd(); if (n[idx]) { n[idx] = { ...n[idx], outcome: 1 }; change(n, `Settled: "${p.claim}" happened.`); } } }, "Happened"),
             h("button.btn.quiet.small", { type: "button", onclick: () => { const n = rd(); if (n[idx]) { n[idx] = { ...n[idx], outcome: 0 }; change(n, `Settled: "${p.claim}" didn't happen.`); } } }, "Didn't")]
          : h("span.pill", null, p.outcome ? "Happened" : "Didn't happen"))));
      const SHOW = 12, more = rows.length > SHOW && !sec.dataset.all;
      sec.replaceChildren(
        h("h2", null, "Your forecasts"),
        h("p.stat-s.o-fore-score", null, score),
        form,
        said ? h("p.o-said", { role: "status" }, h("span", null, said.text), said.undo ? h("button", { type: "button", onclick: said.undo }, "Undo") : null) : null,
        h("div.o-fore-list", null, ...(more ? rows.slice(0, SHOW) : rows)),
        more ? h("button.btn.quiet", { type: "button", onclick: () => { sec.dataset.all = "1"; render(); } }, `Show ${rows.length - SHOW} more`) : null);
    }
    render();
  })();
})();
