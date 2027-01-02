import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { Watch, liveRaiderTarget } from "../../pillars/mythos/fort/js/warn.js";
import { Realm, GOALS } from "../../pillars/mythos/fort/js/realm.js";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("PR44 #11/#26: Watch.hear does not suppress raid alert toast, and liveRaiderTarget tracks moving raiders", () => {
  const w = new Watch();
  const suppressed = w.hear({ type: "raid", word: "Raiders approach!" }, 1000);
  assert.equal(suppressed, false, "raid toast must not be suppressed by Watch.hear");

  const R = {
    centre: () => [2500, 2500],
    men: [
      { id: 1, side: 1, lair: false, hp: 0, x: 2510, y: 2510 },
      { id: 2, side: 1, lair: false, hp: 80, x: 2540, y: 2540, rx: 2538.5, ry: 2539.2 },
      { id: 3, side: 1, lair: false, hp: 80, x: 2620, y: 2620 },
    ],
  };
  const target = liveRaiderTarget(R, { x: 2000, y: 2000 });
  assert.equal(target.x, 2538.5);
  assert.equal(target.y, 2539.2);
  assert.equal(target.m.id, 2);

  const fallback = liveRaiderTarget({ men: [] }, { x: 2100, y: 2200 });
  assert.deepEqual(fallback, { x: 2100, y: 2200 });

  const mainSrc = read("pillars/mythos/fort/js/main.js");
  assert.match(mainSrc, /see:\s*\(w\)\s*=>\s*\{\s*const t = liveRaiderTarget\(C\.R/);
  const armySrc = read("pillars/mythos/fort/js/army.js");
  assert.match(armySrc, /liveRaiderTarget\(this\.R,\s*\{\s*x:\s*e\.x,\s*y:\s*e\.y\s*\}\)/);
});

test("PR44 #25: seePlan clamps minimum zoom >= 12 and ledBack keeps camera on player plot", () => {
  const mainSrc = read("pillars/mythos/fort/js/main.js");
  assert.match(mainSrc, /z = Math\.max\(12,\s*Math\.min\(/);
  assert.match(mainSrc, /if \(plotOf\(\[me\],\s*Math\.floor\(S\.cam\.x\),\s*Math\.floor\(S\.cam\.y\)\)\s*!==\s*me\) goHome\(\);/);
});

test("PR44 #28: fields objective distinguishes built vs laying tiles", () => {
  const fieldsGoal = GOALS.find((g) => g.id === "fields");
  const fakeRealm = {
    has: { farm: 5 },
    works: {
      lay1: { b: { type: "farm" }, tiles: new Array(15).fill({}) },
    },
  };
  const out = Realm.prototype.goalNow.call(fakeRealm, fieldsGoal);
  assert.equal(out.now, 5);
  assert.equal(out.laying, 15);
  assert.equal(out.done, false);
  assert.match(out.say, /5\/8 built, 15 laying/);
});

test("PR44 #29: wall objective gives explicit gap closure guidance when >= 30 walls built but perimeter open", () => {
  const wallGoal = GOALS.find((g) => g.id === "wall");
  const fakeRealm = {
    has: { wall: 55 },
    wallDefense: () => ({
      wallCount: 55,
      enclosed: false,
      breachedGates: 0,
      gapTiles: [[2510, 2500], [2511, 2500]],
      feedback: "Close the 2-tile gap on the east wall.",
    }),
  };
  const out = Realm.prototype.goalNow.call(fakeRealm, wallGoal);
  assert.equal(out.done, false);
  assert.equal(out.closeWall, true);
  assert.deepEqual(out.wallTarget, [2510, 2500]);
  assert.match(out.say, /55 walls built \(2 gaps — tap Next to jump to opening\)/);
});

test("PR44 #30: toast clears #card Train button and Army pane shows training queue + last loss", () => {
  const css = read("pillars/mythos/fort/fort.css");
  assert.match(css, /body:has\(#card:not\(\[hidden\]\)\)\s*#toast\.on\{top:calc\(58px \+ var\(--safe-t\)\);bottom:auto\}/);
  const armySrc = read("pillars/mythos/fort/js/army.js");
  assert.match(armySrc, /army-queue-note/);
  assert.match(armySrc, /Train \(\$\{qList\.length\} queued\)/);
  assert.match(armySrc, /Last loss:/);
});
