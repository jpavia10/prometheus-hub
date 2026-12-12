import { test } from "node:test";
import assert from "node:assert/strict";
import { routesBetween } from "./paths.mjs";
import { openExampleKnowledge } from "../../js/knowledge-api.mjs";
globalThis.window = globalThis;
for (const p of [
  "ideas-seed",
  "data/ideas-curated",
  "data/ideas-realworld",
  "data/world-history",
])
  await import("../../" + p + ".js");
const K = openExampleKnowledge();
const A = "athenaeum/idea/imp20261113-63",
  B = "athenaeum/curated/top-024";
test("sample path steps resolve to original relationships without cycles", () => {
  const { paths } = routesBetween(K, A, B);
  assert.ok(paths.length > 1 && paths.length <= 4);
  for (const path of paths) {
    assert.equal(path.ids.length, new Set(path.ids).size);
    assert.ok(path.steps.length <= 5);
    path.steps.forEach((step, i) =>
      assert.deepEqual(
        K.connections(path.ids[i]).find(
          (e) => e.relation.id === step.relation.id,
        ),
        step,
      ),
    );
  }
  const exclude = paths[0].ids[1];
  const other = routesBetween(K, A, B, { exclude }).paths;
  assert.ok(other.length && other.every((p) => !p.ids.includes(exclude)));
  assert.deepEqual(routesBetween(K, A, B, { proposals: false }).paths, []);
});
test("a rejected shortcut never participates and proposed alternatives can be removed", () => {
  const edge = (other, status) => ({ other, relation: { id: other, status } });
  const graph = {
    a: [edge("c", "rejected"), edge("b", "confirmed"), edge("d", "proposed")],
    b: [edge("c", "recorded"), edge("a", "recorded")],
    d: [edge("c", "recorded")],
  };
  const api = { get: (id) => id, connections: (id) => graph[id] || [] };
  const result = routesBetween(api, "a", "c");
  assert.equal(result.rejected.length, 1);
  assert.deepEqual(
    result.paths.map((p) => p.ids),
    [
      ["a", "b", "c"],
      ["a", "d", "c"],
    ],
  );
  assert.deepEqual(
    routesBetween(api, "a", "c", { proposals: false }).paths.map((p) => p.ids),
    [["a", "b", "c"]],
  );
});
test("dense cyclic input bounds expansions and reports truncation", () => {
  let calls = 0;
  const api = {
    get: (id) => id,
    connections: () => {
      calls++;
      return Array.from({ length: 120 }, (_, i) => ({
        other: String(i),
        relation: { status: "confirmed" },
      }));
    },
  };
  const result = routesBetween(api, "start", "unreachable");
  assert.ok(result.limited && calls <= 160);
  assert.equal(result.paths.length, 0);
});
