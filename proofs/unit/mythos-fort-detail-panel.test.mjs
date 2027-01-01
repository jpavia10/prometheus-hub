import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { TYPES, isBuilding } from "../../pillars/mythos/fort/js/pieces.js";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import {
  artUrlFor,
  entityArtUrlFor,
  goodArtUrlFor,
  villagerEntityId,
  cropEntityId,
  unitEntityId,
  detailArtNode,
  detailData,
  renderDetailSections,
  auditAllTypes,
  setLoadedManifest,
} from "../../pillars/mythos/fort/js/detailpanel.js";

const REPO = path.resolve(process.cwd());
const MANIFEST_PATH = path.join(REPO, "pillars/mythos/fort/art/detail-art-manifest.json");

function fakeEl(tag, attrs = {}, ...kids) {
  const node = {
    tag,
    attrs: { ...attrs },
    children: [],
    classList: {
      set: new Set((attrs.class || "").split(/\s+/).filter(Boolean)),
      add(c) { this.set.add(c); },
      contains(c) { return this.set.has(c); },
    },
    append(...items) {
      for (const it of items.flat()) {
        if (it !== null && it !== undefined && it !== false && it !== "") this.children.push(it);
      }
    },
    replaceChildren(...items) {
      this.children = [];
      this.append(...items);
    },
    remove() { this.removed = true; },
  };
  node.append(...kids);
  return node;
}

function collectText(node) {
  if (node == null) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  return (node.children || []).map(collectText).join(" ");
}

function makeWorld(blocks = []) {
  return {
    plot: { x0: 100, y0: 100, heart: [120, 120] },
    town: () => blocks,
    land: () => 0,
    solid: () => false,
    roads: () => false,
  };
}

/* The Beacon (FD-35) has ten stages and no painted plate: its picture is the game's own model. The 512 plates stay as they are. */
const PLAIN = ["beacon"];
test("detail-art-manifest.json covers all 138 painted TYPES with zero missing metadata", () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const typeKeys = Object.keys(TYPES).filter((t) => !PLAIN.includes(t));
  assert.equal(typeKeys.length, 138);
  assert.equal(manifest.totalTypes, 138);
  assert.equal(Object.keys(manifest.items).length, 138);
  for (const k of typeKeys) {
    assert.ok(manifest.items[k], `manifest missing type ${k}`);
    assert.equal(manifest.items[k].artPath, `art/detail/${k}.svg`);
  }
  const audit = auditAllTypes(manifest);
  assert.equal(audit.totalTypes, 138 + PLAIN.length);
  assert.deepEqual(audit.missingMetadata, []);
  assert.deepEqual(audit.missingArt, PLAIN);
  assert.equal(manifest.version, 2);
  assert.equal(manifest.readyTypeCount, 138);
  assert.equal(manifest.readyPlateCount, 393);
  assert.equal(manifest.missingPlateCount, 0);
  assert.deepEqual(manifest.missingPlates, []);
  assert.equal(manifest.readyEntityCount, 42);
  assert.equal(manifest.readyGoodCount, 77);
  assert.equal(manifest.totalPlates, 512);
  assert.equal(manifest.totalReadyPlates, 512);
  assert.equal(artUrlFor("bakery", manifest, 1), "art/detail/bakery-lv1.svg");
  assert.equal(artUrlFor("bakery", manifest, 3), "art/detail/bakery-lv3.svg");
  assert.equal(artUrlFor("bakery", manifest, 5), "art/detail/bakery-lv5.svg");
  assert.equal(artUrlFor("keep", manifest, 5), "art/detail/keep-lv5.svg");
  assert.equal(artUrlFor("house", manifest, 1), "art/detail/house-lv1.svg");
  assert.equal(artUrlFor("house", manifest, 5), "art/detail/house-lv5.svg");
  assert.equal(artUrlFor("warehouse", manifest, 5), "art/detail/warehouse-lv5.svg");
  assert.equal(artUrlFor("market", manifest, 5), "art/detail/market-lv5.svg");
  assert.equal(artUrlFor("bench", manifest, 1), "art/detail/bench-lv1.svg");
  assert.equal(artUrlFor("nonexistent_type", manifest, 1), null);
  assert.equal(entityArtUrlFor("lord_joseph", manifest), "art/detail/entity-lord_joseph.svg");
  assert.equal(entityArtUrlFor("raider_camp", manifest), "art/detail/entity-raider_camp.svg");
  assert.equal(entityArtUrlFor("crop_wheat", manifest), "art/detail/entity-crop_wheat.svg");
  assert.equal(entityArtUrlFor("nonexistent", manifest), null);
  assert.equal(cropEntityId("wheat"), "crop_wheat");
  assert.equal(cropEntityId("rest"), "crop_rest");
  assert.equal(unitEntityId("prometheus"), "hero_prometheus");
  assert.equal(unitEntityId("lamp"), "unit_lamp");
  assert.equal(entityArtUrlFor("hero_sebastian", manifest), "art/detail/entity-hero_sebastian.svg");
  assert.equal(villagerEntityId({ age: 9 }, null), "villager_child");
  assert.equal(villagerEntityId({ age: 25, trade: "Farmer" }, null), "villager_farmer");
  assert.equal(villagerEntityId({ age: 30, trade: "Mason" }, null), "villager_builder");
  assert.equal(villagerEntityId({ age: 28, trade: "Baker" }, null), "villager_worker");
  const entNode = detailArtNode(fakeEl, { entity: "trade_ship", label: "Trade Ship", manifest });
  assert.equal(entNode.children[0].tag, "img");
  assert.equal(entNode.children[0].attrs.src, "art/detail/entity-trade_ship.svg");
  assert.equal(entNode.attrs["data-art-entity"], "trade_ship");
  assert.equal(goodArtUrlFor("gold", manifest), "art/detail/good-gold.svg");
  assert.equal(goodArtUrlFor("amber", manifest), "art/detail/good-amber.svg");
  assert.equal(goodArtUrlFor("nonexistent_good", manifest), null);
  const goodNode = detailArtNode(fakeEl, { good: "gold", label: "Gold", manifest });
  assert.equal(goodNode.children[0].tag, "img");
  assert.equal(goodNode.children[0].attrs.src, "art/detail/good-gold.svg");
  assert.equal(goodNode.attrs["data-art-good"], "gold");
});

