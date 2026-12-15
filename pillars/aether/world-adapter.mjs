/* Aether / WorldSnapshotV1 input qualification.
   Read only; one existing deck cache, no provider request or persistence.
   Pass observation (not the wrapper) only to Carbon's shell controller.
   Locations, alert text, forecast arrays and arbitrary input fields never escape. */
export const CACHE_KEY="prom.deck.wx";
export const FRESH_MS=60*60*1000;
const codes=Object.freeze({0:"clear",1:"clear",2:"cloudy",3:"cloudy",45:"fog",48:"fog",51:"rain",53:"rain",55:"rain",56:"rain",57:"rain",61:"rain",63:"rain",65:"rain",66:"rain",67:"rain",71:"snow",73:"snow",75:"snow",77:"snow",80:"rain",81:"rain",82:"rain",85:"snow",86:"snow",95:"rain",96:"rain",99:"rain"});
const finite=(n,min,max)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const rounded=n=>Math.round(n*1000)/1000;
const qualifiedResults=new WeakSet();
function result(fields){const r=Object.freeze(fields);qualifiedResults.add(r);return r;}
const fallback=reason=>result({version:1,source:"fallback",confidence:"none",weather:"unknown",observedAtMs:null,freshnessMs:null,reason,observation:null});
export function providerObservationMs(local,offset){
 if(typeof local!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(local)||local.startsWith("0000")||!Number.isInteger(offset)||Math.abs(offset)>14*3600||offset%60!==0)return null;
 const canonical=local.length===16?local+":00":local;
 const nominal=Date.parse(canonical+"Z");
 if(!Number.isFinite(nominal)||new Date(nominal).toISOString().slice(0,19)!==canonical)return null;
 const result=nominal-offset*1000;
 return Number.isSafeInteger(result)&&result>=0?result:null;
}
export function qualifyWeather(cache,place,now=Date.now()){
 if(!finite(now,0,8.64e15))return fallback("clock-unavailable");
 if(!place||!finite(place.lat,-90,90)||!finite(place.lon,-180,180))return fallback("location-unavailable");
 if(!cache||typeof cache!=="object"||Array.isArray(cache))return fallback("cache-unavailable");
 // An explicitly forecast-labelled payload must never drive actual conditions.
 if(cache.isForecast===true||[cache.kind,cache.observationType].some(v=>typeof v==="string"&&v.trim().toLowerCase()==="forecast"))return fallback("forecast-rejected");
 if(cache.lat!==place.lat||cache.lon!==place.lon)return fallback("location-mismatch");
 const n=cache.now;
 if(!n||typeof n!=="object"||!Number.isInteger(n.code)||!Object.hasOwn(codes,n.code))return fallback("condition-unqualified");
 if(!finite(cache.at,0,now))return fallback("retrieval-time-unqualified");
 const observedAtMs=providerObservationMs(cache.sampleTime,cache.utcOffsetSeconds);
 // Legacy cache.at is retrieval time, NOT provider sample time. Do not relabel it.
 if(observedAtMs===null||observedAtMs>now||observedAtMs>cache.at)return fallback("sample-time-unqualified");
 const age=now-observedAtMs;
 const ttl=finite(cache.validForMs,1,FRESH_MS)?cache.validForMs:FRESH_MS;
 const stale=cache.stale===true||age>ttl||now-cache.at>ttl;
 const weather=codes[n.code];
 // Pass actual measured fields only when valid. Carbon owns aesthetic defaults.
 const observation={weather,observedAtMs,validForMs:ttl,stale};
 if(finite(n.cloud,0,100))observation.cloudCover=rounded(n.cloud/100);
 if(finite(n.wind,0,300))observation.windSpeedKph=rounded(clamp(n.wind*1.609344,0,160));
 // Cache rain is inches, snowfall/depth have distinct semantics. Do not
 // manufacture physical intensity or visibility from unknown values.
 Object.freeze(observation);
 return result({version:1,source:stale?"stale":"actual",confidence:stale?"limited":"provider-sample",weather,observedAtMs,freshnessMs:age,reason:stale?"observation-not-current":"provider-timestamp-qualified",observation});
}
export function readQualifiedWeather(storage,place,now=Date.now()){
 try{return qualifyWeather(JSON.parse(storage.getItem(CACHE_KEY)||"null"),place,now);}
 catch{return fallback("cache-unreadable");}
}
export function applyWeather(controller,qualified){
 if(!controller||typeof controller.setWeatherObservation!=="function")return {ok:false,reason:"director-unavailable"};
 // Never pass private cache or infer preferences; null produces Carbon fallback.
 try{return {ok:true,snapshot:controller.setWeatherObservation(qualifiedResults.has(qualified)?qualified.observation:null)};}
 catch{return {ok:false,reason:"director-rejected"};}
}
