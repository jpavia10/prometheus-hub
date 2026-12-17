/* Orpheus · the listening queue (V4.2). Pure: no DOM, no storage. window.ORPHEUS_QUEUE in the page; require() in Node.
   A track is an audio file the owner opened from this device; its bytes stay in this browser (IndexedDB), never uploaded. A track
   is known by its fingerprint: SHA-256 of its first and last megabyte with its size, so the same file opened again (or on another
   device after an import) is recognised. The queue is the tracks in the owner's order; the selected track and where it was left
   are kept, so the listening comes back to the same place. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ORPHEUS_QUEUE = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LIMIT = { title: 120, artist: 120, tracks: 500 };
  const AUDIO = /^audio\/(mpeg|mp3|mp4|x-m4a|aac|ogg|opus|webm|wav|x-wav|wave|flac|x-flac)$/i, EXT = /\.(mp3|m4a|aac|ogg|oga|opus|webm|wav|flac)$/i;
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  /* accept({ name, type, size }) -> { ok: true } or { error } */
  function accept(f) {
    if (!f || !f.size) return { error: "That file is empty." };
    if (!(AUDIO.test(f.type || "") || EXT.test(f.name || ""))) return { error: `"${f.name}" isn't audio this page can play (MP3, M4A, OGG, Opus, WAV, FLAC).` };
    return { ok: true };
  }
  const key = (digestHex, size) => `a-${String(digestHex).slice(0, 24)}-${size}`;
  /* titleFor("03 - Artist - Song_title.mp3") -> { title: "Song title", artist: "Artist" }: a leading track number is dropped and
     "Artist - Title" is split when the name has exactly one " - " left */
  function titleFor(name) {
    let t = String(name || "").replace(/\.[^.]+$/, "").replace(/_/g, " ").replace(/\s+/g, " ").trim().replace(/^\d{1,3}\s*[-.)]\s*/, "");
    const parts = t.split(" - ");
    if (parts.length === 2 && parts[0].trim() && parts[1].trim()) return { title: parts[1].trim().slice(0, LIMIT.title), artist: parts[0].trim().slice(0, LIMIT.artist) };
    return { title: (t || "Untitled track").slice(0, LIMIT.title), artist: "" };
  }
  function track({ id, name, type, size, duration, at, tags }) {
    const fromName = titleFor(name), tg = tags || {};
    return { id, title: clean(tg.title, LIMIT.title) || fromName.title, artist: clean(tg.artist, LIMIT.artist) || fromName.artist, fileName: String(name || "").slice(0, 240), type: type || "", size: size || 0, duration: Number.isFinite(duration) ? Math.round(duration * 10) / 10 : null, addedAt: at || new Date().toISOString() };
  }
  /* tags(bytes) -> { title, artist } from an ID3v2 header (MP3) when there is one; anything unreadable gives {} */
  function tags(u8) {
    try {
      if (!u8 || u8.length < 10 || u8[0] !== 0x49 || u8[1] !== 0x44 || u8[2] !== 0x33) return {};
      const ver = u8[3], size = ((u8[6] & 127) << 21) | ((u8[7] & 127) << 14) | ((u8[8] & 127) << 7) | (u8[9] & 127), end = Math.min(u8.length, 10 + size), out = {};
      let i = 10;
      while (i + 10 <= end) {
        const id = String.fromCharCode(u8[i], u8[i + 1], u8[i + 2], u8[i + 3]);
        if (!/^[A-Z0-9]{4}$/.test(id)) break;
        const len = ver === 4 ? ((u8[i + 4] & 127) << 21) | ((u8[i + 5] & 127) << 14) | ((u8[i + 6] & 127) << 7) | (u8[i + 7] & 127) : (u8[i + 4] << 24) | (u8[i + 5] << 16) | (u8[i + 6] << 8) | u8[i + 7];
        if (len <= 0 || i + 10 + len > end) break;
        if (id === "TIT2" || id === "TPE1") {
          const enc = u8[i + 10], body = u8.subarray(i + 11, i + 10 + len);
          const txt = enc === 1 || enc === 2 ? new TextDecoder(enc === 2 ? "utf-16be" : "utf-16").decode(body) : new TextDecoder(enc === 3 ? "utf-8" : "latin1").decode(body);
          out[id === "TIT2" ? "title" : "artist"] = txt.replace(/\u0000/g, "").trim();
        }
        i += 10 + len;
      }
      return out;
    } catch (_) { return {}; }
  }
  /* resumeAt(position, duration) -> where to start: the beginning when barely started or finished, otherwise the position */
  function resumeAt(t, duration) {
    if (!Number.isFinite(t) || t < 2) return 0;
    if (Number.isFinite(duration) && duration > 0 && t > duration - 2) return 0;
    return Math.round(t * 10) / 10;
  }
  /* playNext(order, current, id) -> the order with id moved to just after the current track */
  function playNext(order, current, id) {
    if (id === current) return order.slice();
    const o = order.filter((x) => x !== id), i = o.indexOf(current);
    o.splice(i < 0 ? 0 : i + 1, 0, id); return o;
  }
  function move(order, id, delta) {
    const i = order.indexOf(id), j = Math.max(0, Math.min(order.length - 1, i + delta));
    if (i < 0 || i === j) return order.slice();
    const o = order.slice(); o.splice(i, 1); o.splice(j, 0, id); return o;
  }
  /* after(order, id, repeat) -> the track after id: null at the end unless the queue repeats; "one" repeats the same track */
  const after = (order, id, repeat) => { if (repeat === "one") return id; const i = order.indexOf(id); return i >= 0 && i + 1 < order.length ? order[i + 1] : repeat === "all" && order.length ? order[0] : null; };
  const before = (order, id) => { const i = order.indexOf(id); return i > 0 ? order[i - 1] : null; };
  function fmt(s) {
    if (!Number.isFinite(s) || s < 0) return "—";
    s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
  }
  /* clean(text, limit) -> plain text without control characters */
  const clean = (v, n) => String(v || "").replace(ctrl, "").trim().slice(0, n);
  /* the export: the queue without any audio, matched again by fingerprint */
  function envelope(tracks, order, selected) {
    return { schema: "orpheus-queue/1", exported: new Date().toISOString(), tracks: tracks.map(({ id, title, artist, fileName, type, size, duration }) => ({ id, title, artist, fileName, type, size, duration })), order: order.slice(), selected: selected || null };
  }
  const validTrack = (c) => !!c && typeof c.id === "string" && /^a-[0-9a-f]{24}-\d+$/.test(c.id) && typeof c.title === "string" && Number.isFinite(c.size);
  /* plan(here, file) -> { add: tracks waiting for their files, order: the merged order } */
  function plan(here, file) {
    if (!file || file.schema !== "orpheus-queue/1" || !Array.isArray(file.tracks) || !Array.isArray(file.order)) return { error: "That isn't an Orpheus queue file." };
    if (!file.tracks.every(validTrack) || !file.order.every((id) => file.tracks.some((c) => c.id === id))) return { error: "Something in that file isn't complete, so nothing was imported." };
    const ids = new Set(here.tracks.map((c) => c.id));
    const add = file.tracks.filter((c) => !ids.has(c.id)).map((c) => ({ ...c, title: clean(c.title, LIMIT.title) || "Untitled track", artist: clean(c.artist, LIMIT.artist), missing: true, addedAt: new Date().toISOString() }));
    return { add, order: here.order.concat(file.order.filter((id) => !ids.has(id))), kept: here.tracks.length };
  }
  return Object.freeze({ LIMIT, accept, key, titleFor, track, tags, resumeAt, move, playNext, after, before, fmt, clean, envelope, plan });
});
