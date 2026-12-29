import test from 'node:test';
import assert from 'node:assert/strict';
import {breadWork,stonePose,drawStones,foodLabel,foodOrigin,stoneFloor} from '../../pillars/mythos/fort/js/grist.js';
import {rig} from '../../pillars/mythos/fort/js/traffic.js';
import {RIGS} from '../../pillars/mythos/fort/js/wardrobe.js';
import {insideOf} from '../../pillars/mythos/fort/js/inside.js';
import {model} from '../../pillars/mythos/fort/js/draw.js';
import {Mesh} from '../../pillars/mythos/fort/js/build.js';
import {RECIPE} from '../../pillars/mythos/fort/js/trades.js';

function workplace(type,level=3){
 const b={type,id:"a",level,x:10,y:10,foot:[0,0,2,2,0]};
 const R={has:{bakery:1},stopped:{},trades:{pace:()=>1}};
 const y={b,run:{t:12,T:RECIPE[type].secs,need:{grain:20},out:{flour:20}},tray:{},goods:{}};
 R.yards=new Map([[b.id,y]]);
 return {R,y,b};
}
const collect=()=>{
 const log=[];
 return {kit:n=>n,push:(n,A,B)=>log.push([n,A,B]),log};
};
test('two geared spindles stay in mesh as the feed drains and the flour rises',()=>{
 let last=stonePose(0);
 for(let i=0;i<=400;i++){
   const q=stonePose(i/400);
   assert.ok(Math.abs(24*q.turn+12*q.spindle-Math.PI)<1e-10);
   assert.ok(Math.abs(q.shoe)<=.007 && q.meal<=1 && q.feed>=0);
   assert.ok(q.meal>=last.meal&&q.feed<=last.feed);
   last=q;
 }
 assert.equal(last.meal,1);assert.equal(last.feed,0);
});
test('both mills expose working stones only on their actual floor, rotated with the building',()=>{
 for(const type of ['windmill','watermill'])for(let level=1;level<=5;level++){
   const {R,b,y}=workplace(type,level);
   const I=insideOf('big_'+type+':'+level,type,model,1);
   assert.ok(I&&I.floors>stoneFloor(type));
   for(let f=0;f<I.floors;f++){
     const B=new Mesh(0);I.draw(B,f);
     for(let r=0;r<4;r++){
       const o={I,b,f,k:1,at:[4,.8,6,r*Math.PI/2]},t=collect();
       drawStones(R,o,t);
       if(f!==stoneFloor(type)){assert.equal(t.log.length,0);continue;}
       assert.equal(t.log.filter(([k])=>k==="gristRunner").length,1);
       assert.equal(t.log.filter(([k])=>k==="gristKernel").length,12);
       for(const [k,a,d] of t.log){
         assert.ok(RIGS[k]&&a.every(Number.isFinite)&&d.every(Number.isFinite),k);
         assert.ok(Math.hypot(a[0]-4,a[2]-6)<.65 && a[1]>.8);
       }
       const again=collect();drawStones(R,o,again);assert.deepEqual(t.log,again.log);
     }
   }
   assert.equal(y.run.t,12);
 }
 for(const k of Object.keys(RIGS).filter(k=>k.startsWith("grist"))){
   const m=rig(k);
   assert.ok(m.idx.length>0&&m.p.every(Number.isFinite),k);
 }
});
test('a stopped or empty mill cannot produce a flour stream or a second batch',()=>{
 const {R,y,b}=workplace("watermill");
 const I=insideOf("big_watermill:3","watermill",model,2),o={I,b,f:0,k:1,at:[0,0,0,0]};
 for(const k of ["paused","fire","empty","instant","noHands"]){
   R.stopped.a=k==="paused";R.fires={shut:()=>k==="fire"};R.instant=k==="instant";
   R.trades.pace=()=>k==="noHands"?0:1;
   if(k==="empty")y.run=null;
   const t=collect();drawStones(R,o,t);
   assert.ok(!breadWork(R,y).active);
   assert.ok(!t.log.some(([k])=>k==="gristKernel"||k==="gristDust"));
   assert.deepEqual(y.goods,{});
   assert.ok(foodLabel(R,y)[0]);
 }
});

