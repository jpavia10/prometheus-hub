import test from "node:test";
import assert from "node:assert/strict";
import {boundedResource} from "../../deck/core/boot-resources.js";
function clock(){
 let fn,clears=0,aborts=0;
 const signal={aborted:false};
 return {options:{timeoutMs:6000,schedule:f=>{fn=f;return 1;},cancel:()=>clears++,makeController:()=>({signal,abort(){signal.aborted=true;aborts++;}})},fire:()=>fn(),get clears(){return clears},get aborts(){return aborts},signal};
}
test("successful and rejected optional resources settle and clear deadlines",async()=>{
 for(const [run,want] of [[()=>Promise.resolve(7),7],[()=>Promise.reject(Error("network")),null],[()=>{throw Error("sync")},null]]){
  const c=clock();assert.equal(await boundedResource(run,null,c.options),want);assert.equal(c.clears,1);assert.equal(c.aborts,0);
 }
});
test("timeout covers response body and late resolution cannot change returned value",async()=>{
 const c=clock();let finish,observed;
 const p=boundedResource(signal=>{observed=signal;return new Promise(r=>finish=r)},null,c.options);
 await Promise.resolve();c.fire();assert.equal(await p,null);assert.equal(observed.aborted,true);assert.equal(c.aborts,1);
 finish(8);await Promise.resolve();assert.equal(await p,null);assert.equal(c.clears,1);
});
test("one hanging resource does not erase successful siblings",async()=>{
 const a=clock(),b=clock();
 const p=Promise.all([boundedResource(()=>["known"],[],a.options),boundedResource(()=>new Promise(()=>{}),[],b.options)]);
 await Promise.resolve();b.fire();assert.deepEqual(await p,[["known"],[]]);
});
