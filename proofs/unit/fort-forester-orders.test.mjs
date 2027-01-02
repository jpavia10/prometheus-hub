import test from "node:test";
import assert from "node:assert/strict";
import { Woods, DAY, SELF, cellAt } from "../../pillars/mythos/fort/js/woods.js";
import { Fellers } from "../../pillars/mythos/fort/js/fellers.js";
import { wildWood } from "../../pillars/mythos/fort/js/flora.js";
import { homeland } from "../../pillars/mythos/fort/js/kingdom-land.js";
import { roadDistance } from "../../pillars/mythos/fort/js/inactive-home.js";

const at=[2500,2500];
const land=homeland({simulationOnly:true}).land;
const hut={id:"forester",type:"forester",x:2520,y:2478,level:1};
function village(save,local=land) {
  const W=new Woods(local,roadDistance,save,at);
  const R={w:{town:()=>[hut]},works:{},slots:[{b:hut}],work:1};
  const F=new Fellers(R,W);
  F.expandAt=1e6;
  return {R,F,W};
}
function patch(W) {
  for(let y=2460;y<2500;y++)for(let x=2506;x<2547;x++)
    if(W.allowed(x+.5,y+.5))return [x+.5,y+.5];
  assert.fail("No usable meadow");
}
test("only a staffed forester walks to the site, removes the stump, and leaves it bare after reload and regrowth",()=>{
  const {R,F,W}=village();
  const t=W.pick(hut.x,hut.y);
  assert.ok(t);
  assert.equal(W.markStump(t.key),false);
  W.fell(t.key);
  assert.ok(W.markStump(t.key));
  assert.equal(W.markStump(t.key),false);
  const [i,j]=cellAt(t.key);
  const stumps=()=>wildWood(land,i,j,roadDistance,W).stumps.length;
  assert.equal(stumps(),1);
  R.work=0;
  F.away(6,0);
  for(let n=0;n<50;n++)F.step(.2);
  assert.equal(stumps(),1);
  R.work=1;
  let visited=false;
  for(let n=0;n<500 && W.orders.size;n++){
    F.step(.2);
    for(const g of F.gangs)if(g.st==="set"&&Math.hypot(g.x-t.x,g.y-t.y)<1)visited=true;
  }
  assert.ok(visited);
  assert.equal(stumps(),0);
  assert.equal(W.orders.size,0);
  assert.equal(W.tree(t.key),null);
  const z=new Woods(land,roadDistance,W.save(),at,Date.now()+100*DAY);
  z.expand(Date.now()+100*DAY);
  assert.equal(z.tree(t.key),null);
  assert.equal(z.allowed(t.x,t.y),false);
  assert.equal(z.mine(62,68),true);
});
test("orders survive reload without instantly creating trees, and are planted individually without duplication",()=>{
  const {F,W}=village();
  const [x,y]=patch(W);
  const count=F.grove(hut,x,y);
  assert.ok(count>0 && count<=5);
  assert.equal(F.grove(hut,x,y),0);
  assert.equal(W.expanded.size,0);
  const loaded=village(W.save());
  loaded.R.slots=[];
  loaded.F.away(5,0);
  assert.equal(loaded.W.orders.size,count);
  loaded.R.slots=[{b:hut}];
  const now=Date.now();
  loaded.F.away(.5,0,now);
  assert.equal(loaded.W.expanded.size,1);
  const tree=[...loaded.W.expanded.values()][0];
  assert.equal(tree.x,x);assert.equal(tree.y,y);
  assert.ok(loaded.W.grown(tree.key,now)<.25);
  assert.equal(loaded.W.count(x,y,1,now).young,1);
  assert.equal(loaded.W.grown(tree.key,now+SELF),1);
  loaded.F.away(6,0,now);
  assert.equal(loaded.W.orders.size,0);
  assert.equal(loaded.W.expanded.size,count);
  const saved=village(loaded.W.save()).W;
  assert.equal(saved.expanded.size,count);
  saved.fell(tree.key);
  const [i,j]=cellAt(tree.key);
  assert.equal(wildWood(land,i,j,roadDistance,saved).stumps.length,1);
});
test("the camp, water, roads, distant land and sites built over during a walk stay clear",()=>{
  let built=false;
  const local=Object.create(land);
  local.tile=()=>built?1:0;
  const {W,F}=village(null,local);
  assert.equal(W.allowed(2489,2490),false);
  assert.equal(W.allowed(2401,2460),false);
  assert.equal(W.allowed(2525,2340),false);
  assert.equal(F.grove(hut,2712,2425),0);
  const site=patch(W);
  assert.ok(F.grove(hut,...site)>0);
  built=true;
  F.away(9,0);
  assert.equal(W.orders.size,0);
  assert.equal(W.expanded.size,0);
});
test("cancelling after a worker departs never clears the stump",()=>{
  const {F,W}=village();
  const t=W.pick(hut.x,hut.y);
  W.fell(t.key);
  assert.ok(W.markStump(t.key));
  for(let n=0;n<10;n++)F.step(.1);
  assert.ok(F.taken.has(t.key));
  W.orders.delete(t.key);
  for(let n=0;n<400;n++)F.step(.1);
  assert.ok(W.tree(t.key));
  assert.equal(W.cleared.size,0);
});
test("a fruitless seed round cannot stall a dense stand, and seedlings survive a reload",()=>{
  const {W}=village(), start=Date.now();
  for(let i=0;i<8;i++)W.expand(start+i*180000,2);
  assert.ok(W.expanded.size>=8,`only ${W.expanded.size} seedlings after eight rounds`);
  const copy=village(W.save()).W;
  assert.equal(copy.expanded.size,W.expanded.size);
  for(const t of copy.expanded.values()){
    assert.equal(t.planted,false);
    assert.equal(land.campMeadow(t.x,t.y),false);
    assert.ok(roadDistance(t.x,t.y)>=3.6);
  }
});
