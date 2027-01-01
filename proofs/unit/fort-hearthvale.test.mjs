import test from "node:test";
import assert from "node:assert/strict";
import { HEARTHVALE, MILL_BANK } from "../../pillars/mythos/fort/js/hearthvale.js";
import { homeland, ANCHORAGE } from "../../pillars/mythos/fort/js/kingdom-land.js";
import { inactiveHome, roadDistance } from "../../pillars/mythos/fort/js/inactive-home.js";
import { campaignStore } from "../../pillars/mythos/fort/js/campaign-store.js";
import { SAVE } from "../../pillars/mythos/fort/js/realm.js";
import { WATER } from "../../pillars/mythos/fort/js/land.js";
import { footFor, tilesOf, hasAdjacentWater } from "../../pillars/mythos/fort/js/pieces.js";
import { treesIn } from "../../pillars/mythos/fort/js/woods.js";

const {land}=homeland();
test("Birchwater has a level work yard and dry, water-adjacent mill sites within reach of the clearing",()=>{
  const [x,y]=MILL_BANK;
  assert.ok(Math.hypot(x-2500,y-2500)<100);
  for(let u=x;u<x+6;u++)for(let v=y-4;v<=y+4;v++){
    assert.ok(Math.abs(land.heightAt(u,v)-.94)<.1);
    assert.equal(land.plotAt(u,v).owner,"joseph");
  }
  assert.ok(land.heightAt(x-9,y)<WATER);
  const wet=(a,b)=>land.heightAt(a+.5,b+.5)<-.62;
  let sites=0;
  for(let u=x-15;u<=x;u++)for(let v=y-10;v<=y+10;v++){
    const tiles=tilesOf({x:u,y:v,foot:footFor("watermill")});
    if(tiles.every(([a,b])=>!wet(a,b)&&roadDistance(a,b)>3.4)&&hasAdjacentWater(tiles,wet))sites++;
  }
  assert.ok(sites>=4,"only "+sites+" mill sites");
});
test("the mill reach drains continuously into the anchorage",()=>{
  const [x,y]=MILL_BANK;
  const todo=[[x-16,y]],seen=new Set();
  while(todo.length){
    const [u,v]=todo.pop(),id=v*5000+u;
    if(seen.has(id)||u<2210||u>2520||v<2390||v>2760)continue;
    seen.add(id);
    if(land.heightAt(u,v)>WATER-.2)continue;
    if(Math.hypot(u-ANCHORAGE[0],v-ANCHORAGE[1])<3)return;
    todo.push([u+2,v],[u-2,v],[u,v+2],[u,v-2]);
  }
  assert.fail("Disconnected river mouth");
});
test("a tree-free heart with harvestable woods on all four sides",()=>{
  const counts=[0,0,0,0],keys=new Set();
  for(let i=60;i<=64;i++)for(let j=60;j<=64;j++){
    for(const t of treesIn(land,i,j,roadDistance).trees){
      assert.ok(!land.campMeadow(t.x,t.y));
      assert.ok(!keys.has(t.key));keys.add(t.key);
      if(!t.old&&!t.bees&&t.k!=="shrub"&&Math.hypot(t.x-2500,t.y-2500)<=70)
        counts[+(t.x>=2500)+2*(t.y>=2500)]++;
    }
  }
  assert.ok(counts.every(n=>n>=150),counts.join(", "));
});
test("the same collision and forest samples drive home while visiting another kingdom",()=>{
  const away=homeland({simulationOnly:true}).land;
  for(let u=2040;u<2960;u+=8)for(let v=2040;v<2960;v+=8){
    assert.equal(land.heightAt(u,v),away.heightAt(u,v));
    assert.equal(land.forestAt(u,v),away.forestAt(u,v));
  }
});
test("a save can never select another home map",async()=>{
  const data=new Map();
  const disk={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const opts={season:"summer",turns:false,TEST:true};
  const store=campaignStore(disk);
  (await inactiveHome(store,null,opts)).C.keep();
  const save=JSON.parse(store.getItem(SAVE));
  assert.equal(save.campaign.home.geography,HEARTHVALE);
  save.campaign.home.geography="hearthvale-1";
  store.setItem(SAVE,JSON.stringify(save));
  const reload=campaignStore(disk);
  (await inactiveHome(reload,null,opts)).C.keep();
  assert.equal(JSON.parse(reload.getItem(SAVE)).campaign.home.geography,HEARTHVALE);
});
test("Westhaven has high ground on both sides of the southwest lookout, with an open centre",()=>{
  const height=(along,across)=>land.heightAt(2500+(across-along)*Math.SQRT1_2,2720+(across+along)*Math.SQRT1_2);
  assert.ok(height(75,-13)>3);
  assert.ok(height(60,10)>2);
  for(let s=10;s<120;s++)assert.ok(height(s,0)<WATER-1);
});
