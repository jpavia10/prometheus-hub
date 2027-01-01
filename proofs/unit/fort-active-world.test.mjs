import test from "node:test";
import assert from "node:assert/strict";
import { campaignStore, campaignKey } from "../../pillars/mythos/fort/js/campaign-store.js";
import { inactiveHome } from "../../pillars/mythos/fort/js/inactive-home.js";
import { territory } from "../../pillars/mythos/fort/js/kingdom-territory.js";
import { KEY,encode } from "../../pillars/mythos/fort/js/store.js";
import { SAVE } from "../../pillars/mythos/fort/js/realm.js";
import { tilesOf, TYPES } from "../../pillars/mythos/fort/js/pieces.js";

const load=disk=>inactiveHome(campaignStore(disk),null,{season:"summer",TEST:true,turns:false});
function town(){
  const m=new Map(),disk={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
  const up=new Map();
  for(const [type,x,y] of [["house",2490,2501],["gate",2497,2490],["warehouse",2505,2504],["house",2508,2498]]){
    const id="b-jos-test-"+up.size;
    up.set(id,{type,x,y,id,owner:"joseph",level:1,rotation:0});
  }
  campaignStore(disk).setItem(KEY,encode({up,seq:4,rev:1,dev:"test",del:[]}));
  return disk;
}
test("all four foreign settlements use one land each and have no overlapping lots",async()=>{
  const {campaign}=await load(town());
  for(const [id,r] of campaign.foreign){
    const W=territory(r),seen=new Map();
    assert.equal(W.land.plots.length,1);
    assert.deepEqual(Object.keys(W.towns),[id]);
    assert.equal(W.towns[id],r.c.settlement.buildings);
    for(const b of W.towns[id]){
      assert.ok(Object.hasOwn(TYPES,b.type),b.type);
      for(const [x,y] of tilesOf(b)){
        const key=x+","+y;
        assert.ok(!seen.has(key),id+" "+key+" "+seen.get(key)+" and "+b.type);
        seen.set(key,b.type);
      }
    }
  }
});
test("malformed files, missing household members and future saves fail without writes",async()=>{
  const disk=town(), run=await load(disk);run.C.keep();
  const key=campaignKey(false,"home"),original=disk.getItem(key);
  for(const bad of ["{bad",JSON.stringify({version:99}),original.replace('"members":[','"members":["missing",')]){
    disk.setItem(key,bad);
    assert.throws(()=>campaignStore(disk));
    assert.equal(disk.getItem(key),bad);
  }
  disk.setItem(key,original);
  assert.equal(JSON.parse(campaignStore(disk).getItem(SAVE)).campaign.active,"joseph");
});
