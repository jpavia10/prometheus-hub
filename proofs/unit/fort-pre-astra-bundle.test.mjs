import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { errands } from "../../pillars/mythos/fort/js/errands.js";

/* fort222 pre-Astra bundle: easy blockers fixed by Sebastian so Astra's
   terrain/scale/inn lane is not spent on bullshit. */

test("fort222: workforce and eaters come from the actual people, not beds", () => {
  const src = fs.readFileSync(new URL("../../pillars/mythos/fort/js/realm.js", import.meta.url), "utf8");
  assert.match(src, /this\.workers = this\.people && this\.people\.L\.length \? this\.people\.L\.filter\(\(q\) => !q\.m && this\.people\.age\(q\) >= 14\)\.length : folk/);
  assert.match(src, /const k = hands <= 0 \? 0 : \(want > 0 \? Math\.min\(1, hands \/ want\) : 1\)/);
  assert.match(src, /this\.people\.L\.length \? this\.people\.L\.length : folk\) \* \.32/);
});

test("fort222: loose-stone gatherers are seen carrying stone home", () => {
  const blocks = [{ id: "h1", type: "house", x: 10, y: 10, foot: [0, 0, 2, 2, 0] }];
  const trips = errands(blocks, () => true, 40, 3).filter((e) => e.gather);
  assert.equal(trips.length, 3);
  assert.ok(trips.every((e) => e.load === "carrystone" && e.len > .8));
  assert.equal(errands(blocks, () => true, 40, 0).filter((e) => e.gather).length, 0);
});

test("fort222: settlers on the road are visible, first wagon persists", () => {
  const army = fs.readFileSync(new URL("../../pillars/mythos/fort/js/army.js", import.meta.url), "utf8");
  assert.match(army, /settlers on the road/);
  const gl = fs.readFileSync(new URL("../../pillars/mythos/fort/js/opening-arrival-gl.js", import.meta.url), "utf8");
  assert.match(gl, /the first wagon stays — saved for the caravan, never vanished/);
  assert.match(gl, /noHorse: true/);
});

test("a house that is ordered gets built: no count is kept under the name of something the town does", async () => {
  const J = "../../pillars/mythos/fort/js/", { Realm } = await import(J + "realm.js"), { Haul } = await import(J + "haul.js"), { footFor } = await import(J + "pieces.js");
  const B = (type, x, y, level = 1) => { const f = footFor(type, 0); return { id: type + x + "_" + y, owner: "joseph", type, x, y, rotation: 0, level, placed_by: "joseph", placed_at: "2026-01-01T00:00:00Z", ...(f ? { foot: f } : {}) }; };
  const list = [B("warehouse", 2494, 2500, 3), B("granary", 2494, 2505, 2), B("house", 2486, 2482, 2), B("house", 2486, 2486, 2), B("cottage", 2504, 2504)], home = list[4];
  const at = (x, y) => list.find((q) => { const f = q.foot || [0, 0, 1, 1]; return x >= q.x - f[0] && x < q.x - f[0] + f[2] && y >= q.y - f[1] && y < q.y - f[1] + f[3]; });
  const R = new Realm({ plot: { x0: 2125, y0: 2125, center: [2500, 2500] }, town: () => list, name: (x, y) => { const b = at(Math.floor(x), Math.floor(y)); return b ? b.type : 0; }, get: () => [], stack: () => [], loft: () => 0, steps: () => 0, h: () => 0, top: () => 0, foot: () => null, climb: () => 0, wet: () => false, steep: () => false });
  new Haul(R); R.peace = true; R.census();
  for (const g of ["logs", "beams", "planks", "stone", "food"]) R.res[g] = 300;
  for (const k of Object.getOwnPropertyNames(Realm.prototype)) if (typeof Realm.prototype[k] === "function") assert.equal(typeof R[k], "function", `${k} is no longer something the town can do`);
  R.job(home, "up"); let built = false;
  for (let i = 0; i < 9000 && !built; i++) { R.step(.1); built = R.events.splice(0).some((e) => e.k === "built" || e.type === "built" || !R.works[home.id]); }
  assert.ok(!R.works[home.id], "the cottage stands");
});
