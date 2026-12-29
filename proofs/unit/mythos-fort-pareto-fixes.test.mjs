/* Neon Priority 3 Pareto fixes: hero rank-up phrasing, recruitment age transparency,
   safe multi-dismiss & hero protection, boot overlay cleanup, and fresh-town status line. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const J = "../../pillars/mythos/fort/js/";
const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("rankNotice formats Lord Joseph and named heroes cleanly without lowercase name-as-rank", async () => {
  const { rankNotice } = await import(J + "veterans.js");
  const { U } = await import(J + "realm.js");

  assert.equal(rankNotice({ u: "lord", xp: 1 }, U.lord), "Lord Joseph is now seasoned.");
  assert.equal(rankNotice({ u: "lord", xp: 3 }, U.lord), "Lord Joseph is now a veteran.");
  assert.equal(rankNotice({ u: "lord", xp: 6 }, U.lord), "Lord Joseph is now a champion.");
  assert.equal(rankNotice({ u: "sylade", xp: 1 }, U.sylade), "Sylade is now seasoned.");
  assert.equal(rankNotice({ u: "prometheus", xp: 3 }, U.prometheus), "Prometheus is now a veteran.");
  assert.equal(rankNotice({ u: "captain", xp: 3 }, U.captain, "", "Aldric"), "Aldric is now a veteran.");
  assert.equal(rankNotice({ u: "spear", xp: 1 }, U.spear, "Thomas"), "Thomas is now a seasoned spearman.");
  assert.equal(rankNotice({ u: "bow", xp: 3 }, U.bow, ""), "One of your soldiers is now a veteran archer.");
  assert.match(read("pillars/mythos/fort/js/army.js"), /rankNotice\(e\.m, U\[e\.m\.u\]/);
});

test("training buildings state recruitment age rule (16-49) from villagers constants", async () => {
  const { RECRUIT_MIN, RECRUIT_MAX } = await import(J + "villagers.js");
  assert.equal(RECRUIT_MIN, 16);
  assert.equal(RECRUIT_MAX, 49);
  const armySrc = read("pillars/mythos/fort/js/army.js");
  assert.match(armySrc, /import \{ Villagers, RECRUIT_MIN, RECRUIT_MAX \} from "\.\/villagers\.js"/);
  assert.match(armySrc, /Recruits adults aged \$\{RECRUIT_MIN\}–\$\{RECRUIT_MAX\}/);
});

test("dismiss merges into people.freed, returns soldiers to civilian life without KIA records, and never dismisses heroes", async () => {
  const { Realm } = await import(J + "realm.js");
  const { Villagers } = await import(J + "villagers.js");
  const w = {
    plot: { x0: 0, y0: 0 },
    town: () => [
      { id: "h1", type: "house", x: 300, y: 300, rotation: 0, level: 1 },
      { id: "h2", type: "house", x: 304, y: 300, rotation: 0, level: 1 },
    ],
    name: () => null, get: () => [], stack: () => 1, steps: () => 0,
    h: () => 0, top: () => 1, wet: () => false, steep: () => false, climb: () => 0,
    camp: [300, 300],
  };
  const R = new Realm(w);
  const V = new Villagers(R);
  R.people = V;
  V.seed = 42;
  V.settle(Date.now());

  const m1 = R.man("spear", 0, 300, 300);
  const m2 = R.man("spear", 0, 301, 300);
  const lord = R.man("lord", 0, 302, 300);
  V.settle(Date.now());
  V.news.length = 0;

  const p1 = V.L.find((p) => p.m === m1.id);
  const p2 = V.L.find((p) => p.m === m2.id);
  assert.ok(p1 && p2, "both soldiers should be linked to villagers");

  // Pre-seed freed to verify dismiss merges rather than overwriting
  V.freed = new Set([9999]);
  let sawMerged = false;
  const origSettle = V.settle.bind(V);
  V.settle = (now) => {
    if (V.freed && V.freed.has(9999) && V.freed.has(m1.id)) sawMerged = true;
    return origSettle(now);
  };

  R.dismiss([m1.id, lord.id]);
  R.dismiss([m2.id]);

  assert.ok(sawMerged, "dismiss merged new IDs into existing people.freed set");
  assert.ok(R.men.some((m) => m.id === lord.id), "Lord Joseph must not be dismissed");
  assert.equal(R.men.some((m) => m.id === m1.id || m.id === m2.id), false, "both soldiers dismissed");
  assert.equal(V.news.some((e) => e.k === "fell"), false, "no dismissed soldier logged as KIA");
  assert.equal(p1.m, 0, "first soldier returned to civilian status");
  assert.equal(p2.m, 0, "second soldier returned to civilian status");
});

test("boot overlay clears stale loading text and fresh camp avoids 'Your land is empty'", () => {
  const mainSrc = read("pillars/mythos/fort/js/main.js");
  assert.match(mainSrc, /if \(bl\) bl\.textContent = "";/);
  assert.match(mainSrc, /bt\.setAttribute\("aria-hidden", "true"\)/);
  assert.match(mainSrc, /Math\.max\(W\.towns\.joseph\.length, mine\.blocks\(\)\.length\)/);
  assert.match(mainSrc, /c \? "Camped — no buildings yet" : "Your land is empty"/);
});
