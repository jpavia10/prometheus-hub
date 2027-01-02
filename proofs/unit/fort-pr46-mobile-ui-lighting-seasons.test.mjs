import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { skyAt } from "../../pillars/mythos/fort/js/sky.js";
import { EARLY_SPRING, seasonAt } from "../../pillars/mythos/fort/js/winter.js";

const FORT_DIR = path.resolve("pillars/mythos/fort");

test("#4 still.js retains non-MSAA soil RT and turf drop invalidation", () => {
  const src = fs.readFileSync(path.join(FORT_DIR, "js/still.js"), "utf8");
  assert.match(src, /this\.soil\s*=\s*make\(w,\s*sh,\s*0\)/);
  assert.match(src, /this\.turf\.drop\(\)/);
});

test("#33 fort.css includes <=480px phone rules preventing build card clipping and description truncation", () => {
  const css = fs.readFileSync(path.join(FORT_DIR, "fort.css"), "utf8");
  assert.match(css, /@media\(max-width:480px\)/);
  assert.match(css, /#tray\.menu #pieces button\{[^}]*overflow-wrap:anywhere/);
  assert.match(css, /#tray\.menu #hint\{[^}]*overflow:visible;white-space:normal/);
});

test("#34 turf.js uses 1-minute twilightBucket during dawn/dusk and sky.js maintains readable night ambient/lamps", () => {
  const turfSrc = fs.readFileSync(path.join(FORT_DIR, "js/turf.js"), "utf8");
  assert.match(turfSrc, /twilightBucket\s*=/);
  assert.match(turfSrc, /Math\.floor\(_h \* 60\)/);

  const midnight = skyAt(0);
  assert.ok(midnight.lamp >= 0.95, "night lamps must be full strength");
  assert.ok(midnight.glow >= 0.95, "night window glow must be full strength");
  assert.ok(midnight.sky[2] >= 0.30, "night ambient sky blue floor keeps terrain legible");
  assert.ok(midnight.expo >= 1.4, "night exposure lifts dark ground");
});

test("#38 winter.js locks new town founding to early spring (EARLY_SPRING = 0.18)", () => {
  assert.equal(EARLY_SPRING, 0.18);
  const anchor = Date.UTC(2027, 0, 2, 12, 0, 0);
  assert.equal(seasonAt(anchor, anchor), "spring", "new town founded at anchor starts in spring");
});
