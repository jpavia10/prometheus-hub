/* Mythos · one draft carried from a private prompt, transcript or lore entry to the Living Table (V4.2).

   The player finds a record on the Lore wall or in a private archive file and chooses "Use as a draft". Only this one
   draft is written, under prometheus.mythos.draft; the archive file itself is never imported by this path and the Lore
   wall is never changed. The table shows the draft in its composer, and the turn it becomes names its source (origin,
   record id, title, file name and the SHA-256 of the record's full text), so the chronicle can lead back to it.

   Pure where it can be: make(), read(), write() and clear() take the storage, so Node tests drive them with a fake.
   A damaged draft is reported and left exactly as it is; a write is read back before it counts; clear() removes only
   the draft it was shown, never a newer one written in another tab. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MythosDraft = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const KEY = "prometheus.mythos.draft";
  const MAX = 1000;   /* the table's composer takes 1000 characters */
  const TEXT = ["body", "text", "content", "prompt", "transcript", "summary", "note", "goal", "role"];
  const NAME = ["title", "name", "key", "label", "id"];
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

  /* The words a record holds: its first text field, or a transcript's lines as "speaker: words". */
  function textOf(row) {
    if (!row || typeof row !== "object" || Array.isArray(row)) return "";
    for (const k of TEXT) if (typeof row[k] === "string" && row[k].trim()) return row[k].replace(ctrl, "");
    const lines = Array.isArray(row.messages) ? row.messages : Array.isArray(row.turns) ? row.turns : Array.isArray(row.lines) ? row.lines : null;
    if (lines) return lines.map((m) => {
      if (typeof m === "string") return m;
      if (!m || typeof m !== "object") return "";
      const who = m.role || m.speaker || m.author || m.name || "";
      const said = typeof m.content === "string" ? m.content : typeof m.text === "string" ? m.text : "";
      return said ? (who ? `${who}: ${said}` : said) : "";
    }).filter(Boolean).join("\n").replace(ctrl, "");
    return "";
  }
  function titleOf(row) {
    if (!row || typeof row !== "object") return "";
    for (const k of NAME) if (typeof row[k] === "string" && row[k].trim()) return row[k].trim().replace(ctrl, "").slice(0, 160);
    return "";
  }
  /* The part of the text the composer can take: whole words up to MAX characters. */
  function clip(text) {
    const t = String(text || "").replace(/\r\n?/g, "\n").trim();
    if (t.length <= MAX) return t;
    const cut = t.slice(0, MAX);
    const sp = cut.lastIndexOf(" ");
    return (sp > MAX * 0.6 ? cut.slice(0, sp) : cut).trimEnd();
  }
  function hex(buf) { return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join(""); }
  async function sha256(text) {
    const c = (typeof crypto !== "undefined" && crypto.subtle) ? crypto : null;
    if (!c) return null;   /* without SubtleCrypto (plain http) the source is kept without its fingerprint */
    return hex(await c.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  }
  /* make(row, { origin, file, collection }) -> a draft, or { error } when the record has no id, title or words. */
  async function make(row, opts = {}) {
    const origin = opts.origin === "archive" ? "archive" : opts.origin === "lore" ? "lore" : null;
    if (!origin) return { error: "A draft comes from the Lore wall or a private archive." };
    const id = row && typeof row.id === "string" && row.id.trim() ? row.id.trim().slice(0, 128) : "";
    const text = textOf(row), title = titleOf(row) || id;
    if (!id) return { error: "That record has no id, so a turn couldn't lead back to it." };
    if (!text.trim()) return { error: "That record has no words to draft from." };
    const d = { v: 1, origin, id, title, text: clip(text), full: text.length, at: new Date().toISOString() };
    if (opts.file) d.file = String(opts.file).replace(ctrl, "").slice(0, 160);
    if (opts.collection) d.collection = String(opts.collection).replace(ctrl, "").slice(0, 40);
    const sha = await sha256(text);
    if (sha) d.sha = sha;
    return { draft: d };
  }
  function valid(d) {
    return d && typeof d === "object" && !Array.isArray(d) && d.v === 1 && ["lore", "archive"].includes(d.origin)
      && typeof d.id === "string" && d.id && d.id.length <= 128 && typeof d.title === "string" && d.title && d.title.length <= 160
      && typeof d.text === "string" && d.text.length <= MAX && Number.isSafeInteger(d.full) && d.full >= d.text.length
      && (d.file === undefined || (typeof d.file === "string" && d.file.length <= 160))
      && (d.sha === undefined || /^[0-9a-f]{64}$/.test(d.sha));
  }
  /* read(storage) -> { draft, raw } | { draft: null } | { draft: null, damaged: true, raw } (left untouched) */
  function read(storage) {
    let raw;
    try { raw = storage.getItem(KEY); } catch (_) { return { draft: null, unreadable: true }; }
    if (raw === null || raw === undefined) return { draft: null };
    try { const d = JSON.parse(raw); return valid(d) ? { draft: d, raw } : { draft: null, damaged: true, raw }; }
    catch (_) { return { draft: null, damaged: true, raw }; }
  }
  /* write(storage, draft, expectedRaw) -> { ok, raw } | { ok: false, error }. expectedRaw (from read) guards a newer draft. */
  function write(storage, draft, expectedRaw) {
    if (!valid(draft)) return { ok: false, error: "That draft isn't complete." };
    const before = read(storage);
    if (before.damaged) return { ok: false, error: "A damaged draft is saved here. Discard it first." };
    if (expectedRaw !== undefined && (before.raw ?? null) !== expectedRaw) return { ok: false, code: "stale", error: "Another draft was saved meanwhile. Reopen it first." };
    const raw = JSON.stringify(draft);
    try { storage.setItem(KEY, raw); } catch (_) { return { ok: false, code: "write", error: "This browser didn't save the draft. Nothing else changed." }; }
    let back; try { back = storage.getItem(KEY); } catch (_) { back = null; }
    if (back !== raw) return { ok: false, code: "verify", error: "The draft couldn't be read back, so it may not be saved." };
    return { ok: true, raw };
  }
  /* clear(storage, raw) removes the draft only if it is still exactly the one shown (raw), or a damaged one when force. */
  function clear(storage, raw, force) {
    let now; try { now = storage.getItem(KEY); } catch (_) { return { ok: false, error: "This browser won't read the draft." }; }
    if (now === null) return { ok: true };
    if (!force && now !== raw) return { ok: false, code: "stale", error: "A newer draft was saved in another tab, so it was kept." };
    try { storage.removeItem(KEY); } catch (_) { return { ok: false, error: "This browser didn't remove the draft." }; }
    return { ok: true };
  }
  /* The source a committed turn keeps (what table-engine's commit accepts). */
  function source(d) {
    const s = { origin: d.origin, id: d.id, title: d.title };
    if (d.file) s.file = d.file;
    if (d.sha) s.sha = d.sha;
    return s;
  }
  return Object.freeze({ KEY, MAX, textOf, titleOf, clip, make, valid, read, write, clear, source, sha256 });
});
