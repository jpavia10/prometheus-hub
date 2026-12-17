/* Dionysia · the program (V4.2). Pure: no DOM, no storage. window.DIONYSIA_PROGRAM in the page; require() in Node.
   A clip is a video file the owner opened from this device; its bytes stay in this browser (IndexedDB), never uploaded. A clip is
   known by its fingerprint: SHA-256 of its first and last megabyte with its size, so the same file opened again (or on another
   device after an import) is recognised. The program is the clips in the owner's order, each with an optional note; the playhead
   is where each clip was left. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.DIONYSIA_PROGRAM = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LIMIT = { title: 120, note: 600, clips: 200 };
  const VIDEO = /^video\/(mp4|webm|ogg|quicktime|x-m4v)$/i, EXT = /\.(mp4|m4v|webm|ogv|mov)$/i;
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  /* accept({ name, type, size }) -> { ok: true } or { error } */
  function accept(f) {
    if (!f || !f.size) return { error: "That file is empty." };
    if (!(VIDEO.test(f.type || "") || EXT.test(f.name || ""))) return { error: `"${f.name}" isn't a video this page can play (MP4, WebM, MOV).` };
    return { ok: true };
  }
  const key = (digestHex, size) => `v-${String(digestHex).slice(0, 24)}-${size}`;
  /* titleFor("harbour_reel-2024.final.mp4") -> "harbour reel 2024 final" */
  function titleFor(name) {
    const t = String(name || "").replace(/\.[^.]+$/, "").replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
    return (t || "Untitled clip").slice(0, LIMIT.title);
  }
  function clip({ id, name, type, size, duration, poster, at }) {
    return { id, title: titleFor(name), fileName: String(name || "").slice(0, 240), type: type || "", size: size || 0, duration: Number.isFinite(duration) ? Math.round(duration * 10) / 10 : null, poster: poster || null, addedAt: at || new Date().toISOString(), note: "" };
  }
  /* resumeAt(playhead, duration) -> where to start: the beginning when barely started or finished, otherwise the playhead */
  function resumeAt(t, duration) {
    if (!Number.isFinite(t) || t < 3) return 0;
    if (Number.isFinite(duration) && duration > 0 && t > duration - 5) return 0;
    return Math.round(t * 10) / 10;
  }
  const done = (t, duration) => Number.isFinite(t) && Number.isFinite(duration) && duration > 0 && t > duration - 5;
  function move(order, id, delta) {
    const i = order.indexOf(id), j = Math.max(0, Math.min(order.length - 1, i + delta));
    if (i < 0 || i === j) return order.slice();
    const o = order.slice(); o.splice(i, 1); o.splice(j, 0, id); return o;
  }
  const next = (order, id) => { const i = order.indexOf(id); return i >= 0 && i + 1 < order.length ? order[i + 1] : null; };
  function fmt(s) {
    if (!Number.isFinite(s) || s < 0) return "—";
    s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
  }
  /* clean(text, limit) -> plain text without control characters */
  const clean = (v, n) => String(v || "").replace(ctrl, "").trim().slice(0, n);
  /* the export: the program without any video, matched again by fingerprint */
  function envelope(clips, order, playheads, last) {
    return { schema: "dionysia-program/1", exported: new Date().toISOString(), clips: clips.map(({ id, title, note, fileName, type, size, duration }) => ({ id, title, note, fileName, type, size, duration })), order: order.slice(), playheads: { ...playheads }, last: last || null };
  }
  const validClip = (c) => !!c && typeof c.id === "string" && /^v-[0-9a-f]{24}-\d+$/.test(c.id) && typeof c.title === "string" && Number.isFinite(c.size);
  /* plan(here, file) -> { add: clips to add as waiting for their file, order: the merged order, playheads: only for added clips } */
  function plan(here, file) {
    if (!file || file.schema !== "dionysia-program/1" || !Array.isArray(file.clips) || !Array.isArray(file.order)) return { error: "That isn't a Dionysia program file." };
    if (!file.clips.every(validClip) || !file.order.every((id) => file.clips.some((c) => c.id === id))) return { error: "Something in that file isn't complete, so nothing was imported." };
    const ids = new Set(here.clips.map((c) => c.id));
    const add = file.clips.filter((c) => !ids.has(c.id)).map((c) => ({ ...c, title: clean(c.title, LIMIT.title) || "Untitled clip", note: clean(c.note, LIMIT.note), missing: true, addedAt: new Date().toISOString() }));
    const order = here.order.concat(file.order.filter((id) => !ids.has(id)));
    const playheads = {}; for (const c of add) if (file.playheads && Number.isFinite(file.playheads[c.id])) playheads[c.id] = file.playheads[c.id];
    return { add, order, playheads, kept: here.clips.length };
  }
  return Object.freeze({ LIMIT, accept, key, titleFor, clip, resumeAt, done, move, next, fmt, clean, envelope, plan });
});