test("artUrlFor and detailArtNode prevent 404s when missing and swap cleanly on ready/onerror", () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  assert.equal(artUrlFor("nonexistent_type", manifest, 1), null);

  const fallback = fakeEl("canvas", { class: "thumb" });
  const missingNode = detailArtNode(fakeEl, { type: "nonexistent_type", level: 1, label: "Unknown", manifest, fallbackNode: fallback });
  assert.ok(missingNode.classList.contains("dp-art-fallback"));
  assert.equal(missingNode.children[0], fallback);

  // Simulate Sebastian adding art/detail/bakery.svg and marking it ready
  const readyManifest = {
    items: {
      bakery: { artPath: "art/detail/bakery.svg", artStatus: "ready" },
    },
  };
  assert.equal(artUrlFor("bakery", readyManifest), "art/detail/bakery.svg");
  const readyNode = detailArtNode(fakeEl, { type: "bakery", label: "Bakery", manifest: readyManifest, fallbackNode: fallback });
  assert.equal(readyNode.children[0].tag, "img");
  assert.equal(readyNode.children[0].attrs.src, "art/detail/bakery.svg");
  // Trigger onerror fallback
  readyNode.children[0].onerror();
  assert.ok(readyNode.classList.contains("dp-art-fallback"));
  assert.equal(readyNode.children[0], fallback);
  setLoadedManifest(null);
});

test("detailData handles production building (bakery) + Pause/Resume stopped flag", () => {
  const bakery = { id: "b-bak", type: "bakery", x: 110, y: 110, level: 2, foot: [0, 0, 2, 2] };
  const R = new Realm(makeWorld([bakery]));
  R.census();

  const active = detailData({ R, b: bakery, type: "bakery", level: 2 });
  assert.equal(active.label, "Bakery");
  assert.equal(active.footprint.text, "2×2");
  assert.equal(active.canPause, true);
  assert.equal(active.paused, false);
  assert.ok(active.production.inputs.length >= 1);
  assert.ok(active.production.outputs.length >= 1);

  R.stopped[bakery.id] = 1;
  R.census();
  const paused = detailData({ R, b: bakery, type: "bakery", level: 2 });
  assert.equal(paused.paused, true);
  const nodes = renderDetailSections(fakeEl, paused, { skipPurpose: true });
  const txt = nodes.map(collectText).join(" ");
  assert.match(txt, /Paused/);
  assert.match(txt, /Production paused/);
});

test("detailData handles storage building (warehouse) with caps + yard goods", () => {
  const wh = { id: "b-wh", type: "warehouse", x: 112, y: 112, level: 1, foot: [0, 0, 3, 2] };
  const R = new Realm(makeWorld([wh]));
  R.census();
  R.yards = new Map([[wh.id, { b: wh, goods: { logs: 14, stone: 9 } }]]);

  const d = detailData({ R, b: wh, type: "warehouse", level: 1 });
  assert.ok(d.storage);
  assert.ok(d.storage.holds.some((h) => h.key === "wood" && h.share > 0 && h.cap >= h.share));
  assert.ok(d.storage.yard.some((y) => y.key === "logs" && y.amount === 14));
  const txt = renderDetailSections(fakeEl, d, { skipPurpose: true }).map(collectText).join(" ");
  assert.match(txt, /Storage/);
  assert.match(txt, /at door/);
});

