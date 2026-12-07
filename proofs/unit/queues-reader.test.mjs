/* Every task names its reader (Claude, 2026-12-07; the State Board's "Only assign work someone can check"). A task handed out from
   6 Dec 2026 on must say, before it goes out, who checks the delivery and how (`checks`), what voids it (`rejected_if`), and where the
   rows come from (`inputs` or source fields with a URL). Older tasks are left as they were written. Queues: every
   pillars/{id}/docs/agents/queues.json and the hub's docs/agents/queues.json. */
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync, readdirSync, existsSync } from "node:fs";
const root = new URL("../../", import.meta.url);
const files = ["docs/agents/queues.json"].concat(readdirSync(new URL("pillars/", root)).map((p) => `pillars/${p}/docs/agents/queues.json`)).filter((f) => existsSync(new URL(f, root)));
const RULE_FROM = "2026-12-06";
const READER = /\b(Claude|Muse|Joseph|the owner|a second read|second reader|third reader)\b/i;
const open = [];
for (const f of files) {
  const q = JSON.parse(readFileSync(new URL(f, root), "utf8"));
  for (const a of q.agents || []) for (const t of a.tasks || []) if ((t.added || "") >= RULE_FROM && ["now", "next"].includes(t.state)) open.push({ f, ai: a.id, t });
}
test("new tasks exist to check (the rule is live)", () => { assert.ok(open.length > 0); });
test("every new task names who checks it and how", () => {
  const bad = open.filter(({ t }) => !(Array.isArray(t.checks) && t.checks.some((c) => READER.test(String(c))))).map(({ f, t }) => `${f} ${t.id}`);
  assert.deepEqual(bad, []);
});
test("every new task says what voids a delivery", () => {
  const bad = open.filter(({ t }) => !(Array.isArray(t.rejected_if) && t.rejected_if.length)).map(({ f, t }) => `${f} ${t.id}`);
  assert.deepEqual(bad, []);
});
test("every new research task points at a source someone can open", () => {
  const research = open.filter(({ t }) => (t.fields || []).some((x) => /source_url|url/.test(x.name)));
  const bad = research.filter(({ t }) => !((t.inputs || []).some((i) => /^https:\/\//.test(String(i)) || /\.(json|md|js|png)\b/.test(String(i))))).map(({ f, t }) => `${f} ${t.id}`);
  assert.deepEqual(bad, []);
});
