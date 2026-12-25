/* Athenaeum: the place. Every idea is a star; what relates pulls together into constellations; each refinement is a moon; the slider
   replays the sky from the first spark to today; the chronicle winds in from deep time. Under the sky the records are exactly what
   they were: ideas are never edited, refinements only append, imports merge and never replace, nothing leaves this browser.
   Storage (unchanged keys): prometheus.athenaeum.ideas / shelf / ideasSeedV3 / histSeedV1. */
import { createSky } from "./sky.js";
import { relate, skeleton, clusters, layout, span, tOf, dateAt, provenance, refinementBy, author, mentions, arm, stats, tagsOf } from "./model.js";
import { PILLARS } from "../../../deck/pillars.js";
import { paintLibrary } from "./library.js";
import { paintThreads } from "./threads.mjs";
import { captureIdea, appendIdea } from "./editor.mjs";
import { openKnowledge } from "./knowledge-api.mjs";
import { tick, blip, soundOn, setSound } from "../../../deck/core/fx.js";

const { $, h, day, toast, need, store, download, pickFile } = window.PK, VAULT = window.VAULT, MERGE = window.ATH_MERGE;
const S = store("athenaeum"), app = $("#app"), Q = new URLSearchParams(location.search);
const STILL = Q.get("still") === "1", TODAY = /^\d{4}-\d{2}-\d{2}$/.test(Q.get("today") || "") ? Q.get("today") : day();
const CALM = STILL || matchMedia("(prefers-reduced-motion: reduce)").matches;
const PAL = [[1, .77, .32], [.73, .64, 1], [.44, .89, 1], [1, .56, .69], [.49, 1, .75], [.53, .66, 1], [1, .62, .36]];
const css = (c) => `rgb(${c.map((x) => Math.round(x * 255)).join(",")})`;
const fmt = (d) => { const x = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(x) ? String(d || "") : x.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };
const nice = (t) => String(t).replace(/-/g, " ").replace(/\b(ai|api|ui|3d)\b/gi, (w) => w.toUpperCase());
const skyLabel = (t) => { const s = String(t).split(/ — | – | - |: /)[0].trim(); if (s.length <= 44) return s; const c = s.slice(0, 43), sp = c.lastIndexOf(" "); return (sp > 24 ? c.slice(0, sp) : c).replace(/[,;.\s]+$/, "") + "…"; };
const short = (t) => { const s = String(t).split(/ — | – | - |: /)[0].trim(); return s.length > 24 ? s.slice(0, 23).trim() + "…" : s; };
const mint = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const emit = (type, ref, title) => { try { if (window.PB && PB.events) PB.events.publish({ type, pillar: "athenaeum", ref, title }); } catch (e) { /* the log is optional */ } };
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const fill = (node, ...kids) => node.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
const icon = (d, w = 18) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", w); s.setAttribute("height", w); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "1.7"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true"); const p = document.createElementNS(s.namespaceURI, "path"); p.setAttribute("d", d); s.append(p); return s; };

/* ---- the seeds, once (unchanged): the owner's canonical ideas and the history set ---- */
if (!S.get("ideasSeedV3") && window.ATHENAEUM_IDEAS) {
  const norm = (t) => String(t || "").toLowerCase().replace(/\s+/g, " ").trim(), cur = S.list("ideas"), byTitle = new Map(cur.map((i) => [norm(i.title), i]));
  for (const inc of window.ATHENAEUM_IDEAS) {
    const hit = byTitle.get(norm(inc.title)); if (!hit) { cur.push(inc); byTitle.set(norm(inc.title), inc); continue; }
    const have = new Set((hit.chain || []).map((c) => c.date + "|" + c.text)); for (const c of inc.chain || []) if (!have.has(c.date + "|" + c.text)) (hit.chain = hit.chain || []).push(c);
    if (!hit.source && inc.source) hit.source = inc.source; if (!hit.strength && inc.strength) hit.strength = inc.strength; if (!hit.body && inc.body) hit.body = inc.body;
  }
  S.set("ideas", cur); S.set("ideasSeedV3", 1);
}
if (!S.get("histSeedV1") && window.ATHENAEUM_HISTORY) { for (const e of window.ATHENAEUM_HISTORY) S.add("shelf", { title: e.title, author: e.author, kind: "history", status: "done", chain: e.chain }); S.set("histSeedV1", 1); }
{ const l = S.list("ideas"); let fixed = false; for (const i of l) { if (!i.id) { i.id = mint(); fixed = true; } if (!Array.isArray(i.chain)) { i.chain = []; fixed = true; } } if (fixed) S.set("ideas", l); }   // a record needs a name to be linked to; nothing else is touched

/* ---- state ---- */
const st = { mode: "sky", sel: null, snap: "half", cluster: -1, q: "", sort: "new", archived: false, t: 1, playing: false, pushed: false, resAt: 0 };
let all = [], live = [], shelf = [], edges = [], drawn = [], groups = { list: [], of: [] }, nodes = [], sp = span([], TODAY), chron = [], pack = null, routed = null;

/* ---- the frame of the place ---- */
const modes = h("div.tabs.ath-modes", { role: "tablist", "aria-label": "Views" }, ...[["sky", "Sky"], ["threads", "Threads"], ["library", "Library"], ["chronicle", "Chronicle"], ["index", "Index"], ["shelf", "Shelf"]].map(([m, n]) => h("button.tab", { type: "button", role: "tab", "data-mode": m, "aria-selected": m === "sky" ? "true" : "false", onclick: () => go(m, true) }, n)));
const legend = h("div.ath-legend", { role: "group", "aria-label": "Constellations" });
const resBtn = h("button.ath-res", { type: "button", hidden: true, onclick: () => { const r = VAULT.pickResurface(all, TODAY); if (!r.length) return; const pick = r[st.resAt++ % r.length]; go("idea/" + encodeURIComponent(pick.id), !!st.sel); } });
const hint = h("p.ath-hint", { "aria-hidden": "true" }, "Drag to turn · pinch to zoom · tap a star");
const hud = h("div.ath-hud", null, legend, resBtn, hint);
const range = h("input", { type: "range", min: "0", max: "1000", value: "1000", "aria-label": "Time. Drag to see the sky on an earlier day." });
const playBtn = h("button.ath-play", { type: "button", "aria-label": "Replay how the sky formed", onclick: () => (st.playing ? stop() : play()) }, icon("M8 5.5v13l11-6.500z", 16));
const ticks = h("div.ath-ticks", { "aria-hidden": "true" }), readout = h("output.ath-when");
const timebar = h("div.ath-time", null, playBtn, h("div.ath-track", null, ticks, range), readout);
const rail = h("div.ath-rail", { hidden: true, role: "list", "aria-label": "The chronicle, oldest first" });
const spark = h("button.ath-spark", { type: "button", "aria-label": "Capture a spark", onclick: () => go("new", !!st.sel) }, icon("M12 5v14M5 12h14", 22));
const pageIndex = h("section.ath-page", { id: "ath-index", hidden: true, "aria-label": "Index of ideas" }), pageShelf = h("section.ath-page", { id: "ath-shelf", hidden: true, "aria-label": "Reading and history shelf" }), pageLib = h("section.ath-page.lib", { id: "ath-library", hidden: true, "aria-label": "The Library: every idea" }), pageThreads = h("section.ath-page", { id: "ath-threads", hidden: true, "aria-label": "Threads: ideas kept whole, spark to tension" });
const sheetBody = h("div.ath-body"), grab = h("button.ath-grab", { type: "button", "aria-label": "Make this panel taller or shorter" }, h("i"));
const sheetEl = h("div.ath-sheet", { hidden: true, role: "dialog", "aria-label": "Record" }, grab, h("button.ath-x", { type: "button", "aria-label": "Close", onclick: () => closeRecord() }, icon("M6 6l12 12M18 6L6 18", 18)), sheetBody);
const findIn = h("input", { type: "search", placeholder: "Search ideas, refinements, the chronicle…", "aria-label": "Search", autocomplete: "off" }), findOut = h("div.ath-found");
const finder = h("div.ath-find", { hidden: true, role: "dialog", "aria-label": "Search" }, h("div.ath-findbar", null, findIn, h("button.ath-ic", { type: "button", "aria-label": "Close search", onclick: () => closeFind() }, icon("M6 6l12 12M18 6L6 18", 18))), findOut);
app.append(modes, hud, timebar, rail, spark, pageIndex, pageShelf, pageLib, pageThreads, sheetEl, finder);

const sky = createSky($("#sky"), $("#ath-layer"), { still: STILL, onPick: (kind, i) => {
  hint.classList.add("gone");
  if (kind === "idea" && live[i]) go("idea/" + encodeURIComponent(live[i].id), !!st.sel);
  else if (kind === "event" && chron[i]) go("event/" + chron[i].id, !!st.sel);
  else if (st.sel) closeRecord();
} });
document.body.classList.toggle("ath-flat", !sky.ok);

