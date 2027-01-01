import test from "node:test";
import assert from "node:assert/strict";
import {Council,DAY,SIDE,storageLimit} from "../../pillars/mythos/fort/js/kingdom-council.js";
import {OtherLandsController} from "../../pillars/mythos/fort/js/other-lands-influence.js";
const game=()=>new Council(new OtherLandsController());
test("each capital is connected to productive ground and its border or the open sea",()=>{
  const {realms}=game();
  assert.equal(realms.length,4);
  assert.equal(new Set(realms.map(({map})=>map.height[2000])).size,4);
  for(const {map,c} of realms){
    for(const i of [map.port,...c.sites.map(s=>s.at)]){
      assert.ok(i>=0);
      const trail=map.trail(i);
      assert.equal(trail.at(-1),map.center);
      for(const [j,cell] of trail.entries()){
        assert.ok(map.height[cell]>0);
        if(j) assert.ok([1,SIDE].includes(Math.abs(cell-trail[j-1])));
      }
    }
    if(map.p.gate==="sea") assert.ok([1,-1,SIDE,-SIDE].some(k=>map.ocean[map.port+k]));
    else assert.ok(map.port%SIDE===0||map.port>=SIDE*(SIDE-1));
    for(const site of c.sites) assert.ok(map.yieldAt[site.good][site.at]>0);
  }
});
test("decisions survive the existing influence save, without serializing terrain",()=>{
  const a=game();a.advance(5*DAY);
  const data=JSON.stringify(a.controller.toJSON());
  assert.doesNotMatch(data,/yieldAt|height|forest/);
  const b=new Council(OtherLandsController.fromJSON(JSON.parse(data)),5*DAY);
  b.advance(5*DAY);assert.equal(JSON.stringify(b.controller.toJSON()),data);
  a.advance(10*DAY);b.advance(10*DAY);
  assert.deepEqual(a.controller.toJSON(),b.controller.toJSON());
  assert.equal(new Set(a.realms.map(r=>r.c.goal)).size,4);
  assert.ok(a.realms.some(({c})=>c.sites.some(s=>s.level>1)));
});
test("no labour, no extraction, stores stop production and choices respond to hunger",()=>{
  const a=game(), [one,two,three,four]=a.realms.map(r=>r.c);
  one.population=0;one.soldiers=0;
  const stock={...one.stock};
  two.stock.food=1;
  const quarry=four.sites.find(s=>s.good==="stone");four.stock.stone=storageLimit(quarry);four.stock.wood=0;
  three.sites.find(s=>s.good==="iron").reserve=0;
  const iron=three.stock.iron;
  a.advance(DAY);
  assert.deepEqual(one.stock,stock);
  assert.equal(two.goal,"Refilling the granaries");
  assert.equal(quarry.workers,0);
  assert.ok(three.stock.iron<=iron);
  for(let d=2;d<=300;d++){
    a.advance(d*DAY);
    for(const {c} of a.realms){
      for(const s of c.sites) assert.ok(c.stock[s.good]>=0&&c.stock[s.good]<=storageLimit(s)&&s.reserve>=0);
      assert.ok(c.sites.reduce((n,s)=>n+s.workers,c.soldiers+c.builders)<=c.population);
    }
  }
});
