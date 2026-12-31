/* Prometheus city navigation; logical camera fills the viewport at every zoom. */
(async function boot(){if(window.__prometheusLegacyRoute)return;let started=false;
const start=async()=>{if(started)return;started=true;try{

window.FirstFire?.prepare(history.state);
const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path+' unavailable');return r.json()};
const [atlas,seals]=await Promise.all([get('city-atlas/atlas.json'),get('city-atlas/seals.json')]);
const images=Object.fromEntries([atlas.city,...atlas.districts].map(d=>[d.id,d.image]));
for(const p of Object.values(atlas.pillars))images[p.id]=p.exterior.image;
const $=s=>document.getElementById(s),world=$('world'),plates=$('plates'),pins=$('pins'),drawer=$('drawer'),rail=$('rail'),info=$('info'),head=$('head'),query=$('query');
const D=Object.fromEntries(atlas.districts.map(d=>[d.id,d])),P=atlas.pillars;
const finderPreview=new URLSearchParams(location.search).get('finder')==='preview'&&!!window.AtlasFinder;
const finder=window.AtlasFinder;let finderReturn=null,finderNavigating=false;
const finderButton=$('finder-launch');
const glyphs={back:'M20 12H4m7-7-7 7 7 7',list:'M2 5h20M2 12h20M2 19h20',layers:'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',home:'M4 20h16M6 16h12M7 16V9m5 7V9m5 7V9M2 8h20L12 2Z',adjust:'M2 5h20M2 12h20M2 19h20M7 3v4m9 3v4m-8 3v4',target:'M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4m11-4a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',arrow:'M5 19 19 5M8 5h11v11'};
function icon(d){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="'+(glyphs[d]||d.path||d)+'"/></svg>'}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
let W=innerWidth,H=innerHeight,mobile=()=>W/H<1.35,busy=false,place='city',active=null,view,cityView,prior,frame,hold,motion=matchMedia('(prefers-reduced-motion: reduce)').matches,rotation=false,visible=true,zoomLabels=true,firstVisit=true,drawerMode='map',msgTimer,controls=[];
// Coordinates are fixed logical scene units, independent of native image dimensions.
const camera=window.AtlasCamera;
const size=k=>k==='city'?[2896,1448]:[1774,887],base=k=>camera.cover(...size(k),W,H),maxZoom=k=>Math.max(base(k)*4,2.5);
let art={},bgUrl=k=>images[k];
let original=null;
const handles=new Map();
function drop(k){
 handles.get(k)?.release();handles.delete(k);delete art[k];
 if(k==='city')original=null;
}
// Keep the district pause, but let a selected entrance start its one
// high-resolution request before the camera approaches the door.
const paintedPlate=k=>!!window.__ptxPaint&&(k==='city'||window.__ptxPaint.district?.(k)||window.__ptxPaint.supports(k));
let refinement;
function refineStill(k,base){
 if(!paintedPlate(k)||!['recovery','preview'].includes(base.dataset.tier)||window.__ptxPaint.light()||
   !livingEnabled||params.get('worlds')==='preview')return;
 if(window.__ptxPaint.move&&!window.__ptxPaint.move.signal.aborted){
   window.__ptxPaint.whenClear(()=>{if(frame===base&&!busy)refineStill(k,base)});
   return;
 }
 if(refinement?.target===base&&!refinement.signal.aborted)return;
 refinement?.abort();
 const ctrl=refinement=new AbortController();
 ctrl.target=base;
 // First Fire is still drawing from the actual DOM image. Keep that
 // same image mounted until the final camera-aligned handoff.
 const valid=()=>!ctrl.signal.aborted&&frame===base&&!window.FirstFire?.active&&!$('pk-lock')&&!document.hidden;
 // A direct entrance link has no approach flight. Give its small
 // interior priority over a full exterior the visitor may never see.
 const delay=k===active?(entryMode?1350:0):1900;
 setTimeout(async()=>{
   let next;
   try{
     if(!valid()||busy&&k!==active)return;
     const {fullFrame}=await import('./restoration.mjs');
     next=await fullFrame(k==='city'?'city':'outside-'+k,ctrl.signal);
     if(valid()&&k===active)window.__ptxPaint?.prepare(k,next.image,pillarView(P[k]).s*1774);
     // The moving frame belongs to the flight until it lands.
     while(valid()&&busy&&k===active)await new Promise(resolve=>setTimeout(resolve,48));
     if(busy)return;
     if(!valid())return;
     const im=next.image;
     im.className='plane';im.alt=base.alt;im.width=base.width;im.height=base.height;
     im.dataset.tier='ultra';im.style.cssText=base.style.cssText;im.motionPlate=base;
     if(k==='city'){original=im;im.dataset.lettered='true'}
     handles.set(k,next);next=null;frame=art[k]=im;
     // decode() does not mean the phone has rasterized the visible 8K tiles.
     // Leave the installed picture in place as the lower, camera-locked plane.
     base.dataset.underpaint=k;base.setAttribute('aria-hidden','true');
     draw(im,view);base.after(im);
     im.animate?.([{opacity:0},{opacity:1}],{duration:210});
     clearLettering();position();
   }catch{/* Retain the interactive shell. */}
   finally{next?.release();if(refinement===ctrl)refinement=null}
 },delay);
}
async function load(k){
 if(art[k])return art[k];
 let im;
 if(livingEnabled&&!paintedPlate(k)&&params.get('worlds')!=='preview'){
   try{
     const {fullFrame}=await import('./restoration.mjs');
     const picture=await fullFrame(k==='city'?'city':'outside-'+k);
     handles.set(k,picture);im=picture.image;im.dataset.tier='ultra';
     if(k==='city')im.dataset.lettered='true';
   }catch{/* The verified local shell is the offline and decoder fallback. */}
 }
 if(!im){im=new Image();im.src=bgUrl(k);im.dataset.tier='recovery';}
 im.className='plane';im.alt=k==='city'?'Prometheus · City of the First Fire':(D[k]||P[k]).name;
 [im.width,im.height]=size(k);im.style.width=im.width+'px';im.style.height=im.height+'px';
 if(k==='city')original=im;
 return art[k]=im;
}
window.addEventListener("pagehide",e=>{
 refinement?.abort();
 if(!e.persisted)for(const key of handles.keys())drop(key);
});
// The full city already carries its emblems. When the user hides them, cover
// only their footprints with the matching clean underlay in logical coordinates.
let patches;
function clearLettering(){
 const show=place==='city'&&!visible&&frame.dataset.lettered;
 if(!show){patches?.remove();patches=null;return;}
 if(!patches){
   patches=document.createElement('div');patches.className='plane';
   patches.style.cssText='width:2896px;height:1448px;pointer-events:none';
   for(const d of atlas.districts){
     const [x,y]=d.labelCenter,part=document.createElement('div');
     part.style.cssText='position:absolute;left:'+(x-148)+'px;top:'+(y-108)+'px;width:296px;height:154px;background:url("'+images.city+'") '+(148-x)+'px '+(108-y)+'px/2896px 1448px no-repeat;mask-image:radial-gradient(ellipse,#000 58%,transparent 74%)';
     patches.append(part);
   }
 }
 patches.style.transform=frame.style.transform;plates.append(patches);
}
function constrain(v,k=place){return camera.constrain(v,...size(k),W,H,0,maxZoom(k))}
function reset(k){let [w,h]=size(k);return constrain({s:base(k),x:(k!=='city'&&mobile()?D[k].match.district[0]:w/2),y:h/2},k)}
const screen=(v,x,y)=>[W/2+(x-v.x)*v.s,H/2+(y-v.y)*v.s];
function draw(im,v,angle=0){const p=camera.constrain(v,im.width,im.height,W,H,angle);im.style.transform='translate('+W/2+'px,'+H/2+'px) rotate('+angle+'deg) scale('+p.s+') translate('+(-p.x)+'px,'+(-p.y)+'px)';
 if(im.motionPlate)im.motionPlate.style.transform=im.style.transform;
 if(im===frame&&volume)volume.style.transform=im.style.transform+' scale('+1774/900+')';
 if(im===frame&&patches)patches.style.transform=im.style.transform;
 if(restoration&&im===frame&&im.nextElementSibling?.dataset.restored)
   im.nextElementSibling.style.transform=im.style.transform;
}
// Staging and committing a flight must not detach a plane already on screen.
function mountPlate(im){
 if(im.parentNode===plates&&plates.childElementCount===(im.motionPlate?2:1))return;
 if(im.motionPlate)plates.replaceChildren(im.motionPlate,im);
 else plates.replaceChildren(im);
}
// Keep the upgraded outgoing painting through the same camera move. The base
// stays available in art[] for a later return even when the preview is offline.
function departing(base){
 const im=restoration&&base.nextElementSibling;
 if(!im?.dataset.restored)return base;
 for(const a of im.getAnimations())a.finish();
 return im;
}
function here(){return place==='city'&&Math.abs(view.s-base(place))<.0001&&Math.abs(W/H-2)<.015&&W>=870&&H>435}
function message(msg){clearTimeout(msgTimer);$('hint').textContent=msg;$('hint').classList.add('on');msgTimer=setTimeout(()=>$('hint').classList.remove('on'),3000)}
function button(kind,name,action,x,y,html,k){let b=document.createElement('button');b.className=kind;b.setAttribute('aria-label',name);b.title=name;b.dataset.go=action;b.innerHTML=html;controls.push({b,x,y,k});pins.append(b);return b}
function makePins(){
 controls=[];pins.replaceChildren();
 if(place==='city'){
 atlas.districts.forEach((d,i)=>{
 let [x,y]=d.labelCenter;
 const seal=seals[i].replace(/<ellipse[^>]*fill="url\(#veil\)"[^>]*\/>/g,'');
 let svg='<img alt="" draggable="false" style="display:block;width:100%;pointer-events:none" src="data:image/svg+xml;base64,'+btoa(seal)+'">';
 let b=button('seal',d.name,'go/'+d.id,x,y,svg,d);b.setAttribute('data-district',d.id);
 });
 for(const [x,y,cmd,title] of [[70,49,'menu','District directory'],[2528,46,'search','Search'],[2627,46,'layers','Toggle emblems'],[2728,46,'book','Pillar directory'],[2819,46,'settings','View settings'],[1446,1377,'home','Center the city']])button('command',title,cmd,x,y,'',null);
 }else if(active){
 const p=P[active], [x,y]=p.exterior.focus;
 let b=button('marker entryway',p.exterior.title,'entry',x,y,'<i>'+icon(p)+'</i><span>'+p.exterior.title+'</span>',p);
 b.setAttribute('data-entry',active);
 }else{
 for(const id of D[place].pillars){const p=P[id], [x,y]=p.focus;
 let b=button('marker',p.name+' · '+p.landmark,'see/'+id,x,y,'<i>'+icon(p)+'</i><span>'+p.name+'</span>',p);b.setAttribute('data-pillar',id)}
 }
}
let lantern,restoration;
const params=new URLSearchParams(location.search);
const labCandidate=document.documentElement.hasAttribute("data-ptx-candidate");
const livingEnabled=!labCandidate&&params.get("living")!=="off"&&!params.has("hearth-light");
const sharedPreview=labCandidate||livingEnabled;
let living=null,roomList=null;
function roomLink(p){
 if(!livingEnabled||!roomList?.includes(p.id))return;
 const link=document.createElement('a'),url=new URL('city-atlas/interiors/',document.baseURI);
 url.searchParams.set('room',p.id);
 if(window.__ptxPaint?.supports(p.id))url.searchParams.set('transitions','astra');
 const light=new URLSearchParams(location.search).get('light');
 if(['dawn','day','dusk','night','rain','snow'].includes(light))url.searchParams.set('light',light);
 link.href=url.href;link.className='action';link.dataset.room=p.id;
 link.textContent='Step inside';
 info.querySelector('.actions')?.prepend(link);
}
function position(){
 lantern?.project();
 if(sharedPreview)window.__ptxSceneProject?.();
 const city=place==='city',stem=clamp(264*view.s,mobile()?112:137,mobile()?Math.min(240,W*.55):360),ss=stem/264;
 pins.classList.toggle('named',!city&&zoomLabels&&view.s>.77&&W>=640);
 for(let {b,x,y,k} of controls){let [u,v]=screen(view,x,y),c=b.classList.contains('command');let side=Math.max(44,75*view.s);
 if(city&&!c){
 b.style.width=stem+'px';b.style.height=(116*ss)+'px';v-=30*ss;
 }else if(c){b.style.width=side+'px';b.style.height=side+'px'}
 else {b.style.setProperty('--dot',clamp(30+view.s*12,36,58)+'px');b.classList.toggle('on',active===k.id)}
 b.style.left=u+'px';b.style.top=v+'px';
 b.hidden=(c&&!here()&&y<90)||(!visible&&!c)||(active&&!city&&active!==k.id)||u<-90||u>W+90||v<-40||v>H+40;
 }
 head.hidden=here()&&!active;
 if(finderButton)finderButton.hidden=!(finderPreview&&city&&!window.FirstFire?.active); 
 if(!city&&active&&entryMode){const node=pins.querySelector('.on');if(node){let r=node.getBoundingClientRect(),f=info.getBoundingClientRect();if(r.bottom>f.top&&r.left<f.right&&r.right>f.left)node.hidden=true}}
}
// Ambient light planes are siblings of the painting, below pins and controls.
// Keep the same plane through pan, zoom and the deferred 8K replacement.
let atmosphere,volume;
function projectAir(){
 const bridge=window.__ptxPaint;
 const key=active||place;
 const show=atmosphere&&frame&&bridge&&!bridge.move&&!motion&&!bridge.still()&&!bridge.light()&&
   !document.hidden&&!$('pk-lock')&&!world.classList.contains('depart')&&
   (bridge.supports(key)||bridge.district?.(key));
 if(volume&&(!show||!volume.isConnected||volume.dataset.air!==key)){volume.remove();volume=null}
 if(show&&!volume){
   volume=atmosphere(plates,key);
   if(volume)volume.style.transform=frame.style.transform+' scale('+1774/900+')';
 }
}
if(window.__ptxPaint){
 window.__ptxPaint.whenClear(()=>import('../lab/transitions/astra/optics.mjs').then(api=>{
   atmosphere=api.atmosphere;projectAir();
 }).catch(()=>{}));
 document.addEventListener('visibilitychange',projectAir);
 navigator.connection?.addEventListener('change',projectAir);
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',projectAir);
 window.addEventListener('pagehide',()=>{volume?.remove();volume=null});
 window.addEventListener('pageshow',projectAir);
 window.addEventListener('pk:lock',projectAir);
}
function update(){
 projectAir();
 document.body.classList.toggle('inside',place!=='city');document.body.classList.toggle('clear',!visible);
 document.body.classList.toggle('approach',!!active);let d=D[place];$('tourname').innerHTML=active?P[active].name+'<small>'+d.name+'</small>':d?d.name+'<small>'+d.pillars.length+' PILLARS</small>':'';
 $('back').innerHTML=icon(d?'back':'target')+'<span>'+(entryMode?'Entrance':active?d.name:d?'City':'Recenter')+'</span>';
 $('back').setAttribute('aria-label',entryMode?'Return to entrance':active?'Return to '+d.name:d?'Back to city':'Recenter city');
 $('labels').innerHTML=icon('layers');$('catalog').innerHTML=icon('list');
 $('labels').setAttribute('aria-pressed',visible);
 rail.hidden=!d||entryMode||!visible;rail.replaceChildren();
 info.hidden=!entryMode;
 if(active&&!entryMode){
 const p=P[active],b=document.createElement('button');
 b.className='portal';b.innerHTML=icon(p)+p.exterior.title+icon('arrow');b.onclick=openEntry;rail.append(b);
 }
 if(d&&!active){
 d.pillars.forEach(id=>{let p=P[id],b=document.createElement('button');b.innerHTML=icon(p)+p.name;b.dataset.pick=id;b.onclick=()=>focusPillar(id);rail.append(b)})
 }
 if(active){
 info.classList.toggle('right',P[active].exterior.focus[0]<=887);
 let p=P[active],link=p.route?'<a class="action" href="'+p.route+'">Open '+p.name+' '+icon('arrow')+'</a>':p.placeholderRoute?'<a class="action" href="'+p.placeholderRoute+'">Open placeholder '+icon('arrow')+'</a><span class="muted">Planned · application not built</span>':'<span class="muted">Planned interior · No app link yet</span>';
 info.innerHTML='<div class="eyebrow">'+d.name+' &nbsp; / &nbsp; '+p.exterior.title+'</div><div class="title">'+icon(p)+p.name+'</div><p>'+p.description+'</p><div class="actions">'+link+'<button id="out">Return to entrance</button></div>';
 $('out').onclick=closeEntry;roomLink(p);
 if(finderPreview){const launchLink=info.querySelector('a.action:not([data-room])');if(launchLink&&finder.route(p).href===launchLink.getAttribute('href'))launchLink.addEventListener('click',()=>rememberLaunch(p.id));}
 }
 makePins();position();draw(frame,view);clearLettering();refineStill(active||place,frame);restoration?.consider();
 const base=frame.motionPlate||frame;
 $('backdrop').style.backgroundImage='url("'+base.src+'")';
 if(paintedPlate(active||place)&&!motion&&!window.__ptxPaint.light()){
   flight?.then(api=>api?.warmPlate(base));
 }
}
function tween(duration,step,signal){return new Promise(resolve=>{
 let last=null,elapsed=0;
 function run(t){
   if(last!==null)elapsed+=Math.min(Math.max(0,t-last),120);
   last=t;
   const s=motion||signal?.aborted||document.hidden?1:Math.min(1,elapsed/duration);
   step(s);
   if(s<1)requestAnimationFrame(run);else resolve()
 }
 requestAnimationFrame(run)
})}
const mixView=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),s:Math.exp(lerp(Math.log(a.s),Math.log(b.s),t))});
const flight=window.__ptxPaint?import('../lab/transitions/astra/flight.mjs').catch(()=>null):null;
async function matchedMove(old,fresh,start,end,reverse,id,door=false){
 projectAir();
 const bridge=window.__ptxPaint,api=await flight;
 const bounds=(im,v)=>[W/2-v.x*v.s,H/2-v.y*v.s,im.width*v.s];
 if(!api)return;
 const target=reverse?old:fresh;
 function stage(){
   draw(target,reverse?start:end);
   target.style.opacity=1;target.style.filter='';
   mountPlate(target);
 }
 try{
   await api.fly({host:world,old:old.motionPlate||old,fresh:fresh.motionPlate||fresh,
     from:bounds(old,start),to:bounds(fresh,end),id,reverse,door,stage,
     calm:motion||bridge.still()||bridge.light()});
 }catch{/* An optional effect never owns navigation. */}
}
async function travel(next){
 if(busy||next===place)return;
 restoration?.stop();refinement?.abort();
 busy=true;let entering=next!=='city',district=entering?next:place,d=D[district],m=d.match,from=place;
 if(entering)cityView={...view};const c=entering?view:constrain(cityView||reset('city'),'city'),dst=entering?reset(next):view;
 let ci=await load('city'),di=await load(district);try{await Promise.all([ci.decode(),di.decode()])}catch(e){if(!di.naturalWidth||!ci.naturalWidth){drop(entering?district:'city');busy=false;message('Scene unavailable · try again');return}}
 world.classList.add('depart');head.hidden=true;rail.hidden=true;info.hidden=true;$('hint').classList.remove('on');
 const [ux,uy]=screen(dst,...m.district),sx=clamp(ux,W*.18,W*.82),sy=clamp(uy,H*.18,H*.82),ratio=m.districtSpan/m.citySpan;
 const q0=dst.s*ratio;
 const cityMin=camera.requiredAt(...m.city,sx,sy,2896,1448,W,H);
 const districtMin=camera.requiredAt(...m.district,sx,sy,1774,887,W,H)*ratio;
 const q=Math.max(q0,cityMin*1.035,districtMin*1.035);
 const incoming={s:q/ratio,x:m.district[0]-(sx-W/2)*ratio/q,y:m.district[1]-(sy-H/2)*ratio/q};
 const match={s:q,x:m.city[0]-(sx-W/2)/q,y:m.city[1]-(sy-H/2)/q};
 if(!entering)di=departing(di);
 const painted=window.__ptxPaint?.district?.(district);
 if(!painted)plates.replaceChildren(ci,di);
 const render=t=>{
 const phase=entering?t:1-t,move=smooth(phase/.6),fade=smooth((phase-.51)/.24);
 let camera=mixView(c,match,move),a=(rotation&&!motion?m.rollDegrees:0)*Math.pow(Math.sin(Math.PI*phase),2);
 draw(ci,camera,a);draw(di,mixView(incoming,dst,smooth((phase-.67)/.33)),a);di.style.opacity=fade;ci.style.opacity=1;
 const blur=2.7*Math.sin(Math.PI*fade);ci.style.filter=blur>.03?'blur('+Math.min(3,blur/camera.s)+'px)':'';
 };
 if(painted)await matchedMove(ci,di,c,dst,!entering,district);
 else {render(0);await tween(1140,render);}
 place=next;active=null;prior=null;view=constrain(entering?dst:c);frame=entering?di:ci;mountPlate(frame);frame.style.opacity=1;frame.style.filter='';ci.style.filter='';world.classList.remove('depart');visible=true;update();busy=false;
 if(!entering)drop(district);else drop('city');
 if(entering&&mobile()&&firstVisit&&!painted){message('Pan to explore · Tap an emblem or a name');firstVisit=false}
}
async function glide(to,duration=650){
 busy=true;let start=view;to=constrain(to);
 if(window.__ptxPaint?.supports(active)){
   const bridge=window.__ptxPaint,ctrl=new AbortController();
   const finish=e=>{
     if(e.type==='keydown'&&e.key!=='Escape')return;
     if(!e.target.closest?.('a')){e.stopImmediatePropagation();e.preventDefault()}
     ctrl.abort()
   };
   for(const type of ['pointerdown','keydown'])addEventListener(type,finish,{capture:true,signal:ctrl.signal});
   if(!motion&&!bridge.still()&&!bridge.light())
     await tween(duration,t=>{view=mixView(start,to,smooth(t));draw(frame,view);position()},ctrl.signal);
   ctrl.abort();view=to;draw(frame,view);busy=false;position();return
 }
 await tween(duration,t=>{view=mixView(start,to,smooth(t));draw(frame,view);position()});view=to;busy=false;position()
}

