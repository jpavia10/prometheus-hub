// The Athenaeum's room (22 Dec 2026, docs/architecture/PLACE.md): its painted constellations, traced by hand, sit on the painting's own
// stars; the page keeps every tool and address it had; the Gemini honesty fixes for Threads and the Library are in.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FIGURES, BOOK } from "../../pillars/athenaeum/js/painted-sky.mjs";
import { libraryItems } from "../../pillars/athenaeum/js/library.js";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("every traced constellation is inside the painting's sky and every line joins two of its stars", () => {
  assert.ok(FIGURES.length >= 13);
  const ids = new Set();
  for (const f of FIGURES) {
    assert.ok(!ids.has(f.id)); ids.add(f.id);
    for (const [x, y] of f.stars) { assert.ok(x > 0 && x < 1080, f.id); assert.ok(y > -10 && y < 700, f.id); }
    for (const [a, b] of f.lines) { assert.ok(f.stars[a] && f.stars[b] && a !== b, f.id); }
    assert.ok(f.stars.every((_, k) => f.lines.some(([a, b]) => a === k || b === k)), `${f.id}: a star with no line`);
  }
  for (const k of ["leftTop", "leftBottom", "rightTop", "rightBottom"]) assert.ok(BOOK[k].every(([x, y]) => x > 400 && x < 680 && y > 940 && y < 1070), k);
});

test("the room opens with no address; every tool keeps its address; the old storage keys are untouched", () => {
  const html = read("pillars/athenaeum/index.html"), app = read("pillars/athenaeum/js/app.js");
  assert.match(html, /<body[^>]* data-place data-focus="0\.4"/);
  assert.match(html, /<script type="module" src="js\/app\.js"><\/script>\s*<script type="module" src="js\/room\.mjs"><\/script>/);
  assert.match(app, /if \(!raw \|\| raw === "room"\)/);
  for (const r of ['a === "idea"', 'a === "event"', 'a === "new"', 'a === "library"', 'a === "threads" || a === "thread"', 'a === "menu"', 'raw === "questions"', '["chronicle", "index", "shelf", "library", "threads"]']) assert.ok(app.includes(r), r);
  assert.match(app, /Storage \(unchanged keys\): prometheus\.athenaeum\.ideas \/ shelf \/ ideasSeedV3 \/ histSeedV1/);
  assert.match(read("pillars/athenaeum/js/room.mjs"), /\["sky", "Walk among the stars"/);
});

test("Threads counts its own threads and the Library names each idea's real source (Gemini batch 3, 21 Dec)", () => {
  const th = read("pillars/athenaeum/js/threads.mjs");
  assert.doesNotMatch(th, /"Twelve ideas kept whole:/); assert.match(th, /threads\.length/); assert.match(th, /No entries yet/);
  const items = libraryItems([], [{ id: "v1", title: "A", body: "n", created: "2025-05-01", source: "Voice memo import" }, { id: "v2", title: "B", body: "n", created: "2025-06-01" }, { id: "v3", title: "C", body: "n", created: "2026-01-01", origin: "typed" }], {});
  assert.deepEqual(items.map((x) => x.source), ["Voice memo import", "Imported", "Typed here"]);
  assert.doesNotMatch(read("pillars/athenaeum/js/library.js"), /ChatGPT export \(2023–2026\)/);
});
