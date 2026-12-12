/* SYNAPSE increment 01: read-only projection of manifest-declared records and
 * existing PLinks edges. No new database, storage writes, network or AI calls.
 * Local-only convenience, NOT an authentication or encryption boundary. */
const CONTRACTS = Object.freeze({
  'prometheus.athenaeum.ideas': { pillar: 'athenaeum', collection: 'idea', kind: 'idea' },
  'prometheus.foundry.projects': { pillar: 'foundry', collection: 'project', kind: 'build' },
  'prometheus.forge.assignments': { pillar: 'forge', collection: 'assignment', kind: 'assignment' },
});
const RULES = Object.freeze([
  { kind: 'builds-from', from: 'prometheus.athenaeum.ideas', to: 'prometheus.foundry.projects' },
  { kind: 'handoff-to', from: 'prometheus.foundry.projects', to: 'prometheus.forge.assignments' },
]);
export const SYNAPSE_SOURCES = Object.freeze(Object.keys(CONTRACTS));
const MAX_ROWS = 20_000, MAX_LINKS = 10000, MAX_RAW_CHARS = 12 * 1024 * 1024;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const validId = v => {
  if (Number.isSafeInteger(v)) return true;
  if (typeof v !== 'string' || !v.length || v.length > 256 || /[\u0000-\u001f\u007f]/.test(v)) return false;
  try { encodeURIComponent(v); return true; } catch { return false; }
};
// Cap UTF-16 units without splitting a valid surrogate pair. Replace malformed
// input units, without allocating a second copy of an arbitrarily long title.
function clipTitle(s) {
  let out = s.slice(0, 240);
  if (out.length === 240 && /[\uD800-\uDBFF]$/.test(out) && /[\uDC00-\uDFFF]/.test(s[240] || '')) out = out.slice(0, -1);
  return typeof out.toWellFormed === 'function' ? out.toWellFormed() : Array.from(out, c => c.length === 1 && /[\uD800-\uDFFF]/.test(c) ? '\uFFFD' : c).join('');
}
const keyOf = ref => JSON.stringify([ref.pillar, ref.store, String(ref.id)]);
const bound = (n, fallback, min, max) => Number.isInteger(n) ? Math.max(min, Math.min(max, n)) : fallback;
function normalize(ref) {
  if (!record(ref) || typeof ref.pillar !== 'string' || typeof ref.store !== 'string' || !validId(ref.id)) return null;
  if (!own(CONTRACTS, ref.store) || CONTRACTS[ref.store].pillar !== ref.pillar) return null;
  return { pillar: ref.pillar, store: ref.store, id: String(ref.id) };
}
function declaration(manifests, store) {
  const c = CONTRACTS[store];
  const ms = manifests.filter(m => record(m) && m.id === c.pillar);
  if (ms.length !== 1) return null;
  const m = ms[0];
  if (m.manifest !== 1 || m.state !== 'live' || m.route !== `pillars/${c.pillar}/` || !Array.isArray(m.owns) || !m.owns.includes(store)) return null;
  const rs = Array.isArray(m.records) ? m.records.filter(r => record(r) && r.key === store) : [];
  const ss = Array.isArray(m.search) ? m.search.filter(s => record(s) && s.key === store) : [];
  if (rs.length !== 1 || ss.length !== 1 || rs[0].kind !== c.kind || ss[0].kind !== c.kind || rs[0].title !== 'title' || ss[0].title !== 'title') return null;
  // Only these existing route forms are permitted. No arbitrary URL/HTML.
  if (ss[0].open !== '' && ss[0].open !== '#idea/{id}') return null;
  if (ss[0].open === '#idea/{id}' && c.pillar !== 'athenaeum') return null;
  return { route: m.route, open: ss[0].open, kind: c.kind };
}
function readRows(read, store, limit) {
  try {
    const raw = read(store);
    if (raw === null) return { rows: [] };
    if (typeof raw !== 'string') return { error: 'unavailable' };
    if (raw.length > MAX_RAW_CHARS) return { error: 'store-limit' };
    let rows;
    try { rows = JSON.parse(raw); } catch { return { error: 'invalid-store' }; }
    if (!Array.isArray(rows)) return { error: 'invalid-store' };
    if (rows.length > limit) return { error: 'store-limit' };
    return { rows };
  } catch { return { error: 'unavailable' }; }
}
/** Only explicitly selected stores are read. Existing link kinds are mapped to
 * exact record collections; unqualified IDs are never guessed across stores.
 * Each call takes a fresh read snapshot (not atomic across browser tabs). */
