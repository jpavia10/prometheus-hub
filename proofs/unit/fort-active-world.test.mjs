import test from "node:test";
import assert from "node:assert/strict";
import { campaignStore, campaignKey } from "../../pillars/mythos/fort/js/campaign-store.js";
import { inactiveHome } from "../../pillars/mythos/fort/js/inactive-home.js";
import { column } from "../../pillars/mythos/fort/js/campaign-border.js";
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
test("a working town continues without WebGL through warning, road approach, combat and reload",async()=>{
  const disk=town(),a=await load(disk),R=a.C.R;
  assert.equal(a.C.S,undefined);assert.equal(R.w.town().length,4);assert.ok(a.campaign.founded);
  R.t=2000;R.raid={at:2070,n:0}; /* past the fort220 first-raid floor: this town is established */
  R.say("fire",{b:R.w.town()[0]});R.say("forced",{x:2497,y:2490});
  assert.deepEqual(a.campaign.state.blueprints.map(b=>b.block.type),["house","gate"]);
  a.advance(12);const j=a.campaign.state.approach;
  assert.ok(j);assert.ok(j.army.length>=2);assert.equal(j.army[0].role,"scout");assert.ok(column(j,j.at)[1]<0);
  assert.equal(a.campaign.alert,"Raiders are approaching home");
  a.C.keep();assert.equal(a.C.bad,false);
  const b=await load(disk);assert.equal(b.C.R.raid.at,2070);assert.deepEqual(b.campaign.state.approach,j);
  b.advance(60);const r=b.C.R;
  assert.ok(r.siege);assert.equal(r.siege.n,j.army.length);
  const attackers=r.men.filter(m=>m.raid);
  assert.deepEqual(attackers.map(m=>m.marchId),j.army.map(m=>m.id));
  attackers[0].hp-=3;const before=attackers.map(m=>[m.id,m.hp]);r.forced[100]=144;
  b.C.keep();assert.equal(b.C.bad,false);
  const c=await load(disk);assert.equal(c.C.R.siege.n,r.siege.n);
  assert.equal(c.C.R.forced[100],144);assert.deepEqual(c.C.R.men.filter(m=>m.raid).map(m=>[m.id,m.hp]),before);
  assert.equal(c.campaign.start("rivergate",{}),false);c.advance(5);
});
test("time away retains the offline grace period without rerolling the warband",async()=>{
  const disk=town(),a=await load(disk);
  a.C.R.raid={at:70,n:1};a.advance(12);a.C.keep();
  const s=campaignStore(disk),snapshot=JSON.parse(s.getItem(SAVE));
  snapshot.at-=180000;s.setItem(SAVE,JSON.stringify(snapshot));
  const b=await load(disk);
  assert.ok(b.C.R.raid.at-b.C.R.t>=239);
  assert.deepEqual(b.campaign.state.approach.army,a.campaign.state.approach.army);
  assert.equal(b.campaign.state.approach.due,b.C.R.raid.at);
});
