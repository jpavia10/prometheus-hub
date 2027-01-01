import test from "node:test";
import assert from "node:assert/strict";
import { homeland, worldStorage, ANCHORAGE, LANDING, CHANNEL, PASSES } from "../../pillars/mythos/fort/js/kingdom-land.js";
import { WATER, MAP } from "../../pillars/mythos/fort/js/land.js";
import { line, along } from "../../pillars/mythos/fort/js/routes.js";
import { skyAt } from "../../pillars/mythos/fort/js/sky.js";

const world=homeland(), {land}=world;
test("a single founding plot, dry clearing, workable forest and a reachable port",()=>{
  assert.deepEqual(Object.keys(world.towns),["joseph"]);
  assert.deepEqual(land.plots.map(p=>p.owner),["joseph"]);
  for(let x=2470;x<=2530;x+=4) for(let y=2470;y<=2530;y+=4)
    assert.ok(Math.abs(land.heightAt(x,y)-1.25)<.001);
  assert.ok(land.F.some(q=>q>220));
  assert.ok(land.H.every(Number.isFinite));
  assert.equal(land.plotAt(...LANDING).owner,"joseph");
  assert.ok(land.heightAt(...LANDING)>0);
  assert.equal(land.plotAt(...ANCHORAGE).owner,"joseph");
  assert.ok(world.spans().length>0);
  assert.ok(PASSES[0].at(-1)[1]<0 && PASSES[1].at(-1)[0]>MAP);
});
test("an unbroken, deep sea approach and a southwest sunset clear to the edge",()=>{
  const lane=line(CHANNEL);
  assert.ok(CHANNEL.at(-1)[1]>MAP);
  for(let s=0;s<lane.L;s+=.75){
    const [x,y,u,v]=along(lane,s);
    for(const w of [-3,0,3]) assert.ok(land.heightAt(x+w*v,y-w*u)<WATER-1,`shoal at ${s}`);
  }
  const [x,,z]=skyAt(19.3,true).sun;
  assert.ok(x<-.66 && z>.66);
  assert.ok(skyAt(19.3).sun[0]>0);
  for(let t=0;t<3200;t+=3) assert.ok(land.heightAt(ANCHORAGE[0]+x*t,ANCHORAGE[1]+z*t)<WATER);
  assert.ok(land.heightAt(120,3400)<WATER && land.heightAt(3500,4900)<WATER);
  assert.ok(land.heightAt(4000,1050)>25);
});
test("no legacy town, guest or sync data is visible through the new store",()=>{
  const data=new Map([["fort","old"],["secret","private"]]);
  const base={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const a=worldStorage(base), b=worldStorage(base,true);
  assert.equal(a.getItem("secret"),null);
  a.setItem("fort","trial");
  assert.equal(b.getItem("fort"),null);
  b.setItem("fort","guest"); b.removeItem("fort");
  assert.equal(worldStorage(base).getItem("fort"),"trial");
  assert.equal(base.getItem("fort"),"old");
});
