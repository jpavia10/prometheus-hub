import {openArtwork} from "../../city-atlas/interiors/media.mjs";
import {createWorldDirector,WORLD_VARIANTS} from "../../kit/world-director.mjs";
import {mountScene} from "../../city-atlas/atmosphere/compositor.mjs";
import {getSceneProfile} from "../../city-atlas/atmosphere/catalog.mjs";
import {roomFor,describeRoom} from "../../city-atlas/interiors/registry.mjs";

const $=id=>document.getElementById(id);
async function readPlates(){
  const embedded=JSON.parse($("payload").textContent);
  $("payload").remove();
  if(embedded)return embedded;
  const atlas=await (await fetch("../../city-atlas/atlas.json")).json();
  return atlas.districts.flatMap(d=>d.pillars.filter(roomFor).map(id=>({
    id,district:d.name,name:atlas.pillars[id].name,
    exterior:"../../"+atlas.pillars[id].exterior.image
  })));
}

function exhibit(entries){
  const scene=$("scene"),paint=$("paint"),choice=$("choice"),art=$("art"),lighting=$("lighting");
  let picture,descriptor;
  let pos=0,zoom=1,dx=0,dy=0,drag,px,py,serial=0,active,stop,fit=false,comparing=false,paused=false;
  let variant="dusk",groupName="",group;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  for(const row of entries){
    if(groupName!==row.district){
      group=document.createElement("optgroup");groupName=group.label=row.district;choice.append(group);
    }
    group.append(new Option(row.name,row.id));
  }
  // Only a presentation snapshot exists here. No Aether, clock sync, saves or app data.
  const director=createWorldDirector({storage:null,reducedMotion:reduce.matches,saveData:!!navigator.connection?.saveData});
  const controller=director.controller;
  controller.setPreferences({muted:true,intensity:.55,zone:"UTC"},controller.getPreferences().rev);
  function layout(){
    const w=scene.clientWidth,h=scene.clientHeight;
    const s=comparing||fit?Math.min(w/1774,h/887):Math.max(w/1774,h/887)*zoom;
    const clamp=(d,a)=>Math.min(Math.max(-a,d),a);
    px=clamp(dx,Math.max(0,(s*1774-w)/2));py=clamp(dy,Math.max(0,(s*887-h)/2));
    paint.style.transform="translate("+(w/2-887*s+px)+"px,"+(h/2-443.5*s+py)+"px) scale("+s+")";
    $("fit").textContent=fit?"Fill":"Fit";
    $("fit").disabled=$("minus").disabled=$("plus").disabled=comparing;
  }
  function split(){
    const n=$("split").value;
    $("clip").style.clipPath="inset(0 "+(100-n)+"% 0 0)";
    $("divide").style.left=n+"%";
  }
  function pair(next){
    comparing=next;
    $("pair").setAttribute("aria-pressed",String(next));
    for(const id of ["divide","clip","bar"])$(id).hidden=!next;
    if(next){
      $("outside").src=entries[pos].exterior;
      $("outside").alt=entries[pos].name+" exterior";
      split();
    }
    layout();
  }
  $("outside").onerror=()=>{pair(false);$("state").textContent="Exterior unavailable offline."};
  function motion(){
    const still=paused||reduce.matches||!!navigator.connection?.saveData;
    controller.setAccessibility({reducedMotion:still});
    $("freeze").textContent=still?(paused?"Resume":"Still"):"Pause";
    $("freeze").setAttribute("aria-pressed",String(still));
    $("freeze").disabled=reduce.matches||!!navigator.connection?.saveData||roomFor(entries[pos].id).neutral===true;
    active?.project();
  }
  function illuminate(){
    const id=entries[pos].id, r=roomFor(id);
    const profile=descriptor?.profile;
    controller.setSceneContext({pillarId:profile?.id||null,profile:profile||null,
      fictionalInstantMs:r.fiction?Date.UTC(2000,0,1,22):null,
      fictionalWeather:r.fiction?lighting.value:null});
    if(!r.fiction&&!r.neutral)variant=lighting.value;
    controller.setPreview(r.fiction||r.neutral?null:{variant});
    active?.project();
  }
  function pick(n){
    pos=(n+entries.length)%entries.length;
    const e=entries[pos],room=roomFor(e.id),ticket=++serial;
    stop?.abort();active?.dispose();active=null;
    picture?.release?.();picture=null;descriptor=null;
    art.removeAttribute("src");
    const request=stop=new AbortController();
    $("effects").hidden=true;
    choice.value=e.id;
    $("roll").textContent=String(pos+1).padStart(2,"0")+" / "+entries.length;
    $("title").textContent=room.title;
    $("label").textContent=e.district+"  /  "+e.name;
    $("state").textContent=room.neutral?"Protected gateway · still study":
      (room.fiction?"Fictional preview":"Panorama")+" · "+room.objects.map(a=>a[2]).join(" / ");
    lighting.replaceChildren(...(room.neutral?["still"]:room.fiction||WORLD_VARIANTS)
      .map(v=>new Option(v[0].toUpperCase()+v.slice(1),v)));
    if(!room.neutral&&!room.fiction)lighting.value=variant;
    lighting.disabled=!!room.neutral;
    dx=dy=0;zoom=1;
    art.alt=room.foreground+" · "+room.distance;
    pair(comparing);motion();
    const deadline=setTimeout(()=>request.abort(),8000);
    async function render(){
      const frame=e.interior?{url:e.interior,cues:e.cues}:await openArtwork(e.id,request.signal);
      if(ticket!==serial||request.signal.aborted){frame.release?.();return;}
      picture=frame;
      art.src=frame.url;
      await art.decode();
      if(ticket!==serial)return;
      clearTimeout(deadline);
      descriptor=describeRoom(e.id,getSceneProfile("interior:"+e.id),frame.cues);
      illuminate();
      if(!descriptor){
        if(!room.neutral)$("state").textContent="Still artwork · lighting unavailable";
        lighting.disabled=true;return;
      }
      const {mask,profile}=descriptor;
      $("aperture").style.clipPath=mask.skyPolygon?'path("'+mask.skyPolygon+'")':"inset(100%)";
      const mount=await mountScene($("effects"),{world:director.reader,profile,signal:stop.signal,assets:{
        interiorMask:mask,glass:$("glass"),layer:$("light"),weather:$("weather"),onGovernorTier:t=>controller.setGovernorTier(t),
        readView:()=>ticket===serial?{w:1774,h:887,view:{s:1,x:887,y:443.5},plate:art,reduced:paused||reduce.matches,show:true}:null
      }});
      if(ticket!==serial){mount.dispose();return;}
      active=mount;active.project();
    }
    render().catch(()=>{
      if(ticket!==serial)return;
      lighting.disabled=true;
      $("state").textContent=art.naturalWidth?"Still view · effects unavailable":"Artwork unavailable offline.";
    }).finally(()=>clearTimeout(deadline));
  }
  function change(k){zoom=Math.min(3,Math.max(1,zoom*k));fit=false;layout()}
  $("pair").onclick=()=>pair(!comparing);
  $("split").oninput=split;
  lighting.onchange=illuminate;
  $("freeze").onclick=()=>{paused=!paused;motion()};
  reduce.addEventListener?.("change",motion);
  choice.onchange=()=>pick(choice.selectedIndex);
  $("next").onclick=()=>pick(pos+1);$("prev").onclick=()=>pick(pos-1);
  $("plus").onclick=()=>change(1.23);$("minus").onclick=()=>change(1/1.23);
  $("fit").onclick=()=>{dx=dy=0;zoom=1;fit=!fit;layout()};
  function hide(next){document.body.classList.toggle("clear",next);$("reveal").hidden=!next;$(next?"reveal":"hide").focus();layout()}
  $("hide").onclick=()=>hide(true);
  $("reveal").onclick=()=>hide(false);
  scene.onpointerdown=e=>{
    if(comparing||e.button!==0||e.target!==scene)return;
    drag=[e.clientX,e.clientY,px,py];scene.setPointerCapture(e.pointerId);
  };
  scene.onpointermove=e=>{
    if(!drag||!scene.hasPointerCapture(e.pointerId))return;
    dx=drag[2]+e.clientX-drag[0];dy=drag[3]+e.clientY-drag[1];layout();
  };
  scene.onlostpointercapture=()=>drag=null;
  scene.onwheel=e=>{if(!comparing){e.preventDefault();change(Math.exp(-.001*e.deltaY))}};
  addEventListener("keydown",e=>{
    if(e.key==="Escape"){hide(false);pair(false);return}
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches("select,input"))return;
    if(e.key==="ArrowLeft")pick(pos-1);
    if(e.key==="ArrowRight")pick(pos+1);
  });
  new ResizeObserver(layout).observe(scene);
  document.addEventListener("visibilitychange",()=>document.hidden?active?.pause():active?.resume());
  addEventListener("pagehide",e=>{if(!e.persisted){serial++;stop.abort();active?.dispose();picture?.release?.();director.dispose()}});
  const first=new URLSearchParams(location.search).get("room")||"athenaeum";
  pick(Math.max(0,entries.findIndex(e=>e.id===first)));
}
readPlates().then(exhibit).catch(()=>{$("title").textContent="The atlas is unavailable. Reopen this page online."});