/* ---- data in, sky out ---- */
function rebuild() {
  KN = null; KNbad = false;
  all = S.list("ideas"); live = all.filter((i) => !i.archived); shelf = S.list("shelf");
  edges = relate(live); drawn = skeleton(live.length, edges); groups = clusters(live, edges); const pos = layout(live, drawn); sp = span(live, TODAY);
  const crowd = Math.max(1, Math.cbrt(live.length / 14));                          // a fuller sky gets smaller stars, so hundreds stay separate points of light
  nodes = live.map((i, k) => ({ id: i.id, title: i.title, label: skyLabel(i.title), pos: pos[k], color: PAL[groups.of[k] % PAL.length], size: Math.max(.72, Math.min(1.4, .78 + (((i.strength || 85) - 60) / 40) * .58)) / crowd,
    born: tOf(sp, i.created), sats: (i.chain || []).map((c) => ({ born: tOf(sp, c.date || i.created) })), dim: false }));
  sky.setIdeas(nodes); sky.setLinks(drawn.map((e) => ({ a: e.a, b: e.b, w: e.w }))); sky.setClusters(groups.list.map((g) => ({ name: g.name, color: PAL[g.index % PAL.length], members: g.members })));
  applyDim(); paintChrome();
}
function applyDim() {
  const hits = st.q ? new Set(VAULT.search(live, st.q).map((i) => i.id)) : null;
  nodes.forEach((n, k) => { n.dim = (st.cluster >= 0 && groups.of[k] !== st.cluster) || (hits ? !hits.has(n.id) : false); }); sky.refresh();
}
function paintChrome() {
  const s = stats(all, shelf, chron); $("#ath-count").textContent = `${plural(s.ideas, "idea")} · ${plural(s.refinements, "refinement")}`;
  const toLib = st.cluster >= 0 && groups.list[st.cluster] ? h("button.ath-chip.on", { type: "button", onclick: () => { st.lib = { q: "", tag: groups.list[st.cluster].tag || groups.list[st.cluster].name, theme: "", status: "", kind: "", month: "" }; st.libScroll = true; go("library", true); } }, "See these in the Library →") : null;
  legend.replaceChildren(...(toLib ? [toLib] : []), ...(groups.list.length > 1 ? groups.list.filter((g) => g.members.length > 1 || st.cluster === g.index).slice(0, 10).map((g) => h("button.ath-chip.c" + (st.cluster === g.index ? ".on" : ""), { type: "button", style: `--c:${css(PAL[g.index % PAL.length])}`, "aria-pressed": String(st.cluster === g.index), onclick: () => pickCluster(g.index) }, h("i"), g.name, h("b", null, g.members.length))) : []));
  const res = VAULT.pickResurface(all, TODAY); resBtn.hidden = !res.length; resBtn.textContent = res.length ? `${res.length} worth revisiting` : ""; resBtn.title = "Ideas you have not come back to in 30 days";
  ticks.replaceChildren(...live.flatMap((i) => [h("i.s", { style: `left:${(tOf(sp, i.created) * 100).toFixed(2)}%` }), ...(i.chain || []).map((c) => h("i", { style: `left:${(tOf(sp, c.date || i.created) * 100).toFixed(2)}%` }))]));
  if (!live.length) { hint.textContent = "Nothing kept yet. The + button keeps your first idea."; hint.classList.remove("gone"); } else if (hint.textContent.startsWith("Nothing")) hint.textContent = "Drag to turn · pinch to zoom · tap a star";
  paintWhen(); if (st.mode === "index") paintIndex(); if (st.mode === "shelf") paintShelf(); if (st.mode === "library") paintLib();
}
function pickCluster(k) {
  st.cluster = st.cluster === k ? -1 : k; applyDim(); paintChrome(); tick(); if (st.mode !== "sky" || st.sel) return;
  if (st.cluster < 0) return sky.flyHome("sky"); const m = groups.list[k].members, c = [0, 0, 0]; for (const i of m) for (let a = 0; a < 3; a++) c[a] += nodes[i].pos[a] / m.length; sky.lookAt(c);
}
function paintWhen() {
  if (st.t >= 1) { readout.textContent = "Today"; return; }
  const d = dateAt(sp, st.t), n = live.filter((i) => i.created <= d).length; readout.textContent = `${fmt(d)} · ${plural(n, "idea")}`;
}

/* ---- time ---- */
function setT(t, fromPlay) { st.t = Math.max(0, Math.min(1, t)); sky.setNow(st.t >= 1 ? 2 : st.t); if (!fromPlay || true) range.value = String(Math.round(st.t * 1000)); range.style.setProperty("--p", (st.t * 100).toFixed(1) + "%"); paintWhen(); }
function stop() { st.playing = false; playBtn.classList.remove("on"); playBtn.setAttribute("aria-label", "Replay how the sky formed"); }
function play(quick) {
  if (!nodes.length) return; if (st.sel) closeRecord(); st.playing = true; playBtn.classList.add("on"); playBtn.setAttribute("aria-label", "Stop the replay"); sky.flyHome("sky");
  const from = quick || st.t >= .999 ? 0 : st.t, dur = STILL ? 300 : quick ? 2600 : 3000 + 9000 * (1 - from), t0 = performance.now(), seen = new Set(nodes.filter((n) => n.born <= from).map((n) => n.id));
  const step = (tn) => { if (!st.playing) return; const u = Math.min(1, (tn - t0) / dur), t = from + (1 - from) * u; setT(t, true);
    nodes.forEach((n, i) => { if (!seen.has(n.id) && n.born <= t) { seen.add(n.id); sky.ignite(i); if (!quick) blip(); } }); if (u < 1) requestAnimationFrame(step); else { stop(); setT(1); } };
  requestAnimationFrame(step);
}
range.addEventListener("input", () => { stop(); hint.classList.add("gone"); setT(+range.value / 1000); });

/* ---- the sheet: one panel for a record, three heights ---- */
const heights = () => ({ peek: 168, half: Math.round(innerHeight * .58), full: innerHeight - 58 });
const wide = () => innerWidth >= 900;
function snap(to) { st.snap = to; sheetEl.dataset.snap = to; const px = heights()[to]; sheetEl.style.height = wide() ? "" : px + "px"; sky.setShift(wide() ? 0 : Math.min(.6, px / innerHeight), wide() ? -456 / innerWidth : 0); }
function openSheet(kind, content, to) { const was = !sheetEl.hidden; sheetEl.dataset.kind = kind; sheetBody.replaceChildren(content); sheetBody.scrollTop = 0; sheetEl.hidden = false; document.body.classList.add("ath-open");
  if (!was) { sheetEl.style.height = wide() ? "" : "0px"; requestAnimationFrame(() => snap(to || "half")); } else snap(to || st.snap);
  const head = sheetBody.querySelector("h2[tabindex]"); if (head && kind !== "new") head.focus({ preventScroll: true }); }
function hideSheet() { if (sheetEl.hidden) return; sheetEl.style.height = wide() ? "" : "0px"; document.body.classList.remove("ath-open"); sky.setShift(0, 0); const el = sheetEl; setTimeout(() => { if (!document.body.classList.contains("ath-open")) el.hidden = true; }, CALM ? 0 : 320); }
{ let y0 = 0, h0 = 0, moved = 0, on = false;
  grab.addEventListener("pointerdown", (e) => { if (wide()) return; on = true; y0 = e.clientY; h0 = sheetEl.getBoundingClientRect().height; moved = 0; grab.setPointerCapture(e.pointerId); sheetEl.classList.add("drag"); });
  grab.addEventListener("pointermove", (e) => { if (!on) return; moved = Math.max(moved, Math.abs(e.clientY - y0)); sheetEl.style.height = Math.max(60, Math.min(innerHeight - 40, h0 + y0 - e.clientY)) + "px"; });
  const end = (e) => { if (!on) return; on = false; sheetEl.classList.remove("drag"); const H = heights(), now = sheetEl.getBoundingClientRect().height;
    if (moved < 6) return snap(st.snap === "full" ? "half" : "full"); if (now < H.peek - 50) return closeRecord();
    snap(Object.entries(H).sort((a, b) => Math.abs(a[1] - now) - Math.abs(b[1] - now))[0][0]); };
  grab.addEventListener("pointerup", end); grab.addEventListener("pointercancel", end); }

/* ---- an idea, whole ---- */
/* The example set's notes are placeholder word lists, kept only so the sky's relations hold ("Example note. ..."); they are not shown as
   if they were notes (Muse's phone walks, 12 Dec 2026: 69 rows read "Example note. dont quid." in the Index). The Library already hid them. */
const noteOf = (i) => (/^Example note\b/.test(String(i.body || "")) ? "" : String(i.body || ""));
const kw = (t) => String(t || "").replace(/^Example note\.?\s*/, "");
function save(msg) { S.set("ideas", all); if (msg) toast(msg); }
function reason(e) { const p = []; if (e.linked) p.push("linked by you"); if (e.tags.length) p.push("shares " + e.tags.map(nice).join(", ")); if (e.terms.length && !e.tags.length) p.push("both speak of " + e.terms.slice(0, 3).join(", ")); return p.join(" · "); }
/* An idea, opened (22 Dec 2026, the second room): a page to read, not a dashboard. The words first; then where it stands and what you
   can do today (write more, mark it built, link it); then what it became, newest first, down to the spark; what it connects to; and
   everything else under one closed "More". Every tool it had is still here. Each change comes with Undo. */
