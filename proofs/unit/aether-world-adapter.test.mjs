import test from "node:test";
import assert from "node:assert/strict";
import {CACHE_KEY,FRESH_MS,providerObservationMs,qualifyWeather,readQualifiedWeather,applyWeather} from "../../pillars/aether/world-adapter.mjs";
const now=Date.parse("2026-12-14T20:00:00Z"),place={lat:12,lon:34,label:"SYNTHETIC PRIVATE LABEL"};
const make=(patch={})=>({at:now-60000,sampleTime:"2026-12-14T11:45",utcOffsetSeconds:-28800,lat:12,lon:34,now:{code:0,cloud:5,wind:10,temp:70},alerts:[{headline:"SYNTHETIC PRIVATE ALERT"}],hours:[{time:"fixture"}],tz:"SYNTHETIC PRIVATE ZONE",...patch});
test("02-AETHER-05: exact provider observation, no private fields and zero mutation",()=>{
 const raw=make(),before=JSON.stringify(raw),q=qualifyWeather(raw,place,now);
 assert.equal(q.source,"actual");assert.equal(q.weather,"clear");assert.equal(q.freshnessMs,900000);
 assert.equal(q.observation.observedAtMs,now-900000);assert.equal(q.observation.cloudCover,.05);assert.equal(q.observation.windSpeedKph,16.093);
 assert.deepEqual(Object.keys(q.observation).sort(),["cloudCover","observedAtMs","stale","validForMs","weather","windSpeedKph"].sort());
 assert.equal(JSON.stringify(q).includes("SYNTHETIC PRIVATE"),false);assert.equal(Object.isFrozen(q),true);assert.equal(Object.isFrozen(q.observation),true);assert.equal(JSON.stringify(raw),before);
});
test("Freshness is based on sample and retrieval, bounded by sixty minutes and explicit provider TTL",()=>{
 const old=make({sampleTime:"2026-12-14T10:59"});assert.equal(qualifyWeather(old,place,now).source,"stale");
 assert.equal(qualifyWeather(make({sampleTime:"2026-12-14T11:00"}),place,now).source,"actual");
 assert.equal(qualifyWeather(make({stale:true}),place,now).source,"stale");
 assert.equal(qualifyWeather(make({validForMs:5*60000}),place,now).source,"stale");
 assert.equal(qualifyWeather(make({validForMs:10*FRESH_MS,sampleTime:"2026-12-14T10:59"}),place,now).source,"stale");
});
test("Invalid, unknown and legacy data never blocks startup or claims live conditions",()=>{
 for(const cache of [null,[],make({sampleTime:null}),make({utcOffsetSeconds:null}),make({at:now+1}),make({sampleTime:"2026-12-14T12:15"}),make({now:{code:"0"}}),make({now:{code:100}}),make({lon:0})]){
  const q=qualifyWeather(cache,place,now);assert.equal(q.source,"fallback");assert.equal(q.observation,null);
 }
 assert.equal(qualifyWeather(make(),null,now).source,"fallback");
 assert.equal(readQualifiedWeather({getItem(){throw Error("blocked");}},place,now).source,"fallback");
 assert.equal(readQualifiedWeather({getItem:()=>"broken JSON"},place,now).source,"fallback");
});
test("Date conversion handles explicit offsets and day rollover; invalid calendar dates refused",()=>{
 assert.equal(providerObservationMs("2026-12-31T23:59",-28800),Date.parse("2027-01-01T07:59:00Z"));
 assert.equal(providerObservationMs("2027-01-01T00:01",-28800),Date.parse("2027-01-01T08:01:00Z"));
 assert.equal(providerObservationMs("2026-02-30T11:00",0),null);
 assert.equal(providerObservationMs("2026-12-14T11:00Z",0),null);
 assert.equal(providerObservationMs("2026-12-14T11:00",99999),null);
});
test("Director bridge passes only qualified objects, never private raw inputs; no provider or preference write",()=>{
 let reads=0,writes=0;const original=JSON.stringify(make());
 const storage={getItem:k=>{assert.equal(k,CACHE_KEY);reads++;return original;},setItem(){writes++;}};
 const q=readQualifiedWeather(storage,place,now),received=[];
 const controller={setWeatherObservation:o=>{received.push(o);return {version:1};}};
 assert.equal(applyWeather(controller,q).ok,true);assert.equal(received[0],q.observation);
 assert.equal(applyWeather(controller,{observation:make()}).ok,true);assert.equal(received[1],null);
 assert.equal(applyWeather(controller,qualifyWeather(null,place,now)).ok,true);assert.equal(received[2],null);
 assert.equal(applyWeather(null,q).reason,"director-unavailable");assert.equal(reads,1);assert.equal(writes,0);
 assert.equal(applyWeather({setWeatherObservation(){throw Error("failed");}},q).reason,"director-rejected");
});

test("Forecast-labelled payloads never masquerade as actual observations",()=>{
 for(const patch of [{isForecast:true},{kind:"forecast"},{observationType:" Forecast "},{kind:"FORECAST"}]){
  const q=qualifyWeather(make(patch),place,now);assert.equal(q.source,"fallback");assert.equal(q.reason,"forecast-rejected");assert.equal(q.observation,null);
 }
 assert.equal(qualifyWeather(make({isForecast:false}),place,now).source,"actual");
});
