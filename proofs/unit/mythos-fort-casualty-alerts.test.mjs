import test from "node:test";
import assert from "node:assert/strict";
import { casualtyNotice, Command } from "../../pillars/mythos/fort/js/army.js";

function fakeRealm(men, people = []) {
  return {
    men,
    mine() {
      return this.men.filter((m) => !m.side && m.hp > 0 && m.u !== "lord" && m.u !== "captain");
    },
    people: people.length
      ? { L: people, name: (p) => p.name }
      : null,
  };
}

test("casualtyNotice reports named soldier death with remaining count", () => {
  const m1 = { id: 1, u: "knight", side: 0, hp: 0, x: 42, y: 88 };
  const m2 = { id: 2, u: "spear", side: 0, hp: 60, x: 10, y: 12 };
  const m3 = { id: 3, u: "archer", side: 0, hp: 50, x: 11, y: 12 };
  const R = fakeRealm([m1, m2, m3], [{ m: 1, name: "Aldric" }]);

  const n = casualtyNotice(R, m1);
  assert.ok(n);
  assert.equal(n.severe, false);
  assert.equal(n.left, 2);
  assert.equal(n.x, 42);
  assert.equal(n.y, 88);
  assert.match(n.text, /Aldric \(knight\) fell/);
  assert.match(n.text, /2 soldiers remain/);
});

test("casualtyNotice marks army wipe as severe when last soldier falls", () => {
  const m1 = { id: 1, u: "spear", side: 0, hp: 0, x: 150, y: 210 };
  const R = fakeRealm([m1]);

  const n = casualtyNotice(R, m1);
  assert.ok(n);
  assert.equal(n.severe, true);
  assert.equal(n.left, 0);
  assert.match(n.text, /A spearman fell/);
  assert.match(n.text, /last soldier is gone/i);
});

test("casualtyNotice ignores enemies and heroes/lord", () => {
  const R = fakeRealm([]);
  assert.equal(casualtyNotice(R, { id: 1, u: "raider", side: 1, hp: 0, x: 1, y: 1 }), null);
  assert.equal(casualtyNotice(R, { id: 2, u: "lord", side: 0, hp: 0, x: 1, y: 1 }), null);
});

test("Command.heard fires urgent toast with See it camera jump and stores R.lastLoss", () => {
  const m1 = { id: 7, u: "knight", side: 0, hp: 0, x: 310, y: 420 };
  const R = fakeRealm([m1], [{ m: 7, name: "Rowan" }]);
  const toasts = [];
  const jumps = [];
  let counted = 0, chipped = 0;

  const cmd = Object.create(Command.prototype);
  cmd.R = R;
  cmd.S = { cam: { z: 24 } };
  cmd.play = () => {};
  cmd.count = () => { counted++; };
  cmd.chips = () => { chipped++; };
  cmd.goTo = (...args) => jumps.push(args);
  cmd.toast = (...args) => toasts.push(args);

  cmd.heard({ type: "died", m: m1 });

  assert.equal(toasts.length, 1);
  assert.match(toasts[0][0], /Rowan \(knight\) fell/);
  assert.equal(toasts[0][2], "See it");
  assert.equal(toasts[0][4], true);
  assert.equal(counted, 1);
  assert.equal(chipped, 1);
  assert.ok(R.lastLoss);
  assert.equal(R.lastLoss.x, 310);

  // Trigger See it callback
  toasts[0][3]();
  assert.deepEqual(jumps[0], [310, 420, 36, 0.9]);
});