const LIB_STOP = new Set("a an the and or of to for in on with as by from your you that this it its is be ai".split(" "));
const libNorm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/s\b/g, "");
const libWords = (t) => new Set(libNorm(t).split(" ").filter((w) => w.length > 2 && !LIB_STOP.has(w)));
/** The library entry written about the same idea, when one plainly is (shared tags and shared title words); never a guess. */
function companion(i) {
  const C = window.ATHENAEUM_CURATED || [], vt = new Set((i.tags || []).map(libNorm)), vw = libWords(i.title); let best = null, bs = 0;
  for (const c of C) { const st = (c.tags || []).map(libNorm).filter((t) => vt.has(t)).length, cw = libWords(c.title), sw = [...vw].filter((w) => cw.has(w)).length; if (!st || !sw) continue; const s = st * 2 + sw; if (s > bs) { bs = s; best = c; } }
  return bs >= 6 && best && !/\b(his|he|him)\b/i.test(best.summary || "") ? best : null;
}
const STAND = [["live", "Still thinking"], ["parked", "Set aside"], ["done", "Built"]];
const snapshot = () => JSON.stringify(S.list("ideas"));
function restore(snap, msg, then) { S.set("ideas", JSON.parse(snap)); rebuild(); if (msg) toast(msg); if (then) then(); }
function codex(k) {
  const i = live[k], g = groups.list[groups.of[k]] || { name: "", index: 0 }, pv = provenance(i), res = VAULT.pickResurface(all, TODAY, 99).some((x) => x.id === i.id);
  const rel = edges.filter((e) => e.a === k || e.b === k).slice(0, 5), men = mentions(i, PILLARS), others = live.filter((o) => o.id !== i.id && !(i.links || []).includes(o.id));
  const reopen = () => { const k2 = live.findIndex((x) => x.id === i.id); if (k2 >= 0) showIdea(k2, true); };
  const ta = h("textarea", { rows: "3", maxlength: "2000", placeholder: "What is it now? A line is enough.", "aria-label": "Write more about this idea" }), pick = h("select", { "aria-label": "Another idea" }, ...others.map((o) => h("option", { value: o.id }, short(o.title))));
  // "This changes my mind" (11 Dec 2026): a change of position is your own record, never inferred from a later refinement
  const turn = h("input", { type: "checkbox", "aria-label": "This changes my mind" });
  const add = () => {
    const t = ta.value.trim(); if (!t) return ta.focus();
    if (!permitted()) return toast("Unlock Prometheus to save.");
    const changed = turn.checked, snap = snapshot();
    try { appendIdea(S, knowledge(), i, t, changed, TODAY); }
    catch (e) { toast(e.message); ta.focus(); return; }
    emit("idea.refined", i.id, i.title); rebuild(); const k2 = live.findIndex((x) => x.id === i.id); sky.ignite(k2); blip(); showIdea(k2, true);
    toast(changed ? "Kept as a change of mind, dated today. What you thought before stays as it was." : "Kept, dated today. A new moon for this star.", 9000, () => restore(snap, "Taken back. The idea is as it was.", reopen)); };
  const whoSaid = (c) => { const r = refinementBy(i, c); return r === "you" ? (c.kind === "position-change" ? "you changed your mind" : "you") : r === "ai" ? "suggested to you" : "from your conversations"; };
  const isKw = (t) => /^Example note\b/.test(String(t || ""));
  const chainDates = (i.chain || []).map((c) => c.date).filter(Boolean).sort(), lastD = chainDates.length ? chainDates[chainDates.length - 1] : i.created,
    threadDays = Math.max(0, Math.round((new Date(String(lastD).slice(0, 10) + "T12:00:00") - new Date(String(i.created).slice(0, 10) + "T12:00:00")) / 864e5));
  const nShown = (i.chain || []).filter((c) => !isKw(c.text)).length;
  const thread = h("p.ath-thread", null, nShown ? `${fmt(i.created)} to ${fmt(lastD)} · ${plural(nShown, "refinement")} · ${threadDays <= 1 ? "a single day" : plural(threadDays, "day")}` : `Kept ${fmt(i.created)} · this is where it starts`);
  /* the words: what you wrote, else your latest line, else the library's page on it; the import's key words are labelled as such */
  const mine = (i.chain || []).filter((c) => refinementBy(i, c) === "you" && !isKw(c.text)).pop(), lib = !noteOf(i) && !mine ? companion(i) : null;
  /* round 2 (fresh eyes, 23 Dec 2026): the import's key-word lists and the strength meter are not shown on the page you read; they sit
     under More, "Where this comes from". With no words of your own, the title leads and a plain line asks what it is about. */
  const words = noteOf(i) ? [h("p.ath-text", null, i.body)] : mine || lib ? [
    mine ? h("div.ath-lead", null, h("p", null, mine.text), h("small", null, `Your latest words, ${fmt(mine.date)}`)) : null,
    lib ? h("div.ath-lead", null, h("p", null, lib.summary), h("small", null, `From your library, “${lib.title}” · ${lib.source}${lib.date ? ", " + fmt(lib.date) : ""}`)) : null] :
    [h("div.ath-ask", null, h("p", null, "What is this one about? Write it in a line, in your own words, and it becomes the first thing you read here."),
      h("button.btn.ath-gold", { type: "button", onclick: () => { snap("full"); ta.scrollIntoView({ block: "center", behavior: CALM ? "auto" : "smooth" }); ta.focus({ preventScroll: true }); } }, "Write what it is about"))];
  const nextLine = lib && lib.next && !/\b(his|he|him)\b/i.test(lib.next) ? h("p.ath-nextstep", null, h("b", null, "A next step from your library: "), lib.next) : null;
  /* where it stands: one tap, with Undo */
  const cur = i.status === "merged" ? "merged" : STAND.some(([v]) => v === i.status) ? i.status : "live";
  const setStand = (v) => { if (v === cur) return; if (!permitted()) return toast("Unlock Prometheus to save."); const snap = snapshot(), l = S.list("ideas"), x = l.find((r) => r.id === i.id); if (!x) return; x.status = v; S.set("ideas", l); rebuild(); reopen(); blip();
    toast(v === "done" ? "Marked built. It shows as built in your library." : v === "parked" ? "Set aside. It stays in the sky." : "Back to still thinking.", 9000, () => restore(snap, "Taken back.", reopen)); };
  const stand = h("div.ath-stand", { role: "group", "aria-label": "Where this idea stands" }, ...STAND.map(([v, label]) => h("button" + (v === cur ? ".on" : ""), { type: "button", "aria-pressed": String(v === cur), onclick: () => setStand(v) }, label)), cur === "merged" ? h("button.on", { type: "button", "aria-pressed": "true", disabled: true }, "Merged") : null);
  const link = () => { if (!pick.value) return; if (!permitted()) return toast("Unlock Prometheus to save."); const snap = snapshot(), l = S.list("ideas"), x = l.find((r) => r.id === i.id); if (!x) return; (x.links = x.links || []).push(pick.value); S.set("ideas", l); rebuild(); reopen(); toast("Linked. The sky moved to match.", 9000, () => restore(snap, "Unlinked.", reopen)); };
  const write = h("li.next", null, h("time", null, "Today"), h("div.ath-add", null, ta, h("button.btn.ath-gold", { type: "button", onclick: add }, "Keep it")), h("label.ath-turnbox", null, turn, h("span", null, "This changes my mind")), h("small", null, "Dated today. Nothing above it is ever rewritten."));
  const kwSteps = (i.chain || []).filter((c) => isKw(c.text)), shownChain = (i.chain || []).filter((c) => !isKw(c.text));
  const steps = shownChain.map((c) => { const r = refinementBy(i, c); return h("li" + (r === "you" ? ".you" : r === "ai" ? ".ai" : "") + (r === "you" && c.kind === "position-change" ? ".turn" : ""), null, h("time", null, fmt(c.date), h("em", null, whoSaid(c))), h("p", null, c.text)); }).reverse();
  const SHOW = 3; steps.forEach((li, n) => { if (n >= SHOW) li.classList.add("ath-old"); });
  const spine = h("ol.ath-spine.newest", null, write, ...steps, h("li.spark" + (steps.length > SHOW ? ".ath-old" : ""), null, h("time", null, fmt(i.created)), h("p", null, "The spark, as it was first kept.")));
  const earlier = steps.length > SHOW ? h("button.ath-earlier", { type: "button", onclick: (e) => { spine.classList.add("all"); e.currentTarget.remove(); } }, (steps.length - SHOW === 0 ? "Show the spark" : `Show ${plural(steps.length - SHOW, "earlier refinement")} and the spark`)) : null;
  return h("article.ath-codex.ath-read", { style: `--c:${css(PAL[g.index % PAL.length])}` },
    h("p.ath-eyebrow", null, groupChip(i, g, reopen), h("span", null, "Sparked " + fmt(i.created))),
    h("h2", { tabindex: "-1" }, i.title),
    /* who wrote it, kept only where it tells you something: typed by you, or proposed to you (never passed off as yours) */
    pv.kind !== "imported" ? h("div.ath-meta", null, h("span.ath-pv." + pv.kind, null, pv.kind === "typed" ? "Typed by you" : "Proposed by " + ((author(i.by) || {}).label || "an AI"))) : null,
    ...words, nextLine,
    h("section.ath-now", null, h("h3", null, "Where it stands"), stand),
    h("section", null, h("h3", null, "What it became"), thread, spine, earlier),
    rel.length ? h("section", null, h("h3", null, "Connected"), h("div.ath-rel", null, ...rel.map((e) => { const o = e.a === k ? e.b : e.a; return h("button", { type: "button", style: `--c:${css(nodes[o].color)};--w:${Math.round(Math.min(1, e.w * 1.8) * 100)}%`, onclick: () => go("idea/" + encodeURIComponent(live[o].id), true) }, h("i"), h("span", null, h("b", null, live[o].title), h("small", null, reason(e))), h("u")); }))) : null,
    h("details.ath-more", null, h("summary", null, h("span", null, "More"), h("small", null, "Link it, tags, other places, where it came from")),
      others.length ? h("section", null, h("h3", null, "Link it to another idea"), h("div.ath-add", null, pick, h("button.btn.quiet.small", { type: "button", onclick: link }, "Link"))) : null,
      (i.tags || []).length ? h("section", null, h("h3", null, "Tags"), h("div.ath-tags", null, ...i.tags.map((t) => h("button.ath-tag", { type: "button", onclick: () => { closeRecord(); openFind("\"" + t + "\""); } }, nice(t))))) : null,
      men.length ? h("section", null, h("h3", null, "Places it names"), h("div.ath-tags", null, ...men.map((p) => h("a.ath-tag.go", { href: p.ext ? p.route : "../../" + p.route }, p.name + " →")))) : null,
      chron.length && /\bhistor/i.test([i.title, i.body, ...(i.tags || [])].join(" ")) ? h("section", null, h("h3", null, "In the same sky"), h("button.ath-jump", { type: "button", onclick: () => go("chronicle", true) }, h("b", null, "The Chronicle"), h("span", null, `${chron.length} moments of cause and consequence, ${chron[0].short} to ${chron[chron.length - 1].short} →`))) : null,
      h("section", null, h("h3", null, "Take it to another place"), h("div.ath-tags", null,
        ...[["foundry", "Foundry"], ["observatory", "Observatory"], ["forge", "Forge"], ["hearth", "Hearth"], ["bastion", "Bastion"]].map(([pillar, label]) =>
          h("button.ath-tag.go", { type: "button", onclick: () => {
            try { sessionStorage.setItem("prometheus.handoff", JSON.stringify({ pillar, title: i.title, text: i.body, ideaId: i.id })); } catch (e) { /* storage optional */ }
            emit("idea.routed", i.id, `${i.title} → ${label}`); location.href = `../${pillar}/`; } }, label + " →")))),
      h("section", null, h("h3", null, "In the Library"), h("button.ath-jump", { type: "button", onclick: () => go("library/" + encodeURIComponent(i.id), true) }, h("b", null, "Open in the Library"), h("span", null, "Its theme, status, next step and related ideas, beside everything else."))),
      h("section.ath-prov", null, h("h3", null, "Where this comes from"), h("p", null, pv.label + "."), pv.kind === "imported" ? h("p", null, "It came in from your conversations, not typed here. What you add is marked as yours.") : null,
        !noteOf(i) && kw(i.body) ? h("p.ath-kw", null, h("em", null, "Key words that came in with it: "), kw(i.body)) : null,
        ...kwSteps.map((c) => h("p.ath-kw", null, h("em", null, `Key words, ${fmt(c.date)}: `), kw(c.text))),
        i.strength ? h("p", null, `How strong it looked when it came in: ${i.strength} of 100.`) : null,
        h("p", null, "Kept in this browser only."))),
    h("div.ath-actions", null,
      res ? h("button.btn.quiet.small", { type: "button", onclick: () => { const snap = snapshot(); i.lastResurfaced = TODAY; save(); paintChrome(); showIdea(k, true); toast("Seen. It will come back in 30 days.", 9000, () => restore(snap, "Taken back.", reopen)); } }, "Seen · resurface later") : null,
      h("button.btn.quiet.small", { type: "button", onclick: () => { i.archived = true; save(); emit("idea.archived", i.id, i.title); closeRecord(); rebuild(); const id = i.id; toast("Archived. Still in the Index.", 7000, () => { all = S.list("ideas"); const back = all.find((x) => x.id === id); if (back) { back.archived = false; save(); rebuild(); } }); } }, "Archive")));
}
/* The group an idea sits in. When its own tags name the group, it is said plainly; when the sky only put it near its closest
   relative (a new idea with no tags; a lamp near "Infrastructure"), it says "Not filed yet" and one tap files it under the group you pick. */
