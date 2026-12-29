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
   assert.equal(supplies.filter(([k])=>k==="p_flour").length,2);
   assert.equal(supplies.filter(([k])=>k==="bin_sack").length,1);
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
