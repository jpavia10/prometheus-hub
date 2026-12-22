/* Mythos's room (22 Dec 2026, docs/architecture/PLACE.md): the two games first, large, right under the painting; then the desk's own
   things. This file puts the page's existing tools in order and stocks the shelves; the wall, the beats, the songs, the archive and the
   Living Table are app.js, archive.js, draft.js and table*.js as they were. It reads when each game was last saved, and nothing else
   about them. */
(function () {
  "use strict";
  const PK = window.PK, X = window.MYTHOS_SCENE, M = window.MYTHOS; if (!PK || !PK.place || !X || !M) return;
  const { h } = PK, $ = (s, r) => (r || document).querySelector(s), still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- the doors remember when you were last there ---------- */
  function ago(ms) { const d = new Date(ms), n = new Date(); if (!(ms > 0) || isNaN(d) || ms > Date.now() + 864e5) return null; const k = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return k <= 0 ? "today" : k === 1 ? "yesterday" : k < 7 ? `${k} days ago` : "on " + d.toLocaleDateString("en-US", { month: "long", day: "numeric", ...(d.getFullYear() === n.getFullYear() ? {} : { year: "numeric" }) }); }
  const saved = { "highwater/": () => { const s = JSON.parse(localStorage.getItem("prometheus.mythos.highwater.v1") || "null"); return s && s.format === "highwater" ? +s.at : 0; }, "fort/": () => { const s = JSON.parse(localStorage.getItem("prometheus.mythos.fort.v1") || "null"); return s && s.v === 1 && s.at ? Date.parse(s.at) || +s.at : 0; } };
  function doors() { for (const [href, when] of Object.entries(saved)) { const a = $(`a.my-fort[href="${href}"]`); if (!a) continue; let w = null; try { w = ago(when()); } catch (_) { w = null; } const go = $(".place-go", a); let l = $(".my-last", a); if (!w) { if (l) l.remove(); continue; } if (!l) { l = h("em.my-last"); $(".my-fort-t b", a).after(l); } l.textContent = `You were here ${w}`; go.textContent = "Keep playing"; } }
  doors(); addEventListener("pageshow", doors); addEventListener("storage", doors);

  /* ---------- the desk, in order: chords live with the songs, the five acts' picture with the beats ---------- */
  const songs = $("#my-pane-motifs"), chords = $("#my-studio-v2"), frets = $(".pk-cockpit-deck"), beats = $("#my-pane-arcs");
  if (songs && frets) { const k = $(".pk-cp-kicker", frets), l = $(".pk-cp-live", frets); if (k) k.textContent = "Tap a chord to hear it"; if (l) l.remove(); frets.classList.add("span-12"); songs.append(frets); }
  if (songs && chords) { chords.removeAttribute("style"); chords.classList.add("span-12"); songs.append(chords); }
  const acts = h("div.glass.span-12.my-actsbox", null, h("h2", null, "Your story so far"), h("p.sub", null, "The five acts, lit where you have a beat, with your pages round the middle."), h("div.my-ring")); if (beats) beats.append(acts);
  window.MYTHOS_STAGE_MOUNT = (o) => PK.inset($(".my-ring", acts), o);

  /* ---------- the shelves ---------- */
  const TILE = { table: 0, write: 1, beats: 2, songs: 3, wall: 4, archive: 5, covers: 6, craft: 7, publish: 8, texts: 9, copyright: 10 };
  let pic = null; const pictures = () => pic || (pic = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "shelf.webp"; }));
  const tile = (k) => ({ sig: "t" + k, draw: (g, w, ht) => { g.fillStyle = "#14102a"; g.fillRect(0, 0, w, ht); pictures().then((p) => { if (p) { const n = TILE[k]; g.imageSmoothingQuality = "high"; g.drawImage(p, (n % 6) * 300, Math.floor(n / 6) * 300, 300, 300, 0, 0, w, ht); } }); } });
  /* one of his own pages, as a page: its first letter and its first lines */
  const leaf = (e) => ({ sig: e.id + (e.updated || "") + (e.title || "").length + (e.body || "").length, draw: (g, w, ht) => {
    const r = PK.ink.rand([...String(e.id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 5)), b = g.createLinearGradient(0, 0, w, ht); b.addColorStop(0, "#f0ddb8"); b.addColorStop(0.6, "#e2c795"); b.addColorStop(1, "#c79f68"); g.fillStyle = b; g.fillRect(0, 0, w, ht); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * ht, q = 20 + r() * 80, s = g.createRadialGradient(x, y, 0, x, y, q); s.addColorStop(0, r() < 0.5 ? "rgba(140,92,40,.08)" : "rgba(255,244,214,.12)"); s.addColorStop(1, "rgba(140,92,40,0)"); g.fillStyle = s; g.fillRect(x - q, y - q, q * 2, q * 2); }
    const f = 'Georgia, "Noto Serif", serif', m = w * 0.1, text = String(e.body || e.title || "").replace(/\s+/g, " ").trim(), first = text[0] || "·"; g.fillStyle = "#6a3fa0"; g.font = `400 ${w * 0.34}px ${f}`; g.textBaseline = "alphabetic"; const fs = w * 0.072, lh = fs * 1.42; g.fillText(first, m, ht * 0.17 + lh * 2); const ind = m + g.measureText(first).width + w * 0.03; g.fillStyle = "#3a2413"; g.font = `500 ${fs}px ${f}`; let y = ht * 0.17, line = "", row = 0; const put = () => { g.fillText(line, row < 3 ? ind : m, y); y += lh; row++; line = ""; };
    for (const word of text.slice(1).split(" ")) { const n = line ? line + " " + word : word; if (g.measureText(n).width > w - m - (row < 3 ? ind : m) && line) { put(); line = word; if (y > ht * 0.93) return; } else line = n; } if (line) put(); } });
  const bring = (el, block) => { if (el) el.scrollIntoView({ block: block || "start", behavior: still ? "auto" : "smooth" }); };
  function tab(k) { const b = $(`#app .tab[data-tab="${k}"]`); if (b && b.getAttribute("aria-selected") !== "true") b.click(); }
  function go(k, sel, focus) { tab(k); requestAnimationFrame(() => { const el = $(sel); bring(el && (el.closest(".glass") || el), "start"); if (focus) { const f = $(focus); if (f) setTimeout(() => f.focus({ preventScroll: true }), still ? 0 : 450); } }); }
  const READ = { "r11-craft-texts": ["craft", "Books on telling a story", "Free, from Aristotle on"], "r4-texts": ["texts", "The old stories themselves", "Which edition is free to use"], "r11-cover-licences": ["covers", "Fonts and art for a cover", "What each licence lets you do"], "r7-copyright": ["copyright", "Register what you wrote", "The form and the fee"], "r11-publishing": ["publish", "Publish it yourself", "Royalties and printing costs"] };
  function shelves() {
    const D = M.data(), all = D.entries.slice().sort((a, b) => String(b.updated || "").localeCompare(String(a.updated || ""))).slice(0, 10);
    return [
      { id: "desk", title: "At the desk", note: "Play a story, or write one down", shape: "square", items: [
        { id: "table", title: "The Living Table", sub: "A story that remembers you", art: tile("table"), open: () => { tab("table"); requestAnimationFrame(() => bring($("#app .tabs"), "start")); } },
        { id: "write", title: "Write something", sub: "A place, a person, a scene", art: tile("write"), open: () => go("lore", "#my-eform", '#my-eform input[name="title"]') },
        { id: "songs", title: "Songs and chords", sub: "Keep a line, hear a chord", art: tile("songs"), open: () => go("motifs", "#my-mform") },
        { id: "beats", title: "Shape a story", sub: "Five acts, one beat at a time", art: tile("beats"), open: () => go("arcs", "#my-arc") },
        { id: "wall", title: "Your wall", sub: "Everything you’ve written", art: tile("wall"), open: () => go("lore", "#my-search") },
        { id: "archive", title: "Open an archive", sub: "Old sessions, from a file", art: tile("archive"), open: () => { const b = $("#import"); if (b) b.click(); } } ] },
      all.length ? { id: "pages", title: "Your latest pages", shape: "book", items: all.map((e) => ({ id: e.id, title: e.title, sub: e.kind, art: leaf(e), open: () => { if (window.MYTHOS_SHOW_ENTRY) window.MYTHOS_SHOW_ENTRY(e.id); } })) } : null,
      { id: "refs", title: "When it’s ready for others", note: "Every line shows the page it came from", shape: "square", items: Object.entries(READ).filter(([id]) => document.getElementById(id)).map(([id, [k, t, s]]) => ({ id, title: t, sub: s, art: tile(k), open: () => { const el = document.getElementById(id); PK.reveal ? PK.reveal(el) : bring(el); } })) },
    ];
  }
  const PL = PK.place({ scene: X, shelves, desk: { title: "The writing desk", note: "Your wall, the beats, songs, and the Living Table" } });
  addEventListener("pk:refs", () => { clearTimeout(shelves.t); shelves.t = setTimeout(() => PL.refresh(), 120); }); document.addEventListener("DOMContentLoaded", () => PL.refresh());

  /* an address that opens the table still lands on it: the doors and shelves above it are laid out first */
  let touched = false; for (const t of ["pointerdown", "wheel", "keydown", "touchstart"]) addEventListener(t, () => { touched = true; }, { once: true, passive: true, capture: true });
  if (location.hash === "#table") for (const ms of [0, 350, 1200]) setTimeout(() => { if (!touched && location.hash === "#table") $("#app .tabs").scrollIntoView({ block: "start" }); }, ms);
  window.__mythosRoom = { shelves, ago };
})();