function groupChip(i, g, reopen) {
  const own = new Set(tagsOf(i)); if (g.tag && own.has(g.tag)) return h("span.ath-group", null, h("i"), g.name);
  const seen = new Set(), opts = groups.list.filter((x) => x.tag && x.members.length > 1 && !seen.has(x.tag) && seen.add(x.tag)).sort((a, b) => a.name.localeCompare(b.name));
  if (!opts.length) return h("span.ath-group", null, h("i"), "Not filed yet");
  const sel = h("select", { "aria-label": "File this idea under a group" }, h("option", { value: "" }, "Not filed yet · choose a group"), ...opts.map((x) => h("option", { value: x.tag }, x.name)));
  sel.addEventListener("change", () => { const t = sel.value; if (!t) return; if (!permitted()) { sel.value = ""; return toast("Unlock Prometheus to save."); }
    const snap0 = snapshot(), l = S.list("ideas"), x = l.find((r) => r.id === i.id); if (!x) return; x.tags = [...(x.tags || []), t]; S.set("ideas", l); rebuild(); reopen(); blip();
    toast(`Filed under ${nice(t)}.`, 9000, () => restore(snap0, "Taken back. It is not filed.", reopen)); });
  return h("label.ath-group.guess", null, h("i"), sel);
}
function showIdea(k, keep, to) {
  if (!live[k]) return; if (st.t < 1 && nodes[k].born > st.t) { stop(); setT(1); }
  st.sel = { kind: "idea", id: live[k].id }; remember(live[k].id); if (st.mode === "sky") sky.focus("idea", k); openSheet("idea", codex(k), to || (keep ? st.snap : sheetEl.hidden ? "half" : st.snap)); if (!keep) tick();
}