test("detailData handles home (house) with residents + home goods", () => {
  const house = { id: "b-h1", type: "house", x: 114, y: 114, level: 1 };
  const R = new Realm(makeWorld([house]));
  R.people = {
    staff: () => [],
    home: (id) => (id === house.id ? [{ id: 1 }, { id: 2 }] : []),
  };
  R.homes = {
    cardRows: () => [
      { key: "food", label: "Food", have: 19, cap: 24 },
      { key: "firewood", label: "Firewood", have: 10, cap: 12 },
    ],
  };

  const d = detailData({ R, b: house, type: "house", level: 1 });
  assert.equal(d.residents.assigned, 2);
  assert.ok(d.residents.capacity > 0);
  assert.equal(d.homeGoods.length, 2);
});

test("detailData handles construction site (materials delivered/needed/coming + priority)", () => {
  const mill = { id: "b-mill", type: "sawmill", x: 116, y: 116, level: 1, foot: [0, 0, 3, 2] };
  const R = new Realm(makeWorld([mill]));
  R.works[mill.id] = {
    k: "up",
    t: 10,
    T: 40,
    need: { stone: 20, beams: 10 },
    got: { stone: 12, beams: 4 },
    pri: 1,
    held: 0,
  };
  R.haul = { coming: () => ({ stone: 4, beams: 2 }), started: () => true, needs: () => ({}), missing: () => [] };

  const d = detailData({ R, b: mill, type: "sawmill", level: 1 });
  assert.ok(d.construction);
  assert.equal(d.construction.priority, true);
  assert.equal(d.construction.held, false);
  const stoneRow = d.construction.materials.find((m) => m.key === "stone");
  assert.deepEqual({ delivered: stoneRow.delivered, needed: stoneRow.needed, coming: stoneRow.coming }, { delivered: 12, needed: 20, coming: 4 });
});

test("detailData handles garden/field and catalog preview (same panel)", () => {
  const field = { crop: "wheat", ph: "grow", soil: 0.82, tiles: [[1, 1], [1, 2], [2, 1]] };
  const R = new Realm(makeWorld([]));
  R.fields = { stage: () => 2, next: () => ({ food: 180 }) };
  const fd = detailData({ R, type: "farm", field });
  assert.equal(fd.garden.cropName, "Wheat");
  assert.equal(fd.garden.tiles, 3);
  assert.equal(fd.garden.soilPct, 82);
  assert.equal(fd.garden.nextYield.food, 180);

  const cat = detailData({ R, type: "bakery", level: 1 });
  assert.equal(cat.isCatalog, true);
  assert.ok(cat.purpose.length > 5);
  assert.ok(cat.cost);
  const txt = renderDetailSections(fakeEl, cat).map(collectText).join(" ");
  assert.match(txt, /Production/);
  assert.match(txt, /tiles/);
});

test("Click-path & CSS invariants: non-blocking #card, 44x44 #inspect-piece, Pause/Resume, tap-safe guards", () => {
  const mainSrc = fs.readFileSync(path.join(REPO, "pillars/mythos/fort/js/main.js"), "utf8");
  const menuSrc = fs.readFileSync(path.join(REPO, "pillars/mythos/fort/js/menu.js"), "utf8");
  const folkSrc = fs.readFileSync(path.join(REPO, "pillars/mythos/fort/js/townsfolk.js"), "utf8");
  const cssSrc = fs.readFileSync(path.join(REPO, "pillars/mythos/fort/fort.css"), "utf8");

  assert.match(mainSrc, /function inspectCatalog\(t\)/);
  assert.match(mainSrc, /inspect:\s*inspectCatalog/);
  assert.match(mainSrc, /C\.R\.stopped\[top\.id\]/);
  assert.match(mainSrc, /delete c\.dataset\.catalog/);

  assert.match(menuSrc, /id:\s*"inspect-piece"/);
  assert.match(menuSrc, /this\.inspect && this\.inspect\(this\.piece\)/);

  assert.match(folkSrc, /!this\.\$\("#card"\)\.matches\(":active"\)/);
  assert.match(folkSrc, /entity: villagerEntityId\(p, V\)/);
  assert.match(mainSrc, /entity: "lord_joseph"/);
  assert.match(mainSrc, /entity: "wood_grove"/);
  assert.match(mainSrc, /entity: "raider_camp"/);
  assert.match(mainSrc, /entity: "trade_caravan"/);
  assert.match(mainSrc, /entity: "construction_site"/);
  assert.match(mainSrc, /entity: cropEntityId\(f\.crop\)/);

  assert.match(cssSrc, /#card\{pointer-events:auto\}/);
  assert.match(cssSrc, /#inspect-piece\{min-width:44px;min-height:44px/);
  assert.match(cssSrc, /@media\(min-width:760px\)\{#card\[data-catalog="1"\]/);
});
