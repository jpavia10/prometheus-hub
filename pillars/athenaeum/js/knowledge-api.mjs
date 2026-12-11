/* Athenaeum's knowledge API (Claude, 10 Dec 2026; contract docs/architecture/ATHENAEUM-KNOWLEDGE.md). The one interface a reader,
   an editor or a new experience builds on. It composes the knowledge model of ChatGPT's Knowledge Foundation v6 (knowledge.mjs: a
   lossless projection of the idea vault, the curated library, world history and the research packs, with typed relations that
   carry their provenance), its editorial question catalog (data/inquiries-v1..v3.mjs) and the owner's own review decisions.

   Nothing here stores anything. Review decisions are rows in Athenaeum's own `reviews` collection (prometheus.athenaeum.reviews,
   athenaeum/review/<id>), appended by the app and never edited: `review()` only returns the row to append. A decision applies while
   the record it was made about still reads as it did; if the record's title has changed since, the decision stays visible as
   history and the route returns to "proposed" until reviewed again. A later refinement of an idea is a refinement, not a change of
   mind: nothing in this API infers one.

   openKnowledge({ vault, curated, history, research, reviews }) -> {
     stats(), get(ref), search(q, opts), searchPage(q, { include, limit, cursor }), connections(ref, opts), related(ref, opts),
     versions(ref), moment(locator), questions(), facets(), historyFor({ regions, from, to, includeWorld, limit }), reviews(),
     review(relationId, status, reason), capture(fields, { by }), refine(ref, text, { by, kind, supersedes }) }
   openExampleKnowledge() opens the same surface on the shipped example data only (the four script globals), never a person's vault.
   searchPage, moment and openExampleKnowledge were asked for by Astra while building the first experience (ATH-AST-02, 11 Dec 2026).

   capture and refine are how anything other than the present forms (Astra, an AI's proposal) adds to the vault. Like review(), they
   only shape and check the row; the app stores it. Each needs `by`: the owner, or a named AI ("ai:<agent>[:<model>]"). An AI's idea is
   kept as proposed by that AI and shown so, never as the owner's; only the owner records a change of position (11 Dec 2026). */
import { createKnowledge, ref } from "./knowledge.mjs";
import { expandInquiries, inquiryDirectory } from "./knowledge-inquiries.mjs";
import v1 from "../data/inquiries-v1.mjs";
import v3 from "../data/inquiries-v3.mjs";
import { historyContext } from "../../../kit/knowledge-context.mjs";
import { author } from "./model.js";