/* ---- the chronicle ---- */
const yearShort = (y) => (y == null ? "" : y < 0 ? `${-y} BCE` : y < 1000 ? `${y} CE` : String(y));
const yearText = (y) => (y < 0 ? `${-y} BCE` : `${y}`);
function eventCard(k) {
  const e = chron[k], src = String(e.source || ""), cut = src.indexOf(" — http"), url = cut >= 0 ? src.slice(cut + 3) : "", flow = (label, text, main) => h("div.ath-step" + (main ? ".main" : ""), null, h("b", null, label), h("p", null, text));
  return h("article.ath-codex.ev", null,
    h("p.ath-eyebrow", null, h("span.ath-chip", null, e.civilization || "History"), h("span", null, e.date || "")),
    h("h2", { tabindex: "-1" }, e.name),
    h("div.ath-flow", null, flow("Cause", e.cause), flow("Event", e.event, true), flow("Consequence", e.consequence)),
    /* where and when (2026-11-24, Gemini ATH-GEM-06): the place, a map, the exact span and where the dating comes from */
    e.where ? h("section.ath-where", null, h("h3", null, "Where and when"),
      h("p", null, `${e.where.place}${e.span && e.span.start != null ? " · " + yearText(e.span.start) + (e.span.end != null && e.span.end !== e.span.start ? " to " + yearText(e.span.end) : "") : ""} `,
        Number.isFinite(+e.where.lat) && Number.isFinite(+e.where.lon) ? h("a", { href: `https://www.openstreetmap.org/?mlat=${+e.where.lat}&mlon=${+e.where.lon}#map=6/${+e.where.lat}/${+e.where.lon}`, target: "_blank", rel: "noopener" }, "Map ↗") : null),
      e.span && e.span.note ? h("p.ath-note", null, e.span.note) : null,
      e.span && /^https:\/\//.test(e.span.url || "") ? h("p", null, h("a", { href: e.span.url, target: "_blank", rel: "noopener" }, "Where the dating comes from ↗")) : null) : null,
    (e.evidence_quotes || []).length ? h("section", null, h("h3", null, "In the source's own words"), ...e.evidence_quotes.map((q) => h("blockquote", null, q))) : null,
    h("section.ath-prov", null, h("h3", null, "Where this comes from"), src ? h("p", null, cut >= 0 ? src.slice(0, cut) + " " : src, url ? h("a", { href: url, target: "_blank", rel: "noopener" }, "Open the article ↗") : null) : null,
      pack ? h("p", null, `Research pack ${pack.pack}, ${fmt(pack.asOf)}: compiled by an AI contributor, not written by you. ${(pack.notes || [])[2] || ""}`) : null),
    h("div.ath-actions", null, h("button.btn.quiet.small", { type: "button", disabled: k === 0, onclick: () => go("event/" + chron[k - 1].id, true) }, "← Earlier"), h("button.btn.quiet.small", { type: "button", disabled: k === chron.length - 1, onclick: () => go("event/" + chron[k + 1].id, true) }, "Later →")));
}
function showEvent(k, open) {
  if (!chron[k]) return; st.sel = open ? { kind: "event", id: chron[k].id } : st.sel; railAt = k; sky.focus("event", k);
  [...rail.children].forEach((c, i) => c.classList.toggle("on", i === k)); const card = rail.children[k];
  if (card && Math.abs(card.offsetLeft + card.offsetWidth / 2 - rail.scrollLeft - rail.clientWidth / 2) > 12) { railQuiet = performance.now() + 700; rail.scrollTo({ left: card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2, behavior: CALM ? "auto" : "smooth" }); }
  if (open) { openSheet("event", eventCard(k), sheetEl.hidden ? "half" : st.snap); tick(); }
}
let railQuiet = 0, railAt = -1;
function rideTo(k) { if (!chron[k]) return sky.flyHome("chronicle"); railAt = k; showEvent(k, false); }
function paintRail() {
  rail.replaceChildren(...chron.map((e, k) => h("button.ath-era", { type: "button", role: "listitem", onclick: () => go("event/" + e.id, !!st.sel) }, h("time", null, e.date || ""), h("b", null, e.name), h("small", null, e.civilization || ""))));
}
rail.addEventListener("scroll", () => { if (performance.now() < railQuiet || st.mode !== "chronicle" || st.sel) return; requestAnimationFrame(() => {
  const mid = rail.scrollLeft + rail.clientWidth / 2; let best = 0, bd = 1e9; [...rail.children].forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
  if (best !== railAt) { railAt = best; sky.focus("event", best); [...rail.children].forEach((c, i) => c.classList.toggle("on", i === best)); } }); }, { passive: true });
async function loadChronicle() {
  let entries = [];
  try { const r = await fetch("data/cause-event-consequence.json"); pack = await r.json(); entries = pack.entries || []; }
  catch (e) { pack = null; entries = (window.ATHENAEUM_HISTORY || []).map((x, i) => { const p = String(x.chain || "").split(" → "); return { id: "h" + i, name: x.title, civilization: x.author, date: "", cause: p[0] || "", event: p[1] || x.title, consequence: p[2] || "", source: "", evidence_quotes: [] }; }); }
  chron = arm(entries); chron.forEach((e) => { e.short = yearShort(e.year); }); sky.setChron(chron); paintRail(); paintChrome(); if (/^#event\//.test(location.hash)) route(true); else if (st.mode === "chronicle" && !st.sel) rideTo(0);
}

/* ---- capture ---- */
function capture() {
  const tally = new Map(); for (const i of live) for (const t0 of i.tags || []) { const t = String(t0).trim().toLowerCase().replace(/\s+/g, "-"); if (t) tally.set(t, (tally.get(t) || 0) + 1); }   // "AI" and "ai" are one tag (Muse, 12 Dec 2026: + AI showed twice)
  const title = h("input", { name: "title", required: true, maxlength: "120", placeholder: "Name it", "aria-label": "Title" }), body = h("textarea", { name: "body", required: true, maxlength: "2000", rows: "5", placeholder: "The idea, in your words", "aria-label": "The idea" }), tags = h("input", { name: "tags", maxlength: "120", placeholder: "tags, separated by commas", "aria-label": "Tags" }), why = h("input", { name: "why", maxlength: "240", placeholder: "Why it matters (optional)", "aria-label": "Why it matters" }), status = h("select", { name: "status", "aria-label": "Status" }, ...[["live", "Still thinking"], ["parked", "Set aside"], ["merged", "Merged into another"], ["done", "Built"]].map(([v, x]) => h("option", { value: v }, x)));
  try { const hand = JSON.parse(sessionStorage.getItem("prometheus.handoff") || "null"); if (hand && hand.pillar === "athenaeum" && hand.text) { sessionStorage.removeItem("prometheus.handoff"); title.value = String(hand.text).slice(0, 120); body.value = String(hand.text).slice(0, 2000); } } catch (e) { /* nothing was handed over */ }   // words typed on the hub ("idea: ...") arrive here, still to be kept by hand
  const form = h("form.ath-form", { onsubmit: (e) => { e.preventDefault(); const t = title.value.trim(), b = body.value.trim(); if (!t) return need(title, "Name the idea first"); if (!b) return need(body, "Write the idea itself: it is what gets kept");
    if (!permitted()) return toast("Unlock Prometheus to save.");
    let rec;
    try { rec=captureIdea(S,knowledge(),{title:t,body:b,tags:tags.value,why:why.value,status:status.value},TODAY); }
    catch(e) { toast(e.message); title.focus(); return; }
    emit("idea.captured", rec.id, rec.title); st.cluster = -1; stop(); setT(1); rebuild(); const k = live.findIndex((x) => x.id === rec.id); st.pushed = false; history.replaceState(null, "", location.pathname + location.search + "#idea/" + encodeURIComponent(rec.id)); routed = null; setMode("sky", true); showIdea(k, false, "half"); sky.ignite(k); blip();
    const g = groups.list[groups.of[k]], where = g && g.members.length > 1 && g.tag && tagsOf(live[k]).includes(g.tag) ? ` in the ${g.name} constellation` : "";
    toast(`Kept. A new star${where}, dated today.`, 9000, () => { S.remove("ideas", rec.id); rebuild(); closeRecord(); toast("Taken back. Nothing was kept."); }); } },
    h("label", null, h("span", null, "Name it"), title), h("label", null, h("span", null, "The idea, in your words"), body),
    h("details.ath-more", null, h("summary", null, h("span", null, "More"), h("small", null, "Why it matters, tags, where it stands")),
      h("label", null, h("span", null, "Why it matters"), why), h("div.ath-two", null, h("label", null, h("span", null, "Tags"), tags), h("label", null, h("span", null, "Where it stands"), status)),
      tally.size ? h("div.ath-tags", null, ...[...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => h("button.ath-tag", { type: "button", onclick: () => { const cur = tags.value.split(",").map((x) => x.trim()).filter(Boolean); if (!cur.includes(t)) cur.push(t); tags.value = cur.join(", "); } }, "+ " + nice(t)))) : null),
    h("button.btn.ath-gold", { type: "submit" }, "Keep it"), h("small", null, "Dated today and kept in this browser, marked as yours. It becomes a star."));
  return h("article.ath-codex.ath-read", null, h("p.ath-eyebrow", null, h("span", null, "A new idea")), h("h2", { tabindex: "-1" }, "Catch it before it goes."), form);
}

/* ---- index: every idea as a list (also the way in when the sky cannot start) ---- */
function paintIndex() {
  const q = h("input", { id: "a-q", type: "search", value: st.q, placeholder: "Search ideas and refinements", "aria-label": "Search ideas and refinements", oninput: (e) => { st.q = e.target.value; list.replaceChildren(...rows()); applyDim(); } });
  const sorts = [["new", "Newest"], ["strong", "Strongest"], ["deep", "Most refined"], ["az", "A to Z"]], by = { new: (a, b) => b.created.localeCompare(a.created), strong: (a, b) => (b.strength || 0) - (a.strength || 0), deep: (a, b) => b.chain.length - a.chain.length, az: (a, b) => a.title.localeCompare(b.title) };
  /* the register: era volumes and the archive's span, counted from the records themselves */
  const srcSet = st.archived ? all.filter((i) => i.archived) : live, eraOf = (d) => String(d || "").slice(0, 4), eraStats = new Map();
  for (const i of srcSet) { const y = eraOf(i.created); if (!y) continue; const e = eraStats.get(y) || { ideas: 0, refs: 0 }; e.ideas++; e.refs += (i.chain || []).length; eraStats.set(y, e); }
  const maxEra = Math.max(1, ...[...eraStats.values()].map((e) => e.ideas)), maxChain = Math.max(1, ...srcSet.map((i) => (i.chain || []).length));
  let first = null, last = null;
  for (const i of srcSet) for (const d of [i.created, ...(i.chain || []).map((c) => c.date)]) { if (!d) continue; if (!first || d < first) first = d; if (!last || d > last) last = d; }
  const folio = first ? h("p.ath-folio", null, h("b", null, plural(srcSet.length, "idea")), h("span", null, plural(srcSet.reduce((s, i) => s + (i.chain || []).length, 0), "refinement")), h("span", null, `kept ${fmt(first)} — ${fmt(last)}`), h("span", null, plural(eraStats.size, "era"))) : null;
  const rows = () => { const src = VAULT.search(srcSet, st.q).slice().sort(by[st.sort]);
    if (!src.length) return [h("p.empty", null, st.archived ? "Nothing is archived." : st.q ? "Nothing matches." : "No ideas yet. The + button keeps the first one.")];
    const card = (i) => { const k = live.findIndex((x) => x.id === i.id), c = k >= 0 ? css(nodes[k].color) : "#8b93a7";
      const d = new Date(String(i.created).slice(0, 10) + "T12:00:00"), dd = isNaN(d) ? "" : String(d.getDate()), my = isNaN(d) ? String(i.created || "") : d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }).replace(" ", " ’");
      return h("div.ath-row", { style: `--c:${c}` }, h("button.ath-rowmain", { type: "button", disabled: i.archived, onclick: () => go("idea/" + encodeURIComponent(i.id), !!st.sel) },
        h("span.ath-kept", null, h("i"), h("span.ath-kept-d", null, dd), h("em", null, my)),
        h("span", null, h("b", null, i.title), noteOf(i) ? h("small", null, noteOf(i)) : null, h("em", null, `${fmt(i.created)} · ${plural(i.chain.length, "refinement")}${i.strength ? " · strength " + i.strength : ""}`),
          i.chain.length ? h("span.ath-threadbar", null, h("i", { style: `width:${Math.max(3, Math.round((i.chain.length / maxChain) * 100))}%` })) : null)),
        i.archived ? h("button.btn.quiet.small", { type: "button", onclick: () => { i.archived = false; save("Restored to the sky."); rebuild(); } }, "Restore") : null); };
    if (st.sort !== "new") return src.map(card);
    const out = []; let year = null;
    for (const i of src) { const y = eraOf(i.created);
      if (y !== year) { year = y; const e = eraStats.get(y) || { ideas: 0, refs: 0 };
        out.push(h("div.ath-era-head", null, h("span.ath-era-year", null, y || "Undated"), h("span.ath-era-count", null, `${plural(e.ideas, "idea")} · ${plural(e.refs, "refinement")}`), h("span.ath-era-bar", null, h("i", { style: `width:${Math.round((e.ideas / maxEra) * 100)}%` })))); }
      out.push(card(i)); }
    return out; };
  const list = h("div.ath-list", null, ...rows()), arch = all.length - live.length;
  const resurfaceChip = h("button.ath-chip", {
    type: "button",
    title: "Surface a dormant idea older than 60 days (or press R)",
    onclick: () => resurfaceDormantGem(),
  }, "Resurface gem");
  fill(pageIndex, h("div.ath-pagehead", null, h("h2", null, st.archived ? "Archived" : "Every idea"), folio, q,
    h("div.ath-sorts", { role: "group", "aria-label": "Order" }, ...sorts.map(([id, n]) => h("button.ath-chip" + (st.sort === id ? ".on" : ""), { type: "button", "aria-pressed": String(st.sort === id), onclick: () => { st.sort = id; paintIndex(); } }, n)),
      resurfaceChip,
      arch || st.archived ? h("button.ath-chip" + (st.archived ? ".on" : ""), { type: "button", "aria-pressed": String(st.archived), onclick: () => { st.archived = !st.archived; paintIndex(); } }, `Archived ${arch}`) : null)), list);
}

