import test from "node:test";
import assert from "node:assert/strict";
import { Hearths } from "../../pillars/mythos/fort/js/winter.js";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { Trades } from "../../pillars/mythos/fort/js/trades.js";
import { Kit } from "../../pillars/mythos/fort/js/kit.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";

const recipes=[
  ["charcoal",{logs:20},{charcoal:12}],
  ["forge",{ore:20,coal:5},{iron:23}],
  ["forge",{ore:20,charcoal:5},{iron:20}],
  ["forge",{ore:20,logs:10},{iron:16}],
  ["forge",{ore:20,firewood:10},{iron:16}],
  ["smithy",{iron:12},{tools:3}],
];
function workshop(type,stock){
  const b={type,owner:"joseph",id:"iron-test",level:1,x:2500,y:2500,foot:footFor(type)}, list=[b];
  const w={plot:{x0:2125,y0:2125,center:[2500,2500]},town:()=>list,camp:[2480,2500],
    name:()=>"",get:()=>0,stack:()=>0,loft:()=>0,steps:()=>0,h:()=>2,top:()=>2,foot:()=>null,
    climb:()=>2,wet:()=>false,steep:()=>false,grade:()=>1};
  const R=new Realm(w,null,Date.now());
  new Haul(R);
  const T=new Trades(R);
  new Kit(R);
  Object.assign(R.res,{iron:0,tools:0,logs:0,ore:0,coal:0,charcoal:0,firewood:0});
  R.census();
  T.look=1000; // Keep porters from bringing any more while accounting for one job.
  const y=R.yards.get(b.id);
  if(stock.firewood) new Hearths(R);
  Object.assign(y.tray,stock);
  T.step(.5);
  assert.ok(y.run,"the workshop did not start");
  return {R,T,y,b,list};
}

for(const [type,stock,out] of recipes){
  const title=type+" using "+Object.keys(stock).join(" and ");
  test(title+" holds the same paid batch through pause and fire, then delivers once",()=>{
    const {R,T,y,b}=workshop(type,stock);
    const run=y.run, start=run.t;
    assert.deepEqual(run.need,stock);
    assert.deepEqual(run.out,out);
    for(const reason of ["pause","fire"]){
      if(reason==="pause")R.pauseProduction(b.id,true);
      else {R.fires={shut:id=>id===b.id};R.census();}
      T.step(120);
      assert.equal(R.yards.get(b.id),y);
      assert.equal(y.run,run);
      assert.equal(run.t,start);
      assert.deepEqual(y.goods,{});
      assert.deepEqual(T.owed(),stock);
      R.fires=null; R.pauseProduction(b.id,false);
    }
    T.step(120);
    assert.equal(y.run,null);
    T.step(1);
    assert.deepEqual(y.goods,out);
    assert.equal(T.made,1);
    assert.deepEqual(T.owed(),{});
  });
  test(title+" returns reserved inputs and loose stock once on removal",()=>{
    const {R,T,y,b,list}=workshop(type,stock);
    R.pauseProduction(b.id,true);
    y.tray.iron=3;
    y.goods.charcoal=2;
    list.pop();R.census();R.census();
    assert.ok(!R.yards.has(b.id));
    assert.deepEqual(T.owed(),{});
    for(const g of new Set([...Object.keys(stock),"iron","charcoal"]))
      assert.equal(R.res[g],(stock[g]||0)+(g==="iron"?3:g==="charcoal"?2:0));
  });
}