let entryMode=false,under=null;
function hero(id){
 const t=reset(place),p=P[id],dest=p.exterior.focus;
 return constrain({s:t.s,x:mobile()?dest[0]:887,y:443.5});
}
const warming=new Set();
function warmRoom(id){
 const bridge=window.__ptxPaint;
 if(!bridge?.supports(id)||bridge.light()||navigator.onLine===false||bridge.hasRoom(id)||warming.has(id))return;
 warming.add(id);
 import('./interiors/media.mjs').then(m=>m.warmThreshold(id,'high').catch(()=>m.warmThreshold(id))).then(blob=>bridge.warm(id,blob)).catch(()=>{}).finally(()=>warming.delete(id));
}
function readyDoor(id){
 const bridge=window.__ptxPaint;
 if(!bridge?.supports(id))return;
 bridge.prepare(id,frame);
 warmRoom(id);
}
async function landing(id,leaving=false){
 if(busy)return;
 restoration?.stop();refinement?.abort();
 busy=true;
 const p=P[id],d=D[place],start=leaving?(prior||reset(place)):{...view},end=leaving?{...view}:hero(id);
 if(!leaving)warmRoom(id);
 let old=await load(place),fresh=await load(id);
 if(!leaving){prior={...start};entryMode=false;under=null}
 try{await Promise.all([old.decode(),fresh.decode()])}catch(e){
 if(!fresh.naturalWidth||!old.naturalWidth){drop(leaving?place:id);busy=false;message('Entrance unavailable · try again online');return}
 }
 world.classList.add('depart');info.hidden=true;rail.hidden=true;head.hidden=true;$('hint').classList.remove('on');
 const [ax,ay]=p.focus,[bx,by]=p.exterior.match,[ex,ey]=screen(end,bx,by),sx=clamp(ex,W*.18,W*.82),sy=clamp(ey,H*.19,H*.8);
 const zf=Math.max(end.s,sx/bx,sy/by,(W-sx)/(1774-bx),(H-sy)/(887-by));
 const closeAt={x:bx-(sx-W/2)/zf,y:by-(sy-H/2)/zf,s:zf};
 const zoom=Math.max(start.s*1.2,zf*p.exterior.ratio,1.035*Math.max(sx/ax,sy/ay,(W-sx)/(1774-ax),(H-sy)/(887-ay)));
 const through={x:ax-(sx-W/2)/zoom,y:ay-(sy-H/2)/zoom,s:zoom};
 if(leaving)fresh=departing(fresh);else {old=departing(old);window.__ptxPaint?.prepare(id,fresh)}
 if(!window.__ptxPaint?.supports(id))plates.replaceChildren(old,fresh);
 function paintLanding(t){
 const phase=leaving?1-t:t,move=smooth(phase/.59),fade=smooth((phase-.46)/.27),adjust=smooth((phase-.61)/.39);
 const a=(rotation&&!motion?p.exterior.rollDegrees:0)*Math.sin(Math.PI*phase)**2;
 const zoomed=mixView(start,through,move);
 draw(old,zoomed,a);draw(fresh,mixView(closeAt,end,adjust),a);fresh.style.opacity=fade;old.style.opacity=1;
 let blur=Math.sin(Math.PI*fade);old.style.filter=blur>.05?'blur('+Math.min(3,blur*3/zoomed.s)+'px)':'';
 }
 if(window.__ptxPaint?.supports(id))await matchedMove(old,fresh,start,end,leaving,id);
 else {paintLanding(0);await tween(1040,paintLanding);}
 active=leaving?null:id;view=constrain(leaving?start:end);frame=leaving?old:fresh;frame.style.opacity=1;
 mountPlate(frame);old.style.filter='';fresh.style.filter='';world.classList.remove('depart');
 if(leaving){prior=null;drop(id)}
 else readyDoor(id);
 entryMode=false;under=null;visible=true;update();busy=false;
}
async function focusPillar(id){if(busy||!P[id]||P[id].district!==place)return;if(active===id)return openEntry();if(active)await leavePillar();await landing(id);recordHistory()}
async function leavePillar(){if(!active||busy)return;await landing(active,true)}
function pillarView(p){
 const [x,y]=p.exterior.focus,side=H<=540&&W>640;
 let s=Math.min(Math.max(base(place)*1.43,view.s),Math.max(2.5,base(place)*4));
 if(!side)s=Math.min(base(place)*2.9,Math.max(s,Math.min(280,H*.42)/Math.max(50,887-y)));
 return constrain({s,x:x-(side?(x>887?1:-1)*W*.19/s:0),y:y+(H*.128)/s})
}
async function approachDoor(reverse){
 busy=true;
 const k=active,start=reverse?(under||hero(k)):{...view},end=reverse?{...view}:pillarView(P[k]);
 if(!reverse)under=start;
 const im=departing(frame);
 world.classList.add('depart');info.hidden=rail.hidden=head.hidden=true;
 try{await matchedMove(im,im,start,end,reverse,k,true)}
 finally{
   view=reverse?start:end;entryMode=!reverse;
   if(reverse)under=null;
   world.classList.remove('depart');busy=false;update();recordHistory();
 }
}
async function openEntry(){
 if(!active||entryMode||busy)return;
 if(window.__ptxPaint?.supports(active))return approachDoor(false);
 under={...view};entryMode=true;visible=true;update();await glide(pillarView(P[active]),470);recordHistory();
}
async function closeEntry(){
 if(!active||!entryMode||busy)return;
 if(window.__ptxPaint?.supports(active))return approachDoor(true);
 entryMode=false;let to=under||hero(active);under=null;update();await glide(to,360);recordHistory()
}

