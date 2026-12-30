/* Removing asks first (main.js confirmRemove): the card names what would go and the
   salvage that comes back, Cancel re-renders the piece's card, and the Remove brush
   asks once a visit. main.js needs a browser, so its two helpers are lifted out and
   run here against stubs; the call sites are checked in the source. */
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8");
const lift = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return src.slice(a, b); };
function rig(salvage) {
  const card = { hidden: true, kids: null, replaceChildren(...k) { this.kids = k; } }, said = [];
  const el = (t, a = {}, ...k) => ({ t, a, k: k.flat() }), act = (label, fn, cls) => ({ label, fn, cls }), closeX = (fn) => ({ label: "x", fn });
  const C = { R: { free: false, worth: (b) => b.worth, salvage: () => salvage }, words: (o) => Object.entries(o).filter(([, n]) => n > 0).map(([r, n]) => `${n} ${r}`).join(" and ") };
  const TYPES = { house: { label: "House" }, wall: { label: "Wall" } };
  const body = lift("let removeOk", "function fieldCard") + lift("function brushAsk", "function strokeTo") +
    "return { confirmRemove, brushAsk, ok: () => removeOk };";
  const make = new Function("$", "el", "act", "closeX", "wake", "toast", "C", "TYPES", "let fieldLive = null;\n" + body);
  const api = make(() => card, el, act, closeX, () => {}, (m) => said.push(m), C, TYPES);
  const text = () => JSON.stringify(card.kids), buttons = () => card.kids[1].k;
  return { card, said, api, text, buttons };
}
test("confirm names the building and the salvage; Cancel does not remove, confirm does", () => {
  const { card, api, text, buttons } = rig({ stone: 12, wood: 3 }); let gone = 0, back = 0;
  api.confirmRemove("Take down the house?", { type: "house", worth: {} }, "Take it down", () => gone++, () => back++);
  assert.equal(card.hidden, false); assert.match(text(), /Take down the house\?/); assert.match(text(), /12 stone and 3 wood come back to your stores/);
  assert.deepEqual(buttons().map((b) => b.label), ["Take it down", "Cancel"]);
  buttons()[1].fn(); assert.equal(gone, 0); assert.equal(back, 1, "Cancel re-renders the piece's card");
  buttons()[0].fn(); assert.equal(gone, 1);
});
test("empty salvage says nothing comes back; a wall stack is summed", () => {
  const empty = rig({}); empty.api.confirmRemove("Remove the wall?", [{ type: "wall", worth: {} }], "Remove the wall", () => {}, () => {}, "The whole wall here, 2 levels high, goes.");
  assert.match(empty.text(), /2 levels high/); assert.match(empty.text(), /nothing comes back/);
  const wall = rig({ stone: 12 }); wall.api.confirmRemove("Remove the wall?", [{ type: "wall", worth: {} }, { type: "wall", worth: {} }], "Remove the wall", () => {}, () => {});
  assert.match(wall.text(), /24 stone come back/);
});
test("the brush asks once a visit and removes nothing by asking", () => {
  const { card, api, text, buttons } = rig({ stone: 12 });
  api.brushAsk({ type: "wall", worth: {} });
  assert.match(text(), /Nothing has been removed yet/); assert.match(text(), /asks once a visit/); assert.equal(api.ok(), false);
  buttons()[1].fn(); assert.equal(card.hidden, true); assert.equal(api.ok(), false, "Cancel leaves the brush unarmed");
  api.brushAsk({ type: "wall", worth: {} }); buttons()[0].fn();
  assert.equal(api.ok(), true); assert.equal(card.hidden, true);
});
test("Take down, wall Remove, Give up this tile and the brush all route through the ask", () => {
  for (const want of [/confirmRemove\(`Take down the \$\{T\.label/, /confirmRemove\("Remove the wall\?"/, /confirmRemove\("Give up this tile\?"/,
    /mode === "remove" && !removeOk/, /top && !removeOk\) brushAsk\(top\)/, /\(\) => choose\(t\)/]) assert.match(src, want);
  assert.doesNotMatch(src, /"Take down", \(\) => \{ takeDown/);
  assert.doesNotMatch(src, /act\("Remove", \(\) => \{ step/);
});
