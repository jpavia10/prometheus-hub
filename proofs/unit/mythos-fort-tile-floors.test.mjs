import test from "node:test";
import assert from "node:assert/strict";
import {nextFloor, floorsLabel} from "../../pillars/mythos/fort/js/floors.js";
import {reshape,goodPlan,readPlan} from "../../pillars/mythos/fort/js/plan.js";
import {cellsAt} from "../../pillars/mythos/fort/js/inside.js";
import {wingsOf} from "../../pillars/mythos/fort/js/homes.js";
test("fort127 • a single high corner, downstairs rooms, yard and rotations agree",()=>{
  let t=nextFloor("house","10/11",0,0);
  assert.equal(t,"20/11");
  assert.equal(floorsLabel(t),"1–2 floors");
  assert.equal(cellsAt(t,0).length,3);
  assert.equal(cellsAt(t,1).length,1);
  assert.equal(wingsOf(readPlan(t)).filter(g=>g.k===2).length,1);
  let f={t,x0:4,y0:6};
  for(let n=0;n<4;n++){f=reshape("L",f);assert.equal(cellsAt(f.t,1).length,1)}
  assert.equal(f.t,t);
  assert.equal(nextFloor("house","1g",1,0),null);
  assert.equal(nextFloor("house",t,1,0),null);
  assert.equal(nextFloor("house","30/11",0,0),"10/11");
});
test("a market core stays level, an attached wing and open ground do not rise with it",()=>{
  const t="ccc1/ccc0/cccg",r=nextFloor("market",t,1,0);
  assert.equal(r,"ddd1/ddd0/dddg");assert.ok(goodPlan(r,[3,3]));
  assert.equal(nextFloor("market",r,3,0),"ddd2/ddd0/dddg");
});