/* ---- shelf: reading, and history added by hand ---- */
function paintShelf() {
  const seeded = new Set(chron.map((e) => String(e.event || "").toLowerCase())), mine = shelf.filter((b) => !(b.kind === "history" && seeded.has(String(b.title).toLowerCase()))).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
  const inChron = shelf.length - mine.length, cycle = { want: "reading", reading: "done", done: "want" };
  const form = h("form.ath-form", { id: "a-shelf-form", onsubmit: (e) => { e.preventDefault(); const f = e.target; if (!f.title.value.trim()) return need(f.title, "Give it a title");
    if (S.list("shelf").some((x) => x.title.toLowerCase() === f.title.value.trim().toLowerCase() && (x.author || "") === f.author.value.trim())) return need(f.title, "That is already on the shelf");   // Muse, 12 Dec 2026
    const rec = S.add("shelf", { title: f.title.value.trim(), author: f.author.value.trim(), kind: f.kind.value, status: f.status.value, chain: f.chain.value.trim() }); emit("shelf.added", rec.id, rec.title); shelf = S.list("shelf"); toast("Shelved."); paintShelf(); } },
    h("label", null, h("span", null, "Title"), h("input", { name: "title", required: true, maxlength: "140" })), h("label", null, h("span", null, "Author or source"), h("input", { name: "author", maxlength: "80" })),
    h("div.ath-two", null, h("label", null, h("span", null, "Kind"), h("select", { name: "kind" }, ...["book", "article", "history", "video", "other"].map((x) => h("option", null, x)))), h("label", null, h("span", null, "Status"), h("select", { name: "status" }, ...["want", "reading", "done"].map((x) => h("option", null, x))))),
    h("label", null, h("span", null, "Cause → event → consequence (for history)"), h("input", { name: "chain", maxlength: "240", placeholder: "Cause … → Event … → Consequence …" })), h("button.btn", { type: "submit" }, "Shelve it"));
  fill(pageShelf, h("div.ath-pagehead", null, h("h2", null, "Reading and history")),
    h("div.ath-list", null, ...(mine.length ? mine.map((b) => h("div.ath-row.shelf", null, h("span.ath-rowmain", null, h("span", null, h("b", null, b.title), b.author ? h("small", null, b.author) : null, b.chain ? h("em", null, b.chain) : null)),
      h("button.ath-chip.on", { type: "button", title: "Tap to change", "aria-label": `Status ${b.status}. Tap to change.`, onclick: () => { S.update("shelf", b.id, { status: cycle[b.status] || "want" }); shelf = S.list("shelf"); paintShelf(); } }, `${b.kind} · ${b.status}`),
      h("button.ath-chip", { type: "button", "aria-label": `Take ${b.title} off the shelf`, onclick: () => { const all = S.list("shelf"), at = all.findIndex((x) => x.id === b.id); S.remove("shelf", b.id); shelf = S.list("shelf"); paintShelf();   // an item can come off again (Muse, 12 Dec 2026), with Undo
        toast("Taken off the shelf", 6000, () => { const now = S.list("shelf"); if (!now.some((x) => x.id === b.id)) { now.splice(Math.min(at, now.length), 0, b); S.set("shelf", now); shelf = S.list("shelf"); paintShelf(); } }); } }, "×"))) : [h("p.empty", null, "Nothing shelved by hand yet.")])),
    inChron ? h("button.ath-jump", { type: "button", onclick: () => go("chronicle", true) }, h("b", null, `${inChron} history entries`), h("span", null, "live in the Chronicle, each with its cause and consequence →")) : null,
    h("h3.ath-sub", null, "Shelve something"), form);
}

