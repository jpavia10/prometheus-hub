/* Aesthetica · exhibitions (V4.2). Pure: no DOM, no storage. window.AESTHETICA_EXHIBIT in the page; require() in Node.
   A work is a picture the owner opened from this device (its bytes stay in this browser, IndexedDB), known by a fingerprint of its
   bytes, with a wall label: title, maker, year, medium and a caption. An exhibition is a titled, ordered selection of works with
   a statement; the walk shows them one at a time, full screen, in that order, and remembers where the walk stopped. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AESTHETICA_EXHIBIT = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LIMIT = { title: 120, maker: 120, year: 24, medium: 120, caption: 1200, statement: 2000, works: 400, rooms: 60, bytes: 60 * 1024 * 1024 };
  const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  const clean = (v, n) => String(v == null ? "" : v).replace(ctrl, "").trim().slice(0, n);
  /* accept({ name, type, size }) -> { ok } or { error }; SVG is refused (it can carry script) */
  function accept(f) {
    const t = String((f && f.type) || "").toLowerCase(), n = String((f && f.name) || "");
    if (!f || !f.size) return { error: "That file is empty." };
    if (/svg/.test(t) || /\.svg$/i.test(n)) return { error: "SVG files can carry script, so the gallery doesn't hang them. Export a PNG first." };
    if (!TYPES.includes(t) && !/\.(jpe?g|png|webp|gif|avif)$/i.test(n)) return { error: `"${n}" isn't a picture the gallery can hang (JPEG, PNG, WebP, GIF, AVIF).` };
    if (f.size > LIMIT.bytes) return { error: `"${n}" is over 60 MB; export a smaller copy to hang it.` };
    return { ok: true };
  }
  const key = (digestHex, size) => `i-${String(digestHex).slice(0, 24)}-${size}`;
  const titleFor = (name) => clean(String(name || "").replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " "), LIMIT.title) || "Untitled";
  function work({ id, name, type, size, w, h, thumb, at }) {
    return { id, title: titleFor(name), maker: "", year: "", medium: "", caption: "", fileName: clean(name, 240), type: type || "", size: size || 0, w: w || null, h: h || null, thumb: thumb || null, addedAt: at || new Date().toISOString() };
  }
  /* label(work, patch) -> the work with its wall label edited; only label fields change */
  function label(w, patch) {
    const out = { ...w };
    for (const [k, n] of [["title", LIMIT.title], ["maker", LIMIT.maker], ["year", LIMIT.year], ["medium", LIMIT.medium], ["caption", LIMIT.caption]]) if (patch && k in patch) out[k] = clean(patch[k], n);
    if (!out.title) out.title = w.title || "Untitled";
    return out;
  }
  function room({ id, title, statement, at }) {
    return { id: id || "x-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: clean(title, LIMIT.title) || "Untitled exhibition", statement: clean(statement, LIMIT.statement), works: [], walkAt: 0, at: at || new Date().toISOString() };
  }
  /* hang(room, ids, at?) -> the exhibition with these works added (once each) at the end or at an index */
  function hang(r, ids, at) {
    const add = [...new Set(ids)].filter((id) => !r.works.includes(id)), w = r.works.slice();
    w.splice(at == null ? w.length : Math.max(0, Math.min(w.length, at)), 0, ...add);
    return { ...r, works: w };
  }
  function unhang(r, id) { const i = r.works.indexOf(id), w = r.works.filter((x) => x !== id); return { ...r, works: w, walkAt: Math.max(0, Math.min(w.length - 1, r.walkAt > i ? r.walkAt - 1 : r.walkAt)) }; }
  function move(r, id, delta) {
    const i = r.works.indexOf(id), j = Math.max(0, Math.min(r.works.length - 1, i + delta));
    if (i < 0 || i === j) return r;
    const w = r.works.slice(); w.splice(i, 1); w.splice(j, 0, id);
    /* once walked, the walk stays on the work it was on; a walk not yet taken starts at the first work */
    if (!r.walked) return { ...r, works: w };
    const cur = r.works[r.walkAt];
    return { ...r, works: w, walkAt: Math.max(0, w.indexOf(cur)) };
  }
  /* step(room, d) -> the walk position after d steps, kept inside the exhibition (no wrap) */
  const step = (r, d) => Math.max(0, Math.min(Math.max(0, r.works.length - 1), (r.walkAt || 0) + d));
  /* the export: exhibitions and wall labels, never the pictures or their thumbnails */
  function envelope(works, rooms, current) {
    return { schema: "aesthetica-exhibitions/1", exported: new Date().toISOString(), works: works.map(({ id, title, maker, year, medium, caption, fileName, type, size, w, h }) => ({ id, title, maker, year, medium, caption, fileName, type, size, w, h })), rooms: rooms.map((r) => ({ ...r })), current: current || null };
  }
  const validWork = (w) => !!w && typeof w.id === "string" && /^i-[0-9a-f]{24}-\d+$/.test(w.id) && typeof w.title === "string" && Number.isFinite(w.size);
  const validRoom = (r, ids) => !!r && typeof r.id === "string" && typeof r.title === "string" && Array.isArray(r.works) && r.works.every((id) => ids.has(id));
  /* plan(here, file) -> { addWorks (waiting for their files), addRooms } ; nothing here is replaced */
  function plan(here, file) {
    if (!file || file.schema !== "aesthetica-exhibitions/1" || !Array.isArray(file.works) || !Array.isArray(file.rooms)) return { error: "That isn't an Aesthetica exhibitions file." };
    const ids = new Set(file.works.map((w) => w.id));
    if (!file.works.every(validWork) || !file.rooms.every((r) => validRoom(r, ids))) return { error: "Something in that file isn't complete, so nothing was imported." };
    const haveW = new Set(here.works.map((w) => w.id)), haveR = new Set(here.rooms.map((r) => r.id));
    const addWorks = file.works.filter((w) => !haveW.has(w.id)).map((w) => ({ ...label(w, w), maker: clean(w.maker, LIMIT.maker), missing: true, thumb: null, addedAt: new Date().toISOString() }));
    const addRooms = file.rooms.filter((r) => !haveR.has(r.id)).map((r) => ({ ...room(r), works: r.works.slice(), walkAt: step({ works: r.works, walkAt: r.walkAt || 0 }, 0) }));
    return { addWorks, addRooms, kept: here.rooms.length };
  }
  return Object.freeze({ LIMIT, TYPES, accept, key, titleFor, work, label, room, hang, unhang, move, step, envelope, plan, clean });
});
