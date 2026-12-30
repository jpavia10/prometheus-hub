/* "Look inside" has to open on every building he can build, at every level, on every floor. On fort167 the bowyer's and the Red Lantern's
   threw on every frame while they were open: their rooms ask for a bench, and the list of sizes in inside.js had none. */
import test from "node:test";
import assert from "node:assert/strict";
import "../../pillars/mythos/fort/js/models.js";
import { model } from "../../pillars/mythos/fort/js/draw.js";
import { Mesh } from "../../pillars/mythos/fort/js/build.js";
import { TYPES, footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { SIZED } from "../../pillars/mythos/fort/js/plan.js";
import { insideOf } from "../../pillars/mythos/fort/js/inside.js";

test("every building with rooms can be looked into, on every floor and at every level", () => {
  const failed = []; let floors = 0, kinds = new Set();
  for (const type of Object.keys(TYPES)) {
    const T = TYPES[type]; if (T.surface || T.link || T.flora) continue;
    for (let level = 1; level <= 5; level++) {
      const key = SIZED.has(type) ? `home_${SIZED.get(type)}_0_0.0_${type}:${level}` : (footFor(type, 0) ? "big_" : "") + type + ":" + level;
      const I = insideOf(key, type, model, 1 + level * 17); if (!I) continue;
      for (let f = 0; f < I.floors; f++) {
        const B = new Mesh(0); floors++;
        try { I.draw(B, f); if (B.idx.length) kinds.add(type); }
        catch (e) { failed.push(`${key}, floor ${f}: ${e.message}`); }
      }
    }
  }
  assert.deepEqual(failed, []);
  for (const t of ["bowyer", "redlantern"]) assert.ok(kinds.has(t), t);
  assert.ok(floors > 300, `${floors} floors`);
});