import { heatOf } from "../../pillars/mythos/fort/js/ironwork.js";
test("the lift, contact and rebound all come from one blow, even after a long pause",()=>{
  const {R,y,b}=workshop("smithy",{iron:12});
  const pose=q=>{y.run.t=y.run.T*(.13+.59*(4+q)/12);return heatOf(R,y)};
  assert.equal(pose(.57).lift,1);
  assert.equal(pose(.75).impact,-1);
  const strike=pose(.761);
  assert.ok(strike.lift<.001&&strike.impact>=0);
  R.pauseProduction(b.id,true);
  const held=heatOf(R,y);
  assert.equal(held.lift,strike.lift);
  assert.equal(held.impact,-1);
  assert.equal(held.stage,"Production paused");
  R.pauseProduction(b.id,false);
  assert.deepEqual(heatOf(R,y),strike);
  assert.ok(pose(.83).lift>.10);
});
test("clock sampling is bounded, repeatable and leaves reservations unchanged",()=>{
  for(const [type,stock] of recipes){
    const {R,y}=workshop(type,stock);
    for(let i=-2;i<105;i++){
      y.run.t=i/100*y.run.T;
      const before=JSON.stringify([y.run,y.goods,y.tray]);
      const p=heatOf(R,y);
      assert.ok(p.progress>=0&&p.progress<=1);
      assert.deepEqual(heatOf(R,y),p);
      if(type==="forge"){
        assert.equal(p.fuel,Object.keys(stock)[1]);
        assert.ok(p.pump>=.09&&p.pump<=.281);
        assert.equal(p.draw>0,p.progress>.78);
      }
      assert.equal(JSON.stringify([y.run,y.goods,y.tray]),before);
    }
  }
});

import { FURNACE_PARTS,drawBloomery } from "../../pillars/mythos/fort/js/bloomery.js";
import { FURNACE } from "../../pillars/mythos/fort/js/ironwork.js";
import { Mesh } from "../../pillars/mythos/fort/js/build.js";
import { RIGS } from "../../pillars/mythos/fort/js/wardrobe.js";
import { MODELS } from "../../pillars/mythos/fort/js/models.js";
import { localRig,timberOrigin } from "../../pillars/mythos/fort/js/milldrive.js";
import { watchLabel } from "../../pillars/mythos/fort/js/woodwatch.js";
test("forge stages use real steel yield, fuel and physical inventory",()=>{
  const {R,y,b}=workshop("forge",{ore:20,charcoal:5});
  y.run.t=12;
  const label=watchLabel(R,b);
  assert.match(label[0],/Working the bellows/);
  assert.match(label[1],/20 ore · 5 charcoal → 20 iron/);
  const emission=()=>{
    const parts=[],crew=[];
    drawBloomery((...args)=>parts.push(args),y,heatOf(R,y),(...args)=>crew.push(args),true);
    return {parts,crew};
  };
  const {parts,crew}=emission();
  assert.equal(crew.length,1);
  const lid=parts.find(([k])=>k==="millSpinLid");
  assert.equal(lid[4],crew[0][4]);
  assert.equal(lid[1],FURNACE.hinge);
  assert.equal(parts.filter(([k])=>k==="millSpinFold").length,4);
  assert.ok(!parts.some(([k])=>["ironBillet","fireCoal","redOre"].includes(k)));
  R.pauseProduction(b.id,true); R.trades.step(5);
  const frozen=emission().parts;
  assert.deepEqual(frozen.filter(([k])=>k.startsWith("millSpin")),parts.filter(([k])=>k.startsWith("millSpin")));
  assert.ok(!frozen.some(([k])=>k==="coalSpark"));
  assert.match(watchLabel(R,b)[0],/Production paused/);
  R.pauseProduction(b.id,false);R.trades.step(60);
  assert.ok(emission().parts.some(([k])=>k==="ironBillet"));
  assert.match(watchLabel(R,b)[1],/Pickup · 20 iron/);
});
test("forge meshes at every detail and grade have finite coordinates, registered in the worker kit",()=>{
  for(let d=0;d<3;d++){
    for(let l=1;l<=5;l++){
      const m=new Mesh(d);MODELS.big_forge(m,l);
      assert.ok(m.p.length && m.p.every(Number.isFinite));
    }
    for(const [name,build] of Object.entries(FURNACE_PARTS)){
      assert.equal(RIGS[name],build);
      const m=new Mesh(d);build(m);assert.ok(m.p.length&&m.p.every(Number.isFinite),name);
    }
  }
});
test("bellows pivot follows the true workshop floor through four quarter turns",()=>{
  for(let side=0;side<4;side++){
    const b={type:"forge",x:2,y:4,foot:footFor("forge",side)};
    const o=timberOrigin(b,{heightAt:()=>3});
    const out=[],rig=localRig({kit:k=>k,push:(...a)=>out.push(a)},o);
    rig("millSpinLid",FURNACE.hinge,FURNACE.base,FURNACE.z,.23);
    const [,A,B]=out[0];
    assert.deepEqual([A[1],A[3],B[2]],[3+FURNACE.base,side*Math.PI/2,.23]);
    assert.ok(Math.abs(Math.hypot(A[0]-3,A[2]-5)-Math.hypot(FURNACE.hinge,FURNACE.z))<1e-6);
  }
});

