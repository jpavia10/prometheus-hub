// Argus's room (22 Dec 2026): the page is a place that keeps every tool, and Import restores what the export carries.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("the lens room opens on its painted table and keeps every tool", () => {
  const html = read("pillars/argus/index.html"), room = read("pillars/argus/room.js"), app = read("pillars/argus/app.js");
  assert.match(html, /<body data-pillar="argus" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.ok(html.includes('href="gallery/"'));
  assert.match(read("pillars/argus/stage.js"), /\(window\.ARGUS_STAGE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const c of ["t-all", "t-corpus", "t-add", "t-exif", "t-coin", "t-cmp", "g-form", "g-grid", "g-dup-toggle", "c-batch-form", "qc-file", "cmp-range", "ar-scrub-v2"]) assert.ok(app.includes(c), c);
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  assert.doesNotMatch(room, /S\.set\(|S\.add\(|indexedDB|tx\(|localStorage\.setItem/);
  assert.match(room, /prometheus\.lock\.hash/);   // nothing of his is drawn while the lock is closed
});

test("Import restores the review batches and, when there is none, the corpus binder", () => {
  const app = read("pillars/argus/app.js"), a = app.indexOf("  function importPlan"), b = app.indexOf("  /* The corpus binder's data");
  const importPlan = new Function(app.slice(a, b) + "\nreturn importPlan;")();
  const file = { v: 2, pillar: "argus", meta: [{ id: 1 }, { id: 2 }], corpus: { dupReview: {} }, batches: [{ id: "b1", date: "2026-12-01", pairs: 8, note: "batch 8" }, { id: "b2", date: "2026-12-08", pairs: 10 }, { id: "bad", date: "soon", pairs: 3 }] };
  const plan = importPlan(file, [{ id: "b1", date: "2026-12-01", pairs: 8 }], null);
  assert.deepEqual(plan.batches.map((x) => x.id), ["b2"]);            // b1 is already here, the bad row is dropped
  assert.ok(plan.corpus); assert.equal(plan.photos, 2);
  assert.equal(importPlan(file, [], { kept: 1 }).corpus, null);        // a binder already on this device is not replaced
  assert.ok(importPlan({ pillar: "hermes" }, [], null).error);
  assert.doesNotMatch(app, /toast\(`Read \$\{obj\.meta/);              // the old import that kept nothing is gone
});
