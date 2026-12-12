// Paths are readings of the source relationships. The ordering never changes a claim.
const allowed = new Set(["recorded", "confirmed", "proposed"]);
export function routesBetween(
  K,
  start,
  end,
  { exclude = null, proposals = true } = {},
) {
  const paths = [],
    cache = new Map(),
    rejected = new Map();
  let limited = false,
    visits = 0;
  function neighbors(ref) {
    if (cache.has(ref)) return cache.get(ref);
    if (cache.size >= 160) {
      limited = true;
      return [];
    }
    const rows = K.connections(ref, { includeRejected: true });
    if (rows.length > 80) limited = true;
    const byTarget = new Map();
    for (const step of rows.slice(0, 80)) {
      const { relation: r, other } = step;
      if (r.status === "rejected") {
        rejected.set(r.id, r);
        continue;
      }
      if (
        !allowed.has(r.status) ||
        other === exclude ||
        (!proposals && r.status === "proposed")
      )
        continue;
      const previous = byTarget.get(other);
      const cost = (x) =>
        Number(x.relation.status === "proposed") * 2 +
        Number(x.direction === "incoming");
      if (!previous || cost(step) < cost(previous)) byTarget.set(other, step);
    }
    const result = [...byTarget.values()];
    cache.set(ref, result);
    return result;
  }
  if (!K.get(start) || !K.get(end) || start === end)
    return { paths, limited, rejected: [] };
  let frontier = [{ ids: [start], steps: [], proposed: 0 }];
  for (let depth = 1; depth <= 5 && frontier.length; depth++) {
    const next = [];
    for (const path of frontier) {
      for (const step of neighbors(path.ids.at(-1))) {
        if (++visits > 12000) {
          limited = true;
          break;
        }
        if (path.ids.includes(step.other)) continue;
        const candidate = {
          ids: [...path.ids, step.other],
          steps: [...path.steps, step],
          proposed: path.proposed + Number(step.relation.status === "proposed"),
        };
        if (step.other === end) paths.push(candidate);
        else if (depth < 5) next.push(candidate);
      }
      if (visits > 12000) break;
    }
    if (visits > 12000) break;
    if (next.length > 400) limited = true;
    frontier = next.sort((a, b) => a.proposed - b.proposed).slice(0, 400);
  }
  // Prefer fewer editorial assumptions, then shorter paths. Diversify by intermediate record.
  paths.sort(
    (a, b) => a.proposed - b.proposed || a.steps.length - b.steps.length,
  );
  const selected = [],
    used = new Set();
  for (const path of paths) {
    const middle = path.ids.slice(1, -1);
    if (selected.length && middle.every((id) => used.has(id))) continue;
    selected.push(path);
    middle.forEach((id) => used.add(id));
    if (selected.length === 4) break;
  }
  return { paths: selected, limited, rejected: [...rejected.values()] };
}
