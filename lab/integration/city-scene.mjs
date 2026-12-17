/* Carbon compositor on the real candidate camera, not a second viewer.
   Public decorative layers only. Mount one scene at a time; no private thresholds. */
import {getSceneProfile} from "../../city-atlas/atmosphere/catalog.mjs";
import {mountScene} from "../../city-atlas/atmosphere/compositor.mjs";
export function scenePolicy(id,allowed=true){
 const p=getSceneProfile(id);
 if(!allowed||!p||p.status==="planned"||p.privacy==="neutral-private-threshold")return {profile:p||null,mount:false};
 return {profile:p,mount:true};
}
// A foreground cinematic and the city compositor must never animate together.
export function presentationView(readView,doc){
 const view=readView();
 if(!view)return null;
 const covered=!!doc?.hidden||!!doc?.querySelector?.(".ptx-overlay,.ptx-veil,#first-fire[open]");
 return {...view,show:!!view.show&&!covered};
}
export function attachCityScene({host,root,readView,mayRead=()=>true,mount=mountScene}){
 let current=null,abort=null,field=null,activeMount=null,generation=0,dead=false,failedScene=null;
 const style=(n,s)=>Object.assign(n.style,s);
 const permitted=()=>{try{return mayRead()===true;}catch{return false;}};
 function clear(){
  generation++;abort?.abort();abort=null;try{activeMount?.dispose();}catch{}activeMount=null;
  field?.remove();field=null;current=null;
 }
 function project(){
  if(dead)return;
  if(!permitted()){if(current!==null||field){clear();host.setSceneProfile(null);}failedScene=null;root.dataset.sharedAtmosphere="locked";return;}
  let view;try{view=readView();}catch{view=null;}
  if(!view){if(current!==null||field){clear();host.setSceneProfile(null);}root.dataset.sharedAtmosphere="view-unavailable";return;}
  if(failedScene!==null&&failedScene!==view.id)failedScene=null;
  const {profile,mount:allowed}=scenePolicy(view.id);
  if(!allowed){
   if(current!==view.id||field){clear();current=view.id;host.setSceneProfile(profile);}
   root.dataset.sharedAtmosphere="neutral";return;
  }
  if(current!==null&&current!==view.id)clear();
  if(!view.show){
   if(field){field.style.visibility="hidden";activeMount?.pause();}
   root.dataset.sharedAtmosphere="paused";return;
  }
  if(failedScene===view.id){root.dataset.sharedAtmosphere="unavailable";return;}
  if(current===view.id&&field){field.style.visibility="visible";activeMount?.resume();activeMount?.project();root.dataset.sharedAtmosphere=activeMount?"active":"pending";return;}
  clear();current=view.id;host.setSceneProfile(profile);
  const g=generation,ctrl=abort=new AbortController(),d=root.ownerDocument;
  const n=field=d.createElement("div");n.dataset.sharedAtmosphere=profile.id;n.setAttribute("aria-hidden","true");
  style(n,{position:"absolute",inset:"0",overflow:"hidden",pointerEvents:"none"});
  const glass=d.createElement("div"),layer=d.createElement("canvas"),weather=d.createElement("canvas");
  for(const el of [glass,layer,weather])style(el,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none"});
  style(glass,{mixBlendMode:"multiply"});style(layer,{mixBlendMode:"screen"});style(weather,{mixBlendMode:"screen",height:"200%"});
  for(let i=0;i<2;i++){const shade=d.createElement("div");style(shade,{position:"absolute",inset:"0"});glass.append(shade);}
  n.append(glass,layer,weather);root.insertBefore(n,root.querySelector("#glass")||root.querySelector("#pins")||null);
  host.runtime.interactions.engine.activateScene(profile);root.dataset.sharedAtmosphere="pending";
  Promise.resolve().then(()=>{if(ctrl.signal.aborted||!permitted())return null;return mount(n,{profile,world:host.runtime.world,signal:ctrl.signal,interactions:host.runtime.interactions.engine,assets:{glass,layer,weather,readView:()=>{if(!permitted())return null;try{const v=readView();return v?.id===profile.id&&v.show?v:null;}catch{return null;}},onGovernorTier:t=>{if(!dead&&g===generation&&permitted())host.setGovernorTier(t);}}});}).then(result=>{
   if(!result){if(!dead&&g===generation){clear();host.setSceneProfile(null);if(!permitted()){root.dataset.sharedAtmosphere="locked";}else{failedScene=view.id;root.dataset.sharedAtmosphere="unavailable";}}return;}
   if(dead||g!==generation){result.dispose();return;}
   activeMount=result;project();
  }).catch(()=>{if(g===generation){clear();failedScene=view.id;root.dataset.sharedAtmosphere="unavailable";}});
 }
 const observer=typeof MutationObserver==="function"?new MutationObserver(project):null;
 observer?.observe(root,{attributes:true,attributeFilter:["class"]});
 function dispose(){if(dead)return;dead=true;observer?.disconnect();clear();root.dataset.sharedAtmosphere="disposed";}
 return Object.freeze({project,dispose});
}
