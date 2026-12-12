/* Experience registry (Claude, 12 Dec 2026, C2 shared experience architecture).
   An experience is anything a pillar builds that another pillar may want to show: a Three.js environment or model, a
   historical reconstruction, a simulation, a procedural world, an architectural model, a cinematic transition, an
   atmosphere composition, an audio bed, an exhibition, a visualization or a game. Records already have one owner and
   contextual read access (docs/architecture/RECORDS.md, kit/record-graph.mjs); this does the same for experiences.

   Rules:
   - One canonical owner per experience: its id is "<owner>/<slug>", and the owner is a live or accepted-proposed pillar
     (or "hub"). Other pillars borrow it by reference and a view the owner grants; they never copy it.
   - Versions are semver plus a monotonic revision; references may pin "@1.2.0", "@^1", "@~1.2" or take the latest.
   - Lifecycle: draft -> review -> approved -> deprecated -> retired. Only approved (or deprecated, with a warning)
     experiences resolve outside their owner, unless the caller is a lab preview.
   - Private experiences (built on a pillar's private records) resolve only inside their owner and never name a public
     asset; they are never written to a media repo, a public cache or a service-worker precache.
   - Dependencies must exist, must not be retired, and must not form a cycle; resolution returns them in load order.
   Pure module: no storage, no network, no DOM. Builds on ChatGPT's experience-contract proposal (12 Dec 2026). */

export const KINDS = Object.freeze(["environment", "model", "reconstruction", "simulation", "procedural", "architecture",
  "transition", "atmosphere", "audio", "exhibition", "visualization", "game"]);
