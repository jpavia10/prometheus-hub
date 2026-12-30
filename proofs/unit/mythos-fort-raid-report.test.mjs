import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Watch } from "../../pillars/mythos/fort/js/warn.js";

test("raid report tracks itemized plunder by building, player casualties, and emits lastRaid on over", () => {
  const town = [
    { id: "g1", type: "granary", x: 2500, y: 2500, level: 1 },
    { id: "h1", type: "house", x: 2512, y: 2500, level: 1 },
  ];
  const w = { plot: { x0: 2450, y0: 2450, owner: "joseph" }, town: () => town, name: () => "", wet: () => false, steep: () => false, heightAt: () => 0 };
  const R = new Realm(w);
  R.res.food = 1000; R.res.gold = 500; R.res.wood = 800;
  R.siege = { n: 2, down: 0, took: {}, gold: 0, lost: [], hit: [], from: [2480, 2480] };

  // Simulate a raider plundering near the granary
  const r1 = R.man("raider", 1, 2501, 2500);
  r1.raid = 1; r1.busy = 0.5;
  R.plunder(r1, 1);
  assert.ok(R.siege.hit.length === 1, "granary plunder should be recorded");
  assert.equal(R.siege.hit[0].id, "g1");
  assert.equal(R.siege.hit[0].type, "granary");
  assert.ok(R.siege.hit[0].took.food > 0);
  assert.ok(R.siege.hit[0].took.gold > 0);
  assert.ok(R.siege.hit[0].took.wood > 0);

  // Simulate a player soldier falling during the siege
  const s1 = R.man("sword", 0, 2502, 2501);
  s1.hp = 1;
  R.hurt(s1, 50, r1);
  assert.equal(R.siege.lost.length, 1);
  assert.equal(R.siege.lost[0].u, "sword");
  assert.equal(R.siege.lost[0].x, 2502);

  // Raider leaves -> settle() emits over and populates R.lastRaid
  r1.hp = 0; r1.fled = 1;
  R.events.length = 0;
  R.settle();
  const ev = R.events.find((e) => e.type === "over");
  assert.ok(ev, "over event emitted");
  assert.ok(R.lastRaid, "R.lastRaid populated");
  assert.equal(R.lastRaid.lost.length, 1);
  assert.equal(R.lastRaid.hit.length, 1);
  assert.deepEqual(R.lastRaid.from, [2480, 2480]);
  assert.equal(ev.hit[0].type, "granary");
  assert.equal(ev.lost[0].u, "sword");
});

test("Watch.ends preserves Report action on raid-over strip", () => {
  const W = new Watch();
  const ok = W.hear({ type: "over", won: false, down: 1, n: 4, took: { food: 120, gold: 40 } }, 1000);
  assert.equal(ok, true);
  const done = W.done.find((d) => d.k === "raid");
  assert.ok(done, "raid end entry stored");
  assert.deepEqual(done.act, ["Report", "report"]);
});
