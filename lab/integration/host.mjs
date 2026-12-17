/* Shared integration host: one director, one audio-focus coordinator.
   No writes to personal records, no provider calls, presentation preferences are session-only. */
import {createTableProjection} from "../../kit/mythos-room.mjs";
import {createWorldDirector} from "../../kit/world-director.mjs";
import {createEnvironmentalInteractionEngine} from "../../city-atlas/atmosphere/interactions.mjs";
import {getSharedAudioFocus} from "../../kit/audio-focus.mjs";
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
export function createIntegrationHost({target,readWeather=null,solarBands=null,storyRoom=false,storage=null,doc=null,now=()=>Date.now(),reducedMotion=false,saveData=false,audioFocus,mayRead=()=>true}={}){
  if(!target)throw new TypeError("target required");
  if(target.PrometheusRuntime)throw new Error("A host runtime already exists");
  const canRead=()=>{try{return mayRead()===true;}catch{return false;}};
  const director=createWorldDirector({storage:null,now,solarBands,reducedMotion,saveData,locked:!canRead()});
  let disposed=false;
  const table=createTableProjection({
    permitted:()=>!disposed&&canRead(),
    project:ctx=>director.controller.setSceneContext(ctx)
  });
  const focus=audioFocus||getSharedAudioFocus();
  const syncMute=s=>focus.setMuted?.(s.muted!==false);
  const refresh=()=>{if(disposed)return null;const allowed=canRead();
    // Lock and silence synchronously, even if director notification is coalesced.
    if(!allowed){table.leave();syncMute(director.controller.setAccessibility({locked:true}));}
    const q=allowed?(readWeather?readWeather(now()):readQualifiedWeather(storage,readScopedPlace(storage),now())):readQualifiedWeather(null,null,now());
    applyWeather(director.controller,q);
    syncMute(director.controller.setAccessibility({locked:!allowed}));return q;};
  refresh();
  // Lab preferences are session-only, including environmental interactions.
  const interactions=createEnvironmentalInteractionEngine({world:director.reader,storage:null,now});
  // The director owns the effective mute decision.
  syncMute(director.reader.snapshot());
  const unsubscribe=director.reader.subscribe(syncMute);
  let host;
  try{host=installPrometheusRuntime({reader:director.reader,target,interactions,audioFocus:focus,scopeMythos:storyRoom?table.bind:null,onMythosScene:storyRoom?table.render:null});}
  catch(e){unsubscribe();interactions.dispose();director.dispose();throw e;}
  // Controller stays in the shell. Neither the public runtime nor room scripts
  // receive the preference writer or the original storage object.
  const setPresentation=patch=>{
    if(disposed||!canRead())return false;
    const {intensity, muted, zone, hemisphere}=patch;
    const result=director.controller.setPreferences(Object.fromEntries(Object.entries({intensity, muted, zone, hemisphere}).filter(([,v])=>v!==undefined)),director.controller.getPreferences().rev);
    syncMute(director.reader.snapshot());
    return result.ok;
  };
  const preview=variant=>disposed||!canRead()?null:director.controller.setPreview(variant?{variant}:null);
  const setAccessibility=patch=>{if(disposed)return null;const s=director.controller.setAccessibility({...patch,locked:!canRead()||patch?.locked===true});syncMute(s);return s;};
  // The illustrated table has a separate, fictional clock. Clear both fields on exit.
  const setSceneProfile=(profile,fiction=null)=>{
    if(disposed)return null;
    if(profile?.id==="interior:mythos"&&profile.fictional===true)return table.enter(profile,fiction);
    table.leave();
    const s=director.controller.setSceneContext({
      pillarId:profile?.id||null,profile:profile||null,
      fictionalInstantMs:null,fictionalWeather:null
    });
    syncMute(s);return s;
  };
  const setGovernorTier=tier=>{if(disposed)return null;return director.controller.setGovernorTier(tier);};
  const onStorage=e=>{if(e.key===null||e.key==="prom.deck.wx"||e.key==="prom.deck.profile"||e.key==="prometheus.lock.hash"||e.key==="prometheus.lock.open")refresh();};
  const onVisible=()=>{if(!doc?.hidden)refresh();};
  const onHide=e=>{if(!e.persisted)dispose();};
  const onShow=e=>{if(e.persisted)refresh();};
  const onLock=()=>refresh();
  target.addEventListener?.("pk:lock",onLock);target.addEventListener?.("storage",onStorage);target.addEventListener?.("pagehide",onHide);target.addEventListener?.("pageshow",onShow);
  doc?.addEventListener?.("visibilitychange",onVisible);
  function dispose(){if(disposed)return;disposed=true;table.leave();focus.setMuted?.(true);target.removeEventListener?.("pk:lock",onLock);target.removeEventListener?.("storage",onStorage);target.removeEventListener?.("pagehide",onHide);target.removeEventListener?.("pageshow",onShow);doc?.removeEventListener?.("visibilitychange",onVisible);unsubscribe();host.uninstall();interactions.dispose();director.dispose();}
  return Object.freeze({runtime:host.runtime,refresh,setAccessibility,setSceneProfile,setGovernorTier,setPresentation,preview,dispose});
}
