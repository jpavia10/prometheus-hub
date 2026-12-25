import {fullFrame} from "../restoration.mjs";
import {openArtwork,previewArtwork} from "./media.mjs";
import {ROOM_IDS,roomFor,describeRoom} from "./registry.mjs";
import {entrance,actionHref,roomCamera} from "./navigation.mjs";
import {interiorUnlocked} from "../../lab/transitions/adapter/interior-lifecycle.mjs";

const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const id=query.get("room")||"athenaeum", room=roomFor(id);
const permitted=()=>interiorUnlocked(window,document);
const motion=matchMedia("(prefers-reduced-motion: reduce)");
const view=$("view"), gallery=$("gallery"), plane=$("plane"), art=$("art");
let atlas,place,session,stopped=false,selected=0,zoom=1,target=room?.entry,cam,loaded=false;
let picture,request;
let still=false,quiet=false,drag=null,trial=0;
const $btn=(label,handler)=>{
  const b=document.createElement("button");
  b.type="button";b.textContent=label;b.onclick=handler;return b;
};
const light=()=>["dawn","day","dusk","night","rain","snow"].includes(query.get("light"))?query.get("light"):"";
const isStill=()=>still||motion.matches||navigator.connection?.saveData===true;
const marks=[],buttons=[];

function frame(){
  if(!room)return;
  cam=roomCamera(innerWidth,innerHeight,target,zoom);
  plane.style.transform="translate("+cam.tx+"px,"+cam.ty+"px) scale("+cam.s+")";
  if(bridge?.move)bridge.move.landing=[cam.tx,cam.ty,1774*cam.s];
  if(!place)return;
  const top=document.querySelector("header").getBoundingClientRect().bottom-42;
  const bottom=document.querySelector("footer").getBoundingClientRect().top+32;
  marks.forEach((el,i)=>{
    const [x,y]=room.objects[i],u=cam.tx+x*cam.s,v=cam.ty+y*cam.s;
    el.hidden=!loaded||u<26||u>innerWidth-26||v<top||v>bottom;
    el.style.left=u+"px";el.style.top=v+"px";
  });
  session?.camera();
}
// Retain only the public object ordinal and the preview light. No personal
// values or storage keys enter the URL, including on a non-bfcache return.
function rememberSelection(){
  const q=new URLSearchParams({room:id});
  if(window.__ptxPaint?.supports(id))q.set("transitions","astra");
  if(selected)q.set("object",String(selected+1));
  if(light())q.set("light",light());
  try{history.replaceState(history.state,"","?"+q);}catch{/* History unavailable. */}
}
function choose(i,focus=false){
  selected=i;
  if(focus)rememberSelection();
  session?.cue(i);
  $("story").value="";
  const item=room.objects[i];
  target=item;
  if(focus)zoom=Math.max(1.22,zoom);
  const link=actionHref(place,item[4]);
  $("open").hidden=!link;
  if(link){$("open").href=link;/* an object that leads somewhere of its own says where */$("open").textContent=item[5]||"Open "+place.name;}
  else $("open").removeAttribute("href");
  $("subject").textContent=item[2];
  $("line").textContent=item[3];
  for(const list of [marks,buttons])list.forEach((b,n)=>b.setAttribute("aria-pressed",String(n===i)));
  buttons[i].scrollIntoView({block:"nearest",inline:"center"});
  frame();
}
function navigate(){
  $("exit").href=entrance(place,light())+(window.__ptxPaint?.supports(id)?"&transitions=astra":"");
  let nodes=[];
  for(const d of atlas.districts){
    const ids=d.pillars.filter(k=>ROOM_IDS.includes(k));
    if(!ids.length)continue;
    const heading=document.createElement("strong");heading.textContent=d.name;nodes.push(heading);
    for(const k of ids){
      const a=document.createElement("a"),q=new URLSearchParams({room:k});
      if(light())q.set("light",light());
      a.href="?"+q;a.textContent=atlas.pillars[k].name+" · "+roomFor(k).title;
      if(k===id)a.setAttribute("aria-current","page");nodes.push(a);
    }
  }
  $("list").replaceChildren(...nodes);
}
function quietMode(value){
  quiet=value;
  for(const el of [document.querySelector("header"),document.querySelector("footer"),$("marks")])el.hidden=value;
  $("show").hidden=!value||!$("compare").hidden;
  if(!value)frame();
}
let comparison,comparisonLoad;
function stopComparison(){
  comparisonLoad?.abort();comparisonLoad=null;
  $("outside").removeAttribute("src");comparison?.release();comparison=null;
}
function compare(on){
  stopComparison();
  if(on){
    gallery.close();
    $("outside").alt=place.name+" exterior";
    $("outside").onerror=()=>{compare(false);$("notice").textContent="Exterior unavailable offline";};
    const ticket=comparisonLoad=new AbortController();
    fullFrame("outside-"+id,ticket.signal).then(next=>{
      if(ticket!==comparisonLoad||!permitted()){next.release();return;}
      comparison=next;$("outside").src=next.url;
    }).catch(()=>{if(ticket===comparisonLoad&&permitted())$("outside").src="../../"+place.exterior.image;});
  }
  $("compare").hidden=!on;view.inert=on;quietMode(on);
  if(on)$("split").focus();else $("options").focus();
}
function events(){
  $("options").onclick=()=>{
    const snap=session?.controls.snapshot();
    $("source").textContent="2D panorama · "+(room.neutral?"Neutral threshold":snap?snap.variant+" · "+(snap.timeMode==="preview"?"artistic preview":snap.source):"still artwork")+
      (place.route?"":" · proposed destination");
    $("audio").setAttribute("aria-pressed",String(!!session?.controls.isAudible()));
    $("audio").textContent=session?.controls.isAudible()?"Mute sound":"Enable sound";
    if(room.fiction&&session){
      $("story").value=window.PK_ATMOSPHERE?.getState()?.scene.preset||"";
      $("source").textContent+=" · Story sky is a preview. Your save stays unchanged.";
    }
    gallery.showModal();
  };
  $("quiet").onclick=()=>{quietMode(true);$("show").focus();};
  $("show").onclick=()=>{quietMode(false);$("quiet").focus();};
  $("plus").onclick=()=>{zoom=Math.min(2.8,zoom*1.2);frame();};
  $("minus").onclick=()=>{zoom=Math.max(1,zoom/1.2);frame();};
  $("reset").onclick=()=>{zoom=1;target=room.entry;frame();};
  $("split").oninput=e=>$("compare").style.setProperty("--split",e.target.value+"%");
  $("pair").onclick=()=>compare(true);$("done").onclick=()=>compare(false);
  $("variant").value=light();
  $("variant").parentElement.hidden=!!room.fiction||!!room.neutral;
  $("variant").onchange=e=>{
    query.set("light",e.target.value);rememberSelection();session?.controls.choose(light());navigate();gallery.close();frame();
  };
  $("story").onchange=e=>{
    if(!room.fiction||!session||!permitted())return;
    const preset=e.target.value;
    const scene=window.PK_ATMOSPHERE?.setScene({owner:"mythos",fictional:true,preset,intensity:0.55});
    if(!scene)return;
    gallery.close();
    if(scene.active)$("line").textContent=$("story").selectedOptions[0].textContent+" over the table. Preview only.";
    else $("line").textContent=room.objects[selected][3];
    $("options").focus();
  };
  $("audio").onclick=()=>{
    const on=session?.controls.toggleSound();
    $("audio").textContent=on?"Mute sound":"Enable sound";$("audio").setAttribute("aria-pressed",String(!!on));
    if(!on&&!session)$("source").textContent="Sound unavailable";
  };
  $("still").onclick=()=>{
    still=!still;$("still").setAttribute("aria-pressed",String(still));
    $("still").textContent=still?"Resume motion":"Pause motion";session?.sync();frame();
  };
  view.addEventListener("pointerdown",e=>{
    if(!cam||e.button!==0||e.target.closest("button"))return;
    drag={x:e.clientX,y:e.clientY,cam};view.setPointerCapture(e.pointerId);
  });
  view.addEventListener("pointermove",e=>{
    if(!drag||!view.hasPointerCapture(e.pointerId))return;
    const {x,y,s}=drag.cam;
    target=[x+(drag.x-e.clientX)/s,y+(drag.y-e.clientY)/s];frame();
  });
  view.addEventListener("lostpointercapture",()=>{drag=null;});
  view.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(1,Math.min(2.8,zoom*Math.exp(-e.deltaY*.001)));frame();},{passive:false});
  addEventListener("resize",frame);
  addEventListener("keydown",e=>{
    if(e.defaultPrevented||gallery.open||!permitted()||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==="Escape"){
      if(!$("compare").hidden)compare(false);else if(quiet)quietMode(false);else $("exit").click();
      return;
    }
    if(!$("compare").hidden)return;
    const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
    if(move){e.preventDefault();target=[cam.x+move[0]*96/cam.s,cam.y+move[1]*96/cam.s];frame();}
    else if(e.key==="+"||e.key==="=")$("plus").click();else if(e.key==="-")$("minus").click();
  });
}