export const LIFECYCLE = Object.freeze(["draft", "review", "approved", "deprecated", "retired"]);
const ID = /^[a-z][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

export function parseRef(ref) {
  const m = /^([a-z][a-z0-9-]*\/[a-z0-9][a-z0-9-]*)(?:@([~^]?)(\d+)(?:\.(\d+))?(?:\.(\d+))?)?$/.exec(String(ref || ""));
  if (!m) throw new Error(`Invalid experience reference '${ref}'`);
  const [, id, op, a, b, c] = m;
  const range = a == null ? null : { op: op || "=", v: [Number(a), b == null ? null : Number(b), c == null ? null : Number(c)] };
  return { id, owner: id.split("/")[0], range };
}

const ver = (s) => { const m = SEMVER.exec(s || ""); return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
const cmp = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];

export function satisfies(version, range) {
  const v = ver(version);
  if (!v) return false;
  if (!range) return true;
  const [a, b, c] = range.v;
  if (range.op === "=") return v[0] === a && (b == null || v[1] === b) && (c == null || v[2] === c);
  const lo = [a, b ?? 0, c ?? 0];
  if (cmp(v, lo) < 0) return false;
  if (range.op === "^") return a > 0 ? v[0] === a : v[0] === 0 && v[1] === (b ?? 0);
  if (range.op === "~") return v[0] === a && (b == null || v[1] === b);
  return false;
}

/** Signature visuals every live local pillar already has (pillars.json signatureComponent), as approved experiences. */
export function fromRegistry(registry) {
  return (registry.pillars || [])
    .filter((p) => p.state === "live" && p.hostingType === "local" && p.signatureComponent)
    .map((p) => ({
      id: `${p.id}/signature`, owner: p.id, kind: "visualization", title: `${p.name}: signature`, version: "1.0.0", revision: 1,
      lifecycle: "approved", access: p.protectionLevel === "standard" ? "public" : "private",
      entry: { module: p.signatureComponent }, share: p.protectionLevel === "standard" ? "all" : "owner", derived: true,
      provenance: { source: "pillars.json signatureComponent", license: "project" }, reducedMotion: "static",
    }));
}

/** Every problem with a catalog, as plain sentences. `owners` maps id -> "live" | "proposed". */
export function validateCatalog(entries, { owners, exists = () => true } = {}) {
  const errors = [];
  const byId = new Map();
  for (const e of entries) {
    const at = `experience '${e && e.id}'`;
    if (!e || !ID.test(e.id || "")) { errors.push(`${at}: id must be '<owner>/<slug>'`); continue; }
    if (byId.has(e.id)) errors.push(`${at}: duplicate id`);
    byId.set(e.id, e);
    const owner = e.id.split("/")[0];
    if (e.owner !== owner) errors.push(`${at}: owner '${e.owner}' does not match its id`);
    const state = owners && owners.get(owner);
    if (owners && !state) errors.push(`${at}: owner '${owner}' is not a live or proposed pillar`);
    if (state === "proposed" && !["draft", "review"].includes(e.lifecycle)) errors.push(`${at}: its owner is only proposed, so it can be draft or review, not '${e.lifecycle}'`);
    if (!KINDS.includes(e.kind)) errors.push(`${at}: unknown kind '${e.kind}'`);
    if (!LIFECYCLE.includes(e.lifecycle)) errors.push(`${at}: unknown lifecycle '${e.lifecycle}'`);
    if (!ver(e.version)) errors.push(`${at}: version must be semver (x.y.z)`);
    if (!Number.isSafeInteger(e.revision) || e.revision < 1) errors.push(`${at}: revision must be a positive whole number`);
    if (!e.title) errors.push(`${at}: missing title`);
    if (!["public", "private"].includes(e.access)) errors.push(`${at}: access must be public or private`);
    if (!e.provenance || !e.provenance.source || !e.provenance.license) errors.push(`${at}: provenance needs source and license`);
    if (!e.entry || (!e.entry.module && !(e.assets || []).length)) errors.push(`${at}: needs an entry module or media assets`);
    if (e.entry && e.entry.module) {
      if (!/^[a-z0-9][a-z0-9_./-]*\.m?js$/.test(e.entry.module) || e.entry.module.includes("..")) errors.push(`${at}: entry module must be a relative .js path inside the repo`);
      else if (!exists(e.entry.module)) errors.push(`${at}: entry module '${e.entry.module}' does not exist`);
    }
    if (e.access === "private") {
      if (e.share && e.share !== "owner") errors.push(`${at}: a private experience is shared with its owner only`);
      if ((e.assets || []).length) errors.push(`${at}: a private experience cannot name public media assets`);
    }
    if (e.lifecycle === "retired" && !e.replacedBy && !e.retiredNote) errors.push(`${at}: a retired experience needs replacedBy or retiredNote`);
    for (const [consumer, view] of Object.entries(e.views || {})) {
      if (owners && !owners.has(consumer) && consumer !== "hub") errors.push(`${at}: view granted to unknown pillar '${consumer}'`);
      if (!view || typeof view.mode !== "string") errors.push(`${at}: view for '${consumer}' needs a mode`);
      if (e.access === "private" && consumer !== owner) errors.push(`${at}: private, so it cannot grant a view to '${consumer}'`);
    }
    if (!["reduce", "static", "poster", "off"].includes(e.reducedMotion)) errors.push(`${at}: reducedMotion must say what happens (static, poster, reduce or off)`);
  }
  for (const e of byId.values()) {
    for (const dep of e.dependencies || []) {
      let r; try { r = parseRef(dep); } catch (err) { errors.push(`experience '${e.id}': ${err.message}`); continue; }
      const d = byId.get(r.id);
      if (!d) errors.push(`experience '${e.id}': depends on missing '${r.id}'`);
      else {
        if (!satisfies(d.version, r.range)) errors.push(`experience '${e.id}': needs '${dep}' but '${r.id}' is ${d.version}`);
        if (d.lifecycle === "retired") errors.push(`experience '${e.id}': depends on retired '${r.id}'`);
        if (d.access === "private" && d.owner !== e.owner) errors.push(`experience '${e.id}': depends on another pillar's private '${r.id}'`);
      }
    }
  }
  const seen = new Set(), stack = new Set();
  const visit = (id, trail) => {
    if (stack.has(id)) { errors.push(`experience dependency cycle: ${[...trail, id].join(" -> ")}`); return; }
    if (seen.has(id) || !byId.has(id)) return;
    stack.add(id);
    for (const dep of byId.get(id).dependencies || []) { try { visit(parseRef(dep).id, [...trail, id]); } catch { /* reported above */ } }
    stack.delete(id); seen.add(id);
  };
  for (const id of byId.keys()) visit(id, []);
  return errors;
}

/** What a consumer may load: the experience, the view its owner granted, and its dependencies in load order. */
export function resolve(entries, ref, { pillar, lab = false } = {}) {
  const { id, owner, range } = parseRef(ref);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const e = byId.get(id);
  if (!e || e.owner !== owner) throw new Error(`No experience '${id}'`);
  if (!satisfies(e.version, range)) throw new Error(`'${id}' is ${e.version}, which does not satisfy '${ref}'`);
  const self = pillar === owner;
  if (e.access === "private" && !self) throw new Error(`'${id}' is private to ${owner}`);
  const granted = self || e.share === "all" || Boolean(e.views && e.views[pillar]);
  if (!granted) throw new Error(`${owner} has not granted '${pillar}' a view of '${id}'`);
  const usable = e.lifecycle === "approved" || e.lifecycle === "deprecated" || ((self || lab) && ["draft", "review"].includes(e.lifecycle));
  if (!usable) throw new Error(`'${id}' is ${e.lifecycle}`);
  const order = [], done = new Set();
  const walk = (x) => {
    if (done.has(x.id)) return; done.add(x.id);
    for (const dep of x.dependencies || []) { const d = byId.get(parseRef(dep).id); if (d) walk(d); }
    order.push(x.id);
  };
  walk(e);
  const view = (e.views && e.views[pillar]) || { mode: "default" };
  return Object.freeze({
    id, owner, version: e.version, revision: e.revision, kind: e.kind, view: Object.freeze({ ...view }),
    load: Object.freeze(order), warnings: Object.freeze(e.lifecycle === "deprecated" ? [`'${id}' is deprecated${e.replacedBy ? `; use '${e.replacedBy}'` : ""}`] : []),
    reducedMotion: e.reducedMotion,
  });
}

/** Experiences another pillar could borrow, for a "borrow from" picker. Private ones never appear outside their owner. */
export function borrowable(entries, pillar) {
  return entries.filter((e) => e.owner !== pillar && e.access === "public" && (e.share === "all" || (e.views && e.views[pillar])) && ["approved", "deprecated"].includes(e.lifecycle))
    .map((e) => ({ id: e.id, title: e.title, kind: e.kind, owner: e.owner }));
}
