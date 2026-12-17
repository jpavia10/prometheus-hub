/* Calliope · the reading model (V4.2, the first promoted placeholder). Pure: no DOM, no storage, no network.
   The page loads it as window.CALLIOPE_READER; Node tests require() it.

   A text the reader opens is kept exactly as its bytes arrived (the page stores the original file) and read as blocks:
     { k: "h" | "p", t: text, lvl?: 1..3 }   one heading or one paragraph, in order.
   A place in a text is { b: block index, f: fraction 0..1 down that block }: it survives a change of type size, line height
   or width, because it names the words, not the pixels. A bookmark is { id, textId, b, quote, note?, at, qsha? }: the
   block, the first words of it as the reader saw them, and (when the page can hash) the SHA-256 of the whole block, so a
   bookmark into a text that has since changed says so instead of pointing at the wrong words. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CALLIOPE_READER = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LIMITS = { bytes: 8 * 1024 * 1024, title: 160, author: 120, note: 600, quote: 200, marks: 2000, texts: 400 };
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  const words = (s) => (String(s).match(/\S+/g) || []).length;

  /* decode(bytes) -> text: UTF-8 first; if that leaves replacement characters and Windows-1252 doesn't, the latter. */
  function decode(bytes) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let start = 0;
    if (u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf) start = 3;
    const body = u8.subarray(start);
    const utf = new TextDecoder("utf-8").decode(body);
    if (!utf.includes("\ufffd")) return utf;
    try { const w = new TextDecoder("windows-1252").decode(body); if (!w.includes("\ufffd")) return w; } catch (_) { /* no such decoder */ }
    return utf;
  }
  /* kind(name, type) -> "md" | "html" | "txt" | null (null: not a text this room reads) */
  function kind(name, type) {
    const n = String(name || "").toLowerCase(), t = String(type || "").toLowerCase();
    if (/\.(md|markdown)$/.test(n) || t === "text/markdown") return "md";
    if (/\.(html?|xhtml)$/.test(n) || t === "text/html" || t === "application/xhtml+xml") return "html";
    if (/\.(txt|text)$/.test(n) || t === "text/plain" || (!n.includes(".") && t.startsWith("text/"))) return "txt";
    return null;
  }
  const CHAPTER = /^(chapter|book|part|canto|act|scene|prologue|epilogue|preface|introduction|afterword)\b[\s.:\-–—IVXLCDM0-9]*.{0,60}$/i;
  /* blocks(text, kind) -> [{k, t, lvl?}] */
  function blocks(text, k) {
    const src = String(text || "").replace(/\r\n?/g, "\n").replace(ctrl, "");
    const out = [];
    const para = (t) => { const s = t.replace(/[ \t]+\n/g, "\n").trim(); if (s) out.push({ k: "p", t: s }); };
    if (k === "md") {
      let buf = [];
      const flush = () => { if (buf.length) para(buf.join("\n").replace(/(^|\s)[*_]{1,2}(\S[^*_]*?)[*_]{1,2}(?=\s|$|[.,;:!?])/g, "$1$2")); buf = []; };
      for (const line of src.split("\n")) {
        const h = /^(#{1,3})\s+(.+?)\s*#*\s*$/.exec(line);
        if (h) { flush(); out.push({ k: "h", t: h[2].trim(), lvl: h[1].length }); continue; }
        if (/^\s*$/.test(line)) { flush(); continue; }
        if (/^\s*([-*_]\s*){3,}$/.test(line)) { flush(); continue; }
        buf.push(line.replace(/^>\s?/, ""));
      }
      flush();
      return out;
    }
    for (const chunk of src.split(/\n\s*\n/)) {
      const t = chunk.trim();
      if (!t) continue;
      const one = !t.includes("\n");
      if (one && t.length <= 80 && CHAPTER.test(t)) out.push({ k: "h", t, lvl: 2 });
      else para(chunk);
    }
    return out;
  }
  /* blocksFromHtml(doc) for a parsed document (the page passes DOMParser's result): headings and paragraphs, as text only. */
  function blocksFromHtml(doc) {
    const out = [];
    const body = doc && (doc.body || doc.documentElement);
    if (!body) return out;
    for (const n of body.querySelectorAll("h1,h2,h3,p,li,blockquote,pre")) {
      if (n.closest("script,style,nav,header,footer") ) continue;
      if (n.tagName === "P" && n.closest("li,blockquote")) continue;
      const t = (n.textContent || "").replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").replace(ctrl, "").trim();
      if (!t) continue;
      if (/^H[1-3]$/.test(n.tagName)) out.push({ k: "h", t, lvl: Number(n.tagName[1]) });
      else out.push({ k: "p", t });
    }
    return out;
  }
  /* chapters(blocks) -> [{ b, t, lvl }] every heading, so the contents can jump to it */
  function chapters(bl) { return bl.map((x, b) => (x.k === "h" ? { b, t: x.t, lvl: x.lvl || 2 } : null)).filter(Boolean); }
  /* chapterAt(blocks, b) -> the heading the reader is under (or null) */
  function chapterAt(bl, b) { for (let i = Math.min(b, bl.length - 1); i >= 0; i--) if (bl[i].k === "h") return { b: i, t: bl[i].t }; return null; }
  /* progress(blocks, pos) -> { pct, wordsLeft, minutesLeft } at 230 words a minute */
  function progress(bl, pos) {
    const counts = bl.map((x) => words(x.t)), total = counts.reduce((a, c) => a + c, 0) || 1;
    const b = clampPos(bl, pos).b, f = clampPos(bl, pos).f;
    let before = 0; for (let i = 0; i < b; i++) before += counts[i];
    before += (counts[b] || 0) * f;
    const left = Math.max(0, total - before);
    return { pct: Math.round((before / total) * 1000) / 10, wordsLeft: Math.round(left), minutesLeft: Math.ceil(left / 230) };
  }
  function clampPos(bl, pos) {
    const n = bl.length;
    if (!pos || !Number.isInteger(pos.b) || !n) return { b: 0, f: 0 };
    return { b: Math.max(0, Math.min(n - 1, pos.b)), f: Math.max(0, Math.min(1, Number(pos.f) || 0)) };
  }
  /* quote(block) -> the first words a bookmark shows */
  function quote(t) {
    const s = String(t || "").replace(/\s+/g, " ").trim();
    if (s.length <= LIMITS.quote) return s;
    const cut = s.slice(0, LIMITS.quote), sp = cut.lastIndexOf(" ");
    return (sp > 120 ? cut.slice(0, sp) : cut) + "…";
  }
  /* checkMark(mark, blocks, qshaNow) -> "ok" | "moved" (the block's words differ now) | "gone" (past the end) */
  function checkMark(m, bl, qshaNow) {
    if (!bl || m.b >= bl.length) return "gone";
    if (m.qsha && qshaNow && m.qsha !== qshaNow) return "moved";
    if (!m.qsha && quote(bl[m.b].t) !== m.quote) return "moved";
    return "ok";
  }
  /* title(name, blocks) -> a reading title: the first heading, else the file name without its extension */
  function titleFor(name, bl) {
    const h = bl.find((x) => x.k === "h");
    const base = String(name || "Untitled").replace(/\.[a-z0-9]{1,8}$/i, "").replace(/[_-]+/g, " ").trim();
    return (h ? h.t : base || "Untitled").replace(ctrl, "").slice(0, LIMITS.title);
  }

  /* ---------- the export envelope: "calliope-room/1" ----------
     { schema, exported, texts: [{ id, title, author?, fileName, kind, sha, size, addedAt, original (base64) }],
       shelf: [...], marks: [...], prefs }. import plans what would change before anything does: new texts by SHA-256 are
     added, a text already here is never replaced, positions are kept from whichever side read further, marks are added by
     id. Anything unrecognised is refused whole. */
  const HEX64 = /^[0-9a-f]{64}$/;
  function validText(t) {
    return t && typeof t === "object" && typeof t.id === "string" && /^[a-z0-9-]{1,64}$/.test(t.id) && typeof t.title === "string" && t.title.length <= LIMITS.title
      && typeof t.fileName === "string" && t.fileName.length <= 260 && ["md", "html", "txt"].includes(t.kind) && HEX64.test(t.sha) && Number.isSafeInteger(t.size) && t.size >= 0 && t.size <= LIMITS.bytes;
  }
  function validMark(m) {
    return m && typeof m === "object" && typeof m.id === "string" && m.id && typeof m.textId === "string" && Number.isInteger(m.b) && m.b >= 0
      && typeof m.quote === "string" && m.quote.length <= LIMITS.quote + 1 && (m.note === undefined || (typeof m.note === "string" && m.note.length <= LIMITS.note))
      && typeof m.at === "string" && (m.qsha === undefined || HEX64.test(m.qsha));
  }
  function validShelf(s) {
    return s && typeof s === "object" && typeof s.id === "string" && s.id && typeof s.textId === "string"
      && (s.pos === undefined || (s.pos && Number.isInteger(s.pos.b) && s.pos.b >= 0 && typeof s.pos.f === "number"));
  }
  function plan(here, file) {
    if (!file || file.schema !== "calliope-room/1" || !Array.isArray(file.texts) || !Array.isArray(file.shelf) || !Array.isArray(file.marks))
      return { error: "That isn't a Calliope reading-room file." };
    if (!file.texts.every(validText) || !file.shelf.every(validShelf) || !file.marks.every(validMark))
      return { error: "Some records in that file aren't readable, so nothing was imported." };
    for (const list of [file.texts, file.shelf, file.marks]) if (new Set(list.map((x) => x.id)).size !== list.length) return { error: "Two records in that file share an id, so nothing was imported." };
    const haveSha = new Map(here.texts.map((t) => [t.sha, t])), haveId = new Set(here.texts.map((t) => t.id));
    const addTexts = [], mapId = new Map();
    for (const t of file.texts) {
      const same = haveSha.get(t.sha);
      if (same) { mapId.set(t.id, same.id); continue; }
      if (haveId.has(t.id)) return { error: `A different text here already uses the id ${t.id}. Nothing was imported.` };
      addTexts.push(t); mapId.set(t.id, t.id);
    }
    const shelfByText = new Map(here.shelf.map((s) => [s.textId, s]));
    const addShelf = [], moveShelf = [];
    for (const s of file.shelf) {
      const tid = mapId.get(s.textId);
      if (!tid) continue;
      const cur = shelfByText.get(tid);
      if (!cur) addShelf.push({ ...s, textId: tid });
      else if (s.pos && (!cur.pos || s.pos.b > cur.pos.b || (s.pos.b === cur.pos.b && s.pos.f > cur.pos.f))) moveShelf.push({ id: cur.id, pos: s.pos });
    }
    const markIds = new Set(here.marks.map((m) => m.id));
    const addMarks = file.marks.filter((m) => !markIds.has(m.id) && mapId.has(m.textId)).map((m) => ({ ...m, textId: mapId.get(m.textId) }));
    return { addTexts, addShelf, moveShelf, addMarks, kept: here.texts.length };
  }
  return Object.freeze({ LIMITS, decode, kind, blocks, blocksFromHtml, chapters, chapterAt, progress, clampPos, quote, checkMark, titleFor, plan, words });
});
