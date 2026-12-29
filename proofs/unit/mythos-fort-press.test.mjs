import test from "node:test";
import assert from "node:assert/strict";
import { pressPose,pressWork,pressLabel,pressing,pressStock,pressLeft,pressCamera,PRESS_PARTS }
  from "../../pillars/mythos/fort/js/presshouse.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { rig } from "../../pillars/mythos/fort/js/traffic.js";
import { RIGS } from "../../pillars/mythos/fort/js/wardrobe.js";
import { coreKey } from "../../pillars/mythos/fort/js/estate.js";
import { timberOrigin } from "../../pillars/mythos/fort/js/milldrive.js";

function yard(level=3,rotation=0){
  const b={id:"press",x:12,y:26,type:"winery",level,rotation,foot:footFor("winery",rotation)};
  const y={k:b.id,b,run:{need:{grapes:14},out:{wine:9},t:20,T:34},tray:{},goods:{}};
  const staff=[{w:b.id,age:10},{w:"barn",age:33},{w:b.id,age:39,s:true}];
  const R={stopped:{},trades:{pace:()=>1,hands:[]},people:{age:m=>m.age}};
  const stock=[],S={land:{heightAt:()=>.22},cam:{z:230},project:()=>[120,240],w:390,h:844,
    laid:{heap:(key,stamp,fn)=>fn((...v)=>stock.push(v))}};
  function render(night=0){
    const parts=[],people=[],free=staff.slice();
    const T={kit:n=>n,push:(...p)=>parts.push(p)};
    const c={S,realm:R,part:(id,match)=>{const i=free.findIndex(match);return i<0?null:free.splice(i,1)[0]}};
    pressing(c,T,y,night,(...m)=>people.push(m),()=>true);
    return {parts,people};
  }
  return {R,b,y,S,render,staff,stock};
}

test("the pressing strokes follow the screw pitch, drain once and return home",()=>{
  let a=pressPose(0),flow=false;
  for(let i=1;i<=1000;i++){
    const q=pressPose(i/1000);
    assert.ok(Math.abs(.402-q.platen-q.turn*.046/(2*Math.PI))<1e-8);
    assert.ok(Math.abs(q.vat+q.basket-1)<1e-8);
    assert.ok(q.vat<=a.vat&&q.platen>=.217&&q.platen<=.402);
    if(i<790)assert.ok(q.fill>=a.fill);
    if(q.flow){assert.ok(q.fill>0&&q.platen<.34);flow=true}
    if(i>800)assert.ok(!q.flow);
    a=q;
  }
  assert.ok(flow);assert.equal(a.fill,0);assert.equal(a.turn,0);
});

test("each facing, level and camera binds real workers and a single screw to the press",()=>{
  assert.equal(coreKey("winery",true),"big_wineryyard");
  for(const k of Object.keys(PRESS_PARTS)){
    assert.ok(RIGS[k],k);
    const m=rig(k);assert.ok(m.idx.length&&m.p.every(Number.isFinite),k);
  }
  for(let l=1;l<=5;l++)for(let r=0;r<4;r++){
    const {y,b,S,render,staff}=yard(l,r);
    const o=timberOrigin(b,S.land), prior=structuredClone(y);
    const {parts,people}=render();
    assert.equal(people.length,1);
    assert.equal(people[0].at(-1),staff[2]);
    assert.deepEqual(render(),{parts,people});
    assert.equal(parts.filter(([k])=>k==="pressScrew").length,1);
    assert.equal(parts.filter(([k])=>k==="pressFlow").length,1);
    for(const [name,at,pose] of parts){
      assert.ok(at.every(Number.isFinite)&&pose.every(Number.isFinite),name);
      assert.ok(Math.hypot(at[0]-o.x,at[2]-o.z)<1.2);
    }
    for(let i=0;i<3;i++)assert.ok(Object.values(pressCamera(i,r)).every(Number.isFinite));
    assert.deepEqual(y,prior);assert.equal(render(1).people.length,0);
    y.run.t=1;
    const t=render();assert.ok(t.parts.some(([n])=>n==="pressFruit"));
    assert.ok(!t.parts.some(([n])=>n==="pressSkins"||n==="pressFlow"));
  }
});

test("idle, shut, instant and paused press houses have no stream or invented crew",()=>{
  for(const wait of ["pause","fire","instant","idle","unstaffed"]){
    const {R,y,b,render}=yard();
    R.stopped.press=wait==="pause";
    R.fires={shut:()=>wait==="fire"};R.instant=wait==="instant";
    if(wait==="idle")y.run=null;
    if(wait==="unstaffed")R.trades.pace=()=>0;
    assert.ok(!pressWork(R,y).active);
    const {people,parts}=render();
    assert.deepEqual(people,[]);
    assert.ok(!parts.some(([k])=>k==="pressFlow"||k==="pressDrop"));
    if(!y.run)assert.deepEqual(parts.map(([k])=>k),["pressScrew","pressPlate"]);
    R.works={[b.id]:{k:"move"}};assert.deepEqual(render().parts,[]);
  }
});

test("only delivered grapes and credited wine go on the stones, with partial lots and surplus accounted for",()=>{
  const {R,S,y,stock}=yard();
  const hand=(st,n,k=y.k)=>({y:k,g:"grapes",st,n});
  R.trades.hands=[hand("fetch",40),hand("take",40),hand("bring",4),hand("tip",2),hand("bring",18,"other")];
  assert.equal(pressLabel(R,y,true)[1],"0 grapes on hand · 14 in use · 6 inbound");
  assert.ok(pressStock(S,y));assert.deepEqual(stock,[]);
  y.tray.grapes=17;y.goods={wine:19};
  assert.equal(pressLabel(R,y,true)[0],"19 wine awaiting pickup");
  const before=structuredClone(y);
  pressStock(S,y);
  assert.equal(stock.filter(([k])=>k==="pressBasket").length,2);
  for(const k of ["pressBunch","pressCask"]){
    const sizes=stock.filter(([n])=>n===k).map(q=>q.at(-1));
    assert.equal(sizes.length,2);assert.ok(sizes[0]>sizes[1]&&sizes[1]>0);
  }
  assert.deepEqual(pressLeft(y),{wine:0});assert.deepEqual(y,before);
  y.goods={wine:247.5,food:8};assert.deepEqual(pressLeft(y),{wine:7.5,food:8});
  S.sites={hides:()=>true};assert.equal(pressStock(S,y),false);
});
