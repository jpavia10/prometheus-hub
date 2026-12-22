/* Kin & Athenaeum honesty audit (Cycle 17): no hard-coded counts, dates, or
   fallback figures shown to Joseph; every displayed figure derives from stored
   data or the pillar's data file, or falls back to an honest empty state.
   Also verifies docs/architecture/CAPABILITIES.md lines 14-15 no longer list
   deleted search-index. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

async function loadEsmJs(rel) {
  const src = read(rel);
  const url = "data:text/javascript;base64," + Buffer.from(src, "utf8").toString("base64");
  return import(url);
}

test("Kin Observatory derives year span and album count with no hard-coded 1613-2026, Four centuries, or 144 fallback", () => {
  const src = read("pillars/kin/kin-observatory.js");
  assert.doesNotMatch(src, /1613\s*[–-]\s*2026/, "kin-observatory.js must not hard-code 1613 – 2026");
  assert.doesNotMatch(src, /Four centuries of bloodline/, "kin-observatory.js must not hard-code 'Four centuries'");
  assert.doesNotMatch(src, /L\.album\.items\.length\s*:\s*144/, "kin-observatory.js must not fall back to 144 album items");
});

test("Kin Album HTML removes stale hard-coded '918 files' placeholder and app.js wires placeholder from KIN_DRIVE.files.length", () => {
  const html = read("pillars/kin/album/index.html");
  const app = read("pillars/kin/album/app.js");
  assert.doesNotMatch(html, /Search the 918 files/, "pillars/kin/album/index.html must not hard-code stale 918 file count");
  assert.match(app, /#al-dq[\s\S]*placeholder[\s\S]*F\.length/, "pillars/kin/album/app.js must set #al-dq placeholder from F.length");
});

test("Kin 3D Tree computes NOW dynamically instead of hard-coding 2026", () => {
  const core = read("pillars/kin/tree/core.js");
  const html = read("pillars/kin/tree/index.html");
  assert.doesNotMatch(core, /export const NOW\s*=\s*2026\b/, "pillars/kin/tree/core.js must not hard-code NOW = 2026");
  assert.match(core, /export const NOW\s*=\s*new Date\(\)\.getFullYear\(\)/, "pillars/kin/tree/core.js must derive NOW from Date");
  assert.doesNotMatch(html, /aria-valuenow="2026"/, "pillars/kin/tree/index.html must not hard-code aria-valuenow=2026");
  assert.doesNotMatch(html, /class="tv-intro-y">2026</, "pillars/kin/tree/index.html must not hard-code intro year 2026");
});

test("Athenaeum Threads derives thread count dynamically and handles empty list honestly", () => {
  const src = read("pillars/athenaeum/js/threads.mjs");
  assert.doesNotMatch(src, /"Twelve ideas kept whole:/, "pillars/athenaeum/js/threads.mjs must not hard-code 'Twelve ideas'");
  assert.match(src, /threads\.length/, "threads.mjs must derive lead count from threads.length");
  assert.match(src, /No entries yet/, "threads.mjs must provide an honest empty state");
});

test("Athenaeum Library uses vault record source instead of hard-coded 'ChatGPT export (2023–2026)'", async () => {
  const { libraryItems } = await loadEsmJs("pillars/athenaeum/js/library.js");
  const items = libraryItems([], [
    { id: "v1", title: "My imported idea", body: "Notes", created: "2025-05-01", source: "Voice memo import" },
    { id: "v2", title: "Unsourced vault idea", body: "Notes", created: "2025-06-01" },
    { id: "v3", title: "Typed idea", body: "Notes", created: "2026-01-01", origin: "typed" },
  ], {});
  const byId = Object.fromEntries(items.map((x) => [x.vaultId, x]));
  assert.equal(byId.v1.source, "Voice memo import");
  assert.equal(byId.v2.source, "Imported");
  assert.equal(byId.v3.source, "Typed here");
  const src = read("pillars/athenaeum/js/library.js");
  assert.doesNotMatch(src, /ChatGPT export \(2023–2026\)/, "library.js must not hard-code 'ChatGPT export (2023–2026)'");
});

test("docs/architecture/CAPABILITIES.md replaces deleted search-index with 'not built' on lines 14-15", () => {
  const lines = read("docs/architecture/CAPABILITIES.md").split(/\r?\n/);
  const l14 = lines[13] || "";
  const l15 = lines[14] || "";
  assert.match(l14, /Universal Workbench/);
  assert.doesNotMatch(l14, /search-index/);
  assert.match(l14, /not built/);
  assert.match(l15, /Personal Intelligence/);
  assert.doesNotMatch(l15, /search-index/);
  assert.match(l15, /not built/);
});
