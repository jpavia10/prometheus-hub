/* the map in the sheet and the way home (homework FD-23): pillars/mythos/fort/js/map.js */
import test from "node:test"; import assert from "node:assert/strict"; import { onMap, offMap, lies, places, wayHome } from "../../pillars/mythos/fort/js/map.js";
const near = (a, b, e = .001) => a.every((v, i) => Math.abs(v - b[i]) <= e);

test("a tap on the map goes to the spot that is drawn there, however the view is turned", () => {
  for (const yaw of [0, Math.PI / 4, 1.9, -2.6]) for (const p of [[2500, 2500], [900, 1300], [4170, 2466]]) assert.ok(near(offMap(...onMap(...p, yaw, 1 / 1.3), yaw, 1 / 1.3), p, .01), `${p} at ${yaw}`);
  const out = offMap(0, 0, Math.PI / 4, 1 / 1.3); assert.ok(out.every((v) => v >= 0 && v <= 5000), "a tap beside the land stays on the land");
});
test("his town is always named, Lord Joseph only when he is out of it, the camp only when it is there", () => {
  const town = { name: "Oakhold", at: [2504, 2502] }; let L = places({ town, lord: [2510, 2500], others: [{ id: "gemini", name: "Gemini", at: [4170, 2466] }, { id: "grok", name: "Grok", at: [900, 900], bare: true }] });
  assert.deepEqual(L.map((p) => p.name), ["Oakhold", "Gemini", "Grok"]); assert.ok(L[0].own && L[2].bare);
  L = places({ town: { at: [2504, 2502] }, lord: [2700, 2500], camp: { at: [2650, 2400], calm: false } }); assert.deepEqual(L.map((p) => p.name), ["Your town", "Lord Joseph", "The raiders' camp"]); assert.ok(L[2].foe);
  assert.equal(places({ town, camp: { at: [1, 1], calm: true } })[1].name, "The camp, at peace");
});
test("how far and which way, in words he can follow on the map", () => {
  assert.equal(lies([2500, 2500], [2540, 2500], 0), "close by"); assert.equal(lies([2500, 2500], [4170, 2500], 0), "1700 paces to the right"); assert.equal(lies([2500, 2500], [2500, 900], 0), "1600 paces up the map"); assert.equal(lies([2500, 2500], [4170, 4170], Math.PI / 4), "2400 paces down the map");
});
test("the way home shows only when nothing of the town can be seen, and stays clear of the bars", () => {
  const w = 384, h = 832, z = 30, shot = (cam) => ({ box: [2480, 2480, 2520, 2520], cam, w, h, project: (x, y) => [w / 2 + (x - cam[0]) * z, h / 2 + (y - cam[1]) * z] });
  assert.equal(wayHome(shot([2500, 2500])), null, "in the middle of it"); assert.equal(wayHome(shot([2525, 2500])), null, "its edge is still in the picture"); assert.equal(wayHome({ ...shot([1, 1]), box: null }), null, "nothing built, nothing to point to");
  const q = wayHome(shot([2700, 2500])); assert.ok(q && q.x >= 62 && q.x < 100 && q.y > 150 && q.y < h - 170); assert.ok(Math.abs(q.turn + Math.PI / 2) < .1, "the arrow points left"); assert.equal(Math.round(q.far), 179);
  const up = wayHome(shot([2500, 2900])); assert.ok(Math.abs(up.y - 150) < 1 && Math.abs(up.turn) < .05, "and up");
});

test("fort96: layoutLabels separates clustered town, lord, and raiders' camp labels so they never overlap", async () => {
  const { layoutLabels } = await import("../../pillars/mythos/fort/js/map.js");
  const list = [
    { id: "town", name: "Your town", at: [2500, 2500], own: true },
    { id: "lord", name: "Lord Joseph", at: [2550, 2520] },
    { id: "camp", name: "The raiders' camp", at: [2520, 2480], foe: true },
  ];
  const laid = layoutLabels(list, 0, 1 / 1.3);
  assert.equal(laid.length, 3);
  const H = .052, GAP = .012;
  const box = (o) => {
    const w = Math.min(.38, .036 + o.p.name.length * .0145);
    return o.side === "l" ? [o.u - w - GAP, o.v - H / 2, o.u - GAP, o.v + H / 2] : [o.u + GAP, o.v - H / 2, o.u + GAP + w, o.v + H / 2];
  };
  for (let i = 0; i < laid.length; i++) {
    assert.ok(laid[i].v >= .04 && laid[i].v <= .96, "label within vertical bounds");
    for (let j = i + 1; j < laid.length; j++) {
      const a = box(laid[i]), b = box(laid[j]);
      const overlaps = a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
      assert.equal(overlaps, false, `labels ${laid[i].p.id} and ${laid[j].p.id} must not overlap`);
    }
  }
});