async function go(id,pid,entry=false){if(busy||routing||id!=='city'&&!D[id]||pid&&P[pid]?.district!==id)return;routing=true;try{if(drawer.open)drawer.close();if(active)await leavePillar();visible=true;if(place!=='city'&&place!==id)await travel('city');if(place!==id)await travel(id);if(pid&&place===id){await focusPillar(pid);if(entry&&active===pid)await openEntry()}}finally{routing=false;recordHistory()}}
async function back(){if(busy)return;if(entryMode)await closeEntry();else if(active)await leavePillar();else if(place!=='city')await travel('city');else{visible=true;update();await glide(reset('city'),450)}recordHistory()}
async function action(cmd){
 if(busy)return;
 if(cmd.startsWith('go/'))return go(cmd.slice(3));
 if(cmd==='entry')return openEntry();if(cmd.startsWith('see/'))return focusPillar(cmd.slice(4));
 if(cmd==='layers'){if(entryMode)await closeEntry();visible=!visible;update();if(!visible)message('Press L or use the directory to show emblems');return}
 if(cmd==='home'){if(here()&&visible){message('Select a district to enter');return}return back()}
 openDirectory(cmd==='search'&&finderPreview?'finder':cmd)
}
function rememberLaunch(id){if(!finderPreview)return;const state=finder.launch(finder.read(localStorage,atlas),id,atlas);if(!finder.write(localStorage,state,atlas))message('Launch history could not be saved');}
function openDestination(id){const p=P[id],r=finder.route(p);if(!r.href)return;rememberLaunch(id);finderNavigating=true;drawer.close();location.assign(r.href);}
function drawFinder(){
 const rows=$('rows');rows.replaceChildren();const state=finder.read(localStorage,atlas),q=query.value.trim();
 function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;}
 function group(label,ids){if(!ids.length)return;rows.append(el('h2','finder-group',label));for(const id of ids){const p=P[id],r=finder.route(p);const wrap=el('div','finder-row');wrap.dataset.destination=id;const b=el('button','finder-primary');b.type='button';b.dataset.finderResult=id;
 const title=el('span','finder-name',p.name),meta=el('small','finder-kind',r.kind==='protected'?'Protected · external':r.kind==='placeholder'?'Placeholder · not built':r.kind==='app'?'Open application':'Planned · entrance only');
 const text=el('span','finder-label');text.append(title,meta);b.innerHTML=icon(p);b.append(text);b.onclick=()=>{if(r.href)openDestination(id);else{finderNavigating=true;go(p.district,id,true);}};wrap.append(b);
 const explore=el('button','finder-side','Explore');explore.type='button';explore.setAttribute('aria-label','Explore '+p.name+' entrance');explore.onclick=()=>{finderNavigating=true;go(p.district,id,true);};wrap.append(explore);
 if(r.href){const pinned=state.pins.includes(id),pin=el('button','finder-side finder-pin',pinned?'★':'☆');pin.type='button';pin.setAttribute('aria-pressed',String(pinned));pin.setAttribute('aria-label',(pinned?'Unpin ':'Pin ')+p.name);pin.onclick=()=>{const n=finder.togglePin(finder.read(localStorage,atlas),id,atlas);if(!n.ok){$('finder-status').textContent=n.error;return;}if(!finder.write(localStorage,n.state,atlas)){$('finder-status').textContent='Pin could not be saved.';return;}drawFinder();const next=[...rows.querySelectorAll('.finder-row')].find(x=>x.dataset.destination===id)?.querySelector('.finder-pin');next?.focus();};wrap.append(pin);}
 rows.append(wrap);}}
 if(!q){
  const intro=el('div','finder-intro');intro.append(el('p','eyebrow','YOUR WAY INTO THE CITY'),el('p','copy','Find an application directly, or explore its entrance. Pins and recent launches stay on this device.'));
  const home=el('button','finder-home','Home · Hearth');home.type='button';home.onclick=()=>{finderNavigating=true;go('hearth-district','hearth',true);};intro.append(home);
  intro.append(el('h2','finder-group','Continue'),el('p','copy','No verified unfinished task is connected yet. Recent launches do not imply unfinished work.'));rows.append(intro);
  group('Pinned · '+state.pins.length+'/3',state.pins);group('Recent launches',state.recents.slice(0,5).map(x=>x.destinationId));
 }
 const matches=finder.search(atlas,q);for(const d of matches)group(d.name,d.ids);
 if(!matches.length)rows.append(el('p','copy','No matching destinations. Try a name or district.'));
 const utils=[['Classic deck','legacy.html'],['Calendar & focus','legacy.html#/time'],['System, backup & settings','legacy.html#/system']].filter(([name])=>!q||name.toLowerCase().includes(q.toLowerCase()));
 if(utils.length){rows.append(el('h2','finder-group','Utilities'));for(const [name,url] of utils){const b=el('button','finder-primary',name);b.type='button';b.dataset.finderResult='utility';b.onclick=()=>{finderNavigating=true;drawer.close();location.assign(url);};rows.append(b);}}
 $('finder-status').textContent=q?matches.reduce((n,d)=>n+d.ids.length,0)+' destinations':'42 destinations · route-only preview';
}
/* search also reads each pillar's own name and what it is for from pillars.json (22 Dec 2026: "insurance" found nothing, though Aegis is Insurance & Cover) */
let WORDS=null;function words(id){if(WORDS===null){WORDS={};fetch('pillars.json').then(r=>r.json()).then(j=>{for(const p of j.pillars||[])WORDS[p.id]=[p.name,p.shortName,p.what].join(' ');if(drawer.open)drawRows()}).catch(()=>{})}return WORDS[id]||''}
function drawRows(){
 if(drawerMode==='finder'){drawFinder();return;}
 const rows=$('rows');rows.replaceChildren();const q=query.value.trim().toLowerCase();
 function add(name,g,tail,f,sub=''){const b=document.createElement('button');b.className=sub;b.innerHTML=icon(g)+'<span>'+name+'</span><b>'+tail+'</b>';b.onclick=f;rows.append(b)}
 function toggle(label,value,cb){const l=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.checked=value;box.onchange=()=>cb(box.checked);l.append(box,document.createTextNode(label));rows.append(l)}
 if(place==='city' && window.FirstFire && window.FirstFireScene && 'replay the first fire'.includes(q)){
 add('Replay The First Fire','M4 10a8.2 8.2 0 1 1 1 6M4 4v6h6M10 8l6 4-6 4Z',motion?'Still':'',()=>{drawer.close();if(!window.FirstFire.play({city:frame,camera:()=>view,manual:true,reduced:motion}))message('Intro unavailable')});
 }
 if(window.HubAccess?.role==='owner'){
   const access=window.HubAccess;
   for(const [kind,title] of [['kin','Share Kin'],['fort','Share the Fort']]){
     if(q&&!title.toLowerCase().includes(q))continue;
     add(title,'arrow',kind==='kin'?'All of Kin':'Local game',async()=>{
       const url=access.share(kind);
       if(!url)return access.lock();
       if(navigator.share){
         try{await navigator.share({title:kind==='kin'?'Kin':'The Fort',url});return;}
         catch(error){if(error.name==='AbortError')return;}
       }
       try{await navigator.clipboard.writeText(url);drawer.close();message('Guest link copied · '+(kind==='kin'?'All of Kin':'Local Fort game'));}
       catch{window.prompt('Copy this guest link',url);}
     });
   }
   if(!q||'lock now'.includes(q))add('Lock now','adjust','This browser',access.lock);
 }
 if(lantern&&'home · hearth'.includes(q))add('Home · Hearth',P.hearth.path,'↗',()=>{drawer.close();return go('hearth-district','hearth')});
 const utilities=[['Classic deck','home','legacy.html'],['Calendar, deadlines & focus','list','legacy.html#/time'],['Midas Ledger (protected)','adjust','https://jpavia10.github.io/midas-ledger/'],['System, backup, privacy & settings','adjust','legacy.html#/system']];
 for(const [name,g,href] of utilities)if(!q||name.toLowerCase().includes(q))add(name,g,'↗',()=>location.assign(href));
 if(!q){if(place!=='city')add('Return to city','home','↗',()=>go('city'));
 add('Recenter view','target','0',async()=>{drawer.close();if(entryMode)await closeEntry();await glide(active?hero(active):reset(place))});
 toggle('Show emblems',visible,v=>{visible=v;update()});
 if(drawerMode==='settings'){
 toggle('Show names when space allows',zoomLabels,v=>{zoomLabels=v;position()});
 toggle('Slight camera rotation',rotation,v=>rotation=v);
 toggle('Reduce motion',motion,v=>{motion=v;projectAir();lantern?.project();living?.project()});
 if(!labCandidate&&!params.has('hearth-light')){
   add(livingEnabled?'Turn off city motion and sound':'Living city','adjust',livingEnabled?'Off':'Explore',()=>{
     const url=new URL(location.href);
     url.searchParams.delete('light');
     if(livingEnabled)url.searchParams.set('living','off');else url.searchParams.delete('living');
     location.assign(url);
   });
   if(living){
     const c=living.controls,snap=c.snapshot();
     const summary=document.createElement('p');summary.className='copy';
     summary.textContent='Light · '+snap.variant+' · '+(snap.timeMode==='preview'?'artistic preview':snap.source);
     rows.append(summary);
     add(c.isAudible()?'Mute city sounds':'Listen to the city','layers','',()=>{
       const wasOn=c.isAudible(),on=c.toggleSound();drawer.close();living.project();
       message(on?'City sounds on':wasOn?'Sound off':'Sound unavailable here');
     });
     for(const [value,label] of [['','Local clock'],['dawn','Dawn'],['day','Day'],['dusk','Dusk'],['night','Night'],['rain','Rain'],['snow','Snow']]){
       add(label,'adjust',value?'Preview':'',()=>{
         c.choose(value);drawer.close();living.project();
         if(active){info.querySelector('[data-room]')?.remove();roomLink(P[active])}
       });
     }
   }
 }
 add('Fit screen · pan to explore','layers','',async()=>{drawer.close();if(entryMode)await closeEntry();await glide(active?hero(active):reset(place))});
 const msg=document.createElement('p');msg.className='copy';msg.textContent='Drag to pan. Pinch or scroll to zoom. Select a district, then a landmark, then the emblem at the entrance. Escape takes you back. D opens the directory. L toggles emblems. The arrow keys move the view.';rows.append(msg);
 add('Browse the city','list','9 districts',()=>openDirectory('menu'));return;
 }
 add('View settings','adjust','',()=>openDirectory('settings'));
 if(drawerMode==='menu')add('Browse every pillar','list','42',()=>openDirectory('book'));
 }
 let n=0;
 /* the Fort is a game inside Mythos, not a pillar: name it and it opens at once (21 Dec 2026) */
 if(q.length>2&&(['fort','castle','island'].some(w=>w.startsWith(q))||(q.length>4&&'the fort'.startsWith(q)))){n++;add('The Fort',P.mythos,'Mythos ↗',()=>{drawer.close();location.assign('pillars/mythos/fort/')},'sub')}
 for(let d of atlas.districts){
 const group=d.name.toLowerCase().includes(q),hit=d.pillars.filter(id=>{let p=P[id];const hay=[p.name,p.id,p.registryName,p.description,p.landmark,words(id)].join(' ').toLowerCase();return group||q.split(/\s+/).filter(Boolean).every(w=>hay.includes(w))});
 if(hit.length===0)continue;
 n++;add(d.name,d,d.pillars.length+'  ›',()=>go(d.id),'section');
 if(drawerMode!=='menu'||q)for(let id of hit){let p=P[id];add(p.name,p,p.route?'›':p.placeholderRoute?'Placeholder':'Planned',()=>go(d.id,id),'sub')}
 }
 if(!n&&!rows.children.length)rows.textContent='No matching places. Try another name.'
}
function openDirectory(kind='menu'){
 if(busy||routing||window.FirstFire?.active||$('atlas-shell').inert||document.getElementById('pk-lock'))return;
 if(kind==='finder'&&!finderPreview)kind='search';
 if(!drawer.open){finderReturn=document.activeElement;finderNavigating=false;}
 drawerMode=kind;drawer.classList.toggle('finder-mode',kind==='finder');query.value='';query.hidden=kind==='settings';$('finder-status').hidden=kind!=='finder';$('heading').textContent=kind==='finder'?'City Finder':kind==='settings'?'View settings':kind==='menu'?'The nine districts':'Pillar directory';
 drawRows();if(!drawer.open)drawer.showModal();drawer.scrollTop=0;if(kind==='search'||kind==='finder')query.focus();else $('close').focus()
}
query.oninput=drawRows;$('close').onclick=()=>drawer.close();drawer.addEventListener('click',e=>{if(e.clientX<drawer.getBoundingClientRect().left)drawer.close()});
$('back').onclick=back;$('catalog').onclick=()=>openDirectory(finderPreview?'finder':'menu');$('labels').onclick=()=>action('layers');
if(finderPreview){$('catalog').title='City Finder';$('catalog').setAttribute('aria-label','City Finder');finderButton.onclick=()=>openDirectory('finder');}
drawer.addEventListener('close',()=>{if(drawerMode==='finder'&&!finderNavigating){const target=finderReturn;if(target?.isConnected&&target.getClientRects().length)target.focus({preventScroll:true});else world.focus({preventScroll:true});}finderReturn=null;});
drawer.addEventListener('keydown',e=>{if(drawerMode!=='finder')return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();drawer.close();return;}const list=[...$('rows').querySelectorAll('[data-finder-result]')];const index=list.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const i=index<0?(e.key==='ArrowDown'?0:list.length-1):Math.max(0,Math.min(list.length-1,index+(e.key==='ArrowDown'?1:-1)));list[i]?.focus();}else if(e.key==='Enter'&&document.activeElement===query){e.preventDefault();list[0]?.click();}});
function refocus(x,y,s,orig=view){
 const px=orig.x+(x-W/2)/orig.s,py=orig.y+(y-H/2)/orig.s;
 s=clamp(s,base(place),maxZoom(place));
 paint({s,x:px-(x-W/2)/s,y:py-(y-H/2)/s})
}
function paint(p){view=constrain(p);draw(frame,view);position()}
function hit(x,y){
 const u=view.x+(x-W/2)/view.s,v=view.y+(y-H/2)/view.s;if(!visible)return;
 if(active){let [a,b,x1,y1]=P[active].exterior.hitRect;if(!entryMode&&u>=a&&u<=a+x1&&v>=b&&v<=b+y1)openEntry();return}
 if(place==='city'){
 let best=null,dist=Infinity;
 for(let d of atlas.districts){
 let [a,b]=d.match.city,[c,f]=d.labelCenter;
 let r=Math.min(Math.hypot((u-a)/(d.match.citySpan*.64+28),(v-b)/100),Math.hypot((u-c)/103,(v-f+26)/43));
 if(r<=1&&r<dist){dist=r;best=d.id}
 }
 if(best)go(best)
 }else if(!active){
 for(let id of D[place].pillars){let [a,b,w,h]=P[id].hitRect;if(u>=a&&u<=a+w&&v>=b&&v<=b+h){focusPillar(id);break}}
 }
}
const pointers=new Map();let pan=null,moved=false,target=null;
function startPan(){
 let p=[...pointers.values()],a=p[0],b=p[1]||a;
 pan={x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),orig:{...view}}
}
world.addEventListener('pointerdown',e=>{
 if(busy||e.button!==0)return;
 const b=e.target.closest('[data-go]');if(!pointers.size){moved=false;target=b?b.dataset.go:null}else moved=true;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});world.setPointerCapture(e.pointerId);startPan();
});
world.addEventListener('pointermove',e=>{
 if(busy||!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 let p=[...pointers.values()],a=p[0],b=p[1]||a,x=(a.x+b.x)/2,y=(a.y+b.y)/2,o=pan.orig;
 if(!moved&&Math.hypot(x-pan.x,y-pan.y)<6)return;moved=true;world.classList.add('drag');
 let s=clamp(pan.d?o.s*Math.hypot(a.x-b.x,a.y-b.y)/pan.d:o.s,base(place),maxZoom(place));
 paint({s,x:o.x+(pan.x-W/2)/o.s-(x-W/2)/s,y:o.y+(pan.y-H/2)/o.s-(y-H/2)/s})
});
function release(e){
 if(!pointers.delete(e.pointerId))return;
 if(pointers.size){startPan();return}
 world.classList.remove('drag');if(!moved&&e.type==='pointerup'&&!busy){if(target)action(target);else hit(e.clientX,e.clientY)}
}
world.addEventListener('pointerup',release);world.addEventListener('pointercancel',release);
world.addEventListener('click',e=>{if(e.detail===0){const b=e.target.closest('[data-go]');if(b)action(b.dataset.go)}});
world.addEventListener('wheel',e=>{e.preventDefault();if(busy)return;refocus(e.clientX,e.clientY,view.s*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)))},{passive:false});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||drawer.open||$('sky-settings')?.open||busy||routing||window.FirstFire?.active||$('atlas-shell').inert||document.getElementById('pk-lock')||e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;
 let k=e.key.toLowerCase();
 if(finderPreview&&(e.ctrlKey||e.metaKey)&&!e.altKey&&k==='k'){e.preventDefault();openDirectory('finder');return;}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='escape')back();else if(k==='d')openDirectory();else if(k==='/'){e.preventDefault();openDirectory(finderPreview?'finder':'search')}
 else if(k==='l')action('layers');else if(k==='0')glide(active?hero(active):reset(place));else if(k==='+'||k==='='||k==='-')refocus(W/2,H/2,view.s*(k==='-'?.8:1.25));
 else if(k.startsWith('arrow')){e.preventDefault();let h=88/view.s;paint({...view,x:view.x+(k==='arrowright'?h:k==='arrowleft'?-h:0),y:view.y+(k==='arrowdown'?h:k==='arrowup'?-h:0)})}
});
/* The whole way to the Fort in one tap (Joseph, 23 Dec 2026: "a button on the Prometheus Hub homepage that brings me through the transitions from the homepage to the district, to the step inside the theater,
   to step inside the storyteller arch ... So I can not have to click all these buttons every time I want to open the game"). Every step is the one he would take himself, one after the other; the room does the
   last two (interiors/room.mjs, way=fort). A tap anywhere on the way goes straight in. */
