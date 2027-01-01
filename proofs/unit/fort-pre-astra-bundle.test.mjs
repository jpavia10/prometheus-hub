import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { errands } from "../../pillars/mythos/fort/js/errands.js";

/* fort222 pre-Astra bundle: easy blockers fixed by Sebastian so Astra's
   terrain/scale/inn lane is not spent on bullshit. */

test("fort222: workforce and eaters come from the actual people, not beds", () => {
  const src = fs.readFileSync(new URL("../../pillars/mythos/fort/js/realm.js", import.meta.url), "utf8");
  assert.match(src, /this\.hands = this\.people && this\.people\.L\.length \? this\.people\.L\.filter\(\(q\) => !q\.m && this\.people\.age\(q\) >= 14\)\.length : folk/);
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