/* ---- backup, sound, about ---- */
function menu() {
  const s = stats(all, shelf, chron), snd = h("button.ath-chip" + (soundOn() ? ".on" : ""), { type: "button", "aria-pressed": String(soundOn()), onclick: () => { setSound(!soundOn()); snd.classList.toggle("on", soundOn()); snd.setAttribute("aria-pressed", String(soundOn())); snd.textContent = soundOn() ? "Sound on" : "Sound off"; } }, soundOn() ? "Sound on" : "Sound off");
  return h("article.ath-codex", null, h("p.ath-eyebrow", null, h("span", null, "Athenaeum")), h("h2", { tabindex: "-1" }, "The idea, and everything it became."),
    h("p.ath-text.small", null, "Capture in seconds. Every refinement is appended with its date and never overwrites what came before. Ideas that share tags or words draw together by themselves; nothing here is sent anywhere to work that out."),
    h("section", null, h("h3", null, "Backup"), h("p", null, `${plural(s.ideas + s.archived, "idea")}, ${plural(s.refinements, "refinement")} and ${plural(s.shelf, "shelf entry").replace("entrys", "entries")} are in this browser.`),
      h("div.ath-actions", null, h("button.btn.small", { id: "export", type: "button", onclick: exportBackup }, "Export a backup"), h("button.btn.quiet.small", { id: "import", type: "button", onclick: importFile }, "Import a file")),
      h("small", null, "An import only adds: new ideas, and refinements you do not have yet. It never replaces or deletes.")),
    h("section", null, h("h3", null, "Feel"), h("div.ath-actions", null, snd, h("button.ath-chip", { type: "button", onclick: () => { closeRecord(); setMode("sky", true); play(); } }, "Replay the sky"))),
    h("section.ath-prov", null, h("h3", null, "Keys"), h("p", null, "Arrows turn the sky, + and − zoom, / searches, N captures, Esc closes."), h("p", null, h("a", { href: "https://github.com/jpavia10/prometheus-hub/tree/main/pillars/athenaeum" }, "Code and homework"))));
}
function exportBackup() { download(`athenaeum_${TODAY}.json`, S.dump()); toast("Backup saved to your downloads."); }
async function importFile() {
  const f = await pickFile(); if (!f) return; let inc; try { inc = JSON.parse(await f.text()); } catch (e) { return toast("That file is not readable as a backup."); }
  if (inc && inc.pillar && inc.pillar !== "athenaeum") return toast(`That is a ${inc.pillar} backup, not an Athenaeum one.`);
  const data = inc && inc.data && typeof inc.data === "object" ? inc.data : inc, ideasIn = Array.isArray(data) ? data : (data && data.ideas) || [], shelfIn = Array.isArray(data) ? [] : (data && data.shelf) || [];
  const merged = MERGE.mergeIdeas(S.list("ideas"), ideasIn), cur = S.list("shelf"), seen = new Set(cur.map((b) => String(b.title).toLowerCase())), newShelf = shelfIn.filter((b) => b && b.title && !seen.has(String(b.title).toLowerCase()));
  const same = ideasIn.length - merged.added - merged.updated;
  openSheet("import", h("article.ath-codex", null, h("p.ath-eyebrow", null, h("span", null, "Before anything changes")), h("h2", { tabindex: "-1" }, f.name),
    h("ul.ath-preview", null, h("li", null, h("b", null, merged.added), " new ", merged.added === 1 ? "idea" : "ideas", " would be added"), h("li", null, h("b", null, merged.updated), " would gain refinements or details"), h("li", null, h("b", null, Math.max(0, same)), " are already here, unchanged"), h("li", null, h("b", null, newShelf.length), " new shelf ", newShelf.length === 1 ? "entry" : "entries")),
    h("p.ath-text.small", null, "Nothing is replaced and nothing is deleted."),
    h("div.ath-actions", null, h("button.btn.small", { id: "import-go", type: "button", disabled: !(merged.added || merged.updated || newShelf.length), onclick: () => { S.set("ideas", merged.all); if (newShelf.length) S.set("shelf", cur.concat(newShelf)); emit("import.merged", "", f.name); closeRecord(); rebuild(); toast(`Merged: ${merged.added} new, ${merged.updated} updated.`); } }, "Merge it in"), h("button.btn.quiet.small", { type: "button", onclick: () => closeRecord() }, "Cancel"))), "half");
}

/* ---- search across everything here ---- */
function paintFound() {
  const q = findIn.value.trim().replace(/^"|"$/g, ""); st.q = q; applyDim();
  const has = (o) => JSON.stringify(o).toLowerCase().includes(q.toLowerCase()), I = q ? VAULT.search(live, q).slice(0, 8) : [], E = q ? chron.filter(has).slice(0, 6) : [], B = q ? shelf.filter((b) => b.kind !== "history" && has(b)).slice(0, 4) : [];
  fill(findOut, ...(!q ? [h("p.empty", null, "Type a word. Matching stars stay lit.")] : !(I.length + E.length + B.length) ? [h("p.empty", null, "Nothing here matches.")] : [
    I.length ? h("h3", null, "Ideas") : null, ...I.map((i) => h("button.ath-hit", { type: "button", onclick: () => { closeFind(true); go("idea/" + encodeURIComponent(i.id), !!st.sel); } }, h("b", null, i.title), h("small", null, `${fmt(i.created)} · ${plural(i.chain.length, "refinement")}`))),
    E.length ? h("h3", null, "Chronicle") : null, ...E.map((e) => h("button.ath-hit", { type: "button", onclick: () => { closeFind(true); go("event/" + e.id, !!st.sel); } }, h("b", null, e.name), h("small", null, `${e.date} · ${e.civilization}`))),
    B.length ? h("h3", null, "Shelf") : null, ...B.map((b) => h("button.ath-hit", { type: "button", onclick: () => { closeFind(true); go("shelf", true); } }, h("b", null, b.title), h("small", null, `${b.kind} · ${b.status}`)))]));
}
function openFind(q) { finder.hidden = false; document.body.classList.add("ath-finding"); findIn.value = q || ""; paintFound(); findIn.focus(); }
function closeFind(keep) { if (finder.hidden) return; finder.hidden = true; document.body.classList.remove("ath-finding"); if (!keep) { st.q = ""; applyDim(); } else { st.q = ""; applyDim(); } }
findIn.addEventListener("input", paintFound); findIn.addEventListener("keydown", (e) => { if (e.key === "Enter") { const first = findOut.querySelector(".ath-hit"); if (first) first.click(); } });
$("#ath-find").addEventListener("click", () => openFind("")); $("#ath-more").addEventListener("click", () => go("menu", !!st.sel));

/* ---- the room (22 Dec 2026, docs/architecture/PLACE.md): with no address the Athenaeum opens on its painting, the reading room, and
   every tool opens over it full screen as before. body.ath is the tools' look (app.css); body.ath-room is the room's (room.css). ---- */
let inRoom = !location.hash || location.hash === "#" || location.hash === "#room", roomY = 0;
function room(on) {
  if (on === inRoom && document.body.classList.contains(on ? "ath-room" : "ath")) return;
  if (!on && inRoom) roomY = scrollY || 0;
  inRoom = on; document.body.classList.toggle("ath", !on); document.body.classList.toggle("ath-room", on);
  sky.pause(on || ["questions", "index", "shelf", "library", "threads"].includes(st.mode));
  document.body.toggleAttribute("data-world-asleep", !on); try { if (window.PKWorld && PKWorld.pause) PKWorld.pause(!on); } catch (e) { /* the painting is optional */ }
  /* the sky measured itself while it was hidden (1 x 1): it measures again now that it shows, or it draws nothing (22 Dec 2026 probe) */
  if (on) requestAnimationFrame(() => scrollTo(0, roomY)); else { requestAnimationFrame(() => window.dispatchEvent(new Event("resize"))); if (st.mode === "sky" && sky.ok) sky.flyHome("sky"); }
  window.dispatchEvent(new CustomEvent("ath:room", { detail: { on } }));
}
const LAST = "prometheus.athenaeum.lastOpened";
function remember(id) { try { localStorage.setItem(LAST, JSON.stringify({ id, at: new Date().toISOString() })); } catch (e) { /* private mode */ } }
function lastOpened() { try { const r = JSON.parse(localStorage.getItem(LAST) || "null"); return r && r.id ? r : null; } catch (e) { return null; } }
$("#ath-room").addEventListener("click", () => go("", true));

/* ---- where am I: modes and the address ---- */
function setMode(m, quiet) {
  if (!sky.ok && (m === "sky")) m = "index";
  const changed = st.mode !== m; st.mode = m; document.body.dataset.mode = m; modes.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.mode === m)));
  pageIndex.hidden = m !== "index"; pageShelf.hidden = m !== "shelf"; pageLib.hidden = m !== "library"; pageThreads.hidden = m !== "threads"; rail.hidden = m !== "chronicle"; timebar.hidden = m !== "sky"; hud.hidden = m !== "sky"; spark.hidden = m === "shelf" || m === "chronicle" || m === "questions" || m === "threads";
  sky.pause(inRoom || m === "questions" || m === "index" || m === "shelf" || m === "library" || m === "threads"); sky.setArm(m === "chronicle");
  if (changed || !quiet) { if (m === "sky") { sky.flyHome("sky"); } if (m === "chronicle") { stop(); setT(1); rideTo(Math.max(0, railAt)); } }
  if (m === "index") paintIndex(); if (m === "shelf") paintShelf(); if (m === "library") paintLib(); if (m === "threads") paintThreads(pageThreads, { h, fill, fmt, go: (x, r) => go(x, r), threadId: st.threadId || null });
}
/* The knowledge layer (js/knowledge-api.mjs, docs/architecture/ATHENAEUM-KNOWLEDGE.md): the vault, the curated library, world history,
   the research packs, the question catalog and the owner's route decisions, opened on demand and rebuilt when any of them changes.
   A model that cannot be built leaves the library exactly as it was (it is never half-shown). */