export function createRecordGraph({ manifests = [], read, allowedStores = [] } = {}) {
  if (!Array.isArray(manifests) || typeof read !== 'function' || !Array.isArray(allowedStores)) throw new TypeError('record graph requires manifests, read and allowedStores');
  const selected = new Set(allowedStores.filter(s => typeof s === 'string' && own(CONTRACTS, s)));
  function session() {
    const cache = new Map(), indexes = new Map();
    const get = store => {
      if (!cache.has(store)) cache.set(store, readRows(read, store, store === 'prometheus.bus.links' ? MAX_LINKS : MAX_ROWS));
      return cache.get(store);
    };
    function resolve(input) {
      const ref = normalize(input);
      // Blocked responses intentionally omit even the requested identifiers.
      if (!ref || !selected.has(ref.store)) return { status: 'blocked' };
      const d = declaration(manifests, ref.store);
      if (!d) return { status: 'manifest-mismatch' };
      const result = get(ref.store);
      if (result.error) return { status: result.error, ref };
      if (!indexes.has(ref.store)) {
        const index = new Map();
        for (const r of result.rows) {
          if (!record(r) || !own(r, 'id') || !validId(r.id)) continue;
          const id = String(r.id);
          const hits = index.get(id) || []; hits.push(r); index.set(id, hits);
        }
        indexes.set(ref.store, index);
      }
      const matches = indexes.get(ref.store).get(ref.id) || [];
      if (matches.length !== 1) return { status: matches.length ? 'ambiguous' : 'missing', ref };
      const r = matches[0];
      if (!own(r, 'title') || typeof r.title !== 'string' || !r.title.trim()) return { status: 'invalid-record', ref };
      return { status: 'found', ref, kind: d.kind, title: clipTitle(r.title), archived: r.archived === true,
        href: d.route + d.open.replace('{id}', encodeURIComponent(ref.id)), recordDeepLink: d.open.includes('{id}') };
    }
    function trace(root, options = {}) {
      if (!record(options)) options = {};
      const start = resolve(root);
      const empty = { schema: 'prometheus-local-record-graph', version: 1, localOnly: true, nodes: [], edges: [], diagnostics: {}, truncated: false };
      if (start.status !== 'found') return { ...empty, status: start.status };
      const maxDepth = bound(options.maxDepth, 2, 0, 4), maxNodes = bound(options.maxNodes, 24, 1, 100), maxEdges = bound(options.maxEdges, 64, 1, 200);
      const nodes = new Map([[keyOf(start.ref), { ...start, depth: 0 }]]), edges = new Map(), diagnostics = {};
      const count = k => { diagnostics[k] = (diagnostics[k] || 0) + 1; };
      // Keep selected rules even if a neighbor manifest is incompatible. Resolve
      // rejects that neighbor before its store is read, and the trace reports
      // the mismatch when a relevant edge exists rather than hiding the edge.
      const enabled = RULES.filter(r => selected.has(r.from) && selected.has(r.to));
      if (!enabled.length || !maxDepth) return { ...empty, status: 'ok', nodes: [...nodes.values()] };
      const result = get('prometheus.bus.links');
      if (result.error) return { ...empty, status: 'partial', nodes: [...nodes.values()], diagnostics: { [result.error]: 1 } };
      // Project only recognized typed edges; labels and arbitrary link fields
      // are deliberately not carried into the graph.
      const adjacent = new Map();
      for (const row of result.rows) {
        if (!record(row)) { count('invalid-edge'); continue; }
        const rule = enabled.find(r => r.kind === row.kind && CONTRACTS[r.from].pillar === row.fromPillar && CONTRACTS[r.to].pillar === row.toPillar);
        if (!rule) continue;
        // Since d174, PLinks may name a collection (kit/records.js). A link from another collection of the same
        // pillar (an Athenaeum shelf entry, say) is not an edge between these stores, even when the ids collide.
        const fc = row.fromCollection == null ? '' : String(row.fromCollection).trim(), tc = row.toCollection == null ? '' : String(row.toCollection).trim();
        if ((fc && fc !== CONTRACTS[rule.from].collection) || (tc && tc !== CONTRACTS[rule.to].collection)) { count('other-collection'); continue; }
        const from = normalize({ pillar: row.fromPillar, store: rule.from, id: row.fromId });
        const to = normalize({ pillar: row.toPillar, store: rule.to, id: row.toId });
        if (!from || !to) { count('invalid-edge'); continue; }
        const edge = { kind: rule.kind, from, to };
        for (const k of new Set([keyOf(from), keyOf(to)])) {
          const rows = adjacent.get(k) || []; rows.push(edge); adjacent.set(k, rows);
        }
      }
      const queue = [nodes.get(keyOf(start.ref))];
      let truncated = false;
      for (let i = 0; i < queue.length; i++) {
        const cur = queue[i], ck = keyOf(cur.ref);
        if (cur.depth >= maxDepth) continue;
        for (const edge of adjacent.get(ck) || []) {
          const fk = keyOf(edge.from), tk = keyOf(edge.to);
          if (fk !== ck && tk !== ck) continue;
          const other = fk === ck ? edge.to : edge.from, ok = keyOf(other);
          const ek = JSON.stringify([edge.kind, fk, tk]);
          if (edges.has(ek)) continue;
          const endpoint = nodes.get(ok) || resolve(other);
          if (endpoint.status !== 'found') { count(endpoint.status); continue; }
          if ((!nodes.has(ok) && nodes.size >= maxNodes) || edges.size >= maxEdges) { truncated = true; continue; }
          if (!nodes.has(ok)) { const node = { ...endpoint, depth: cur.depth + 1 }; nodes.set(ok, node); queue.push(node); }
          edges.set(ek, edge);
        }
      }
      return { ...empty, status: Object.keys(diagnostics).length || truncated ? 'partial' : 'ok', nodes: [...nodes.values()], edges: [...edges.values()], diagnostics, truncated };
    }
    return { resolve, trace };
  }
  return Object.freeze({ resolve: ref => session().resolve(ref), trace: (ref, options) => session().trace(ref, options) });
}