export const knowledgeApi = "athenaeum.knowledge-api/1";
const STATUSES = ["confirmed", "rejected", "proposed"];
const IDEA_STATUS = ["live", "parked", "merged", "done"], KINDS = ["refinement", "position-change"];
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const who = (by) => { const a = author(by); ok(a, 'by must be "owner" or "ai:<agent>[:<model>]"'); return a; };
const ok = (b, m) => { if (!b) throw new TypeError(m); };
const fnv = (t) => { let h = 0x811c9dc5; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
const MAX_HITS = 5000;

/** The editorial question routes that still point at real records: v1's hand-built routes, then the v2 and v3 catalogs. A route
    whose anchor no longer appears in its record's title is dropped and reported, never guessed. */
export function catalogOverlay({ vault = [], curated = [], editions = ["v1", "v2", "v3"] } = {}) {
  const known = new Set([...vault.map((r) => ref("vault", r.id)), ...curated.map((r) => ref("curated", r.id)), ...v1.entities.map((r) => ref(r.namespace, r.id))]);
  const base = { ...v1, relations: v1.relations.filter((e) => known.has(e.from) && known.has(e.to)) };
  const dropped = v1.relations.length - base.relations.length;
  const issues = dropped ? [{ edition: "v1", dropped }] : [];
  let overlay = base;
  if (editions.includes("v2")) { const two = expandInquiries({ vault, curated, base: overlay }); overlay = two.overlay; issues.push(...two.issues); }
  if (editions.includes("v3")) { const three = expandInquiries({ vault, curated, base: overlay, catalog: v3, edition: "v3" }); overlay = three.overlay; issues.push(...three.issues); }
  return { overlay, issues };
}

/** Owner review rows -> the model's decisions, in the order they were made. */
function decide(relations, reviews, titles) {
  const ledger = [], decisions = [], current = new Map();
  const rows = (Array.isArray(reviews) ? reviews : []).filter((r) => r && typeof r === "object").slice().sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")));
  for (const r of rows) {
    const rel = relations.get(r.relation);
    if (!rel || !STATUSES.includes(r.status) || !r.id) { ledger.push({ ...r, applied: false, why: rel ? "not a valid decision" : "that route is no longer in the catalog" }); continue; }
    const now = titles.get(rel.to);
    if (r.titleThen != null && now != null && r.titleThen !== now) { ledger.push({ ...r, applied: false, why: "the record has changed since this decision" }); continue; }
    const prior = current.get(rel.id) ?? rel.status;
    if (prior === r.status) { ledger.push({ ...r, applied: false, why: "no change" }); continue; }
    decisions.push({ id: "review:" + r.id, relationId: rel.id, status: r.status, expectedStatus: prior,
      provenance: { source: ref("annotation", "review-" + r.id), actor: "Owner", ownerApproved: true, basis: r.reason ? String(r.reason) : "Reviewed in Athenaeum on this device" } });
    current.set(rel.id, r.status); ledger.push({ ...r, applied: true });
  }
  return { decisions, ledger, current };
}

export function openKnowledge({ vault = [], curated = [], history = [], research = {}, reviews = [] } = {}) {
  const { overlay, issues } = catalogOverlay({ vault, curated });
  const relations = new Map(overlay.relations.map((r) => [r.id, r]));
  const titles = new Map([...vault.map((r) => [ref("vault", r.id), r.title]), ...curated.map((r) => [ref("curated", r.id), r.title])]);
  const { decisions, ledger, current } = decide(relations, reviews, titles);
  const model = createKnowledge({ vault, curated, history, research, overlay: { ...overlay, decisions } });
  /* Each moment keeps its place: "<idea ref>#origin" or "#chain[N]" (a chain is only ever appended to, so N never moves), and a
     moment written through refine() also carries an id of its own. */
  const momentsOf = (id) => {
    const n = model.get(id); if (!n) return [];
    const chain = Array.isArray(n.record.chain) ? n.record.chain : [];
    return model.moments(n.id).map((m) => { const f = m.ref.field, i = /^chain\[(\d+)\]$/.exec(f), mid = i && typeof chain[+i[1]]?.id === "string" ? chain[+i[1]].id : null;
      return Object.freeze({ ...m, locator: n.id + "#" + (f === "record" ? "origin" : f), ...(mid ? { id: mid } : {}) }); });
  };
  return Object.freeze({
    schema: knowledgeApi,
    stats: () => ({ ...model.stats(), questions: model.all("inquiry").length, routes: overlay.relations.length, routeIssues: issues.length, reviews: ledger.length, applied: decisions.length }),
    /** One record by reference: its collection, id in that collection, title and the record itself (read-only). */
    get(id) { const n = model.get(id); return n ? { id: n.id, collection: n.id.split("/")[1], sourceId: n.sourceId, title: n.title, record: n.record } : null; },
    /** Ranked records for a query, by recorded fields and question routes; dates and categories never decide identity. */
    search(q, { limit = 20, include = ["vault", "curated"] } = {}) { return model.discover(String(q || ""), { namespaces: include, limit }); },
    /** The same ranking a page at a time: { hits, total, nextCursor }. nextCursor is null once the results are exhausted, so a reader
        can tell "that is all" from "there is more". The order is fixed for one openKnowledge() snapshot; total counts at most 5000. */
    searchPage(q, { limit = 20, include = ["vault", "curated"], cursor = null } = {}) {
      ok(Number.isInteger(limit) && limit >= 1 && limit <= 200, "limit is 1 to 200");
      const all = model.discover(String(q || ""), { namespaces: include, limit: MAX_HITS });
      const at = cursor == null ? 0 : Number((/^o:(\d+)$/.exec(String(cursor)) || [])[1] ?? NaN);
      ok(Number.isInteger(at) && at >= 0 && at <= all.length, "cursor is a nextCursor from this search");
      return { hits: all.slice(at, at + limit), total: all.length, nextCursor: at + limit < all.length ? "o:" + (at + limit) : null };
    },
    /** Every relation touching a record, with its type, status and provenance. Rejected routes are left out unless asked for. */
    connections(id, opts) { return model.connections(id, opts); },
    /** Ideas that share tags or terms and are not yet linked: a suggestion, never a relationship. */
    related(id, opts) { return model.suggest(id, opts); },
    /** An idea's origin and every refinement after it, each with its date and who made it where that is recorded. */
    versions(id) { return momentsOf(id); },
    /** One moment by its locator ("<idea ref>#origin", "#chain[N]", or "#<moment id>"), or null. */
    moment(locator) {
      const s = String(locator || ""), k = s.lastIndexOf("#"); if (k < 1) return null;
      const key = s.slice(k + 1); return momentsOf(s.slice(0, k)).find((m) => m.locator.endsWith("#" + key) || m.id === key) || null;
    },
    /** The questions and the routes from each to the ideas it reaches: each route's relation id (for review), the idea, the reason,
        who proposed it and its effective status. Set-aside routes are included so a reader can show them and undo the decision. */
    questions() {
      return model.all("inquiry").map((n) => ({ id: n.id, title: n.title, kind: n.record.kind || "question", aliases: n.record.aliases || [], provenance: n.record.provenance || null,
        routes: model.connections(n.id, { includeRejected: true }).filter((c) => { const o = model.get(c.other); return o && (o.namespace === "vault" || o.namespace === "curated"); })
          .map((c) => ({ relation: c.relation.id, id: c.other, title: model.get(c.other).title, type: c.relation.type, status: c.relation.status, reason: c.relation.reason || "", provenance: c.relation.provenance })) }))
        .filter((q) => q.routes.length);
    },
    /** Recorded tags and themes as ways in (recorded metadata, separate from the editorial questions). */
    facets() { return inquiryDirectory(model).facets; },
    /** World history around a place and a span of years (Athenaeum's canonical entries; nearness in time or place is not participation). */
    historyFor(opts) { return historyContext(history, opts); },
    /** Every owner decision on this device, applied or kept as history, with the reason it was not applied. */
    reviews() { return ledger.map((x) => ({ ...x })); },
    /** A new idea, checked and shaped; the caller stores it (Athenaeum: S.add("ideas", row)). The owner's is "typed"; an AI's keeps
        origin "ai" and its name, and Athenaeum shows it as proposed by that AI. */
    capture({ title, body, tags = [], why = "", status = "live" } = {}, { by, today } = {}) {
      const a = who(by), t = String(title || "").trim(), b = String(body || "").trim();
      ok(t && t.length <= 120, "a title of 1 to 120 characters"); ok(b && b.length <= 2000, "a body of 1 to 2000 characters"); ok(IDEA_STATUS.includes(status), "status must be live, parked, merged or done");
      const tg = (Array.isArray(tags) ? tags : String(tags).split(",")).map((x) => String(x).trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean).slice(0, 20);
      return { title: t, body: b, tags: tg, created: today || localDay(), chain: [], lastResurfaced: null, archived: false, origin: a.kind === "owner" ? "typed" : "ai", by: a.kind === "owner" ? "owner" : String(by), status, ...(String(why).trim() ? { why: String(why).trim().slice(0, 400) } : {}) };
    },
    /** A refinement of one of the owner's ideas, or (the owner only) a change of position: what was thought before stays as it was and
        this says what is thought now, optionally naming the moment it replaces ("origin" or "chain[N]"). Returns the idea's id and the
        entry; the caller appends it to that idea's chain. */
    refine(id, text, { by, kind = "refinement", supersedes, today } = {}) {
      const a = who(by), n = model.get(id), x = String(text || "").trim();
      ok(n && n.namespace === "vault", "only an idea in the vault can be refined"); ok(x && x.length <= 2000, "text of 1 to 2000 characters"); ok(KINDS.includes(kind), "kind must be refinement or position-change");
      ok(kind !== "position-change" || a.kind === "owner", "only the owner records a change of position");
      const len = Array.isArray(n.record.chain) ? n.record.chain.length : 0;
      ok(supersedes == null || supersedes === "origin" || (new RegExp("^chain\\[(\\d+)\\]$").test(supersedes) && +supersedes.slice(6, -1) < len), "supersedes is origin or chain[N] of this idea");
      const date = today || localDay(), by2 = a.kind === "owner" ? "owner" : String(by);
      return { idea: n.sourceId, entry: { id: "m-" + fnv([n.id, len, date, by2, x].join("\u0001")), date, text: x, by: by2, ...(kind === "position-change" ? { kind } : {}), ...(supersedes != null ? { supersedes } : {}) } };
    },
    /** The row to append for a decision on a route; the caller stores it (Athenaeum: S.add("reviews", row)). */
    review(relationId, status, reason) {
      const rel = relations.get(relationId);
      ok(rel, "unknown route"); ok(STATUSES.includes(status), "status must be confirmed, rejected or proposed");
      const prior = current.get(rel.id) ?? rel.status;
      ok(prior !== status, `the route is already ${status}`);
      return { relation: rel.id, status, reason: reason ? String(reason).slice(0, 400) : "", target: rel.to, titleThen: titles.get(rel.to) ?? null, expected: prior };
    },
  });
}

/** The discovery surface on the shipped example data alone (ideas-seed.js, data/ideas-curated.js, data/world-history.js and
    data/ideas-realworld.js, loaded as scripts first): what a prototype opens on, so it never binds a person's vault by accident. */
export function openExampleKnowledge(g = globalThis) {
  const data = { vault: g.ATHENAEUM_IDEAS, curated: g.ATHENAEUM_CURATED, history: g.PK_HISTORY?.entries, research: g.ATHENAEUM_REALWORLD };
  for (const [k, v] of Object.entries(data)) ok(v != null, `the shipped example ${k} is not loaded (add its script tag first)`);
  return openKnowledge(data);
}
