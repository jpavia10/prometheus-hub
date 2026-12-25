/* Forge (Claude; rebuilt 2026-11-19 at the owner's word: "I checked the forge it seems dated. I feel like that whole page needs reengineered
   because its never accurate when I check"). The page no longer works anything out from thirty files: tools/forge/build.py reads every queue,
   Titan's research loop and projects, the Gemini agents' workboard, the completions ledger and every score sheet, puts each task in exactly one
   state, and writes docs/agents/forge.json (every 10 minutes with the ledger sync, and on every push). This page only draws that file, says
   how old it is, and lists anything the builder could not place.

   States: todo (late when its due date or lease has passed) · queued (handed out for later) · delivered (the AI says it is done; nobody has
   checked it yet) · done (checked, closed) · withdrawn (taken back; never counted). Your own hand-outs stay on this device and add to "to do".
   window.FORGE = { data, load, STATES } */
(function () {
  "use strict";
  const { $, h, day, toast, need, store, download, pickFile } = PK;
  const S = store("forge"), app = $("#app"), Q = new URLSearchParams(location.search);
  const AIS = ["Gemini", "Grok", "Muse", "ChatGPT", "Carbon", "Astra", "Gemini API", "Argon", "Hydrogen", "Claude"];
  const ROLE_TAG = { Carbon: "Gemini 4 Carbon in Antigravity · builds on branches", Astra: "Athenaeum's creative builder", Argon: "Gemini agent · orchestrator", Hydrogen: "Gemini agent · executor", "Gemini API": "the API, one sub-source per model" };
  const SRC = { hub: "Prometheus pillars", titan: "Titan · research loop", tproj: "Titan · projects", board: "Gemini agents' workboard", mine: "Your hand-outs" };
  const SRC_SHORT = { hub: "Pillars", titan: "Titan loop", tproj: "Titan projects", board: "Workboard", mine: "Yours" };
  const STATES = { todo: "To do", late: "Late", week: "Due this week", queued: "Later", delivered: "Delivered, not checked", done: "Done", withdrawn: "Withdrawn", suspended: "Suspended" };
  const SNAP = Q.get("forge") || "../../docs/agents/forge.json";
  const today = day();
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const ago = (iso) => { if (!iso) return "never"; const m = Math.round((Date.now() - Date.parse(iso)) / 6e4); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  const when = (iso) => (iso ? new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");

  let snap = null, snapState = "loading";
  const D = { tasks: [], scores: [], hubScores: [], scoreState: "loading", queueState: "loading", sources: {}, pillars: [], quality: null };

  async function load() {
    try {
      const r = await fetch(SNAP, { cache: "no-cache" }); if (!r.ok) throw new Error("HTTP " + r.status);
      snap = await r.json(); snapState = "ok";
    } catch (e) { snap = null; snapState = "unreachable: " + e.message; }
    const s = snap || {}, src = s.sources || {};
    D.tasks = (s.tasks || []).map((t) => ({ ...t, state: t.status }));
    D.scores = s.scores || [];
    D.hubScores = [...(s.hub_scores || []), ...(s.pending_scores || []).map((p) => ({ ...p, score: null, pending: true }))];
    D.quality = s.quality || (snap ? fallbackQuality(D.tasks, [...D.scores, ...D.hubScores.filter((x) => x.score != null)]) : null);
    D.queueState = snap ? "ok" : "unreachable"; D.scoreState = snap ? (D.scores.length ? "ok" : "empty") : "unreachable";
    D.sources = snap ? { hub: `${src.queues.read} of ${src.queues.of} queues read`, titan: `${src.titan_loop.read} of ${src.titan_loop.of} AI files read`, tproj: src.titan_projects ? "read" : "not reached",
      board: src.workboard ? "read" : "not reached", done: `${src.ledger.entries} entries` } : {};
    D.pillars = snap ? Object.keys(s.places || {}).filter((w) => w !== "Titan" && w !== "Workboard").map((w) => ({ name: w, ext: w === "Midas Ledger" })) : [];
    paintAll(); window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "forge", k: "remote" } }));
  }

  /* Fallback quality summary when reading an older forge.json snapshot built before tools/forge/build.py added `quality`. */
  function fallbackQuality(tasks, scores) {
    const byId = {}; for (const t of tasks) if (t.id) byId[t.id] = t;
    const iso = (v) => { const m = String(v || "").match(/\d{4}-\d{2}-\d{2}/); return m ? m[0] : ""; };
    const fdate = (w) => { const m = String(w || "").match(/(20\d{2})(\d{2})(\d{2})-\d{4}/); return m ? `${m[1]}-${m[2]}-${m[3]}` : ""; };
    const fileDates = {};
    const enriched = scores.map((s) => {
      const pl = s.pillar || (s.where === "Titan" || s.where === "Midas Ledger" ? s.where : (byId[s.task] ? byId[s.task].where : s.where || "Prometheus Hub"));
      const fd = fdate(s.what); if (s.task && fd && (!fileDates[s.task] || fd < fileDates[s.task])) fileDates[s.task] = fd;
      return { ...s, pillar: pl, sent_back: !!s.sent_back };
    });
    const otAI = {}, otPl = {}, otPair = {}; let totOt = 0, totOf = 0;
    const bump = (m, k, hit) => { if (!m[k]) m[k] = [0, 0]; m[k][0] += hit; m[k][1] += 1; };
    for (const t of tasks) {
      if (t.status !== "done" && t.status !== "delivered") continue;
      const due = iso(t.due); if (!due) continue;
      const deliv = iso(t.delivered && t.delivered.ts) || fileDates[t.id] || iso(t.closed);
      if (!deliv) continue;
      const hit = deliv <= due ? 1 : 0;
      totOt += hit; totOf += 1; bump(otAI, t.ai, hit); bump(otPl, t.where, hit); bump(otPair, t.ai + "\0" + t.where, hit);
    }
    const bucket = (rows, ot) => {
      const ord = rows.slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || (a.n || 0) - (b.n || 0));
      const n = ord.length, l10 = ord.slice(-10), sb = ord.filter((x) => x.sent_back).length;
      const [h0, t0] = ot || [0, 0];
      return {
        scores_n: n, avg: n ? +(ord.reduce((s, x) => s + x.score, 0) / n).toFixed(2) : null,
        last10: l10.map((x) => ({ date: x.date, score: x.score, pillar: x.pillar, sent_back: x.sent_back, task: x.task || "", what: String(x.what || "").slice(0, 80) })),
        last10_avg: l10.length ? +(l10.reduce((s, x) => s + x.score, 0) / l10.length).toFixed(2) : null,
        sent_back: sb, sent_back_rate: n ? +(sb / n).toFixed(4) : null,
        on_time: h0, on_time_of: t0, on_time_rate: t0 ? +(h0 / t0).toFixed(4) : null
      };
    };
    const scAI = {}, scPl = {}, scPair = {};
    for (const s of enriched) {
      (scAI[s.ai] = scAI[s.ai] || []).push(s); (scPl[s.pillar] = scPl[s.pillar] || []).push(s);
      const pk = s.ai + "\0" + s.pillar; (scPair[pk] = scPair[pk] || []).push(s);
    }
    const by_ai = {}, by_pillar = {}, by_ai_pillar = {};
    for (const a of AIS) if (scAI[a] || otAI[a]) by_ai[a] = bucket(scAI[a] || [], otAI[a]);
    for (const pl of [...new Set([...Object.keys(scPl), ...Object.keys(otPl)])].sort()) by_pillar[pl] = bucket(scPl[pl] || [], otPl[pl]);
    for (const a of AIS) {
      const pls = [...new Set([...Object.keys(scPair), ...Object.keys(otPair)].filter((k) => k.startsWith(a + "\0")).map((k) => k.split("\0")[1]))].sort();
      if (!pls.length) continue;
      by_ai_pillar[a] = {};
      for (const pl of pls) by_ai_pillar[a][pl] = bucket(scPair[a + "\0" + pl] || [], otPair[a + "\0" + pl]);
    }
    return { totals: bucket(enriched, [totOt, totOf]), by_ai, by_pillar, by_ai_pillar };
  }

  /* your own hand-outs (this device) join the list as to-do / delivered / done (2026-11-20, Gemini trial 4 #1: one marked
     "It's back" used to stay in "To do now") */
  const mineState = (a) => (a.state === "reviewed" ? "done" : a.state === "back" ? "delivered" : "todo");
  const mineAll = () => S.list("assignments").map((a) => ({ ai: a.ai, src: "mine", where: a.pillar || "Yours", id: a.id, title: a.title, status: mineState(a), state: mineState(a),
    due: a.due || "", items: 0, late: a.state === "out" && !!a.due && a.due < today, own: a, detail: { what: [a.deliverable, a.branch && "branch " + a.branch, a.commitSha && "commit " + a.commitSha].filter(Boolean).join(" · ") } }));
  const allTasks = () => [...D.tasks, ...mineAll()];
  const isTodo = (t) => t.status === "todo";
  const per = (who) => {
    const all = allTasks().filter((t) => t.ai === who), open = all.filter(isTodo), base = (snap && snap.per && snap.per[who]) || {};
    const mineSc = S.list("assignments").filter((a) => a.ai === who && a.state === "reviewed" && a.score != null).map((a) => ({ ai: a.ai, date: a.reviewed || a.given || today, what: a.title, task: a.id, where: a.pillar || "Yours", score: a.score }));   // trial 4 #2
    const sc = [...D.scores, ...D.hubScores.filter((x) => x.score != null), ...mineSc].filter((x) => x.ai === who).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const by = {}; for (const t of open) by[t.src] = (by[t.src] || 0) + 1;
    const r10 = sc.slice(-10);
    return { ai: who, open, mine: open.filter((t) => t.src === "mine"), by, floor: base.floor || 0, probation: !!base.probation, late: open.filter((t) => t.late).length, soon: open.filter((t) => t.due && t.due >= today && days(today, t.due) <= 7).length,
      delivered: all.filter((t) => t.status === "delivered").length, items: open.reduce((s, t) => s + (t.items || 0), 0), done: all.filter((t) => t.status === "done").length,
      done7: base.done7 || 0, sc, n: sc.length, avg: sc.length ? sc.reduce((s, x) => s + x.score, 0) / sc.length : null, recent: r10.length ? r10.reduce((s, x) => s + x.score, 0) / r10.length : null, last: sc[sc.length - 1] };
  };
  /* 23 Dec 2026 (speed): the painting asks for this every frame; it used to sift all 1,400 tasks and every score ten times a frame.
     Now it is worked out once and kept until something changes (a save on this device, or the board read again). */
  let memo = null;
  const forget = () => { memo = null; };
  addEventListener("pk:store", forget);
  window.FORGE = { load, STATES, AIS, ago, data: () => memo || (memo = { ...D, snapshot: snap, snapState, per: AIS.map(per), assignments: S.list("assignments"), tasks: allTasks(), looked: lookedAt() }) };

  /* The hand-out in the room (22 Dec 2026, second room). A task from the board can't be changed from here (the board is built from the
     AIs' own lists), so the one thing you do with it is your own mark, "I've looked at it", kept on this device in `prometheus.forge.looked` (a map of task to the day you looked): it moves the
     gold card on to the next one and dims its light, and the board keeps it as delivered (or to do) until it is scored. Your own
     hand-outs step on as before (back, scored, off your list). Every step hands back an Undo that restores exactly what was there. */
  const keyOf = (t) => `${t.src}:${t.id}`;
  const lookedAt = () => { const m = S.get("looked", {}); return m && typeof m === "object" && !Array.isArray(m) ? m : {}; };
  const putLooked = (k, v) => { const m = { ...lookedAt() }; if (v) m[k] = v; else delete m[k]; S.set("looked", m); paintAll(); };
  function markLooked(t) { const k = keyOf(t), was = lookedAt()[k] || null; putLooked(k, { on: day(), ai: t.ai }); return () => putLooked(k, was); }
  function unmarkLooked(t) { const k = keyOf(t), was = lookedAt()[k] || null; if (!was) return () => {}; putLooked(k, null); return () => putLooked(k, was); }
  function stepOwn(a, score) {
    const was = { state: a.state, score: a.score, reviewed: a.reviewed, cleared: a.cleared };
    if (a.state === "reviewed") { S.update("assignments", a.id, { cleared: day() }); if (window.PB) PB.deadlines.unpublish("forge", a.id); }
    else {
      const next = STEP[a.state], patch = { state: next };
      if (next === "reviewed") { patch.score = Math.max(0, Math.min(10, Math.round(score))); patch.reviewed = day(); if (window.PB) PB.deadlines.unpublish("forge", a.id); }
      S.update("assignments", a.id, patch); if (window.PB && PB.events) PB.events.publish({ type: next === "reviewed" ? "forge.reviewed" : "forge.back", pillar: "forge", ref: a.id, title: a.title });
    }
    paintAll();
    return () => { S.update("assignments", a.id, was); if (window.PB && a.due && was.state !== "reviewed") PB.deadlines.publish({ title: `Back from ${a.ai}: ${a.title}`, date: a.due, source: "forge", kind: "homework", ref: a.id }); paintAll(); };
  }
  function unHand(a) {
    S.remove("assignments", a.id); if (window.PB) PB.deadlines.unpublish("forge", a.id); paintAll();
  }
  /* the list, opened on one AI and one state (from the hand-out in the room) */
  function showIn(state, ai) { F.state = state || "todo"; F.ai = ai || "all"; F.src = "all"; F.where = "all"; F.q = ""; paintFilters(); paintTasks(); toTasks(); }
  Object.assign(window.FORGE, { keyOf, markLooked, unmarkLooked, stepOwn, unHand, showIn, rel: (d) => rel(d), task: (k) => allTasks().find((t) => keyOf(t) === k) || null });

  const F = { ai: Q.get("ai") || "all", src: "all", where: "all", state: "todo", q: "" };
  const QF = { view: "ai", ai: "all", pillar: "all" };
  app.innerHTML = `
    <section class="grid">
      <div class="glass span-12"><h2>Workload</h2><p class="sub f-fresh" id="f-src"></p><div id="f-warn"></div><div id="f-load"></div></div>
      <div class="glass span-12"><h2>Tasks</h2><div id="f-filters"></div><div id="f-tasks"></div></div>
      <div class="glass span-12"><h2>Pillars</h2><p class="sub">What's to do in each place and who has it, and what has come back but isn't checked yet. Tap a place for its tasks.</p><div id="f-matrix"></div></div>
      <div class="glass span-12"><h2>Scores</h2><p class="sub" id="f-sstate"></p><div id="f-scores"></div></div>
      <div class="glass span-12"><h2>Quality</h2><p class="sub" id="f-qstate"></p><div id="f-qfilters"></div><div id="f-quality"></div></div>
      <div class="glass span-12"><h2>Hand out work</h2>
        <form class="form" id="f-form"><label class="f">To<select name="ai">${AIS.filter((a) => a !== "Gemini API").map((a) => `<option value="${a}">${a}${ROLE_TAG[a] ? " (" + ROLE_TAG[a] + ")" : ""}</option>`).join("")}</select></label>
          <label class="f wide">The task<input name="title" required maxlength="160" placeholder="What exactly, what file back, how you will check it"></label>
          <label class="f">Due back<input name="due" type="date"></label>
          <details class="f-more wide"><summary>More: the place, a branch, what comes back</summary>
            <label class="f">Place<input name="pillar" maxlength="40" placeholder="Titan, Kairos…"></label>
            <label class="f">Branch<input name="branch" maxlength="60" placeholder="the branch it builds on"></label>
            <label class="f">Commit<input name="commitSha" maxlength="40" placeholder="short code, or pending"></label>
            <label class="f wide">What comes back<input name="deliverable" maxlength="160" placeholder="tests, pictures, a review"></label></details>
          <button class="btn" type="submit">Hand it out</button></form>
        <p class="note">Your hand-outs stay on this phone and count on the anvils above. Forge never sends anything to an AI: you give it to them yourself.</p>
        <div id="f-mine"></div></div>
    </section>`;

  const rel = (d) => { if (!d) return ""; const n = days(today, d); return n === -1 ? "1 day late" : n < 0 ? `${-n} days late` : n === 0 ? "due today" : n === 1 ? "due tomorrow" : `due in ${n} days`; };
  const chip = (txt, cls = "") => h("span.pill" + (cls ? "." + cls : ""), null, txt);
  function seg(label, opts, cur, set, onChange) { return h("div.seg", { role: "group", "aria-label": label }, ...opts.map(([v, t]) => h("button.segb" + (v === cur ? ".on" : ""), { type: "button", "aria-pressed": String(v === cur), onclick: () => { set(v); if (onChange) onChange(); else { paintTasks(); paintFilters(); } } }, t))); }

  function paintFresh() {
    const el = $("#f-src"), warn = $("#f-warn");
    if (!snap) { el.textContent = snapState === "loading" ? "Reading the Forge's data…" : `The Forge's data file did not load (${snapState}). Nothing below is current.`; el.dataset.state = snapState === "loading" ? "loading" : "bad"; warn.replaceChildren(); return; }
    const checkedH = (Date.now() - Date.parse(snap.checked)) / 36e5, st = snap.sources;
    el.dataset.state = checkedH > 4 ? "stale" : "ok";
    const missed = [st.queues.of - st.queues.read ? `${st.queues.of - st.queues.read} of ${st.queues.of} lists` : "", st.titan_loop.of - st.titan_loop.read ? `${st.titan_loop.of - st.titan_loop.read} of Titan's ${st.titan_loop.of}` : "", st.titan_projects ? "" : "Titan's projects", st.workboard ? "" : "the workboard"].filter(Boolean);
    el.textContent = `As of ${when(snap.built)} (${ago(snap.built)})` + (missed.length ? ` · not read: ${missed.join(", ")}` : " · every list read")
      + (checkedH > 4 ? `. Not refreshed for ${Math.round(checkedH)} h: these numbers may be old.` : "");
    const w = snap.warnings || [];
    warn.replaceChildren(...(w.length ? [h("details.f-warnings", null, h("summary", null, `${w.length} thing${w.length === 1 ? "" : "s"} that couldn't be placed`), h("ul", null, ...w.map((x) => h("li", null, x))))] : []));
  }
  function paintLoad() {
    const P = AIS.map(per).filter((p) => p.open.length || p.floor || p.delivered);
    const open = allTasks().filter(isTodo), late = open.filter((t) => t.late).length, dlv = allTasks().filter((t) => t.status === "delivered").length;
    const g = P.find((p) => p.ai === "Gemini"), share = open.length && g ? Math.round((100 * g.open.length) / open.length) : 0;
    const plate = h("div.wall-plate.five", null,
      h("div.wp-cell", null, h("span.wp-v", null, String(open.length)), h("span.wp-k", null, "To do now")),
      h("div.wp-cell" + (dlv ? ".warn" : ""), null, h("span.wp-v", null, String(dlv)), h("span.wp-k", null, "Delivered, not checked")),
      h("div.wp-cell" + (late ? ".bad" : ""), null, h("span.wp-v", null, String(late)), h("span.wp-k", null, "Late")),
      h("div.wp-cell", null, h("span.wp-v", null, String(open.filter((t) => t.due && t.due >= today && days(today, t.due) <= 7).length)), h("span.wp-k", null, "Due in 7 days")),
      h("div.wp-cell", null, h("span.wp-v", null, share + "%"), h("span.wp-k", null, "Gemini's share")));
    const max = Math.max(1, ...P.map((p) => Math.max(p.open.length + p.delivered, p.floor)));
    const rows = P.sort((a, b) => b.open.length - a.open.length).map((p) => {
      const low = p.open.length < p.floor;
      const segs = [...Object.keys(SRC).filter((k) => p.by[k]).map((k) => h("i.src-" + k, { style: `width:${(100 * p.by[k]) / max}%`, title: `${SRC[k]}: ${p.by[k]}` })),
        p.delivered ? h("i.src-delivered", { style: `width:${(100 * p.delivered) / max}%`, title: `delivered, not checked: ${p.delivered}` }) : null];
      const note = [p.probation ? "probation" : "", p.late ? `${p.late} late` : "", p.soon ? `${p.soon} due this week` : "", p.delivered ? `${p.delivered} delivered` : "", p.done7 ? `${p.done7} done in 7 days` : "", low ? `below ${p.floor}` : ""].filter(Boolean).join(" · ") || "to do";
      return h("button.lrow" + (F.ai === p.ai ? ".on" : "") + (low ? ".low" : ""), { type: "button", onclick: () => { F.ai = F.ai === p.ai ? "all" : p.ai; paintAll(); toTasks(); } },
        h("span.lname", null, h("b", null, p.ai), ROLE_TAG[p.ai] ? h("small", null, ROLE_TAG[p.ai]) : null),
        h("span.lbar", null, ...segs, p.floor ? h("span.lfloor", { style: `left:${(100 * p.floor) / max}%`, title: `floor ${p.floor}` }) : null),
        h("span.lnum", null, h("b", null, String(p.open.length)), h("small", null, note)));
    });
    const legend = h("div.legend", null, ...Object.keys(SRC).map((k) => h("span", null, h("i.src-" + k), SRC_SHORT[k])), h("span", null, h("i.src-delivered"), "Delivered"), h("span", null, h("i.floor-k"), "floor"));
    $("#f-load").replaceChildren(plate, legend, ...rows);
  }
  /* A row on Workload or Pillars filters the task list and opens it: the list sits in the Tasks tab, which is hidden while another tab
     is open, so scrolling to it alone did nothing (trial 4 #11). */
  function toTasks() {
    const tab = [...document.querySelectorAll("main > .pk-tabs .tab, .pk-tabs [role=tab]")].find((t) => /^Tasks\b/.test(t.textContent.trim()));
    if (tab && tab.getAttribute("aria-selected") !== "true") tab.click();
    requestAnimationFrame(() => { const f = document.getElementById("f-filters"); if (f && f.offsetParent) f.scrollIntoView({ behavior: "smooth", block: "start" }); });
  }
  const inState = (t, s) => s === "todo" ? isTodo(t) : s === "late" ? isTodo(t) && t.late : s === "week" ? isTodo(t) && t.due && t.due >= today && days(today, t.due) <= 7 : t.status === s;
  /* The list (22 Dec 2026, second room): grouped by who has it, the most pressing three of each AI shown and the rest one tap away, so a
     phone reads it in a few screens instead of a wall of 41. What to show and a search sit on top; AI, source and place are under "Narrow
     it". A row says what it is, where and when in plain words; open it for the brief, the links and "Open it in the room". */
  const OPEN = new Set();          /* the AIs whose whole list you asked to see */
  let narrowOpen = false;
  function paintFilters() {
    const ais = ["all", ...AIS.filter((a) => allTasks().some((t) => t.ai === a && t.status !== "withdrawn" && t.status !== "suspended"))];
    const wh = ["all", ...new Set([...Object.keys((snap && snap.places) || {}), ...allTasks().map((t) => t.where), ...(F.where !== "all" ? [F.where] : [])])].sort((a, b) => (a === "all" ? -1 : b === "all" ? 1 : a.localeCompare(b)));   // trial 4 #12
    const sel = h("select.fsel", { "aria-label": "Place", onchange: (e) => { F.where = e.target.value; paintTasks(); paintFilters(); } }, ...wh.map((w) => h("option", { value: w, selected: w === F.where }, w === "all" ? "Every place" : w)));
    const st = h("select.fsel.fstate", { "aria-label": "Show", onchange: (e) => { F.state = e.target.value; paintTasks(); } },
      ...[["todo", "To do"], ["late", "Late"], ["week", "Due this week"], ["delivered", "Back, not checked yet"], ["queued", "Later"], ["done", "Done"], ["withdrawn", "Withdrawn"], ["suspended", "Set aside"]].map(([v, t]) => h("option", { value: v, selected: v === F.state }, t)));
    const q = h("input.fq", { type: "search", placeholder: "Search tasks", "aria-label": "Search tasks", value: F.q, oninput: (e) => { F.q = e.target.value; paintTasks(); } });
    const narrowed = F.ai !== "all" || F.src !== "all" || F.where !== "all";
    const more = h("details.f-narrow", { open: narrowOpen || narrowed }, h("summary", null, narrowed ? `Narrowed to ${[F.ai !== "all" ? F.ai : "", F.src !== "all" ? SRC_SHORT[F.src] : "", F.where !== "all" ? F.where : ""].filter(Boolean).join(" · ")}` : "Narrow it: one AI, a source or a place"),
      seg("AI", ais.map((a) => [a, a === "all" ? "Every AI" : a]), F.ai, (v) => (F.ai = v)),
      seg("Source", [["all", "Every source"], ...Object.keys(SRC).map((k) => [k, SRC_SHORT[k]])], F.src, (v) => (F.src = v)),
      sel, narrowed ? h("button.btn.quiet.small", { type: "button", onclick: () => { F.ai = "all"; F.src = "all"; F.where = "all"; paintFilters(); paintTasks(); } }, "Show everyone again") : null);
    more.addEventListener("toggle", () => { narrowOpen = more.open; });
    $("#f-filters").replaceChildren(h("div.frow2", null, st, q), more);
  }
  const urg = (t) => (t.status === "delivered" ? 0 : t.late ? 1 : !t.due ? 4 : days(today, t.due) <= 7 ? 2 : 3);
  function paintTasks() {
    const qq = F.q.trim().toLowerCase();
    const L = allTasks().filter((t) => (F.ai === "all" || t.ai === F.ai) && (F.src === "all" || t.src === F.src) && (F.where === "all" || t.where === F.where) && inState(t, F.state)
      && (!qq || (t.title + " " + t.id + " " + t.where + " " + t.ai).toLowerCase().includes(qq)));
    const closed = !(F.state === "todo" || F.state === "late" || F.state === "week" || F.state === "delivered");
    L.sort((a, b) => (closed ? String(b.closed || b.due || "").localeCompare(String(a.closed || a.due || "")) : urg(a) - urg(b) || (a.due ? 0 : 1) - (b.due ? 0 : 1) || String(a.due).localeCompare(String(b.due))) || a.title.localeCompare(b.title));
    const head = h("p.sub", null, `${L.length} ${L.length === 1 ? "task" : "tasks"} · ${STATES[F.state].toLowerCase()}${F.ai !== "all" ? " · " + F.ai : ""}${F.where !== "all" ? " · " + F.where : ""}`);
    const by = new Map(); for (const t of L) { if (!by.has(t.ai)) by.set(t.ai, []); by.get(t.ai).push(t); }
    const groups = [...by.entries()].sort((a, b) => b[1].filter((t) => t.late).length - a[1].filter((t) => t.late).length || b[1].length - a[1].length || a[0].localeCompare(b[0]));
    const single = groups.length === 1, per0 = single ? 20 : qq ? 6 : 3;
    const out = [];
    for (const [ai, ts] of groups) {
      const late = ts.filter((t) => t.late).length, lim = OPEN.has(ai) ? ts.length : per0;
      out.push(h("h3.tgroup" + (late ? ".bad" : ""), null, h("b", null, ai), h("span", null, `${ts.length}${late ? ` · ${late} late` : ""}`)));
      for (const t of ts.slice(0, lim)) out.push(taskRow(t));
      if (ts.length > lim) out.push(h("button.btn.quiet.small.f-showmore", { type: "button", onclick: () => { OPEN.add(ai); paintTasks(); } }, `Show more: ${ts.length - lim} more of ${ai}'s`));
      else if (OPEN.has(ai) && ts.length > per0) out.push(h("button.btn.quiet.small.f-showmore", { type: "button", onclick: () => { OPEN.delete(ai); paintTasks(); } }, `Show fewer of ${ai}'s`));
    }
    $("#f-tasks").replaceChildren(head, ...out, ...(L.length ? [] : [h("p.sub.f-none", null, F.q ? "Nothing matches that search." : "Nothing here.")]));
  }
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const short = (iso) => { const m = String(iso || "").match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[3]} ${MON[+m[2] - 1]}` : ""; };
  const stateWords = (t) => t.status === "todo" ? (t.due ? rel(t.due) : "to do, no date") : t.status === "delivered" ? `back${t.delivered && t.delivered.ts ? " " + short(t.delivered.ts) : ""}, not checked yet` : t.status === "queued" ? "for later" : t.status === "done" ? `done${t.closed ? " " + short(t.closed) : ""}` : t.status === "suspended" ? "set aside" : t.status;
  function taskRow(t) {
      const d = t.detail || {}, dv = t.delivered, seen = lookedAt()[keyOf(t)];
      /* 2026-11-20: a row's details are built the first time it is opened. 160 closed rows each carried their whole body
         (steps, links, review), ~3,000 elements laid out on every tab switch for text nobody had opened. */
      const body = () => h("div.tbody", null,
        d.why ? h("p", null, d.why) : null, d.what ? h("p", null, d.what) : null,
        d.steps && d.steps.length ? h("ol", null, ...d.steps.map((s) => h("li", null, s))) : null,
        d.make ? h("p", null, h("b", null, "Make: "), d.make) : null, d.folder ? h("p", null, h("b", null, "Save in: "), d.folder) : null, d.shape ? h("p.mono", null, d.shape) : null,
        d.done ? h("p", null, h("b", null, "Done when: "), d.done) : null,
        dv ? h("p", null, h("b", null, "Came back: "), `${dv.what || "the file"} · ${short(dv.ts)} · not checked yet`) : null, t.review ? h("p.review", null, t.review) : null,
        h("p.f-tid", null, h("b", null, "Its name on the list: "), t.id),
        h("p.links", null, window.FORGE.open ? h("button.btn.small", { type: "button", onclick: () => window.FORGE.open(keyOf(t)) }, "Open it in the room") : null,
          d.link ? h("a", { href: d.link, target: "_blank", rel: "noopener" }, `${t.ai}'s list ↗`) : null, d.sheet ? h("a", { href: d.sheet, target: "_blank", rel: "noopener" }, "Answer sheet ↗") : null,
          t.own ? h("button.btn.quiet.small", { type: "button", onclick: () => advance(t.own) }, t.own.state === "out" ? "It's back" : t.own.state === "back" ? "Score it" : "Clear") : null));
      const row = h("details.trow.s-" + t.src + (t.late ? ".late" : "") + (t.status === "todo" || t.status === "delivered" ? "" : ".closed") + (seen ? ".seen" : ""), { "data-task": keyOf(t) },
        h("summary", null, h("span.tmain", null, h("b", null, t.title), h("span.stat-s", null, `${t.ai} · ${t.where}`),
          h("span.tstate" + (t.late ? ".bad" : t.status === "delivered" ? ".warn" : ""), null, stateWords(t), t.reopened ? " · sent back once" : "", seen ? ` · you looked ${short(seen.on)}` : ""))));
      row.addEventListener("toggle", () => { if (row.open && !row.__built) { row.__built = true; row.appendChild(body()); } });
      return row;
  }
  function paintMatrix() {
    const cols = AIS.filter((a) => allTasks().some((t) => t.ai === a && isTodo(t)));
    const cell = (w, a) => allTasks().filter((t) => isTodo(t) && t.where === w && (!a || t.ai === a)).length;
    const dl = (w) => allTasks().filter((t) => t.status === "delivered" && t.where === w).length;
    const mins = (snap && snap.minimum) || {}, hw = new Set((snap && snap.homework_places) || []);
    for (const a of Object.keys(mins)) if (!cols.includes(a)) cols.push(a);
    const low = (w, a) => hw.has(w) && mins[a] && cell(w, a) < mins[a];   /* Joseph, 7 Dec 2026: every active AI has homework in every pillar */
    const places = snap ? [...new Set([...Object.keys(snap.places), ...hw])].sort((a, b) => cols.filter((c) => low(b, c)).length - cols.filter((c) => low(a, c)).length || cell(b) - cell(a) || a.localeCompare(b)) : [];
    /* The totals come right after the place, so a phone shows them without scrolling the table (Muse's phone walk, 12 Dec 2026:
       on 390 px they were the last two of 12 columns, off-screen) */
    const head = h("tr", null, h("th", null, "Place"), h("th", null, "To do"), h("th", null, "Delivered"), ...cols.map((c) => h("th", null, c)));
    const body = places.map((w) => { const tot = cell(w), d = dl(w); const pick = () => { F.where = w; F.ai = "all"; F.state = "todo"; paintAll(); toTasks(); };
      return h("tr" + (tot ? "" : ".zero"), { tabindex: "0", role: "button", "aria-label": "Show the tasks for " + w, onclick: pick, onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } } },
      h("td", null, w), h("td", null, h("b", null, String(tot))), h("td" + (d ? ".dl" : ".nil"), null, d ? String(d) : "·"), ...cols.map((c) => { const n = cell(w, c), lo = low(w, c); return h("td" + (lo ? ".low" : n ? "" : ".nil"), { style: n ? `--k:${Math.min(1, n / 12)}` : "", title: lo ? `below the minimum of ${mins[c]}` : null }, n ? String(n) : lo ? "0" : "·"); })); });
    $("#f-matrix").replaceChildren(h("div.mwrap", null, h("table.matrix", null, h("thead", null, head), h("tbody", null, ...body))));
  }
  function paintScores() {
    const pend = D.hubScores.filter((s) => s.pending);
    $("#f-sstate").textContent = snap ? `${D.scores.length} scored in Titan · ${D.hubScores.length - pend.length} in the Prometheus pillars · ${pend.length} waiting on a score` : "";
    const rows = AIS.map(per).filter((p) => p.n).map((p) => h("div.srow", { style: "margin:10px 0" },
      h("div.kv", null, h("span", null, h("b", null, p.ai), ` · ${p.n} scored${p.probation ? " · on probation" : ""}`), h("b", null, `${p.avg.toFixed(1)} · ${p.recent.toFixed(1)}`)),
      h("div.bar-mini", null, h("i", { style: `width:${p.avg * 10}%` }), h("span.tick", { style: `left:${p.recent * 10}%` })),
      p.n >= 4 ? h("canvas.f-trend", { "data-ai": p.ai, height: "44", "aria-label": `${p.ai}'s scores over time, a rolling average of five` }) : null,
      h("span.stat-s", null, `Last: ${p.last.score}/10 · ${p.last.date} · ${p.last.where} · ${String(p.last.what).slice(0, 90)}`)));
    $("#f-scores").replaceChildren(...(rows.length ? [h("div.board-head", null, h("span", null, "AI · submissions"), h("span", null, "All-time · last 10"))] : [h("p.sub", null, "No scores read yet.")]), ...rows,
      ...(pend.length ? [h("div.board-head", { style: "margin-top:14px" }, h("span", null, "Waiting on a score"), h("span", null, String(pend.length))), ...pend.map((s) => h("div.kv", null, h("span", null, h("b", null, s.ai), ` · ${s.where} · ${s.task}`), h("span.stat-s", null, s.note || "")))] : []));
    requestAnimationFrame(() => { for (const cv of document.querySelectorAll("#f-scores canvas.f-trend")) trend(cv, per(cv.dataset.ai)); });
  }
  /* an AI's scores over time: each point the average of its last five, so one bad file does not read as a collapse */
  function trend(cv, p) { if (!cv.clientWidth) { const ro = new ResizeObserver(() => { if (cv.clientWidth) { ro.disconnect(); trend(cv, p); } }); ro.observe(cv); return; } /* a hidden tab has no width yet: draw when it shows */ const roll = p.sc.map((x, i) => { const w = p.sc.slice(Math.max(0, i - 4), i + 1); return { x: i, y: w.reduce((s, q) => s + q.score, 0) / w.length }; }); PK.spark(cv, roll, { min: 0, max: 10, zero: 8 }); }

  /* Quality section: per AI, per pillar, and AI x pillar — last 10 score trend, sent-back share, on-time delivery share. */
  const pct = (r) => (r == null ? "—" : `${(r * 100).toFixed(r > 0 && r < 0.01 ? 1 : 0)}%`);
  const pct1 = (r) => (r == null ? "—" : `${(r * 100).toFixed(1)}%`);
  const sbTone = (r) => (r == null ? "" : r === 0 ? "ok" : r >= 0.2 ? "bad" : "warn");
  const otTone = (r) => (r == null ? "" : r >= 0.95 ? "ok" : r >= 0.85 ? "warn" : "bad");
  function drawQTrend(cv, last10) {
    if (!last10 || !last10.length) return;
    if (!cv.clientWidth) {
      const ro = new ResizeObserver(() => { if (cv.clientWidth) { ro.disconnect(); drawQTrend(cv, last10); } });
      ro.observe(cv);
      return;
    }
    const pts = last10.map((x, i) => ({ x: i, y: x.score }));
    const marks = last10.reduce((acc, x, i) => (x.sent_back ? [...acc, i] : acc), []);
    PK.spark(cv, pts, { min: 0, max: 10, zero: 8, marks, markColor: "#ff6b6b" });
  }
  function qualityCard(title, sub, b, breakdownRows, breakdownLabel, draws) {
    const l10 = b.last10 || [];
    const delta = b.avg != null && b.last10_avg != null ? b.last10_avg - b.avg : null;
    const dEl = delta != null && Math.abs(delta) >= 0.05
      ? h("span.fdelta" + (delta > 0 ? ".up" : ".down"), { title: `Last 10 vs all-time (${b.avg.toFixed(2)})` }, (delta > 0 ? "▲ " : "▼ ") + Math.abs(delta).toFixed(1))
      : null;
    const cv = l10.length ? h("canvas.f-qtrend", { height: "46", "aria-label": `${title}: last ${l10.length} scores trend` }) : null;
    if (cv) draws.push([cv, l10]);
    const strip = l10.length ? h("div.q-scores-strip", { "aria-label": `Last ${l10.length} scores` },
      ...l10.map((x) => h("span.q-sc-chip" + (x.sent_back ? ".sb" : x.score >= 9 ? ".hi" : x.score < 7 ? ".lo" : ""),
        { title: `${x.date} · ${x.pillar}${x.task ? " · " + x.task : ""} · ${x.score}/10${x.sent_back ? " (sent back)" : ""}` },
        Number.isInteger(x.score) ? String(x.score) : x.score.toFixed(1)))) : h("p.stat-s", null, "No scored submissions yet.");
    const metrics = h("div.q-metrics", null,
      h("div.q-metric", null, h("span.q-mk", null, `Last ${l10.length || 10} avg`), h("b.q-mv", null, b.last10_avg != null ? b.last10_avg.toFixed(1) : "—"),
        h("small", null, b.avg != null ? `all-time ${b.avg.toFixed(1)} · ${b.scores_n} scored` : "no scores")),
      h("div.q-metric." + (sbTone(b.sent_back_rate) || "nil"), null, h("span.q-mk", null, "Sent back"), h("b.q-mv", null, pct1(b.sent_back_rate)),
        h("small", null, b.scores_n ? `${b.sent_back} of ${b.scores_n} scored` : "no scores")),
      h("div.q-metric." + (otTone(b.on_time_rate) || "nil"), null, h("span.q-mk", null, "On time"), h("b.q-mv", null, pct1(b.on_time_rate)),
        h("small", null, b.on_time_of ? `${b.on_time} of ${b.on_time_of} due` : "no dated tasks")));
    const bd = breakdownRows && breakdownRows.length
      ? h("details.q-breakdown", null,
          h("summary", null, `${breakdownLabel} (${breakdownRows.length})`),
          h("div.mwrap", null, h("table.matrix.q-mini-table", null,
            h("thead", null, h("tr", null, h("th", null, breakdownLabel.startsWith("By pillar") ? "Pillar" : "AI"), h("th", null, "Last 10"), h("th", null, "Sent back"), h("th", null, "On time"))),
            h("tbody", null, ...breakdownRows.map(([lbl, r]) => h("tr", null,
              h("td", null, lbl),
              h("td" + (r.last10_avg == null ? ".nil" : ""), null, r.last10_avg != null ? `${r.last10_avg.toFixed(1)} (${r.scores_n})` : "·"),
              h("td." + (sbTone(r.sent_back_rate) || "nil"), null, r.scores_n ? `${pct(r.sent_back_rate)} (${r.sent_back}/${r.scores_n})` : "·"),
              h("td." + (otTone(r.on_time_rate) || "nil"), null, r.on_time_of ? `${pct(r.on_time_rate)} (${r.on_time}/${r.on_time_of})` : "·")))))))
      : null;
    return h("article.q-card", null,
      h("div.q-head", null, h("div", null, h("b", null, title), sub ? h("small", null, sub) : null), h("div.q-head-r", null, dEl, b.last10_avg != null ? h("span.q-big", null, b.last10_avg.toFixed(1)) : null)),
      metrics, cv, strip, bd);
  }
  function paintQuality() {
    const q = D.quality, stateEl = $("#f-qstate"), filEl = $("#f-qfilters"), host = $("#f-quality");
    if (!q) { stateEl.textContent = snapState === "loading" ? "Loading quality metrics…" : "No quality snapshot available."; filEl.replaceChildren(); host.replaceChildren(); return; }
    const ais = ["all", ...AIS.filter((a) => q.by_ai && q.by_ai[a])];
    const pls = ["all", ...Object.keys(q.by_pillar || {}).sort()];
    if (QF.ai !== "all" && !ais.includes(QF.ai)) QF.ai = "all";
    if (QF.pillar !== "all" && !pls.includes(QF.pillar)) QF.pillar = "all";
    stateEl.textContent = `Last 10 score trend, sent-back share (Accepted = 0 on the score sheets), and on-time delivery share across ${q.totals.scores_n} scored submissions and ${q.totals.on_time_of} due-dated deliveries. Red dots mark sent-back scores.`;
    const psel = h("select.fsel", { "aria-label": "Filter quality by pillar", onchange: (e) => { QF.pillar = e.target.value; paintQuality(); } },
      ...pls.map((p) => h("option", { value: p, selected: p === QF.pillar }, p === "all" ? "Every pillar" : p)));
    filEl.replaceChildren(
      seg("Quality view", [["ai", "By AI"], ["pillar", "By pillar"], ["pair", "AI × pillar"]], QF.view, (v) => (QF.view = v), paintQuality),
      seg("Quality AI", ais.map((a) => [a, a === "all" ? "All AIs" : a]), QF.ai, (v) => (QF.ai = v), paintQuality),
      h("div.q-frow", null, psel));

    const scope = QF.ai !== "all" && QF.pillar !== "all"
      ? ((q.by_ai_pillar[QF.ai] && q.by_ai_pillar[QF.ai][QF.pillar]) || { scores_n: 0, avg: null, last10: [], last10_avg: null, sent_back: 0, sent_back_rate: null, on_time: 0, on_time_of: 0, on_time_rate: null })
      : QF.ai !== "all" ? (q.by_ai[QF.ai] || q.totals)
      : QF.pillar !== "all" ? (q.by_pillar[QF.pillar] || q.totals)
      : q.totals;
    const plate = h("div.wall-plate", null,
      h("div.wp-cell", null, h("span.wp-v", null, String(scope.scores_n)), h("span.wp-k", null, "Scored submissions")),
      h("div.wp-cell", null, h("span.wp-v", null, scope.last10_avg != null ? scope.last10_avg.toFixed(1) : "—"), h("span.wp-k", null, scope.avg != null ? `Last 10 · all ${scope.avg.toFixed(1)}` : "Last 10 avg")),
      h("div.wp-cell" + (sbTone(scope.sent_back_rate) === "bad" ? ".bad" : sbTone(scope.sent_back_rate) === "warn" ? ".warn" : ""), null,
        h("span.wp-v", null, pct1(scope.sent_back_rate)), h("span.wp-k", null, scope.scores_n ? `Sent back (${scope.sent_back}/${scope.scores_n})` : "Sent back")),
      h("div.wp-cell" + (otTone(scope.on_time_rate) === "bad" ? ".bad" : otTone(scope.on_time_rate) === "warn" ? ".warn" : ""), null,
        h("span.wp-v", null, pct1(scope.on_time_rate)), h("span.wp-k", null, scope.on_time_of ? `On time (${scope.on_time}/${scope.on_time_of})` : "On time")));

    const draws = [];
    let bodyNode = null;
    if (QF.view === "ai") {
      const list = AIS.filter((a) => q.by_ai[a] && (QF.ai === "all" || QF.ai === a))
        .map((a) => {
          const b = QF.pillar === "all" ? q.by_ai[a] : (q.by_ai_pillar[a] && q.by_ai_pillar[a][QF.pillar]);
          if (!b) return null;
          const pRows = Object.entries((q.by_ai_pillar[a] || {})).filter(([pl]) => QF.pillar === "all" || pl === QF.pillar).sort((x, y) => y[1].scores_n - x[1].scores_n || x[0].localeCompare(y[0]));
          const pInfo = per(a);
          const sub = [QF.pillar !== "all" ? QF.pillar : `${pRows.length} ${pRows.length === 1 ? "pillar" : "pillars"}`, pInfo && pInfo.probation ? "on probation" : ""].filter(Boolean).join(" · ");
          return qualityCard(a, sub, b, QF.pillar === "all" ? pRows : [], "By pillar", draws);
        }).filter(Boolean);
      bodyNode = list.length ? h("div.q-cards", null, ...list) : h("p.sub", null, "No quality records for this filter.");
    } else if (QF.view === "pillar") {
      const list = Object.keys(q.by_pillar || {}).filter((pl) => QF.pillar === "all" || QF.pillar === pl)
        .map((pl) => {
          const b = QF.ai === "all" ? q.by_pillar[pl] : (q.by_ai_pillar[QF.ai] && q.by_ai_pillar[QF.ai][pl]);
          if (!b) return null;
          const aRows = AIS.filter((a) => (QF.ai === "all" || QF.ai === a) && q.by_ai_pillar[a] && q.by_ai_pillar[a][pl]).map((a) => [a, q.by_ai_pillar[a][pl]]);
          return { pl, b, aRows };
        }).filter(Boolean).sort((x, y) => y.b.scores_n - x.b.scores_n || x.pl.localeCompare(y.pl))
        .map(({ pl, b, aRows }) => qualityCard(pl, QF.ai !== "all" ? QF.ai : `${aRows.length} ${aRows.length === 1 ? "AI" : "AIs"}`, b, QF.ai === "all" ? aRows : [], "By AI", draws));
      bodyNode = list.length ? h("div.q-cards", null, ...list) : h("p.sub", null, "No quality records for this filter.");
    } else {
      const pairs = [];
      for (const a of AIS) {
        if (QF.ai !== "all" && QF.ai !== a) continue;
        const map = q.by_ai_pillar[a] || {};
        for (const pl of Object.keys(map)) {
          if (QF.pillar !== "all" && QF.pillar !== pl) continue;
          pairs.push({ ai: a, pl, b: map[pl] });
        }
      }
      pairs.sort((x, y) => y.b.scores_n - x.b.scores_n || x.ai.localeCompare(y.ai) || x.pl.localeCompare(y.pl));
      if (!pairs.length) {
        bodyNode = h("p.sub", null, "No AI × pillar quality records for this filter.");
      } else {
        const rows = pairs.map(({ ai, pl, b }) => {
          const cv = b.last10 && b.last10.length ? h("canvas.f-qtrend.mini", { height: "28", "aria-label": `${ai} on ${pl} last ${b.last10.length} scores` }) : null;
          if (cv) draws.push([cv, b.last10]);
          return h("tr", null,
            h("td", null, h("b", null, ai)),
            h("td", null, pl),
            h("td.q-tcell", null, cv, h("span.q-tval", null, b.last10_avg != null ? `${b.last10_avg.toFixed(1)} (${b.scores_n})` : "·")),
            h("td." + (sbTone(b.sent_back_rate) || "nil"), null, b.scores_n ? `${pct1(b.sent_back_rate)} (${b.sent_back}/${b.scores_n})` : "·"),
            h("td." + (otTone(b.on_time_rate) || "nil"), null, b.on_time_of ? `${pct1(b.on_time_rate)} (${b.on_time}/${b.on_time_of})` : "·"));
        });
        bodyNode = h("div.mwrap", null, h("table.matrix.q-table", null,
          h("thead", null, h("tr", null, h("th", null, "AI"), h("th", null, "Pillar"), h("th", null, "Last 10 trend"), h("th", null, "Sent back"), h("th", null, "On time"))),
          h("tbody", null, ...rows)));
      }
    }
    host.replaceChildren(plate, bodyNode);
    requestAnimationFrame(() => { for (const [cv, l10] of draws) drawQTrend(cv, l10); });
  }

  /* tap a crucible (or an AI's row): that AI on one card, what it has, what it has done, how good it is and what is next */
  function openAI(ai) {
    const p = per(ai); if (!p) return; document.querySelector(".f-sheet")?.remove();
    const next = p.open.slice().sort((a, b) => (a.due ? 0 : 1) - (b.due ? 0 : 1) || String(a.due).localeCompare(String(b.due))).slice(0, 6);
    const where = {}; for (const t of p.open) where[t.where] = (where[t.where] || 0) + 1;
    const top = Object.entries(where).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const num = (v, k, cls) => h("div.f-sn" + (cls ? "." + cls : ""), null, h("b", null, String(v)), h("span", null, k));
    const close = () => { sh.remove(); document.removeEventListener("keydown", key); };
    const key = (e) => { if (e.key === "Escape") close(); };
    const sh = h("div.f-sheet", { role: "dialog", "aria-modal": "true", "aria-label": ai, onclick: (e) => { if (e.target === sh) close(); } },
      h("div.f-sh-card", null,
        h("header", null, h("div", null, h("b", null, ai), h("small", null, [ROLE_TAG[ai], p.probation ? "on probation" : "", p.floor ? `floor ${p.floor}` : ""].filter(Boolean).join(" · ") || "homework")),
          h("button.btn.quiet.small.f-sx", { type: "button", "aria-label": "Close", onclick: close }, "×")),
        h("div.f-snums", null, num(p.open.length, "to do", p.open.length < p.floor ? "low" : ""), num(p.late, "late", p.late ? "bad" : ""), num(p.soon, "due this week"), num(p.delivered, "delivered, not checked", p.delivered ? "warn" : ""), num(p.done7, "done in 7 days", "ok")),
        p.n ? h("div.f-sscore", null, h("p", null, h("b", null, p.avg.toFixed(1)), " all-time · ", h("b", null, p.recent.toFixed(1)), ` over the last 10 · ${p.n} scored`), p.n >= 4 ? h("canvas.f-trend", { height: "52" }) : null) : h("p.sub", null, "No scores yet."),
        next.length ? h("div", null, h("h4", null, "Next due"), h("ul.f-snext", null, ...next.map((t) => h("li" + (t.late ? ".late" : ""), null, h("span", null, t.title), h("small", null, `${t.where} · ${rel(t.due) || "no date"}`))))) : h("p.sub", null, "Nothing to do."),
        top.length ? h("p.f-swhere", null, h("b", null, "Where: "), top.map(([w, n]) => `${w} ${n}`).join(" · ")) : null,
        h("button.btn", { type: "button", onclick: () => { close(); F.ai = ai; F.state = "todo"; paintAll(); toTasks(); } }, `All of ${ai}'s tasks`)));
    document.body.appendChild(sh); document.addEventListener("keydown", key); sh.querySelector(".f-sx").focus();
    const cv = sh.querySelector("canvas.f-trend"); if (cv) requestAnimationFrame(() => trend(cv, p));
  }
  window.FORGE.openAI = openAI;

  const STEP = { out: "back", back: "reviewed" };
  /* Clear on a scored hand-out (22 Dec 2026) deleted the record, and with it the score from that AI's history and averages, with no
     way back. It now only takes the line off your register; the score stays counted, and Undo puts the line back. */
  function advance(a) {
    if (a.state === "reviewed") { S.update("assignments", a.id, { cleared: day() }); if (window.PB) PB.deadlines.unpublish("forge", a.id); paintAll(); toast(`Off the register; ${a.ai}'s score stays counted`, 6000, () => { S.update("assignments", a.id, { cleared: null }); paintAll(); }); return; }
    const next = STEP[a.state]; const patch = { state: next };
    if (next === "reviewed") { const v = prompt("Score it out of 10 (place, accepted, accurate, complete, on the sheet):"); if (v === null || !String(v).trim()) return; const raw = Number(String(v).trim()); if (!Number.isFinite(raw)) return; const n = Math.max(0, Math.min(10, Math.round(raw)));  /* trial 4 #3: a blank answer used to record 0 */ patch.score = n; patch.reviewed = day(); if (window.PB) PB.deadlines.unpublish("forge", a.id); }
    const evType = next === "reviewed" ? "forge.reviewed" : "forge.back";
    S.update("assignments", a.id, patch); if (window.PB && PB.events) PB.events.publish({ type: evType, pillar: "forge", ref: a.id, title: a.title }); paintAll();
  }
  function paintMine() {
    const mine = S.list("assignments").filter((a) => !a.cleared).sort((a, b) => String(a.due || "9").localeCompare(String(b.due || "9")));
    $("#f-mine").replaceChildren(...(mine.length ? [h("div.reg-head", null, h("span", null, "Your register"), h("span", null, `${mine.filter((a) => a.state === "out").length} out · ${mine.filter((a) => a.state === "back").length} back · ${mine.filter((a) => a.state === "reviewed").length} reviewed`))] : []),
      ...mine.map((a) => h("div.kv.arow.s-" + a.state, null, h("span", null, h("b", null, a.title), h("br"), h("span.stat-s", null, `${a.ai}${a.pillar ? " · " + a.pillar : ""}${a.due ? " · " + rel(a.due) : ""}${a.score != null ? " · " + a.score + "/10" : ""}`)),
        h("button.btn.quiet.small", { type: "button", onclick: () => advance(a) }, a.state === "out" ? "It's back" : a.state === "back" ? "Score it" : "Clear"))));
  }
  /* 23 Dec 2026 (speed): the first screen is the room; the pillar table, the scores and the quality tab are drawn when the page is idle,
     not in the same breath as the board arrives (they held the phone for over a second as it opened). */
  let laterId = 0;
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  function paintLater() { if (laterId) return; laterId = 1; idle(() => { paintMatrix(); idle(() => { paintScores(); idle(() => { laterId = 0; paintQuality(); }, { timeout: 400 }); }, { timeout: 400 }); }, { timeout: 400 }); }
  function paintAll() { memo = null; paintFresh(); paintLoad(); paintFilters(); paintTasks(); paintMine(); paintLater(); }

  $("#f-form").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target;
    if (!f.title.value.trim()) return need(f.title, "Write the task first: what exactly, what file back");
    if (f.due.value && f.due.value < day()) return need(f.due, "That due date is already past: check the year");   // Muse, 12 Dec 2026: a typo'd year made a task 2,537 days late
    if (f.due.value && f.due.value > `${new Date().getFullYear() + 2}-12-31`) return need(f.due, "That due date is more than two years out: check the year");
    const a = S.add("assignments", { ai: f.ai.value, title: f.title.value.trim(), due: f.due.value, pillar: f.pillar.value.trim(), branch: f.branch.value.trim(), commitSha: f.commitSha.value.trim(), deliverable: f.deliverable.value.trim(), state: "out", given: day() });
    if (window.PB && a.due) PB.deadlines.publish({ title: `Back from ${a.ai}: ${a.title}`, date: a.due, source: "forge", kind: "homework", ref: a.id });
    if (window.PB && PB.events) PB.events.publish({ type: "forge.out", pillar: "forge", ref: a.id, title: a.title }); f.reset(); const more = f.querySelector(".f-more"); if (more) more.open = false; paintAll();
    if (window.FORGE.onHanded) window.FORGE.onHanded(a); else toast("Handed out"); });
  try {
    const raw = sessionStorage.getItem("prometheus.handoff");
    if (raw) { const handoff = JSON.parse(raw); if (handoff && handoff.pillar === "forge") { sessionStorage.removeItem("prometheus.handoff"); const f = $("#f-form"); f.title.value = String(handoff.title || "").slice(0, 160); f.pillar.value = "Athenaeum"; toast("Idea routed from Athenaeum into Forge assignment"); } }
  } catch (e) { /* sessionStorage optional */ }
  $("#export").onclick = () => download(`forge_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paintAll(); } catch (e) { toast(e.message); } };
  paintAll(); load();

  /* Browser Paste/Drop AI Delivery Validator (offline check_delivery equivalent) */
  (function mountForgeDeliveryCheck() {
    const host = $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#f-val-v2")) return;
    const sec = h("section.glass", { id: "f-val-v2", style: "margin-top:14px" });
    sec.innerHTML = `<h2>Check a delivery</h2>
      <p class="stat-s">Paste what an AI handed back before you use it. This checks that it reads at all, that every row carries a link and the words it quotes, and that nothing is left as a placeholder (TODO, TBD, example.com).</p>
      <textarea class="ta" id="fv-in" rows="4" aria-label="The delivery" placeholder="Paste the delivery here"></textarea>
      <div class="row-actions" style="margin-top:8px;gap:8px;align-items:center">
        <button type="button" class="btn quiet small" id="fv-run">Check it</button>
        <span id="fv-out" class="stat-s"></span>
      </div>`;
    sec.classList.add("span-12"); const grid = host.querySelector(":scope > section.grid");
    (grid || host).appendChild(sec);   // its own tab (Muse, 12 Dec 2026: under every tab, its verdict read as a verdict on whatever form was open)
    sec.querySelector("#fv-run").onclick = () => {
      const raw = sec.querySelector("#fv-in").value.trim();
      const out = sec.querySelector("#fv-out");
      if (!raw) { out.textContent = "Paste the delivery above first."; return; }
      let rows = [];
      try {
        if (raw.startsWith("[") || raw.startsWith("{")) {
          const p = JSON.parse(raw); rows = Array.isArray(p) ? p : (p.rows || p.items || [p]);
        } else rows = raw.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
      } catch (err) {
        out.innerHTML = `<span class="pill over">Doesn't read</span> it isn't in a form this can read (${err.message})`; return;
      }
      const badPlaceholder = /\b(TODO|TBD|lorem ipsum|example\.com)\b/i.test(raw);
      const cited = rows.filter((r) => r && (r.url || r.source_url || r.docs_url) && (r.quote || r.source_quote || r.fact || r.checks || r.means)).length;
      if (badPlaceholder || (rows.length && !cited)) {
        out.innerHTML = `<span class="pill over">Needs fixing</span> ${rows.length} row${rows.length === 1 ? "" : "s"}, ${cited} with a link and a quote${badPlaceholder ? " · placeholder text left in" : " · links or quotes missing"}`;
      } else {
        out.innerHTML = `<span class="pill">Looks clean</span> ${rows.length} row${rows.length === 1 ? "" : "s"} · ${cited} of ${rows.length} carry a link and a quote.`;
      }
    };
  })();

  setInterval(() => { if (!document.hidden) paintFresh(); }, 60000);   // "as of" keeps counting up
})();
