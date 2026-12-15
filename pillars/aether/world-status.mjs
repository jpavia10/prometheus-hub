/* Read-only Aether qualification status. No second provider, no world controller. */
import {readQualifiedWeather} from "./world-adapter.mjs";
const box=document.getElementById("ae-world-status"),condition=document.getElementById("ae-world-condition"),detail=document.getElementById("ae-world-detail");
const reasons={"forecast-rejected":"Forecast-labelled input is not an actual observation","clock-unavailable":"Local clock unavailable","location-unavailable":"No device weather location configured","cache-unavailable":"No saved Hub weather reading","location-mismatch":"Saved reading is for a different configured location","condition-unqualified":"Weather condition is missing or unsupported","retrieval-time-unqualified":"Retrieval timestamp is unqualified","sample-time-unqualified":"Provider observation timestamp is missing or inconsistent","cache-unreadable":"Weather cache could not be read","observation-not-current":"Observation is stale or explicitly marked stale","provider-timestamp-qualified":"Provider sample time qualified"};
function refresh(){
 let place=null;try{place=globalThis.PK?.devicePlace?.()||null;}catch{}
 let q;try{q=readQualifiedWeather(localStorage,place);}catch{q={source:"fallback",confidence:"none",weather:"unknown",reason:"cache-unreadable",observedAtMs:null,freshnessMs:null};}
 box.dataset.source=q.source;
 condition.textContent=q.source==="actual"?"Qualified cached "+q.weather:q.source==="stale"?"Stale "+q.weather:"Neutral fallback";
 detail.textContent=(reasons[q.reason]||"Observation unavailable")+(q.observedAtMs!==null?" · observed "+new Date(q.observedAtMs).toISOString()+" · age "+Math.floor(q.freshnessMs/60000)+" min":"")+" · confidence: "+q.confidence+". Presentation input only, not a safety determination.";
}
document.getElementById("ae-world-refresh").addEventListener("click",refresh);
window.addEventListener("storage",e=>{if(e.key==="prom.deck.wx"||e.key==="prom.deck.profile"||e.key===null)refresh();});
let timer=null;
function pause(){if(timer!==null){clearInterval(timer);timer=null;}}
function resume(){pause();if(document.hidden)return;refresh();timer=setInterval(refresh,60000);}
window.addEventListener("pageshow",resume);
window.addEventListener("pagehide",pause);
document.addEventListener("visibilitychange",()=>document.hidden?pause():resume());
resume();
