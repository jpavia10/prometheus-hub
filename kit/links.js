/* Prometheus Cross-Pillar Typed Entity Links (kit/links.js):
   Zero-dependency shared link registry stored in localStorage["prometheus.bus.links"].
   Stores only typed relationship metadata ({ id, fromPillar, fromId, toPillar, toId, kind, label, basis, review, at }, plus
   fromCollection / toCollection / source when known); live record fields (title, status) are resolved on demand through
   kit/records.js from each pillar's authoritative store, never copied into the link bus. Load kit/records.js before this file.
   Exposes window.PLinks and globalThis.PLinks. */
(function () {
  "use strict";

  const LKEY = "prometheus.bus.links";
  const mem = new Map();

  function getStorage() {
    try {
      if (typeof globalThis !== "undefined" && globalThis.localStorage) return globalThis.localStorage;
      if (typeof localStorage !== "undefined") return localStorage;
    } catch (_) { /* storage blocked */ }
    return null;
  }

  function rawGet(k) {
    if (mem.has(k)) return mem.get(k);   // a refused write lives here (trial 4 #9)
    const ls = getStorage();
    try {
      return ls ? ls.getItem(k) : null;
    } catch (_) {
      return null;
    }
  }

  function rawSet(k, v) {
    const ls = getStorage();
    try {
      if (ls) { ls.setItem(k, v); mem.delete(k); }
      else mem.set(k, v);
    } catch (_) {
      mem.set(k, v);
    }
  }

  function readLinks() {
    const raw = rawGet(LKEY);
    if (raw == null) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeLinks(items) {
    rawSet(LKEY, JSON.stringify(items));
  }

  function stableId(fromPillar, fromId, toPillar, toId, kind) {
    const input = [fromPillar, fromId, toPillar, toId, kind].join("\x1f");
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + (i & 255)), 0x85ebca6b) >>> 0;
    }
    return "lnk_" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }





  /* Every endpoint resolves through kit/records.js (PRec), which reads the owning pillar's declared collection: this file no
     longer carries its own copy of any pillar's storage layout (docs/architecture/RECORDS.md). A link that names its collection
     resolves exactly; an older link names only the pillar and resolves to the first collection holding that id. */
  function resolveEndpoint(pillar, id, collection) {
    const p = String(pillar || "").trim().toLowerCase();
    const rid = String(id ?? "").trim();
    const R = (typeof globalThis !== "undefined" && globalThis.PRec) || (typeof window !== "undefined" && window.PRec) || null;
    if (!R) return { pillar: p, id: rid, title: null, status: "unresolved: kit/records.js is not loaded on this page", found: false, sourceKey: "" };
    const res = collection ? R.resolve({ pillar: p, collection: String(collection), id: rid }) : R.find(p, rid);
    return { pillar: p, id: rid, collection: res.collection || null, ref: res.ref || null, title: res.found ? res.title : null,
      status: res.found ? res.status : "missing", found: !!res.found, sourceKey: res.sourceKey || "", visibility: res.visibility || "standard" };
  }

  function getBus() {
    if (typeof globalThis !== "undefined" && globalThis.PB) return globalThis.PB;
    if (typeof window !== "undefined" && window.PB) return window.PB;
    return null;
  }

  function list() {
    return readLinks().map((r) => ({ ...r }));
  }

  function link(rec) {
    if (!rec || typeof rec !== "object") throw new Error("link requires an object");
    const fromPillar = String(rec.fromPillar || "").trim().toLowerCase();   // pillar ids are lower case everywhere (trial 4 #10)
    const fromId = String(rec.fromId ?? "").trim();
    const toPillar = String(rec.toPillar || "").trim().toLowerCase();
    const toId = String(rec.toId ?? "").trim();
    const kind = String(rec.kind || "related").trim();
    const label = rec.label != null ? String(rec.label).trim() : "";
    // What the link claims and who stands behind it (docs/architecture/RECORDS.md section 3). A link a person makes is "user" and
    // accepted; one an AI proposes stays "proposed" until reviewed, so an association is never mistaken for evidence.
    const basis = String(rec.basis || "user").trim();
    const R = (typeof globalThis !== "undefined" && globalThis.PRec) || null;
    if (R && !R.basisOk(basis)) throw new Error(`link basis '${basis}' is not one of ${R.BASES.join(", ")}`);
    const review = String(rec.review || (basis === "ai-proposed" ? "proposed" : basis === "disputed" ? "disputed" : "accepted")).trim();
    const fromCollection = rec.fromCollection != null ? String(rec.fromCollection).trim() : "";
    const toCollection = rec.toCollection != null ? String(rec.toCollection).trim() : "";
    const source = rec.source != null ? String(rec.source).trim() : "";

    if (!fromPillar || !fromId || !toPillar || !toId || !kind) {
      throw new Error("link requires fromPillar, fromId, toPillar, toId, and kind");
    }

    const items = readLinks();
    const idx = items.findIndex((r) =>
      r &&
      String(r.fromPillar || "").toLowerCase() === fromPillar &&
      String(r.fromId) === fromId &&
      String(r.toPillar || "").toLowerCase() === toPillar &&
      String(r.toId) === toId &&
      r.kind === kind
    );

    if (idx >= 0) {
      const existing = items[idx];
      if (label && label !== existing.label) {
        items[idx] = { ...existing, label };
        writeLinks(items);
        return { ...items[idx] };
      }
      return { ...existing };
    }

    const id = stableId(fromPillar, fromId, toPillar, toId, kind);
    const entry = {
      id,
      fromPillar,
      fromId,
      toPillar,
      toId,
      kind,
      label,
      basis,
      review,
      at: new Date().toISOString(),
    };
    if (fromCollection) entry.fromCollection = fromCollection;
    if (toCollection) entry.toCollection = toCollection;
    if (source) entry.source = source;
    items.push(entry);
    writeLinks(items);

    const bus = getBus();
    if (bus && bus.events && typeof bus.events.publish === "function") {
      const res = resolve(entry);
      const title = label || res.to.title || res.from.title || `${fromPillar}:${fromId} -> ${toPillar}:${toId} (${kind})`;
      bus.events.publish({ type: "link.created", pillar: fromPillar, ref: id, title });
    }

    return { ...entry };
  }

  function unlink(id) {
    const sid = String(id ?? "").trim();
    if (!sid) return false;
    const items = readLinks();
    const next = items.filter((r) => r && String(r.id) !== sid);
    if (next.length === items.length) return false;
    writeLinks(next);
    return true;
  }

  function forRecord(pillar, id) {
    const p = String(pillar || "").trim().toLowerCase();
    const rid = String(id ?? "").trim();
    const lc = (x) => String(x || "").toLowerCase();
    return readLinks()
      .filter((r) => r && ((lc(r.fromPillar) === p && String(r.fromId) === rid) || (lc(r.toPillar) === p && String(r.toId) === rid)))
      .map((r) => ({ ...r }));
  }

  function forPillar(pillar) {
    const p = String(pillar || "").trim().toLowerCase();
    const lc = (x) => String(x || "").toLowerCase();
    return readLinks()
      .filter((r) => r && (lc(r.fromPillar) === p || lc(r.toPillar) === p))
      .map((r) => ({ ...r }));
  }

  function resolve(linkOrId) {
    const linkObj = typeof linkOrId === "string"
      ? readLinks().find((r) => r && r.id === linkOrId) || null
      : linkOrId;
    if (!linkObj || typeof linkObj !== "object") return null;

    const from = resolveEndpoint(linkObj.fromPillar, linkObj.fromId, linkObj.fromCollection);
    const to = resolveEndpoint(linkObj.toPillar, linkObj.toId, linkObj.toCollection);
    return {
      ...linkObj,
      link: { ...linkObj },
      from,
      to,
      title: to.title || from.title || linkObj.label || "",
      status: to.found ? to.status : "missing",
      basis: linkObj.basis || "user",
      review: linkObj.review || "accepted",
      resolved: Boolean(from.found || to.found),
    };
  }

  /* Accept or reject a proposed link (an AI's suggestion, or one marked disputed). The link keeps its basis; only the review moves. */
  function review(id, state, note) {
    const sid = String(id ?? "").trim(); const st = String(state || "").trim();
    if (!["accepted", "rejected", "proposed", "disputed"].includes(st)) throw new Error("review state must be accepted, rejected, proposed or disputed");
    const items = readLinks(); const i = items.findIndex((r) => r && String(r.id) === sid);
    if (i < 0) return null;
    items[i] = { ...items[i], review: st, reviewedAt: new Date().toISOString(), ...(note ? { reviewNote: String(note) } : {}) };
    writeLinks(items);
    return { ...items[i] };
  }

  /* The same, named by record references ("hearth/asset/<id>"), which is how pillars should call it now. */
  function linkRefs(fromRef, toRef, opts) {
    const R = (typeof globalThis !== "undefined" && globalThis.PRec) || null;
    const a = R && R.parse(String(fromRef || "")), b = R && R.parse(String(toRef || ""));
    if (!a || !b) throw new Error("linkRefs needs two record references (load kit/records.js first)");
    return link(Object.assign({}, opts || {}, { fromPillar: a.pillar, fromCollection: a.collection, fromId: a.id, toPillar: b.pillar, toCollection: b.collection, toId: b.id }));
  }

  /* Every live link touching one record, with the record at the other end resolved: { link, kind, outbound, peer, basis, review }.
     Rejected links are left out. A link that names no collection (made before 10 Dec 2026) matches on pillar and id. */
  function about(ref, kind) {
    const R = (typeof globalThis !== "undefined" && globalThis.PRec) || null;
    const q = R && R.parse(String(ref || "")); if (!q) return [];
    const ids = new Set([q.id]); const decl = R.collection(q.pillar, q.collection);
    if (decl && decl.idPrefix) { if (q.id.startsWith(decl.idPrefix)) ids.add(q.id.slice(decl.idPrefix.length)); else ids.add(decl.idPrefix + q.id); }
    const end = (p, c, id) => p === q.pillar && ids.has(String(id)) && (!c || c === q.collection);
    return readLinks().filter((l) => l && l.review !== "rejected" && (!kind || l.kind === kind) && (end(l.fromPillar, l.fromCollection, l.fromId) || end(l.toPillar, l.toCollection, l.toId)))
      .map((l) => { const res = resolve(l), out = end(l.fromPillar, l.fromCollection, l.fromId); return { link: l, kind: l.kind, outbound: out, peer: out ? res.to : res.from, basis: res.basis, review: res.review }; });
  }

  const PLinks = { link, linkRefs, about, unlink, list, forRecord, forPillar, resolve, review, _key: LKEY };
  if (typeof window !== "undefined") window.PLinks = PLinks;
  if (typeof globalThis !== "undefined") globalThis.PLinks = PLinks;
})();
