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

test("EXIF inspector resolves IFD0/Exif tags against tags.js, escapes HTML, and handles malformed JPEGs safely", async () => {
  const vm = await import("node:vm");
  const ctx = { window: {} };
  ctx.globalThis = ctx;
  vm.runInNewContext(read("pillars/argus/tags.js"), ctx);
  vm.runInNewContext(read("pillars/argus/exif.js"), ctx);
  const { EXIF } = ctx;
  // IFD0 Make (0x010f) and Exif DateTimeOriginal (0x9003) both resolve to tags.js "EXIF" rows
  assert.equal(EXIF.lookupTag("IFD0", 0x010f, ctx.window.EXIF_TAGS)?.name, "Make");
  assert.equal(EXIF.lookupTag("Exif", 0x9003, ctx.window.EXIF_TAGS)?.name, "DateTimeOriginal");
  assert.equal(EXIF.lookupTag("GPS", 0x0002, ctx.window.EXIF_TAGS)?.name, "GPSLatitude");
  // HTML escaping prevents untrusted EXIF strings from injecting markup
  assert.equal(EXIF.esc('<img src=x onerror="alert(1)">'), "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  // Malformed JPEG with zero-length segment terminates cleanly without hanging or throwing RangeError
  const badLen = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x00, 0xFF, 0xD9]).buffer;
  const rBadLen = EXIF.parse(badLen);
  assert.equal(rBadLen.found, false); assert.equal(rBadLen.tags.length, 0);
  // Truncated APP1 / invalid TIFF byte order returns found:false cleanly
  const badTiff = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE1, 0x00, 0x10, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]).buffer;
  const rBadTiff = EXIF.parse(badTiff);
  assert.equal(rBadTiff.found, false); assert.equal(rBadTiff.tags.length, 0);
});
