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
