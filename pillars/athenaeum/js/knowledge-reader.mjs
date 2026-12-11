/* Native search adapter (from Knowledge Foundation v6; Claude, 10 Dec 2026): ranked hits that open the original record's deep link in
   the present app, with the reason a question route led there. It composes the catalog editions through knowledge-api.mjs's
   catalogOverlay, so there is one composition. Do not expose a private model on window or persist a second copy. */
import { createKnowledge } from "./knowledge.mjs";
import { inquiryDirectory } from "./knowledge-inquiries.mjs";
import { catalogOverlay } from "./knowledge-api.mjs";
import v1 from "../data/inquiries-v1.mjs";

export function nativeIdeaReader({ vault, curated, research, expanded = false }) {
  // A legacy device may have merged a seed by title; missing endpoints are never guessed.
  const { overlay, issues } = expanded ? catalogOverlay({ vault, curated }) : catalogOverlay({ vault, curated, editions: ["v1"] });
  const model = createKnowledge({ vault, curated, research, overlay });
  const missing = issues.reduce((n, x) => n + (x.dropped || 1), 0);
  return Object.freeze({
    missingProposals: missing,
    directory: () => inquiryDirectory(model),
    search(query, limit = 8) {
      return model.discover(query, { limit }).map((r) => {
        const n = model.get(r.id), route = (n.namespace === "vault" ? "idea/" : "library/") + encodeURIComponent(n.sourceId);
        const match = r.matches.find((x) => x.kind === "inquiry-route") || r.matches[0];
        return { id: r.id, sourceId: n.sourceId, namespace: n.namespace, title: r.title, route, reason: match.kind === "inquiry-route" ? `Proposed inquiry: ${match.reason}` : `Search match: ${match.fields.join(", ")}`, status: match.status };
      });
    },
  });
}
export { v1 as inquiriesV1 };