const way=$('way-fort'),FORT='pillars/mythos/fort/';let onWay=false;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function toFort(){
 if(busy||routing||onWay||window.FirstFire?.active)return;
 if(motion){location.assign(FORT);return}
 onWay=true;way.classList.add('on');way.querySelector('span').textContent='Skip';
 let left=false;const straight=e=>{if(left||e.type==='keydown'&&!['Escape','Enter',' '].includes(e.key))return;left=true;e.preventDefault();e.stopImmediatePropagation();location.assign(FORT)};
 const ctrl=new AbortController();setTimeout(()=>{if(onWay)for(const t of ['pointerdown','keydown'])addEventListener(t,straight,{capture:true,signal:ctrl.signal})},250);
 addEventListener('pagehide',()=>{ctrl.abort();onWay=false;way.classList.remove('on');way.querySelector('span').textContent='Play the Fort'},{once:true});
 try{
  await go('theatre','mythos',true);
  let step=null;for(let i=0;i<16&&!left&&!(step=active==='mythos'&&entryMode&&!busy&&info.querySelector('[data-room]'));i++)await pause(120);
  if(left)return;if(!step){location.assign(FORT);return}
  await pause(420);if(left)return;const url=new URL(step.href);url.searchParams.set('way','fort');step.href=url.href;ctrl.abort();step.click();
 }catch{if(!left)location.assign(FORT)}
}
if(way){way.onclick=toFort;way.hidden=false}/* the lab opens this viewer without the button */
let resizeTimer;function adapt(){if(busy){resizeTimer=setTimeout(adapt,100);return}
 const oldW=W,oldH=H;W=innerWidth;H=innerHeight;
 const adaptView=(p,k)=>p?camera.resize(p,...size(k),oldW,oldH,W,H,maxZoom(k)):p;
 view=adaptView(view,place);cityView=adaptView(cityView,'city');prior=adaptView(prior,place);under=adaptView(under,place);update()}
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(adapt,90)});
let routing=false,restoring=false,pendingHistory=null;
/* D3: the route also lives in the URL (?place=&pillar=&entry=1, safe IDs
   only) so refresh, share and app-return reconstruct the place, not just
   history.state. Precedence: URL > history.state > session mirror (the
   pillar-app return path links to plain /). arrival=play never restores
   from the mirror, so an explicit First Fire replay starts on the city. */
