/* The pictures on the Fort's controls: what is asked for, in what order, and what a price says (faces.js). The engine that takes them is stood in for */
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const { Faces } = await import("../../pillars/mythos/fort/js/faces.js");
const el = (tag, at = {}, ...kids) => ({ tag, at, kids: kids.filter((k) => k !== null && k !== undefined), dataset: {}, isConnected: true, getContext: () => ({ putImageData(im) { this.im = im; } }) });
const world = (later) => { const made = [], S = { still: (b, w, h) => { made.push("still"); return later ? Promise.resolve({ w, h }) : { w, h }; }, photo: (t, l, f, w, h, foot) => { made.push([t, l, f, foot[5]].join()); return later ? Promise.resolve({ w, h }) : { w, h }; } }; return { made, F: new Faces({ S, el, later }) }; };
test("a price lists each good in the order it is used, and marks what he hasn't got", () => {
  const { F } = world(false), b = F.bill({ planks: 12, stone: 60, logs: 30.2, gold: 0 }, { short: (g) => g === "logs" });
  assert.equal(b.at["aria-label"], "60 stone, 30 timber, 12 planks"); assert.deepEqual(b.kids.map((k) => k.at["data-g"]), ["stone", "logs", "planks"]); assert.ok(b.kids[1].at.class.includes("short") && !b.kids[0].at.class.includes("short"));
  assert.equal(F.bill({}), null); assert.equal(F.bill(null), null); assert.equal(F.bill({ stone: 1200 }, { plus: true }).kids[0].kids[1].kids[0], "+1,200");
});
test("a picture is taken once, one at a time, and never for a card that has gone", async () => {
  const { F, made } = world(true), a = F.shape("house", 1, 0, "111"), b = F.shape("house", 1, 0, "111"), c = F.shape("house", 1, 0, "10/11"); c.isConnected = false; const d = F.shape("house", 2, 0, "1"); assert.deepEqual(made, []);
  F.next(); assert.deepEqual(made, ["house,1,0,111"]); F.next(); assert.equal(made.length, 1, "it waits for the one being read back"); await new Promise((r) => setTimeout(r, 5)); assert.equal(a.dataset.on, "1"); assert.ok(!b.dataset.on);
  F.next(); assert.equal(b.dataset.on, "1"); assert.deepEqual(made, ["house,1,0,111", "house,2,0,1"]); await new Promise((r) => setTimeout(r, 5)); assert.equal(d.dataset.on, "1"); assert.equal(F.shape("house", 1, 0, "111").dataset.on, "1"); assert.equal(made.length, 2);
});
test("no bar along an edge of the screen is wholly opaque (Chrome then leaves out a strip of the picture)", () => {
  const css = readFileSync(new URL("../../pillars/mythos/fort/fort.css", import.meta.url), "utf8"), solid = css.match(/--solid:(#[0-9a-f]+)/)[1]; assert.equal(solid.length, 9); assert.notEqual(solid.slice(7), "ff"); assert.match(css, /#dock\{[^}]*background:var\(--solid\)/);
});
