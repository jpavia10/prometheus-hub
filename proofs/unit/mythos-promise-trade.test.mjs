/* Mythos R24 + R25 together: one world with a market and a kind of promise. A promise to come to the Market is kept
   on arrival and its own consequence moves the Market's standing; a trade there then names itself; history verifies,
   undo takes the trade back; the brief and manifest offer both. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = "2026-12-15T12:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p };
};

function harbor() {
  tick = 0;
  let w = M.createWorld({ id: "w-harbor-trade", name: "Harbor", seed: 7, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 20, default: 6 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-sefa", name: "Sefa" }] }).world;
  for (const c of [
    { op: "addPlace", item: { id: "p-quay", name: "Quay" } },
    { op: "addPlace", item: { id: "p-market", name: "Market", links: ["Quay"] } },
    { op: "addItem", item: { id: "it-rope", name: "Rope", qty: 0 } },
    { op: "addStanding", item: { id: "sd-market", who: "Market", min: -3, max: 3 } },
    { op: "addPromiseKind", item: { id: "pk-word", name: "Word", kept: "Market standing +1", broken: "Market standing -2" } },
    { op: "addMarket", item: { id: "mk-market", who: "Market", goods: "sells Rope for 2 Coin, stock 2" } },
  ]) { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; }
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Quay"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}

test("a promise kept on arrival, then a trade at the same market: each named, history verifies, undo takes the trade back", () => {
  let w = harbor();
  ({ w } = turn(w, "promise the Market to come to Market within 3 turns"));
  assert.equal(M.promisesOf(w).filter((v) => v.state === "open").length, 1);
  const arrive = turn(w, "go to Market");
  w = arrive.w;
  assert.ok(arrive.p.story.some((b) => b.kind === "kept"), "arriving keeps the promise, and a beat says so");
  assert.equal(w.marks.at, "p-market");
  const { w: after, p } = turn(w, "buy Rope at Market");
  assert.ok(p.story.some((b) => b.kind === "trade"), "the trade names itself");
  assert.equal(after.values.coin, 4);
  assert.deepEqual(M.verifyHistory(after), []);
  assert.ok(M.promisesOf(after).some((v) => v.state === "kept"));
  const u = M.undo(after, after.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(u.world.values.coin, 6);
});

test("the AI sees both capabilities only because this world has them", () => {
  const w = harbor();
  const forms = M.manifest(w, REG).verbs.map((v) => v.form).join(" | ");
  assert.match(forms, /promise/i);
  assert.match(forms, /buy|sell|trade/i);
  const brief = M.modelBrief(w, REG);
  assert.ok(brief.promises !== undefined || JSON.stringify(brief).includes("promise"));
  assert.ok(brief.trade !== undefined);
});