const deepLink=await import('./deep-link.mjs').catch(()=>null);
function historyState(){return {prometheusAtlas:2,place,pillar:active,entry:entryMode}}
function routeUrl(){return deepLink?deepLink.serializeSearch(historyState(),location.search):location.search}
function historyUrl(search=routeUrl()){return deepLink?deepLink.historyUrl(location.pathname,search):location.pathname+search}
function rememberRoute(){if(!deepLink)return;try{const stored=deepLink.toStored(historyState());if(stored)sessionStorage.setItem(deepLink.STORAGE_KEY,stored);else sessionStorage.removeItem(deepLink.STORAGE_KEY)}catch(e){}}
function recordHistory(){if(restoring||routing)return;const old=history.state,n=historyState(),url=routeUrl();rememberRoute();if(old?.prometheusAtlas===2&&old.place===n.place&&old.pillar===n.pillar&&old.entry===n.entry&&location.search===url)return;history.pushState(n,'',historyUrl(url))}
const saved=history.state;
async function restoreHistory(s){
 if(busy||routing){pendingHistory=s||{};return}
 const route=deepLink?deepLink.validateRoute(s,atlas):null;
 const next=route&&D[route.place]?route.place:'city';
 const pid=next!=='city'&&P[route?.pillar]?.district===next?route.pillar:null;
 restoring=true;try{
   if(next===place&&pid===active){if(active&&route?.entry&&!entryMode)await openEntry();else if(active&&!route?.entry&&entryMode)await closeEntry()}
   else if(next===place&&!pid&&active){await leavePillar()}
   else await go(next,pid,!!route?.entry);
 }finally{restoring=false;rememberRoute();history.replaceState(historyState(),'',historyUrl())}
}

