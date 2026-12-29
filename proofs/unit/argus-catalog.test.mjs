import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  EXPECTED_FORT_TOTAL,
  buildFortPlates,
  buildGeminiArtwork,
  buildTitanCoins,
  extractFilterOptions,
  filterCatalog,
  formatFootprint,
  plateRef,
  plateIdFromHash,
} from "../../pillars/argus/catalog-core.mjs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const has = (p) => existsSync(new URL("../../" + p, import.meta.url));

const manifest = JSON.parse(read("pillars/mythos/fort/art/detail-art-manifest.json"));
const geminiIndex = JSON.parse(read("pillars/mythos/fort/art/gemini/index.json"));

test("Fort manifest reconciles exactly to 512 plates across building, goods, unit, and world", () => {
  const { plates, counts, reconciled } = buildFortPlates(manifest);
  assert.equal(reconciled, true);
  assert.equal(plates.length, EXPECTED_FORT_TOTAL);
  assert.equal(counts.total, 512);
  assert.equal(counts.manifestTotal, 512);
  assert.equal(counts.manifestReady, 512);
  assert.equal(counts.manifestMissing, 0);
  assert.equal(counts.building + counts.goods + counts.unit + counts.world, 512);
  assert.equal(counts.levelPlates + counts.goodsPlates + counts.entityPlates, 512);
  assert.equal(new Set(plates.map((p) => p.id)).size, 512);
  assert.equal(new Set(plates.map((p) => p.artPath)).size, 512);
});

test("every Fort plate artPath and every Gemini artwork sheet exists on disk", () => {
  const { plates } = buildFortPlates(manifest);
  const missingFort = plates.filter((p) => !has("pillars/mythos/fort/" + p.artPath));
  assert.deepEqual(missingFort, []);

  const geminiSheets = buildGeminiArtwork(geminiIndex);
  assert.ok(geminiSheets.length > 50, "expected packed Gemini chapter sheets");
  const missingGemini = geminiSheets.filter((s) => !has("pillars/mythos/fort/" + s.artPath));
  assert.deepEqual(missingGemini, []);
});

test("filters support project/source, category, building type, level, and name search", () => {
  const { plates } = buildFortPlates(manifest);
  const geminiSheets = buildGeminiArtwork(geminiIndex);
  const combined = [...plates, ...geminiSheets];

  const allFort = filterCatalog(combined, { source: "fort" });
  assert.equal(allFort.total, 512);
  assert.equal(allFort.categoryCounts.total, 512);

  const keepPlates = filterCatalog(combined, { source: "fort", buildingType: "keep" });
  assert.equal(keepPlates.total, 5);

  const keepLv3 = filterCatalog(combined, { source: "fort", buildingType: "keep", level: "3" });
  assert.equal(keepLv3.total, 1);
  assert.equal(keepLv3.items[0].id, "keep-lv3");

  const goodsOnly = filterCatalog(combined, { source: "fort", category: "goods" });
  assert.equal(goodsOnly.total, 77);

  const unitsOnly = filterCatalog(combined, { source: "fort", category: "unit" });
  assert.ok(unitsOnly.total > 0);
  assert.ok(unitsOnly.items.every((p) => p.category === "unit"));

  const searchHit = filterCatalog(combined, { source: "fort", category: "unit", query: "lord joseph" });
  assert.equal(searchHit.total, 1);
  assert.equal(searchHit.items[0].id, "entity-lord_joseph");

  const geminiOnly = filterCatalog(combined, { source: "gemini" });
  assert.equal(geminiOnly.total, geminiSheets.length);

  const titanCoins = buildTitanCoins({ flips: [{ scan: "C001", label: "Switzerland · 1969 · 1 Franc", country: "Switzerland", year: "1969", denom: "1 franc", thumb: "photos/p1/C001_rev.webp" }], bullion: [{ scan: "B001", label: "Silver", thumb: "photos/b.webp" }] });
  assert.equal(titanCoins.length, 2);
  assert.ok(titanCoins[0].artUrl.startsWith("https://jpavia10.github.io/titan-reliquary/photos/"));
  const titanOnly = filterCatalog([...combined, ...titanCoins], { source: "titan", category: "coin", query: "switzerland 1969" });
  assert.equal(titanOnly.total, 1);
  assert.equal(titanOnly.categoryCounts.coin, 2);

  const opts = extractFilterOptions(combined, "fort");
  assert.equal(opts.buildingTypes.length, 138);
  assert.deepEqual(opts.levels, [1, 2, 3, 4, 5]);
});

test("plate hash round-trip and footprint formatting work safely", () => {
  assert.equal(plateIdFromHash("#plate=" + encodeURIComponent("keep-lv3")), "keep-lv3");
  assert.equal(plateIdFromHash("#plate=%broken"), null);
  assert.equal(plateRef("keep-lv3"), "argus/plate/keep-lv3");
  assert.match(formatFootprint({ w: 2, d: 3, explicit: true }), /2 × 3/);
  assert.match(formatFootprint({ explicit: true }), /Explicit/);
});

test("Argus room, gallery, and catalog HTML wire links, lazy loading, and Titan coins", () => {
  const roomHtml = read("pillars/argus/index.html");
  const galleryHtml = read("pillars/argus/gallery/index.html");
  const catalogHtml = read("pillars/argus/catalog/index.html");
  const catalogJs = read("pillars/argus/catalog.mjs");

  assert.ok(roomHtml.includes('href="catalog/"'));
  assert.ok(galleryHtml.includes('href="../catalog/"'));
  assert.ok(catalogHtml.includes('id="source"'));
  assert.ok(catalogHtml.includes('id="category"'));
  assert.ok(catalogHtml.includes('id="building-type"'));
  assert.ok(catalogHtml.includes('id="level"'));
  assert.ok(catalogHtml.includes('id="search"'));
  assert.ok(catalogHtml.includes('id="plate-dialog"'));
  assert.ok(catalogHtml.includes("titan-reliquary"));
  assert.ok(catalogJs.includes('img.loading = "lazy"'));
});
