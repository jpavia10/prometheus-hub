/* fort116: Literal visible cart load (stone blocks centered, wood kinds distinct) and per-wood-kind delivery animation. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { aboard, cartPiecePose, PIECE } from "../../pillars/mythos/fort/js/goods.js";
import { CART } from "../../pillars/mythos/fort/js/haul.js";

test("fort116: stone blocks on cart are literal piece count, symmetrically centered, and fit cart bed", () => {
  const wallLoad = aboard({ stone: 24 });
  assert.equal(wallLoad.length, Math.ceil(24 / PIECE - 0.05), "24 stone renders 3 visible stone blocks");
  assert.ok(wallLoad.every(([g]) => g === "stone"));

  const fullCart = aboard({ stone: CART });
  assert.equal(fullCart.length, CART / PIECE, "160 stone full cart renders 16 blocks");
  const xs = fullCart.map(([, x]) => x);
  const zs = fullCart.map(([, , z]) => z);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  assert.ok(Math.abs(minX + maxX) < 1e-6, `stone centered across cart bed (minX=${minX}, maxX=${maxX})`);
  assert.ok(minX >= -0.095 && maxX <= 0.095, "stone fits within cart bed width [-0.10, +0.10]");
  assert.ok(Math.min(...zs) >= -0.21 && Math.max(...zs) <= 0.21, "stone fits within cart bed length [-0.23, +0.23]");
});

test("fort116: logs (pyramid), beams (5-wide squared grid), and planks (2-wide flat stacks) have distinct cart layouts", () => {
  const logs = aboard({ logs: 100 }); // 10 logs -> 4 + 3 + 2 + 1 pyramid
  const beams = aboard({ beams: 100 }); // 10 beams -> 5 + 5 squared grid
  const planks = aboard({ planks: 100 }); // 10 planks -> 2 x 5 flat columns

  assert.equal(logs.length, 10);
  assert.equal(beams.length, 10);
  assert.equal(planks.length, 10);

  const countByLayer = (arr) => {
    const m = new Map();
    for (const [, , , h] of arr) {
      const k = h.toFixed(3);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return [...m.values()];
  };

  assert.deepEqual(countByLayer(logs), [4, 3, 2, 1], "logs stack in a 4-3-2-1 pyramid cradle");
  assert.deepEqual(countByLayer(beams), [5, 5], "beams stack in a 5-wide squared grid");
  assert.deepEqual(countByLayer(planks), [2, 2, 2, 2, 2], "planks stack in 2 wide flat columns");

  // Logs overhang slightly at tail (z < 0); beams are centered (z === 0); planks alternate z stagger
  assert.ok(logs.every(([, , z]) => z < 0), "logs overhang tail slightly");
  assert.ok(beams.every(([, , z]) => z === 0), "beams align flush on bed");
  assert.ok(new Set(planks.map(([, , z]) => z)).size === 2, "planks stagger slightly across layers");
});

test("fort116: cart delivery animation differs distinctly per wood kind and stone", () => {
  const [lx, lz, lh, lyaw] = cartPiecePose("logs", 0, 0, 0.15, 0, 0.5, 1);
  const [bx, bz, bh, byaw] = cartPiecePose("beams", 0, 0, 0.15, 0, 0.5, 1);
  const [px, pz, ph, pyaw] = cartPiecePose("planks", 0, 0, 0.15, 0, 0.5, 1);
  const [sx, sz, sh] = cartPiecePose("stone", 0, 0, 0.15, 0, 0.5, 1);

  // Logs roll laterally off the side and drop slightly
  assert.ok(lx > 0.05 && lz === 0 && lh < 0.15 && lyaw > 0.05, "logs roll off side");
  // Beams slide lengthwise straight out the rear
  assert.ok(bx === 0 && bz < -0.08 && byaw === 0, "beams slide straight out rear");
  // Planks lift high and fan sideways with yaw twist
  assert.ok(px > 0.03 && ph > 0.20 && pyaw > 0.10, "planks lift and fan off stack");
  // Stone hefts up and moves off rear/side
  assert.ok(sh > 0.18 && sz < -0.04 && sx > 0, "stone hefts and lowers off bed");

  // Seated pose (f=0) is exact identity
  assert.deepEqual(cartPiecePose("logs", 0.02, -0.02, 0.14, 1.2, 0, 1), [0.02, -0.02, 0.14, 1.2]);
});

test("fort116: sites.js wires cartPiecePose and traffic.js keeps distinct p_logs/p_beams/p_planks/p_stone rigs", () => {
  const sitesSrc = fs.readFileSync("pillars/mythos/fort/js/sites.js", "utf8");
  const trafficSrc = fs.readFileSync("pillars/mythos/fort/js/traffic.js", "utf8");
  assert.ok(sitesSrc.includes("cartPiecePose("), "sites.js invokes cartPiecePose during cart load/unload");
  for (const rig of ["p_logs(B)", "p_beams(B)", "p_planks(B)", "p_stone(B)"]) {
    assert.ok(trafficSrc.includes(rig), `traffic.js defines ${rig}`);
  }
});
test("frames clear the shared cart bed and are registered at all distances",async()=>{
 const {cartFrame}=await import("../../pillars/mythos/fort/js/goods.js");
 const {rig}=await import("../../pillars/mythos/fort/js/traffic.js");
 for(const [load,name] of [[null,"cart"],[{food:2},"pannier"],[{stone:12},"tipper"],[{planks:2,stone:12},"bolster"],[{beams:8},"bolster"]]){
   assert.equal(cartFrame(load),name);
   for(const n of [0,1,2])assert.ok(rig(name,n));
 }
});