const urlRoute=deepLink?deepLink.parseSearch(location.search,atlas):null;
const stateRoute=deepLink?deepLink.fromState(saved,atlas):null;
let mirrorRoute=null;
if(deepLink&&new URLSearchParams(location.search).get('arrival')!=='play'){try{mirrorRoute=deepLink.fromStored(sessionStorage.getItem(deepLink.STORAGE_KEY),atlas)}catch(e){}}
const initialRoute=urlRoute||stateRoute||mirrorRoute;
// Return directly to the actual door. Do not replay three unseen journeys
// under the room, or fetch the city and district just to throw them away.
if(initialRoute?.entry&&window.__ptxPaint?.supports(initialRoute.pillar)){
 place=initialRoute.place;active=initialRoute.pillar;entryMode=true;
 prior=reset(place);under=hero(active);view=under;view=pillarView(P[active]);
 const arrival=window.__ptxPaint.move||window.__ptxPaint.restored;
 const door=arrival?.door;
 if(door){const s=door[2]/1774;view=constrain({s,x:(W/2-door[0])/s,y:(H/2-door[1])/s})}
 warmRoom(active);
 const preview=arrival?.other;
 if(preview){
   const k=active,im=new Image();
   im.src=preview;im.alt=P[k].name;im.className='plane';im.dataset.tier='preview';
   im.style.width='1774px';im.style.height='887px';im.width=1774;im.height=887;
   try{
     await im.decode();art[k]=im;
   }catch{/* Corrupt preview: use the verified normal path. */}
 }
 frame=await load(active);await frame.decode();plates.append(frame);update();
 readyDoor(active);
}else{
 frame=await load(place);plates.append(frame);view=reset(place);update();await frame.decode();
 if(initialRoute&&(initialRoute.place!=='city'||urlRoute))await restoreHistory({prometheusAtlas:2,...initialRoute});
}
history.replaceState(historyState(),'',historyUrl());rememberRoute();
window.addEventListener('popstate',e=>restoreHistory(deepLink?(deepLink.fromState(e.state,atlas)||deepLink.parseSearch(location.search,atlas)||{place:'city'}):e.state));
setInterval(()=>{if(pendingHistory!==null&&!busy&&!routing){const s=pendingHistory;pendingHistory=null;restoreHistory(s)}},100);
$('atlas-shell').inert=false;$('atlas-boot').hidden=true;
const restored=window.__ptxPaint?.restored;
if(restored)requestAnimationFrame(()=>requestAnimationFrame(restored.clear));
if(new URLSearchParams(location.search).get('worlds')==='preview'){
 import('./restoration.mjs').then(({attach})=>{
  restoration=attach({
   current:()=>({id:active||place,base:frame,moving:busy||routing||restoring}),
   present:im=>{
     im.className='plane';im.alt='';im.setAttribute('aria-hidden','true');
     im.width=frame.width;im.height=frame.height;im.style.cssText=frame.style.cssText;
     im.dataset.restored=active||place;
     plates.append(im);
     if(!motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
       im.animate([{opacity:0},{opacity:1}],{duration:340,easing:'ease-out'});
     lantern?.project();
   }
  });
  restoration.consider();
  window.addEventListener('pagehide',e=>{if(!e.persisted)restoration.release();});
 }).catch(()=>{document.documentElement.dataset.restoration='fallback';});
}
// Isolated lighting preview. Only after the standard city unlock.
const artVariant=new URLSearchParams(location.search).get('hearth-light');
if(artVariant!==null){
 const status=document.documentElement.dataset;
 status.hearthLight='loading';
 import('./lantern/preview.mjs').then(({preview})=>{
  lantern=preview({root:world,initial:artVariant,emblem:icon(P.hearth),
    readView:()=>({id:active||place,plate:plates.querySelector('[data-restored]')||frame,view,w:W,h:H,show:visible&&!entryMode,reduced:motion}),
    home:()=>go('hearth-district','hearth'),openApp:()=>{if(!busy&&!routing&&P.hearth.route)location.assign(P.hearth.route)}});
  status.hearthLight='ready';
 }).catch(()=>{status.hearthLight='failed';/* The original map, directory and pins remain usable. */});
}
// Single read-only camera seam for the lab and default living city.
if(sharedPreview){
 window.__ptxAtlasView=Object.freeze({root:world,readView:()=>({id:active||place,plate:plates.querySelector('[data-restored]')||frame,view:{...view},w:W,h:H,reduced:motion,show:!world.classList.contains('depart')&&!$('atlas-shell').inert&&!window.FirstFire?.active})});
 window.dispatchEvent(new CustomEvent('ptx:atlas-ready'));
 if(livingEnabled){
   import('../lab/integration/city-host.mjs').then(({bootAtlas})=>{

     let wanted,loading;
     // Decode off-screen, retain the fixed logical camera and never change
     // plates in the middle of an arrival, transition or restoration preview.
     living=bootAtlas(async url=>{
       wanted=url;
       if(!original||place!=='city'||busy||routing||window.FirstFire?.active||restoration||
          (url?frame.getAttribute('src')===url:frame===original)||loading===url)return;
       const fresh=url?original.cloneNode(false):original;
       if(url){fresh.src=url;delete fresh.dataset.lettered;}
       loading=url;
       try{
         await fresh.decode();
         if(wanted!==url||place!=='city'||busy||routing||window.FirstFire?.active||restoration||
            fresh.naturalWidth!==2*fresh.naturalHeight||document.hidden||$('pk-lock'))return;
         const previous=frame;
         fresh.style.cssText=previous.style.cssText;
         art.city=frame=fresh;
         plates.replaceChildren(previous,fresh);
         if(!motion&&fresh.animate){
           const fade=fresh.animate([{opacity:0},{opacity:1}],{duration:1200,easing:'ease-in-out'});
           await fade.finished.catch(()=>{});
         }
         if(frame===fresh&&!busy&&place==='city')plates.replaceChildren(fresh);
       }catch{}finally{if(loading===url)loading=undefined;}
     });
   }).catch(()=>{world.dataset.sharedAtmosphere='unavailable';message('Original lighting · effects unavailable')});
   import('./interiors/registry.mjs').then(({ROOM_IDS})=>{
     roomList=ROOM_IDS;
     if(active&&!info.querySelector('[data-room]'))roomLink(P[active]);
   }).catch(()=>{ /* The original entrance and direct app stay in place. */ });
 }
}
const welcome=()=>{position();if(place==='city')refineStill('city',frame);if(sharedPreview)window.__ptxSceneProject?.();if(mobile()&&place==='city'&&!window.__ptxPaint)message('Swipe sideways to explore · Tap a district');if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{})};
if(place!=='city'||!window.FirstFire?.play({city:frame,camera:()=>view,reduced:motion,onExit:welcome}))welcome();

}catch(e){window.__ptxPaint?.restored?.clear();document.getElementById('atlas-status').textContent='City unavailable. Use the classic deck.';console.error('Atlas startup',e)}};
window.addEventListener('pk:lock',start,{once:true});if(document.readyState==='complete'&&(!localStorage.getItem('prometheus.lock.hash')||sessionStorage.getItem('prometheus.lock.open')==='1'))start();})();