let KN = null, KNkey = "", KNbad = false;
function knowledge() {
  const reviews = S.list("reviews"), key = all.length + ":" + all.reduce((n, i) => n + ((i.chain || []).length), 0) + ":" + reviews.length;
  if (KNbad && KNkey === key) return null;
  if (!KN || KNkey !== key) {
    KNkey = key;
    try { KN = openKnowledge({ vault: all, curated: window.ATHENAEUM_CURATED || [], history: (window.PK_HISTORY && window.PK_HISTORY.entries) || [], research: window.ATHENAEUM_REALWORLD || {}, reviews }); KNbad = false; }
    catch (e) { KN = null; KNbad = true; console.warn("[athenaeum] knowledge layer unavailable:", e && e.message); }
  }
  return KN;
}
/* A decision on a question route: appended to Athenaeum's own reviews, never edited (an undo is a new decision). */
function reviewRoute(relation, status, reason) {
  const K = knowledge(); if (!K) return;
  try { const row = K.review(relation, status, reason); S.add("reviews", row); toast(status === "confirmed" ? "Kept." : status === "rejected" ? "Set aside. It stays on record." : "Back to proposed."); }
  catch (e) { toast(e.message); }
  paintLib();
}
function paintLib() { paintLibrary(pageLib, { knowledge, reviewRoute, h, fill, fmt, toast, calm: CALM, permalink: (id) => { const u = location.origin + location.pathname + "#library/" + encodeURIComponent(id); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast("Link copied."), () => toast(u, 6000)); }, go: (x, r) => go(x, r === undefined ? !!st.sel : r), PILLARS, st, live, chron, shelf, today: TODAY, addQuote: (t, who) => { const rec = S.add("shelf", { title: t, author: who, kind: "quote", status: "done", chain: "" }); emit("shelf.added", rec.id, rec.title); shelf = S.list("shelf"); toast("Quote kept."); paintLib(); } }); }
function closeRecord() { if (st.pushed) { st.pushed = false; history.back(); return; } go(st.mode, true); }
function go(hash, replace) { const url = location.pathname + location.search + (hash ? "#" + hash : ""); if (replace) history.replaceState(history.state, "", url); else { history.pushState({ ath: 1 }, "", url); st.pushed = true; } route(); }
// The desk borrows this app's knowledge snapshot and its existing editors.
// The investigation (question, reading, pin, clippings and notes) is saved on this device while Prometheus is unlocked (V4.2).
const deskRoot=$("#questions"), shell=document.querySelector(".shell");
let desk, openingDesk=0;
const permitted=()=>{
  try{return !document.getElementById("pk-lock") &&
    (!localStorage.getItem("prometheus.lock.hash")||sessionStorage.getItem("prometheus.lock.open")==="1");}
  catch{return false;}
};
function leaveDesk(clear=false){
  openingDesk++;
  desk?.hide(clear);deskRoot.hidden=true;shell.inert=false;
  if(clear){KN=null;KNbad=false;}
}
async function enterDesk(){
  const token=++openingDesk;
  stop();closeFind();hideSheet();st.sel=null;setMode("questions",true);
  shell.inert=true;sky.pause(true);deskRoot.hidden=false;
  if(!permitted()){
    desk?.hide(true);deskRoot.hidden=false;
    deskRoot.replaceChildren(h("p",null,"Unlock Prometheus to read your ideas."),h("a",{href:"../../"},"Return to the city"));
    return;
  }
  try{
    const {createDesk}=await import("./question-desk.mjs");
    if(token!==openingDesk||!permitted())return;
    desk ||= createDesk({root:deskRoot,h,knowledge,go,permitted});
    desk.show();
  }catch{
    if(token!==openingDesk)return;
    deskRoot.replaceChildren(h("p",null,"The question catalog is unavailable."),h("a",{href:"#library"},"Open Library"));
  }
}
function guardDesk(){
  if(!permitted()){
    if(desk)leaveDesk(true);
    if(location.hash==="#questions")enterDesk();
  }else if(location.hash==="#questions"&&!deskRoot.querySelector(".qd-layout"))enterDesk();
}
addEventListener("pk:lock",guardDesk);
addEventListener("storage",e=>{
  if(!e.key||e.key==="prometheus.lock.hash")guardDesk();
  if(e.key?.startsWith("prometheus.athenaeum.")&&location.hash==="#questions"&&permitted()){
    desk?.hide();rebuild();enterDesk();
  }
});
new MutationObserver(guardDesk).observe(document.body,{childList:true});
addEventListener("pageshow",e=>{if(e.persisted)guardDesk();});
let firstRoute = true;
function route(force) {
  const raw = location.hash.replace(/^#/, ""); if (!force && raw === routed) return; routed = raw; const [a, b] = raw.split("/");
  if (!raw || raw === "room") { if (st.mode === "questions") leaveDesk(); stop(); closeFind(); st.sel = null; hideSheet(); return room(true); }
  const fromRoom = inRoom || firstRoute; firstRoute = false;   /* the gold button, a shelf card or a link: the idea opens as a page to read */
  room(false);
  if (raw === "questions") { enterDesk(); return; }
  if (st.mode === "questions") leaveDesk();
  if (a === "idea" && b) { const k = live.findIndex((i) => i.id === decodeURIComponent(b)); if (k >= 0) { if (st.mode !== "index" || !sky.ok) setMode(sky.ok ? "sky" : "index", true); return showIdea(k, false, fromRoom && !wide() ? "full" : undefined); } }
  if (a === "event" && b) { const k = chron.findIndex((e) => e.id === b); if (k >= 0) { setMode("chronicle", true); return showEvent(k, true); } if (!chron.length) return; }
  if (a === "new") { if (st.mode !== "index") setMode("sky", true); st.sel = { kind: "new" }; sky.focus(null); openSheet("new", capture(), "full"); setTimeout(() => { const t = sheetBody.querySelector("input"); if (t) t.focus(); }, CALM ? 0 : 350); return; }
  if (a === "library") { st.lib = st.lib || {}; if (b) { st.libFocus = decodeURIComponent(b); st.lib.q = ""; st.lib.theme = st.lib.status = st.lib.kind = st.lib.month = st.lib.tag = ""; } st.sel = null; hideSheet(); if (st.mode !== "library") setMode("library", true); else paintLib(); return; }
  if (a === "threads" || a === "thread") { st.threadId = a === "thread" && b ? decodeURIComponent(b) : null; st.sel = null; hideSheet(); if (st.mode !== "threads") setMode("threads", true); else paintThreads(pageThreads, { h, fill, fmt, go: (x, r) => go(x, r), threadId: st.threadId }); return; }
  if (a === "menu") { st.sel = { kind: "menu" }; return openSheet("menu", menu(), "half"); }
  const had = st.sel; st.sel = null; hideSheet(); const m = ["chronicle", "index", "shelf", "library", "threads"].includes(a) ? a : "sky";
  if (m !== st.mode) setMode(m); else if (had) { if (m === "sky") sky.flyHome("sky"); else if (m === "chronicle") rideTo(Math.max(0, railAt)); }
  if (m === "sky" && sky.ok && !CALM && live.length > 1 && !st.arrived) { st.arrived = true; let seen = false; try { seen = sessionStorage.getItem("prometheus.athenaeum.arrived") === "1"; sessionStorage.setItem("prometheus.athenaeum.arrived", "1"); } catch (e) { /* fine */ } if (!seen) play(true); }
}
window.addEventListener("popstate", () => { st.pushed = !!(history.state && history.state.ath); route(); }); window.addEventListener("hashchange", () => route());
window.addEventListener("resize", () => { if (!sheetEl.hidden) snap(st.snap); });
function resurfaceDormantGem() {
  if (!live.length) return toast("No ideas yet to resurface.");
  const cutoff = Date.now() - 60 * 864e5;
  const old = live.filter((i) => {
    const t = new Date(String(i.created || "").slice(0, 10) + "T12:00:00").getTime();
    return Number.isFinite(t) && t <= cutoff;
  });
  const pool = old.length ? old : live;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  toast(`Resurfaced dormant gem: ${pick.title}`);
  go("idea/" + encodeURIComponent(pick.id), !!st.sel);
}

document.addEventListener("keydown", (e) => {
  if (st.mode === "questions") {
    if (e.key === "Escape" && permitted() && !e.defaultPrevented) desk?.escape();
    return;
  }
  if (e.key === "Escape") { if (!finder.hidden) return closeFind(); if (st.sel) return closeRecord(); }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "") || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key; if (k === "/") { e.preventDefault(); openFind(""); } else if (k === "n" || k === "N") { e.preventDefault(); go("new", !!st.sel); }
  else if (k === "r" || k === "R") { e.preventDefault(); resurfaceDormantGem(); }
  else if (st.mode === "sky" || st.mode === "chronicle") { if (k === "ArrowLeft") sky.nudge(-.18, 0); else if (k === "ArrowRight") sky.nudge(.18, 0); else if (k === "ArrowUp") sky.nudge(0, .12); else if (k === "ArrowDown") sky.nudge(0, -.12); else if (k === "+" || k === "=") sky.nudge(0, 0, .85); else if (k === "-" || k === "_") sky.nudge(0, 0, 1.18); else return; e.preventDefault(); hint.classList.add("gone"); }
});

/* ---- open ---- */
rebuild(); setT(1); setMode(sky.ok ? "sky" : "index", true); route(true); loadChronicle();
setTimeout(() => { if (live.length) hint.classList.add("gone"); }, 9000);
window.__ath = { sky, st, get live() { return live; }, get all() { return all; }, get shelf() { return shelf; }, get nodes() { return nodes; }, get chron() { return chron; }, get edges() { return edges; }, get groups() { return groups; }, get inRoom() { return inRoom; }, today: TODAY, palette: PAL, go, setT, play, rebuild, openFind, exportBackup, importFile, lastOpened, ready: true };
window.dispatchEvent(new Event("ath:ready"));