async function environment(){
  const serial=++trial;
  if(!picture?.cues||room.neutral||stopped||!loaded||!permitted())return;
  const [{createIntegrationHost},{bindPresentation},{getSceneProfile},{mountScene}]=await Promise.all([
    import("../../lab/integration/host.mjs"),import("../../lab/integration/presentation.mjs"),
    import("../atmosphere/catalog.mjs"),import("../atmosphere/compositor.mjs")]);
  if(serial!==trial||stopped||!permitted())return;
  const descriptor=describeRoom(id,getSceneProfile("interior:"+id),picture.cues);
  if(!descriptor)return;
  const {mask}=descriptor;
  const profile=Object.freeze({...descriptor.profile,audioProfile:getSceneProfile(place.district).audioProfile});
  const ctrl=new AbortController();
  const host=createIntegrationHost({target:window,doc:document,storyRoom:!!room.fiction,storage:room.fiction?null:localStorage,mayRead:permitted,reducedMotion:isStill(),saveData:!!navigator.connection?.saveData});
  let mount,controls,offStory,atmosphere,volume;
  const visible=()=>permitted()&&!document.hidden&&!stopped;
  const camera=()=>{
    if(volume&&(!visible()||isStill()||window.__ptxPaint?.light())){volume.remove();volume=null;}
    if(!visible()){mount?.pause();controls?.project(null);return;}
    if(atmosphere&&!volume&&!isStill()&&!window.__ptxPaint?.light()){
      volume=atmosphere(plane,id==="dionysia"?"projector":id==="athenaeum"?"folio":"inside-"+id);
      if(volume)volume.style.transform="scale("+1774/1100+")";
    }
    mount?.resume();
    controls?.project({show:true,view:cam},profile,mask);
  };
  const sync=()=>{
    host.setAccessibility({reducedMotion:isStill(),saveData:!!navigator.connection?.saveData});
    mount?.project();camera();
  };
  const dispose=()=>{
    volume?.remove();offStory?.();$("story").parentElement.hidden=true;
    ctrl.abort();mount?.dispose();controls?.dispose();host.dispose();$("effects").hidden=true;
    if(session?.dispose===dispose)session=null;
  };
  try{
    controls=bindPresentation(host,permitted,!!room.fiction);
    const cue=i=>{if(room.fiction){host.setSceneProfile(profile,room.fiction[i]);mount?.project();}};
    host.setSceneProfile(profile,room.fiction?.[selected]);
    session={camera,sync,controls,dispose,cue};
    if(window.__ptxPaint?.supports(id)){
      import("../../lab/transitions/astra/optics.mjs").then(api=>{
        if(ctrl.signal.aborted)return;
        atmosphere=api.atmosphere;camera();
      }).catch(()=>{});
    }
    $("apertures").style.clipPath=mask.skyPolygon?'path("'+mask.skyPolygon+'")':"inset(100%)";
    mount=await mountScene($("effects"),{world:host.runtime.world,profile,signal:ctrl.signal,
      assets:{interiorMask:mask,glass:$("shade"),layer:$("light"),weather:$("weather"),clouds:$("clouds"),
        onGovernorTier:host.setGovernorTier,readView:()=>visible()?{w:1774,h:887,view:{s:1,x:887,y:443.5},plate:art,reduced:isStill(),show:true}:null}});
    if(ctrl.signal.aborted){mount?.dispose();return;}
    motion.addEventListener("change",sync,{signal:ctrl.signal});
    navigator.connection?.addEventListener("change",sync,{signal:ctrl.signal});
    sync();
    for(const k of ["variant","audio","still"])$(k).disabled=false;
    if(room.fiction){
      const story=$("story"),caps=window.PK_ATMOSPHERE?.getCapabilities();
      if(caps?.available){
        story.replaceChildren(story.options[0],...caps.presets.map(k=>new Option(caps.labels[k],k)));
        story.value="";
        story.parentElement.hidden=false;
        offStory=host.runtime.world.subscribe(()=>{
          const scene=window.PK_ATMOSPHERE?.getState()?.scene;
          if(!scene||ctrl.signal.aborted)return;
          const k=scene.active?scene.preset:"";
          story.value=k;
          const line=k?caps.labels[k]+" over the table. Preview only.":room.objects[selected][3];
          if($("line").textContent!==line)$("line").textContent=line;
        });
      }
    }
    $("room").dataset.world="active";
  }catch(e){dispose();throw e;}
}
function startEffects(){
  environment().catch(()=>{$("room").dataset.world="fallback";$("notice").textContent="Still artwork · effects unavailable";});
}
function guard(){
  const ok=permitted();
  $("locked").hidden=ok||!!document.getElementById("pk-lock");
  $("room").inert=!ok;
  if(!ok){trial++;gallery.close();session?.dispose();releasePicture();$("room").hidden=true;return;}
  $("room").hidden=false;
  if(!place&&!stopped)start().catch(unavailable);
  else if(place&&!stopped&&!loaded&&!request)showPicture();
  else if(!session&&loaded&&!stopped)startEffects();
  else session?.camera();
}
function unavailable(){
  clearEntry();
  $("notice").textContent="Room unavailable. Return to the city.";
  $("room").inert=false;
  $("options").hidden=true;document.querySelector("footer").hidden=true;
}
// The rendered room, its controls and the skippable move have independent
// lifetimes. Keep a real painting in the view even if Escape wins the race
// with the atlas, the transition module, the network or the image decoder.
const bridge=window.__ptxPaint;
let preview,previewTicket;
function clearEntry(){
  previewTicket?.abort();previewTicket=null;
  preview?.image.remove();preview?.release();preview=null;
  if(bridge?.arrival){
    bridge.arrival.cover?.remove();
    bridge.arrival=null;
  }
}
function reveal(image){
  const entry=bridge?.arrival;
  if(!entry?.pending)return;
  entry.pending=false;
  const remove=()=>{
    entry.cover.remove();
    if(bridge.arrival===entry&&!preview)bridge.arrival=null;
  };
  if(bridge.move?.other&&!bridge.move.dissolve&&!bridge.light()&&!isStill()){remove();return;}
  const fade=image.animate?.([{opacity:0},{opacity:1}],{duration:isStill()?260:340});
  if(fade)fade.finished.then(remove,remove);else remove();
}
async function startPreview(entry){
  frame();
  const ticket=previewTicket=new AbortController();
  const timer=setTimeout(()=>ticket.abort(),2200);
  let next;
  try{
    if(entry.preview){
      const image=entry.preview;
      await image.decode();
      if(image.naturalWidth!==image.naturalHeight*2)throw Error("Invalid plate");
      next={image,release(){}};
    }else{
      if(bridge.light()||navigator.onLine===false)return;
      next=await previewArtwork(id,ticket.signal);
    }
    if(ticket.signal.aborted||ticket!==previewTicket||stopped||loaded||!permitted())return;
    const {image}=next;
    preview=next;next=null;
    image.alt="";image.id="preview";plane.prepend(image);
    if(bridge.move){
      bridge.move.other=image.src;
      bridge.move.incoming=image;
    }
    reveal(image);
    if(!entry.preview)bridge.prepare(id,image);
  }catch{
    if(bridge.move)bridge.move.other=null;
  }finally{clearTimeout(timer);next?.release();}
}
let opening=false;
async function start(){
  if(opening)return;
  opening=true;
  if(!room)return unavailable();
  if(bridge?.arrival&&!room.neutral){
    if(bridge.move)bridge.move.other=null; // eligible once the picture decodes
    bridge.arrival.ready=startPreview(bridge.arrival);
    if(bridge.move)bridge.move.ready=bridge.arrival.ready;
  }
  const response=await fetch("../atlas.json");
  if(!response.ok)return unavailable();
  atlas=await response.json();place=atlas.pillars[id];
  if(!place)return unavailable();
  $("district").textContent=atlas.districts.find(d=>d.id===place.district).name+"  /  "+place.name;
  $("title").textContent=room.title;document.title=room.title+" · Prometheus";
  for(const k of ["variant","audio","still"])$(k).disabled=true;
  room.objects.forEach((o,i)=>{
    const b=$btn(o[2],()=>choose(i,true)),m=$btn("",()=>choose(i,true));
    m.setAttribute("aria-label",o[2]);m.tabIndex=-1;
    marks.push(m);buttons.push(b);$("objects").append(b);$("marks").append(m);
  });
  events();navigate();
  const n=query.get("object");
  choose(/^[1-9]\d?$/.test(n)&&Number(n)<=room.objects.length?Number(n)-1:0);
  art.alt=room.foreground+" · "+room.distance;
  if(permitted()&&!stopped)showPicture();
  if(query.get("way")==="fort"&&id==="mythos")theWay();
}
/* the last steps of the city's one-tap way to the Fort (viewer.js): a look at the table, over to the Fort on it, and in. The way is
   forgotten at once, so coming back to the room doesn't set off again; a tap, a key or a drag leaves him here to look round */
