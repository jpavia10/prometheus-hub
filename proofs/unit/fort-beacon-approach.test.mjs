import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";

function town(trial = false) {
  const houses = Array.from({ length: trial ? 1 : 12 }, (_, i) =>
    ({ type: "house", level: 1, id: "h" + i, x: 2500 + i * 3, y: 2500 }));
  const zero = () => 0;
  const world = { plot: {x0: 2125, y0: 2125}, town: () => houses, name: zero, bigAt: zero,
    stack: zero, get: () => [], h: zero, top: zero, wet: zero, steep: zero, steps: zero,
    grade: () => 4, loft: zero, paved: zero };
  const R = new Realm(world, null, 1e12);
  R.raidTrial = trial;
  return R;
}

function warned(R) {
  R.t = R.raid.at - 1;
  R.raids();
  assert.ok(R.raid.said);
  return R;
}

for (const trial of [false, true]) test("Only the raid tick starts a sighted " + (trial ? "trial" : "ordinary") + " raid", () => {
  const R = warned(town(trial)), control = warned(town(trial));
  const before = JSON.stringify(R.save(1e12)), seed = R.seed;
  const approach = R.raidApproach();
  assert.ok(approach && Object.isFrozen(approach) && Object.isFrozen(approach.from));
  assert.equal(approach.number, 1);
  assert.equal(approach.arrival, R.raid.at);
  for (let i = 0; i < 20; i++) assert.equal(R.raidApproach(), approach);
  assert.equal(R.sightRaid({ ...approach }), false);
  assert.equal(R.sightRaid(approach), true);
  assert.equal(R.sightRaid(approach), false);
  assert.equal(R.seed, seed);
  assert.equal(JSON.stringify(R.save(1e12)), before);
  assert.equal(R.siege, null);
  for (const game of [R, control]) {
    game.t = game.raid.at;
    game.raids();
    game.raids();
  }
  assert.equal(R.siege.beaconSighted, true);
  assert.deepEqual(R.siege.from, approach.from.map(Math.round));
  assert.equal(R.raid.n, 1);
  assert.equal(R.raid.at, control.raid.at);
  assert.equal(R.seed, control.seed);
  assert.deepEqual(R.men.map(m => [m.u, m.x, m.y]), control.men.map(m => [m.u, m.x, m.y]));
  assert.equal(R.sightRaid(approach), false);
  assert.equal(R.raidApproach(), null);
});

test("Alerts expire when town, schedule or camp change and cannot cross saves", () => {
  const R = warned(town());
  const a = R.raidApproach();
  for (const change of [() => R.changed([]), () => R.raid.at += 1, () => R.raid.n++, () => R.raid = {...R.raid}]) {
    const prev = R.raidApproach();
    change();
    assert.equal(R.sightRaid(prev), false);
    assert.notEqual(R.raidApproach(), prev);
  }
  assert.equal(warned(town()).sightRaid(a), false);
});

test("No warning, no road, peace, active enemy, recovery or empty free-build town suppress the Beacon", () => {
  assert.equal(town().raidApproach(), null);
  const R = warned(town(true));
  const a = R.raidApproach();
  R.raid.recoveryUntil = R.t + 60;
  assert.equal(R.raidApproach(), null);
  assert.equal(R.sightRaid(a), false);
  delete R.raid.recoveryUntil;
  R.peace = true;
  assert.equal(R.raidApproach(), null);
  R.peace = false;
  R.free = true;
  assert.equal(R.raidApproach(), null);
  R.free = false;
  R.men.push({ side: 1, raid: 1, hp: 1 });
  assert.equal(R.raidApproach(), null);
  const sealed = warned(town());
  sealed.route = () => null;
  assert.equal(sealed.raidApproach(), null);
  assert.equal(sealed.sightRaid(null), false);
  assert.equal(sealed.raid.n, 0);
});

test("A new wall invalidates a sighting without a duplicate or a stale spawn", () => {
  const R = warned(town());
  const a = R.raidApproach();
  assert.equal(R.sightRaid(a), true);
  R.changed([]);
  R.route = () => null;
  assert.equal(R.raidApproach(), null);
  assert.equal(R.sightRaid(a), false);
  R.t = R.raid.at;
  R.raids();
  assert.equal(R.siege, null);
  assert.ok(R.raid.at > R.t);
});

test("A sighting follows the live camp road when the terrain permits", () => {
  const R = warned(town());
  R.lair = {on: true, x: 2400, y: 2500};
  const a = R.raidApproach();
  assert.ok(a.from[0] < a.center[0]);
  assert.equal(R.sightRaid(a), true);
  R.t = a.arrival;
  R.raids();
  assert.deepEqual(R.siege.from, a.from.map(Math.round));
  assert.equal(R.siege.beaconSighted, true);
});
