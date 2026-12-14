/* Execute against the exact independently reviewed Carbon source in CI.
   No global runtime fork, no owner cache, no network requests. */
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {readQualifiedWeather,applyWeather} from "../../pillars/aether/world-adapter.mjs";
if(!process.argv[2])throw Error("Supply pinned Carbon director module path");
const {createWorldDirector}=await import(pathToFileURL(process.argv[2]).href);
const now=Date.parse("2026-12-14T20:00:00Z");
const fixture={at:now-60000,sampleTime:"2026-12-14T11:45",utcOffsetSeconds:-28800,lat:12,lon:34,now:{code:0,cloud:5,wind:10},alerts:[{headline:"SYNTHETIC PRIVATE TEXT"}]};
const before=JSON.stringify(fixture);let writes=0;
const storage={getItem:()=>before,setItem(){writes++;}};
const q=readQualifiedWeather(storage,{lat:12,lon:34},now);
const d=createWorldDirector({storage:null,now:()=>now,initialZone:"UTC",reducedMotion:true});
try{
 assert.equal(applyWeather(d.controller,q).ok,true);
 const actual=d.reader.snapshot();
 assert.equal(actual.source,"actual");assert.equal(actual.weather,"clear");
 assert.equal(JSON.stringify(actual).includes("SYNTHETIC PRIVATE"),false);
 d.controller.setPreview({variant:"snow"});
 const artistic=d.reader.snapshot();
 assert.equal(artistic.source,"artistic");assert.equal(artistic.variant,"snow");
 assert.equal(storage.getItem(),before);assert.equal(writes,0);
 d.controller.clearPreview();
 assert.equal(d.reader.snapshot().source,"actual");assert.equal(d.reader.snapshot().weather,"clear");
 assert.equal(applyWeather(d.controller,readQualifiedWeather({getItem:()=>"invalid"},null,now)).ok,true);
 assert.equal(d.reader.snapshot().source,"fallback");
 console.log("PASS 02-AETHER-05: actual clear, artistic snow, unchanged source bytes, invalid fallback against pinned Carbon");
}finally{d.dispose();}
