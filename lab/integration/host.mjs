/* Isolated integration host: one director, one audio-focus coordinator.
   No writes to personal records, no provider calls, no production entrypoint edits. */
import {createWorldDirector} from "../../kit/world-director.mjs";
import {installPrometheusRuntime} from "../../kit/prometheus-runtime.mjs";
import {readQualifiedWeather,applyWeather} from "../../pillars/aether/world-adapter.mjs";
export function readScopedPlace(storage){
  try {
    const p=JSON.parse(storage.getItem("prom.deck.profile")||"null")?.data?.place;
    if(!p||p.lat==null||p.lon==null||p.lat===""||p.lon==="")return null;
    const lat=Number(p.lat),lon=Number(p.lon);
    return Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lon)&&Math.abs(lon)<=180?{lat,lon}:null;
  } catch {return null;}
}
export function createIntegrationHost({target,storage=null,doc=null,now=()=>Date.now(),reducedMotion=false,saveData=false,audioFocus}={}){
  if(!target)throw new TypeError("target required");
  if(target.PrometheusRuntime)throw new Error("A host runtime already exists");
  const director=createWorldDirector({storage:null,now,reducedMotion,saveData});
  let disposed=false;
  const refresh=()=>{if(disposed)return null;const q=readQualifiedWeather(storage,readScopedPlace(storage),now());applyWeather(director.controller,q);return q;};
  refresh();
  const host=installPrometheusRuntime({reader:director.reader,target,...(audioFocus?{audioFocus}:{})});
  const onStorage=e=>{if(e.key===null||e.key==="prom.deck.wx"||e.key==="prom.deck.profile")refresh();};
  const onVisible=()=>{if(!doc?.hidden)refresh();};
  const onHide=e=>{if(!e.persisted)dispose();};
  const onShow=e=>{if(e.persisted)refresh();};
  target.addEventListener?.("storage",onStorage);target.addEventListener?.("pagehide",onHide);target.addEventListener?.("pageshow",onShow);
  doc?.addEventListener?.("visibilitychange",onVisible);
  function dispose(){if(disposed)return;disposed=true;target.removeEventListener?.("storage",onStorage);target.removeEventListener?.("pagehide",onHide);target.removeEventListener?.("pageshow",onShow);doc?.removeEventListener?.("visibilitychange",onVisible);host.uninstall();director.dispose();}
  return Object.freeze({runtime:host.runtime,refresh,dispose});
}
