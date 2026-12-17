import {WORLD_VARIANTS} from "../../kit/world-director.mjs";
import {getSceneProfile} from "../../city-atlas/atmosphere/catalog.mjs";
import {getSceneMask} from "../../city-atlas/atmosphere/pilot-masks.mjs";
import {createAmbienceEngine} from "../../city-atlas/atmosphere/ambience.mjs";

export const lightOf = search => {
  const choice=new URLSearchParams(search).get("light");
  return WORLD_VARIANTS.includes(choice)?choice:null;
};

// Per-document shell controls. No playback or audio download before a gesture.
export function bindPresentation(host,mayRead,fictional=false){
  const {world,audioFocus}=host.runtime;
  const zone=fictional?"UTC":Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  host.setPresentation({zone,intensity:.55,muted:true});
  const light=lightOf(location.search);
  if(light&&!fictional)host.preview(light);
  let current=null,sound=null,enabled=false;
  function mute(){
    if(!enabled)return;
    enabled=false;
    sound?.disable();
    host.setPresentation({muted:true});
  }
  const unsubscribe=world.subscribe(s=>{
    if(!enabled)return;
    if(s.muted||!mayRead()||document.hidden)mute();
    else sound.update(s,current?.audioProfile);
  });
  const timer=fictional?null:setInterval(()=>{if(!document.hidden&&mayRead())host.refresh()},60000);
  function project(view,profile=null,mask=null){
    const previous=current;
    current=view?.show&&mayRead()?(profile||getSceneProfile(view.id)):null;
    if(!current || current.privacy!=="decor-public" || document.hidden){mute();return;}
    if(enabled){
      if(previous!==current)sound.update(world.snapshot(),current.audioProfile);
      sound.setSpatialView(view.view,current.logicalSize,mask||getSceneMask(current));
    }
  }
  function toggleSound(){
    if(enabled){mute();return false;}
    if(!mayRead()||!current||current.privacy!=="decor-public"||document.hidden)return false;
    try{
      sound??=createAmbienceEngine({focus:audioFocus});
      if(!host.setPresentation({muted:false}))return false;
      const snap=world.snapshot();
      enabled=true;
      if(snap.muted||!sound.enableFromGesture(snap,current.audioProfile))mute();
    }catch{mute();}
    return enabled;
  }
  function choose(value){
    if(fictional||(value&&!WORLD_VARIANTS.includes(value)))return;
    host.preview(value||null);
    const url=new URL(location.href);
    if(value)url.searchParams.set("light",value);else url.searchParams.delete("light");
    history.replaceState(history.state,"",url);
  }
  function dispose(){clearInterval(timer);unsubscribe();mute();sound?.dispose();}
  return Object.freeze({toggleSound,choose,project,dispose,isAudible:()=>enabled,snapshot:world.snapshot});
}