import { SMITH_PARTS,drawSmith } from "../../pillars/mythos/fort/js/blacksmith.js";
import { WORKS_IRON } from "../../pillars/mythos/fort/js/trades.js";
test("the five actual smithy products get distinct blanks and only a blade turns the hone",()=>{
  const {R,y}=workshop("smithy",{iron:12}), distinct=new Set();
  y.b.level=5;
  for(const [name,part] of Object.entries(SMITH_PARTS)){
    assert.equal(RIGS[name],part);
    const m=new Mesh(0);part(m);assert.ok(m.p.length&&m.p.every(Number.isFinite),name);
  }
  for(const [product,recipe] of Object.entries(WORKS_IRON)){
    const out=recipe.make();
    const frame=progress=>{
      y.run={need:recipe.need,out,t:progress*24,T:24};
      const parts=[],crew=[],steam=[];
      drawSmith((...a)=>parts.push(a),y,heatOf(R,y),(...a)=>crew.push(a),true,(...a)=>steam.push(a));
      for(const [, ...coords] of parts)assert.ok(coords.every(Number.isFinite));
      assert.equal(crew.length,1);
      return {parts,crew,steam};
    };
    const hit=frame(.13+.59*4.78/12);
    assert.ok(hit.parts.some(([k])=>k==="coalSpark"));
    assert.equal(hit.crew[0][3],33);
    assert.ok(hit.crew[0][4]<.04);
    const blank=hit.parts.find(([k])=>k.startsWith("hot"));
    distinct.add(blank[0]);
    assert.equal(blank[2],.189);
    const up=frame(.13+.59*4.57/12);
    assert.equal(up.crew[0][4],1);
    assert.ok(!up.parts.some(([k])=>k==="coalSpark"));
    const finish=frame(.86);
    assert.equal(finish.parts.find(([k])=>k==="millSpinHone")[4]!==0,product==="arms");
    const cool=frame(.995);
    assert.ok(cool.steam.length);
    assert.ok(cool.parts.some(([k])=>k===blank[0]+"Cold"));
  }
  assert.equal(distinct.size,5);
});
test("smithy and additions build all three detail levels including old grades",()=>{
  for(let d=0;d<3;d++)for(let l=1;l<=5;l++){
    const m=new Mesh(d);MODELS.big_smithy(m,l);
    assert.ok(m.p.length&&m.p.every(Number.isFinite));
  }
});

import { drawBurner,BURNER_PARTS } from "../../pillars/mythos/fort/js/burner.js";
test("kiln dampers, smoke, loading, raking and fuel stacks all follow the same order",()=>{
  const {R,y,b}=workshop("charcoal",{logs:20});
  for(const [key,part] of Object.entries(BURNER_PARTS))assert.equal(RIGS[key],part);
  const frame=progress=>{
    y.run.t=progress*y.run.T;
    const parts=[],smoke=[];
    drawBurner((...a)=>parts.push(a),y,heatOf(R,y),()=>true,true,(...a)=>smoke.push(a));
    for(const [name,...v] of parts){
      assert.ok(v.every(Number.isFinite));
      const m=new Mesh();RIGS[name](m);assert.ok(m.p.length&&m.p.every(Number.isFinite));
    }
    return {parts,smoke};
  };
  for(let l=1;l<=5;l++){
    y.b.level=l;
    for(let d=0;d<3;d++){
      const m=new Mesh(d);MODELS.big_charcoal(m,l);
      assert.ok(m.p.length&&m.p.every(Number.isFinite));
    }
    assert.ok(frame(.04).parts.some(([k])=>k==="splitLog"));
    const burning=frame(.4);
    assert.ok(burning.smoke.length);
    assert.ok(!burning.parts.some(([k])=>k==="splitLog"||k==="fireCoal"));
    R.pauseProduction(b.id,true);
    assert.ok(!frame(.4).smoke.length);
    assert.deepEqual(frame(.4).parts,burning.parts);
    R.pauseProduction(b.id,false);
    assert.ok(frame(.94).parts.some(([k])=>k==="millSpinCoalRake"));
    assert.equal(frame(.94).smoke.length,0);
  }
});