import { baking, bakePose, onBoard, bakeryLeft, kitchenStock } from '../../pillars/mythos/fort/js/bakehouse.js';
import { CORE_K } from '../../pillars/mythos/fort/js/estate.js';
import { FLOOR } from '../../pillars/mythos/fort/js/homes.js';
import { PIECE } from '../../pillars/mythos/fort/js/goods.js';
function oven(level,grain=false){
 const {R,y,b}=workplace("bakery",level);
 delete b.foot;
 const supplies=[],crew=[],adult={w:b.id,age:28};
 const S={land:{plots:[{owner:"joseph"}],heightAt:()=>.2},cam:{z:200},poise:()=>({k:1.27,yaw:Math.PI/2}),
   laid:{heap:(id,s,fn)=>fn((...a)=>supplies.push(a))},project:()=>[100,100],w:390,h:844};
 R.people={age:p=>p.age};
 const c={S,realm:R,part:(id,match)=>[ {...adult,age:10},{w:"other",age:32},adult ].find(match)};
 const draw=(night=0)=>{const t=collect();crew.length=0;baking(c,t,y,night,(...a)=>crew.push(a),()=>true);return t.log};
 y.run={t:0,T:20,need:grain?{grain:10}:{flour:10},out:{food:grain?12:17}};
 return {R,y,b,S,c,draw,supplies,crew,adult};
}
test('the peel leaves dough in the oven, returns empty and brings the same rolls out',()=>{
 for(const l of [1,2,3,4,5])for(const grain of [true,false]){
   const {R,y,crew,adult,draw}=oven(l,grain);
   const count=y.run.out.food;
   let crust=0;
   for(let i=0;i<100;i++){
     y.run.t=i/5;
     const snap=JSON.stringify(y),q=bakePose(i/100,l),a=draw();
     assert.equal(breadWork(R,y).input,grain?"grain":"flour");
     assert.equal(a[0][0],"peelBoard");
     assert.equal(a.length,1+count);
     assert.equal(crew.length,1);assert.equal(crew[0].at(-1),adult);
     assert.equal(crew[0][5],37);
     assert.ok(Math.abs(crew[0][1]-a[0][1][0]-.168*1.27-.067)<1e-8);
     assert.ok(Math.abs(crew[0][3]+crew[0][6]-a[0][1][1]-.05*1.27)<1e-8);
     assert.ok(q.crust>=crust);crust=q.crust;
     if(i===50)assert.ok(q.z-q.rack>.2);
     if(i<32||i>=74)assert.equal(q.z,q.rack);
     const points=new Set();
     for(const [name,A,B] of a.slice(1)){
       assert.equal(name,'loaf'+q.crust);
       assert.ok(A.every(Number.isFinite)&&B.every(Number.isFinite));
       points.add(A[0]+'/'+A[2]);
     }
     assert.equal(points.size,count);
     assert.equal(JSON.stringify(y),snap);
   }
   assert.equal(crust,4);
   y.run=null;y.goods.food=count;
   assert.equal(draw().length,1);assert.equal(crew.length,0);
   assert.equal(bakeryLeft(y).food,0);
 }
});
test('the counter, pantry and overflow pile never repeat paid ingredients or collected bread',()=>{
 const {y,S,supplies}=oven(5);
 for(const food of [0,1,12,17,18,19,35,36,37,68,120.5]){
   y.goods={food,other:4};y.tray={flour:1+PIECE,grain:PIECE};
   const snap=JSON.stringify(y);
   supplies.length=0;
   assert.ok(kitchenStock(S,y));
   const buns=supplies.filter(([k])=>k==="loaf4"),left=bakeryLeft(y);
   assert.equal(buns.length,onBoard(food));
   assert.equal(buns.length+left.food,food);assert.equal(left.other,4);
   assert.deepEqual(supplies.filter(([k])=>k.startsWith("lot_flour_")).map(([k])=>k),["lot_flour_"+PIECE,"lot_flour_1"]);
   assert.equal(supplies.filter(([k])=>k==="lot_grain_"+PIECE).length,1);
   assert.equal(JSON.stringify(y),snap);
 }
 S.sites={hides:()=>true};supplies.length=0;
 assert.ok(!kitchenStock(S,y));assert.equal(supplies.length,0);
});
test('enlarged bakehouses use the raised, turned core and inactive shops have no substitute baker',()=>{
 const {R,y,b,S,c,crew,draw}=oven(3);
 b.foot=[1,1,3,2,3,"gdg/ggg"];
 assert.deepEqual(foodOrigin(b,S),{x:10.5,z:9.5,yaw:3*Math.PI/2,h:.2+FLOOR,k:CORE_K});
 y.run.t=14;
 assert.equal(draw().length,18);assert.equal(crew.length,1);
 for(const a of [()=>{R.stopped.a=true},()=>{R.stopped.a=false;R.trades.pace=()=>0},()=>{R.trades.pace=()=>1;c.part=()=>null}]){
   a();const rest=draw();
   assert.equal(crew.length,0);assert.equal(rest.length,18);
   assert.equal(rest[1][0],'loaf'+bakePose(.7,3).crust);assert.deepEqual(draw(),rest);
 }
 c.peek={on:{b}};assert.equal(draw().length,0);
 delete c.peek;R.works={a:{}};assert.equal(draw().length,0);
 for(const k of ["peelBoard","loaf0","loaf1","loaf2","loaf3","loaf4"]){
   const m=rig(k);assert.ok(m.idx.length>0&&m.p.every(Number.isFinite),k);
 }
});

