/* The long wagon of the camp goes along when he travels by road (camp-caravan.js). A trip is played through on an open field, and again with things built about the camp, and the wagon is measured on the way: no jump, nothing of the camp in
   its way, never into the party, and back exactly where it stood */
import { test } from "node:test"; import assert from "node:assert/strict";
const J = "../../pillars/mythos/fort/js/", { wagonOn, wayOut, tripOf, NEAR, BEHIND, HALF, WAIT, SWING } = await import(J + "camp-caravan.js"), { PARK } = await import(J + "camp-raising.js"), { position, localRoute } = await import(J + "kingdom-trade.js"), { along } = await import(J + "routes.js");
const camp = [2485.5, 2483.5], DUR = 240, land = { map: { p: { gate: "east" }, path: localRoute("east") } };
const home = (direction, life = { kept: 1 }, mode = "caravan") => ({ t: 1000, campaign: { journey: { at: 1000, duration: DUR, direction, landId: "a", mode } }, opening: { campCenter: () => camp, journey: { life } }, haul: { way: (a, b) => ({ P: [a, [a[0] + (b[0] > a[0] ? 1 : -1), a[1]], [b[0], a[1]], b] }) } });
const at = (R, t, open = () => true) => { const out = R.campaign.journey.direction === "out", p = position(land, out ? 1 - t / DUR : t / DUR, out); return { p, q: wagonOn(R, p, 1000 + t, open) }; };
/* how far a place is from its boards */
const far = (q, [x, y]) => { const dx = camp[0] + x - q.x, dy = camp[1] + y - q.y, c = Math.cos(q.yaw), s = Math.sin(q.yaw), v = Math.abs(dx * s + dy * c), u = Math.abs(dx * c - dy * s); return Math.hypot(Math.max(0, v - PARK[0].len), Math.max(0, u - PARK[0].wide)); };
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

for (const direction of ["out", "back"]) test(`the wagon goes ${direction} without a jump and touches nothing`, () => {
  const R = home(direction), from = direction === "out" ? 0 : DUR / 2, to = direction === "out" ? DUR / 2 - .1 : DUR; let was = null, near = 9, slip = 0;
  for (let t = from + .05; t <= to - .01; t += .05) {
    const { p, q } = at(R, t); assert.ok(q, `it is there at ${t}`); near = Math.min(near, ...NEAR.map((n) => far(q, n)));
    /* it does not go faster than they do and a little more, and it does not spin */
    if (was) { const d = Math.hypot(q.x - was.q.x, q.y - was.q.y), P = Math.hypot(p.x - was.p.x, p.y - was.p.y); slip = Math.max(slip, d - P); assert.ok(d < .15 + 1.9 * P, `${t}: ${d} against ${P}`); assert.ok(turn(q.yaw, was.q.yaw) < .08 + 2.2 * d, `${t}: turns by ${turn(q.yaw, was.q.yaw)}`); if (q.led > 0) assert.ok(d < 1e-6, "it does not roll while the horses are led"); }
    assert.ok(Math.hypot(q.x - p.x, q.y - p.y) > BEHIND - .4, `${t}: ${Math.hypot(q.x - p.x, q.y - p.y)} from the party`); was = { p, q };
  }
  assert.ok(near > .05, `comes as near as ${near} to what stands at the camp`);
});
test("it leaves from its place and comes back to it, with the horses where they graze", () => {
  for (const [dir, t] of [["out", 0], ["back", DUR]]) { const { q } = at(home(dir), t); assert.ok(Math.hypot(q.x - camp[0] - PARK[0].x, q.y - camp[1] - PARK[0].y) < 1e-6); assert.ok(turn(q.yaw, PARK[0].yaw) < 1e-6); assert.equal(q.led, 1); }
});
test("it goes where the party goes, on the home side of them, over the border and back", () => {
  for (const dir of ["out", "back"]) { const R = home(dir), { p, q } = at(R, dir === "out" ? 110 : 130); const s = along(localRoute("east"), p.s - BEHIND); assert.ok(Math.hypot(q.x - s[0], q.y - s[1]) < .2); const f = at(R, dir === "out" ? 200 : 40); assert.equal(f.p.foreign, true); assert.ok(f.q && f.q.moving); }
});
test("only by road, and only once the camp has been given up", () => {
  assert.ok(tripOf(home("out"))); assert.equal(tripOf(home("out", { kept: 1 }, "ship")), null); assert.equal(tripOf(home("out", { kept: 0 })), null); assert.equal(tripOf(home("out", { kept: 1, close: { t0: 990, T: 48 } })), null); assert.ok(tripOf(home("out", { kept: 1, close: { t0: 900, T: 48 } }))); assert.equal(tripOf({ campaign: { journey: null }, opening: { journey: { life: { kept: 1 } } } }), null);
});
test("it turns where there is room for it", () => {
  for (const [wall, clear] of [[() => true, () => true], [(x) => !(x > camp[0] + 3 && x < camp[0] + 7), (x) => x > camp[0] + 7 + HALF - .1]]) { const R = home("back"), j = R.campaign.journey, W = wayOut(R, j, localRoute("east"), wall), { q } = at(R, DUR - WAIT - W.turn / .5 - SWING / 2, wall); assert.ok(clear(q.x), `it turns at ${q.x - camp[0]}`); assert.equal(W.free, 1); for (const n of NEAR) assert.ok(Math.hypot(camp[0] + n[0] - q.x, camp[1] + n[1] - q.y) > HALF); }
});
