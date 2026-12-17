/* Iris · the comparison bench model (V4.2). Pure: no DOM, no storage, no network. window.IRIS_BENCH in the page; require() in Node.

   Two versions of one asset, A and B, are compared at the same zoom with a wipe; each version carries its provenance:
     { name, type, bytes, width, height, sha (SHA-256 of the file), modified?, tool?, source?, author?, note? }
   A decision records which version is kept and why, with both versions' provenance and fingerprints:
     { id, at, title, a, b, choice: "a" | "b" | "both" | "neither", reason, viewed: ["wipe", "flip", "difference"] }
   The images themselves are never stored: a decision names them by fingerprint, so the same files can be checked later. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.IRIS_BENCH = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const HEX64 = /^[0-9a-f]{64}$/;
  const CHOICES = ["a", "b", "both", "neither"];
  const MODES = ["wipe", "flip", "difference"];
  const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];
  const LIMIT = { bytes: 60 * 1024 * 1024, text: 2000, title: 160, decisions: 1000 };
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  const clean = (s, max) => String(s == null ? "" : s).replace(ctrl, "").trim().slice(0, max);

  /* accept(file) -> null when the bench can show it, else why not (SVG is refused: it can carry script) */
  function accept(name, type, bytes) {
    const t = String(type || "").toLowerCase();
    if (!TYPES.includes(t)) return /svg/.test(t) || /\.svg$/i.test(name) ? "SVG files can carry script, so the bench doesn't open them. Export a PNG first." : "Open a PNG, JPEG, WebP, GIF or AVIF image.";
    if (!(bytes > 0)) return "That file is empty.";
    if (bytes > LIMIT.bytes) return "That file is over 60 MB.";
    return null;
  }
  /* fit(box, w, h) -> the scale and offset that fit an image inside a box, centred (contain) */
  function fit(bw, bh, w, h) {
    const s = Math.min(bw / w, bh / h);
    return { s, x: (bw - w * s) / 2, y: (bh - h * s) / 2, w: w * s, h: h * s };
  }
  /* zoomAt(view, k, px, py) -> a new view zoomed by k around the point (px, py) of the box, clamped to 1..16 */
  function zoomAt(v, k, px, py) {
    const z = Math.max(1, Math.min(16, v.z * k)), r = z / v.z;
    return clampView({ z, x: px - (px - v.x) * r, y: py - (py - v.y) * r }, v.bw, v.bh);
  }
  /* the view never drifts so far that the picture leaves the box */
  function clampView(v, bw, bh) {
    const z = v.z, minX = bw - bw * z, minY = bh - bh * z;
    return { z, x: Math.min(0, Math.max(minX, v.x)), y: Math.min(0, Math.max(minY, v.y)), bw, bh };
  }
  function sameSize(a, b) { return !!a && !!b && a.width === b.width && a.height === b.height; }
  /* describe(a, b) -> one line about how the two versions relate, as a fact, not a judgement */
  function describe(a, b) {
    if (!a || !b) return "";
    if (a.sha === b.sha) return "These are the same file, byte for byte.";
    const dims = sameSize(a, b) ? `Both ${a.width} × ${a.height}` : `A is ${a.width} × ${a.height}, B is ${b.width} × ${b.height}; both are fitted to the same frame`;
    const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.round(n / 1024) + " KB");
    return `${dims}. A is ${kb(a.bytes)} (${a.type.replace("image/", "")}), B is ${kb(b.bytes)} (${b.type.replace("image/", "")}).`;
  }
  function provenance(x) {
    if (!x || typeof x !== "object") return null;
    if (!HEX64.test(x.sha || "") || !Number.isSafeInteger(x.width) || !Number.isSafeInteger(x.height) || !Number.isSafeInteger(x.bytes)) return null;
    const out = { name: clean(x.name, 260) || "untitled", type: clean(x.type, 40), bytes: x.bytes, width: x.width, height: x.height, sha: x.sha };
    for (const k of ["modified", "tool", "source", "author", "note"]) { const v = clean(x[k], LIMIT.text); if (v) out[k] = v; }
    return out;
  }
  /* decide(...) -> a decision record, or { error } */
  function decide({ id, at, title, a, b, choice, reason, viewed }) {
    const A = provenance(a), B = provenance(b);
    if (!A || !B) return { error: "Open both versions first." };
    if (!CHOICES.includes(choice)) return { error: "Choose which version to keep." };
    const why = clean(reason, LIMIT.text);
    if ((choice === "a" || choice === "b") && !why) return { error: "Say why this version is kept: it is the record of the choice." };
    const seen = Array.isArray(viewed) ? MODES.filter((m) => viewed.includes(m)) : [];
    return { decision: { id: clean(id, 64) || "d-" + A.sha.slice(0, 8) + B.sha.slice(0, 8), at: clean(at, 40) || new Date().toISOString(),
      title: clean(title, LIMIT.title) || A.name, a: A, b: B, choice, reason: why, viewed: seen } };
  }
  function valid(d) { return !!d && typeof d === "object" && typeof d.id === "string" && !!provenance(d.a) && !!provenance(d.b) && CHOICES.includes(d.choice) && typeof d.reason === "string"; }
  /* the export envelope and a plan for bringing one back: new decisions by id, nothing replaced, damage refused whole */
  function envelope(list) { return { schema: "iris-decisions/1", exported: new Date().toISOString(), decisions: list.filter(valid) }; }
  function plan(here, file) {
    const list = file && file.schema === "iris-decisions/1" && Array.isArray(file.decisions) ? file.decisions : file && file.schema === "iris-decision/1" && file.decision ? [file.decision] : null;
    if (!list) return { error: "That isn't an Iris decision file." };
    if (!list.every(valid)) return { error: "A decision in that file isn't complete, so nothing was imported." };
    if (new Set(list.map((d) => d.id)).size !== list.length) return { error: "Two decisions in that file share an id, so nothing was imported." };
    const ids = new Set(here.map((d) => d.id));
    return { add: list.filter((d) => !ids.has(d.id)), kept: here.length };
  }
  /* check(decision, a, b) -> whether two files opened now are the ones a decision names */
  function check(d, a, b) {
    return { a: !!a && a.sha === d.a.sha, b: !!b && b.sha === d.b.sha, swapped: !!a && !!b && a.sha === d.b.sha && b.sha === d.a.sha };
  }
  return Object.freeze({ CHOICES, MODES, TYPES, LIMIT, accept, fit, zoomAt, clampView, sameSize, describe, provenance, decide, valid, envelope, plan, check });
});