function theWay(){
  rememberSelection();
  const ctrl=new AbortController(),fort=room.objects.findIndex(o=>o[4]==="#fort"),wait=ms=>new Promise(r=>setTimeout(r,ms));
  for(const t of ["pointerdown","keydown","wheel"])addEventListener(t,()=>ctrl.abort(),{capture:true,signal:ctrl.signal});
  addEventListener("pagehide",()=>ctrl.abort(),{once:true});
  (async()=>{
    if(bridge)await Promise.race([new Promise(r=>bridge.whenClear(r)),wait(4000)]);
    await wait(isStill()?0:700);if(ctrl.signal.aborted||!permitted())return;
    choose(fort,true);
    await wait(isStill()?300:1500);if(ctrl.signal.aborted||!permitted()||$("open").hidden)return;
    ctrl.abort();$("open").click();
  })();
}
function releasePicture(){
  clearEntry();
  stopComparison();
  request?.abort();request=null;
  picture?.release();picture=null;loaded=false;
  art.removeAttribute("src");art.hidden=true;plane.style.backgroundImage="";
  $("effects").hidden=true;
  delete $("room").dataset.world;
  for(const k of ["variant","audio","still"])$(k).disabled=true;
}
async function showPicture(){
  const ticket=request=new AbortController();
  const deadline=setTimeout(()=>ticket.abort(),30000);
  $("notice").textContent="";
  try{
    if(bridge?.arrival){
      await Promise.race([bridge.arrival.ready,new Promise(resolve=>setTimeout(resolve,390))]);
      // Avoid starting a second 8K decode while the phone is still
      // unpacking the stored preview and the moving doorway.
      if(preview||bridge.arrival?.preview)await new Promise(resolve=>bridge.whenClear(resolve));
      if(ticket!==request||!permitted()||stopped)return;
    }
    const next=await openArtwork(id,ticket.signal);
    if(ticket!==request||!permitted()||stopped){next.release();return;}
    picture=next;
    art.src=picture.url;
    await art.decode();
    if(ticket!==request)return;
    ticket.signal.throwIfAborted();
    art.hidden=false;loaded=true;$("pair").disabled=false;
    reveal(art);
    if(preview){
      const old=preview;
      const fade=art.animate?.([{opacity:0},{opacity:1}],{duration:230});
      const drop=()=>{if(preview===old)clearEntry();};
      if(fade)fade.finished.then(drop,drop);else drop();
    }
    art.dataset.tier=picture.quality;
    art.dataset.source=picture.source;
    if(!room.neutral&&!picture.cues)$("notice").textContent="Still artwork · lighting unavailable";
    frame();window.__ptxPaint?.prepare(id,art);
    if(window.__ptxPaint)window.__ptxPaint.whenClear(()=>{if(permitted()&&loaded&&!stopped&&!session)startEffects();});
    else startEffects();
  }catch{
    if(ticket!==request)return;
    picture?.release();picture=null;
    $("notice").textContent=preview?"Still artwork · full size unavailable":
      bridge?.arrival?.pending?"Room unavailable · showing the entrance":"Artwork unavailable · object links still work";
    art.hidden=true;
    $("pair").disabled=true;
  }finally{clearTimeout(deadline);}
}
addEventListener("pk:lock",guard);
addEventListener("storage",e=>{if(!e.key||e.key==="prometheus.lock.hash")guard();});
addEventListener("pagehide",e=>{stopped=true;trial++;session?.dispose();if(!e.persisted||!loaded)releasePicture();});
addEventListener("pageshow",e=>{if(e.persisted){stopped=false;guard();}});
document.addEventListener("visibilitychange",()=>session?.camera());
new MutationObserver(()=>{if(!permitted()||$("room").hidden)guard();}).observe(document.body,{childList:true});
guard();
