// Agora's room (22 Dec 2026): the page is a place that keeps every tool; one formula for what an item is predicted to net, so the
// totals, the list and the batches agree.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const calc = () => { const ctx = { globalThis: {} }; ctx.globalThis = ctx; vm.runInNewContext(read("pillars/selling/calc.js"), ctx); return ctx.SELLING; };

test("the packing room opens on its painted boxes and keeps every tool", () => {
  const html = read("pillars/selling/index.html"), room = read("pillars/selling/room.js"), app = read("pillars/selling/app.js");
  assert.match(html, /<body data-pillar="selling" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.match(read("pillars/selling/stage.js"), /\(window\.AGORA_STAGE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const c of ["s-goal", "s-sum", "s-drift", "s-stale", "s-form", "s-copy-box", "s-batches", "s-sup-form", "s-list", "s-comp-v2"]) { assert.ok(app.includes(c), c); assert.ok(room.includes(`"#${c}"`), "a door to " + c); }
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  assert.doesNotMatch(room, /S\.set\(|S\.add\(|S\.update\(|localStorage/);
  const pts = [...room.matchAll(/R\((\d+), (\d+), (\d+), (\d+)\)/g)].map((m) => m.slice(1).map(Number));
  assert.ok(pts.length >= 10);
  for (const [x0, y0, x1, y1] of pts) assert.ok(x0 < x1 && y0 < y1 && x1 <= 1080 && y0 >= 700 && y1 <= 1240, `${x0},${y0},${x1},${y1}`);
});

test("one predicted net: a custom fee adds its per-order fee once, a platform rule never twice", () => {
  const S = calc();
  const custom = { stage: "listed", price: 100, feePct: 10, feeFixed: 2, shipEst: 0, packaging: 0 };
  const ebay = { stage: "listed", price: 100, feePct: 13.6, feeFixed: 0.4, feeRule: "ebay", shipEst: 0, packaging: 0 };
  assert.equal(S.predicted(custom), 88);
  assert.equal(S.predicted(ebay), 86);           // 100 - 13.60 - 0.40, the per-order fee counted once
  assert.equal(S.summarize([custom, ebay]).predictedNet, 174);   // was 176: the totals ignored the custom per-order fee
  const sold = { stage: "shipped", price: 100, feePct: 10, feeFixed: 2, soldPrice: 90, feeActual: 9, shipActual: 8, packagingActual: 1 };
  assert.equal(S.actual(sold), 72);
});

test("the batch panel and the preview use the same figure as the ledger", () => {
  const app = read("pillars/selling/app.js");
  assert.match(app, /SELLING\.actual\(it\) : SELLING\.predicted\(it\)/);
  assert.doesNotMatch(app, /\(price \+ ship\) \* \(feePct/);
  assert.doesNotMatch(app, /Local Pickup/);
});