import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Trades } from "../../pillars/mythos/fort/js/trades.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { foodStock } from "../../pillars/mythos/fort/js/grist.js";

function town(type,withMill=false){
  const block=(type,x)=>({type,x,y:2500,id:type,owner:"joseph",rotation:0,level:3,foot:footFor(type,0)||undefined});
  const b=block(type,2500), town=[b];
  if(type!=="bakery")town.push(block("bakery",2505));
  if(withMill)town.push(block("windmill",2495));
  const none=()=>0;
  const R=new Realm({town:()=>town,plot:{x0:2125,y0:2125,center:[2500,2500]},
    name:(x,y)=>town.find(b=>b.x===x&&b.y===y)?.type||0,
    get:()=>[],stack:()=>[],loft:none,steps:none,h:none,top:none,foot:none,climb:none,wet:none,steep:none},null);
  new Haul(R);
  const T=new Trades(R);
  R.peace=true;
  R.census();
  R.res.food=200;R.larder={wheat:200};R.res.flour=0;
  T.look=1000;
  return {R,T,b,town,site:R.yards.get(b.id)};
}

for(const [type,input,n,out,count] of [
  ["windmill","grain",20,"flour",20],["watermill","grain",20,"flour",20],
  ["bakery","flour",10,"food",17],["bakery","grain",10,"food",12],
  ["winery","grapes",14,"wine",9]
]){
  test(type+" keeps its paid "+input+" through pause and credits once",()=>{
    const {R,T,b,site}=town(type,input==="flour");
    site.tray[input]=n;
    T.step(.2);
    const paid=site.run, time=paid.t;
    assert.equal(paid.out[out],count);
    assert.equal(site.tray[input],0);
    const balance=input==="grain"?"food":input;
    const before=R.save().res[balance];
    R.pauseProduction(b.id,true);
    T.step(70);
    R.census();
    assert.ok(R.yards.get(b.id)===site,"lost paid "+input+" on pause");
    assert.equal(site.run,paid);assert.equal(paid.t,time);
    assert.equal(R.save().res[balance],before);
    R.pauseProduction(b.id,false);
    for(let j=0;j<500&&site.run;j++)T.step(.1);
    T.step(.2);
    assert.equal(site.run,null);
    assert.equal(site.goods[out],count);
  });
  test(type+" returns unprocessed "+input+" only once on removal",()=>{
    const {R,T,site,town:lots}=town(type,input==="flour");
    const key=input==="grain"?"food":input,before=R.res[key];
    site.tray[input]=n+3;T.step(.2);assert.ok(site.run);
    lots.shift();R.census();R.census();
    assert.equal(R.res[key],before+n+3);
    assert.equal(R.yards.has(type),false);
  });
}

