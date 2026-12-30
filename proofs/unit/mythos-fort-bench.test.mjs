import test from "node:test";
import assert from "node:assert/strict";
import {stroke,workBench} from "../../pillars/mythos/fort/js/bench.js";
import {RIGS} from "../../pillars/mythos/fort/js/wardrobe.js";
import {Mesh} from "../../pillars/mythos/fort/js/build.js";
test("crosscut descends through bark and lifts clear for the next length",()=>{
 let last=0;
 for(let i=0;i<800;i++){
   const s=stroke(i/114);assert.ok(s.depth>=last-1e-6);last=s.depth;
   assert.ok(Math.abs(s.slide)<=.034);
 }
 assert.ok(last>.10);
 assert.equal(stroke(8.4/1.14).cutting,false);
 assert.ok(stroke(9/1.14).depth<.0001);
});
test("two opposing workers draw the same blade along the rotated bench",()=>{
 const calls=[],gear=[],T={kit:k=>k,push:(...p)=>gear.push(p)};
 workBench(T,(...p)=>calls.push(p),7,0,5,Math.PI/2,.12,0,[1,2]);
 assert.equal(calls.length,2);assert.equal(calls[0][5],27);
 assert.ok(Math.abs(calls[0][4]-calls[1][4])===Math.PI);
 assert.equal(gear[0][0],"crossSaw");assert.equal(gear[0][1][2],5);
 assert.ok(calls[0][1]<gear[0][1][0]&&calls[1][1]>gear[0][1][0]);
 for(const name of ["crossSaw","sawChip","pitsaw"])for(const l of [0,1,2])RIGS[name](new Mesh(l));
});