import { mineState,windingAt,pitMotion,headHeight,pulleyRadius } from "../../pillars/mythos/fort/js/winding.js";
import { mineGear } from "../../pillars/mythos/fort/js/minework.js";
import { PIT_PARTS } from "../../pillars/mythos/fort/js/delve.js";
test("mine wheels interpolate credited iron, survive a stop, and ignore unrelated receipts",()=>{
  const {R,y,b,list}=workshop("forge",{ore:20,coal:5});
  list.pop();
  const rock={...b,type:"mine",id:"shaft",foot:footFor("mine")};
  list.push(rock); R.census();
  const yard=R.yards.get(rock.id);
  assert.equal(mineState(R,rock).good,"iron");
  const start=R.t;
  R.gain(1/60);
  assert.ok(yard.goods.iron>0);
  assert.equal(yard.winding.g,"iron");
  assert.equal(windingAt(yard,start),0);
  R.t+=.43;
  const t=mineState(R,rock).turn;
  assert.ok(t>0);
  R.pauseProduction(rock.id,true);
  const stock={...yard.goods};
  R.t+=15;R.gain(1/60);R.census();
  assert.equal(mineState(R,rock).turn,t);
  assert.match(watchLabel(R,rock)[0],/paused/);
  assert.equal(yard,R.yards.get(rock.id));
  assert.deepEqual(yard.goods,stock);
  R.pauseProduction(rock.id,false);
  assert.ok(Math.abs(mineState(R,rock).turn-t)<1e-8);
  R.t+=2;R.gain(1/60);R.t+=1;
  assert.ok(mineState(R,rock).turn>t);
  // A stocked store can still take stone byproduct. That cannot raise the bucket.
  R.res.iron=R.cap.iron;
  const old=mineState(R,rock).turn;
  R.gain(1/60);R.t+=1;
  assert.equal(mineState(R,rock).turn,old);
  assert.match(watchLabel(R,rock)[0],/full/);
  // Change to ore when a smelter starts accepting it.
  list.push({...b,x:b.x+6}); R.census();
  R.gain(1/60);R.t+=1;
  assert.equal(mineState(R,rock).good,"ore");
  assert.equal(yard.winding.g,"ore");
  assert.ok(yard.goods.ore>0);
  const paid=mineState(R,rock).turn;
  R.asleep=true;R.gain(1);R.t+=3;R.asleep=false;
  assert.equal(mineState(R,rock).turn,paid);
  assert.notEqual(R.yards.get(b.id),y);
});
test("pit wheel travel, tip and return travel stay on the line and rails at all grades",()=>{
  for(const [key,part] of Object.entries(PIT_PARTS)){
    assert.equal(RIGS[key],part);
    const m=new Mesh(0);part(m);assert.ok(m.p.length&&m.p.every(Number.isFinite),key);
  }
  for(let l=1;l<=5;l++){
    for(let d=0;d<3;d++){
      const m=new Mesh(d);MODELS.big_mine(m,l);assert.ok(m.p.length&&m.p.every(Number.isFinite));
    }
    const o=timberOrigin({type:"mine",x:9,y:12,foot:footFor("mine",l%4)},{heightAt:()=>1});
    for(let i=0;i<101;i++){
      const p=pitMotion(l,i/100),parts=[];
      mineGear({kit:k=>k,push:(...a)=>parts.push(a)},o,l,p,true);
      assert.ok(p.height+.15<headHeight(l));
      assert.ok(Math.abs(p.wheel*pulleyRadius(l)-p.height+.046)<1e-7);
      assert.ok(p.cart>=.17&&p.cart<1.2);
      if(p.dump>0)assert.equal(p.cart,pitMotion(l,.62).cart);
      for(const [key,A,B] of parts)assert.ok(RIGS[key]&&A.every(Number.isFinite)&&B.every(Number.isFinite),key);
      assert.equal(parts.filter(([k])=>k==="millSpinCable").length,1);
      assert.equal(parts.filter(([k])=>k==="millSpinTruck").length,l>1?2:0);
    }
  }
});