test("orders, porter cargo, paid inputs and finished rolls have separate counts",()=>{
  const {R,y}=workplace("bakery");
  y.k=y.b.id;y.tray={grain:4,flour:3};y.goods={food:13};y.run={need:{flour:10}};
  R.trades.hands=["fetch","take","bring","tip","done"].map(st=>({y:y.k,g:"flour",st,n:5,want:20}));
  R.trades.hands.push({y:"other",st:"bring",g:"grain",n:10});
  const before=JSON.stringify(y);
  assert.deepEqual(foodStock(R,y),["13 rolls awaiting pickup","4 grain + 3 flour on hand · 10 flour in use · 10 flour inbound"]);
  assert.equal(JSON.stringify(y),before);
});

test("the mill landing never duplicates output or rounds up a part sack",()=>{
  for(const type of ["windmill","watermill"])for(const side of [0,1,2,3]){
    const {y,b}=workplace(type);
    b.foot[4]=side;
    const loaded=[];
    const S={land:{heightAt:()=>.1},cam:{z:100},project:()=>[65,90],w:390,h:844,
      laid:{heap:(key,sig,fill)=>fill((...a)=>loaded.push(a))}};
    for(const n of [0,1,9,10,19,20,269,279,360,405.5]){
      y.goods={flour:n};y.tray={grain:43};
      const original=JSON.stringify(y);
      loaded.length=0;assert.ok(kitchenStock(S,y));
      const sum=g=>loaded.filter(([k])=>k.startsWith("lot_"+g+"_"))
        .reduce((s,[k])=>s+Number(k.split("_").pop()),0);
      assert.equal(sum("grain"),43);
      assert.equal(sum("flour")+bakeryLeft(y).flour,n);
      assert.equal(loaded.length,new Set(loaded.map(a=>a.slice(1,4).join("/"))).size);
      for(const [k] of loaded)assert.ok(RIGS[k],k);
      assert.equal(JSON.stringify(y),original);
    }
  }
});

import { Peek } from "../../pillars/mythos/fort/js/peek.js";
test("Stones opens at the fitted mill even before the worker posts its first visible batch",()=>{
  for(const type of ["windmill","watermill"])for(const rotation of [0,1,2,3]){
    const b={id:type,type,level:5,x:15,y:23,rotation,foot:footFor(type,rotation)};
    const S={batches:new Map(),time:3,land:{heightAt:()=>.21}};
    const peek=new Peek(S,{}), o=foodOrigin(b,S);
    assert.ok(peek.open(b,stoneFloor(type)),type);
    assert.equal(peek.on.f,stoneFloor(type));
    assert.deepEqual(peek.on.at,[o.x,o.h,o.z,o.yaw]);
    assert.equal(peek.on.L[0][0],"big_"+type+"yard:5");
  }
});

for(const type of ["windmill","watermill","bakery"])test(type+" saves the varieties fetched, delivered and paid without converting grain to bread",()=>{
  const {R,T,site,b,town:lots}=town(type);
  const pantry={oats:19,rye:16,wheat:4,bread:161};
  R.larder={...pantry};
  const load={y:site.k,st:"take",g:"grain",n:0,want:30,t:0,px:site.x,py:site.y};
  T.hands=[load];
  function check(){
    const live=JSON.stringify(R.larder);
    const snapshot=R.save(42);
    assert.equal(snapshot.res.food,200);
    assert.equal(JSON.stringify(R.larder),live);
    assert.deepEqual(R.save(42).larder,snapshot.larder);
    const copy=town(type).R;
    copy.restore(JSON.parse(JSON.stringify(snapshot)));copy.pantry();
    assert.equal(copy.res.food,200);
    assert.deepEqual(copy.larder,pantry);
  }
  T.carry(load,.1);
  assert.equal(load.st,"bring");assert.equal(load.n,30);
  check();
  load.st="tip";load.t=0;T.step(.1);
  assert.equal(site.tray.grain,30);check();
  T.step(.2);assert.ok(site.run);
  R.pauseProduction(b.id,true);
  check();
  lots.shift();R.census();R.census();
  assert.equal(R.res.food,200);assert.deepEqual(R.larder,pantry);
});
