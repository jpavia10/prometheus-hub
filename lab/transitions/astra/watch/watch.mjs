// One-tap review of the actual player modules, warmed before playback.
// No private records, stored preferences, synthetic clicks or navigation notes.
import '../routes.js';
import {prime,atmosphere} from '../optics.mjs';
import {acquire,indexRows} from '../../../../city-atlas/restoration.mjs';
import {fly} from '../flight.mjs';
import {playThreshold} from '../threshold.mjs';
import {warmThreshold} from '../../../../city-atlas/interiors/media.mjs';
import {roomCamera} from '../../../../city-atlas/interiors/navigation.mjs';
import {roomFor} from '../../../../city-atlas/interiors/registry.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),frame=$('frame');
const base=new URL('../../../../',import.meta.url);
const lib=location.pathname.endsWith('/athenaeum/')||new URLSearchParams(location.search).get('to')==='athenaeum';
const requested=new URLSearchParams(location.search).get('to');
const route=!lib&&globalThis.AstraRoutes.room(requested);
const unknown=requested&&!lib&&!route&&!['cinema','dionysia'].includes(requested);
const id=route?requested:lib?'athenaeum':'dionysia',district=route?route.district:lib?'acropolis':'theatre';
const title=route?route.title:lib?'Athenaeum':'Cinema';
const names=['First Fire',lib?'Acropolis':'Theatre district',lib?'The colonnade':'The braziers',lib?'Bronze doors':'The curtain',roomFor(id).title];
const scenes=[null,district,id,id,route?'inside-'+id:lib?'folio':'projector'];
const map=[0,1,2,3,4,3,2,1,0];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const light=()=>!!(navigator.connection?.saveData||navigator.connection?.metered||/2g|3g/.test(navigator.connection?.effectiveType));
let stay=new URLSearchParams(location.search).get('stay')==='1',volume;
let i=stay?4:0,auto=!stay&&!reduced.matches&&!light(),timer,busy=false,controller,images,atlas;
const still=()=>reduced.matches||light();
$('route').textContent=title;
// Native grouped picker, reachable while the tour is running. Only a
// destination with a registered journey can appear or trigger a navigation.
function choices(){
 const select=$('destinations');
 select.replaceChildren();
 for(const area of atlas.districts){
   const group=document.createElement('optgroup');
   group.label=area.name;
   for(const key of area.pillars){
     if(!globalThis.AstraRoutes.room(key)&&!['dionysia','athenaeum'].includes(key))continue;
     group.append(new Option(atlas.pillars[key].name,key,false,key===id));
   }
   if(group.childElementCount)select.append(group);
 }
 select.disabled=false;
 select.onchange=()=>{
   const next=new URL('./',import.meta.url);
   next.searchParams.set('to',select.value);
   if(stay)next.searchParams.set('stay','1');
   location.assign(next);
 };
}
document.title='Prometheus · '+title;
$('title').textContent=title;
for(let s=0;s<8;s++)$('track').append(document.createElement('i'));
function crop(n){
 const w=innerWidth,h=innerHeight;
 const v=atlas.pillars[id].exterior.focus;
 if(n===4){const c=roomCamera(w,h,roomFor(id).entry);return [c.tx,c.ty,1774*c.s]}
 const width=n?1774:2896,height=width/2;
 const s=Math.max(w/width,h/height)*(n===3?1.43:1);
 const a=atlas.districts.find(d=>d.id===district);
 const x=n===0?width/2:n===3?v[0]:w/h>=1.35?width/2:n===1?a.match.district[0]:v[0];
 const y=n===3?v[1]+h*.128/s:height/2;
 return [Math.min(0,Math.max(w-width*s,w/2-x*s)),Math.min(0,Math.max(h-height*s,h/2-y*s)),width*s];
}
function place(img,[x,y,w]){
 img.style.cssText='position:absolute;transform-origin:0 0;left:0;top:0;width:900px;height:450px;max-width:none;transform:translate3d('+x+'px,'+y+'px,0) scale('+w/900+')';
}
function update(){
 const n=map[i];
 frame.src=images[n].src;place(frame,crop(n));
 if(!busy&&!auto)detail(n);
 frame.alt=names[n];$('title').textContent=names[n];
 $('play').setAttribute('aria-label',auto?'Pause':i===8?'Replay':'Play');
 $('play').title=$('play').getAttribute('aria-label');
 $('hold').disabled=false;
 $('hold').lastChild.textContent=i===4&&!auto?'Return to city':stay&&auto?'Staying inside':'Stay inside';
 $('hold').setAttribute('aria-pressed',String(i===4&&!auto||stay&&auto));
 if(volume&&(busy||still()||document.hidden||volume.dataset.air!==scenes[n])){volume.remove();volume=null}
 if(!busy&&!still()&&!document.hidden&&scenes[n]){
   volume??=atmosphere(stage,scenes[n]);
   if(volume){
     const [x,y,w]=crop(n);
     volume.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+w/(n===4?1100:900)+')';
   }
 }
 $('prev').disabled=busy||!i;$('next').disabled=busy||i===8;
 [...$('track').children].forEach((el,k)=>el.classList.toggle('lit',k<i));
}
function schedule(){
 clearTimeout(timer);
 if(auto&&!busy&&!document.hidden)timer=setTimeout(()=>step(stay&&i>4?-1:1),i===4?3400:i===0?840:540);
}
function inside(back,signal){
 const root=document.createElement('div'),img=new Image();
 const door=crop(3),bounds=back?crop(4):door;
 root.style.cssText='position:absolute;inset:0;overflow:hidden;z-index:4';
 img.src=images[back?4:3].src;place(img,bounds);root.append(img);stage.append(root);
 const bridge={guided:true,still,light,move:{root,img,k:id,back,door,bounds,other:images[back?3:4].src,signal,
   stop(reason){bridge.end?.(reason);root.remove()}}};
 signal.addEventListener('abort',()=>bridge.move.stop('skip'),{once:true});
 // Keep the source visible until the composited scene has its own paint.
 // Only a crossfade needs the next frame underneath from the start.
 const calm=still();
 if(calm){frame.src=images[back?3:4].src;place(frame,crop(back?3:4))}
 return playThreshold(bridge,{},calm,performance.now()).finally(()=>root.remove());
}
// Sample playback only. Never send, persist or average in the rests.
let responseTimes=[];
function beginSample(){
 let last,raf;
 const tick=t=>{
   if(last!==undefined)responseTimes.push(t-last);
   last=t;
   raf=requestAnimationFrame(tick);
 };
 raf=requestAnimationFrame(tick);
 return ()=>cancelAnimationFrame(raf);
}
function showSample(){
 if(!responseTimes.length||i!==8||busy)return;
 const ms=responseTimes.slice().sort((a,b)=>a-b);
 const at=p=>ms[Math.ceil(ms.length*p)-1].toFixed(1);
 $('gaps').textContent='Median '+at(.5)+' ms · p95 '+at(.95)+' ms · Max '+at(1)+' ms';
 $('times').hidden=false;
}
async function step(dir){
 const j=i+dir;
 if(busy||!images||j<0||j>8)return;
 if(!i)responseTimes=[];
 $('times').open=false;$('times').hidden=true;
 const stopSample=beginSample();
 refining?.abort();clearTimeout(timer);busy=true;controller=new AbortController();
 const n=map[i],m=map[j],s=Math.min(n,m),reverse=m<n,signal=controller.signal;
 document.body.classList.add('running');update();$('title').textContent=names[m];
 $('track').children[Math.min(i,j)].classList.add('now');
 try{
   if(s===3)await inside(reverse,signal);
   else await fly({host:stage,old:images[s],fresh:images[s+1],from:crop(s),to:crop(s+1),
     id:s===0?district:id,door:s===2,reverse,calm:still(),signal});
   i=j;
 }catch{auto=false;$('status').textContent='Playback interrupted. Use Next to retry.'}
 finally{$('track').querySelector('.now')?.classList.remove('now');stopSample();controller=null;busy=false;document.body.classList.remove('running')}
 if(stay&&i===4)auto=false;
 if(i===8&&!stay){auto=false;showSample()}
 update();schedule();
}
function manual(dir){if(!busy){stay=false;auto=false;clearTimeout(timer);step(dir)}}
$('prev').onclick=()=>manual(-1);$('next').onclick=()=>manual(1);
$('hold').onclick=()=>{
 if(!images)return;
 if(!busy&&i===4){
   stay=auto;auto=!auto;update();schedule();return;
 }
 // Keep travelling through the intervening views. Don't teleport to a door.
 stay=!(auto&&stay);auto=true;
 if(!busy&&i===8){i=0;$('times').hidden=true;$('times').open=false}
 if(busy){
   $('hold').lastChild.textContent=stay?'Staying inside':'Stay inside';
   $('hold').setAttribute('aria-pressed',String(stay));
 }else{update();schedule()}
};
$('play').onclick=()=>{
 if(!images)return;
 stay=false;
 if(i===8){i=0;auto=true;$('times').hidden=true;$('times').open=false}else auto=!auto;
 if(!auto)controller?.abort();
 if(!busy)update();schedule();
};
stage.onpointerdown=()=>controller?.abort();
addEventListener('keydown',e=>{
 if(e.target===$('destinations'))return;
 if(e.key==='Escape'){stay=false;auto=false;clearTimeout(timer);controller?.abort();if(images&&!busy)update()}
 if(e.key==='ArrowRight')manual(1);
 if(e.key==='ArrowLeft')manual(-1);
},true);
addEventListener('resize',()=>{if(images&&!busy)update()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);controller?.abort();volume?.remove();volume=null}else if(images&&!busy){update();schedule()}});
function respectMotion(){
 if(still()){auto=false;clearTimeout(timer);controller?.abort()}
 if(images&&!busy){$('status').textContent=still()?'Calm motion':'';update()}
}
reduced.addEventListener('change',respectMotion);
navigator.connection?.addEventListener('change',respectMotion);
async function photo(src){
 const im=new Image();im.src=new URL(src,base).href;await im.decode();return im;
}
// The motion track uses the installed art at every zoom. A pause or a
// manual step can request one sharper exterior, never on the camera clock.
let sharp,refining;
async function detail(n){
 const key=n===1?district:n===2||n===3?id:null;
 const active=()=>!busy&&!auto&&map[i]===n&&!document.hidden;
 if(!key||still()||navigator.onLine===false||navigator.deviceMemory<4)return;
 if(sharp?.key===key){frame.src=sharp.image.src;return}
 refining?.abort();
 const ctrl=refining=new AbortController();
 const signal=ctrl.signal,timer=setTimeout(()=>ctrl.abort(),9000);
 try{
   const manifest=await fetch(new URL('kit/media/manifest.json',base),{signal});
   const rows=await indexRows(await manifest.json());
   if(!active())return;
   const row=rows.get(key);
   const next=await acquire(row,row.variants.find(v=>v.quality==='high'),signal);
   if(!active()){next.release();return}
   sharp?.release();sharp={key,...next};frame.src=next.image.src;
 }catch{/* The installed, decoded picture remains visible. */}
 finally{clearTimeout(timer)}
}
async function start(){
 try{
   prime(route?route.outer[0]!=='fire':lib);
   const city=photo('city-atlas/scenes/city.jpg').then(im=>{frame.src=im.src;return im});
   atlas=await (await fetch(new URL('city-atlas/atlas.json',base))).json();
   choices();
   if(unknown){
     $('route').textContent='Prometheus';
     $('title').textContent='Choose a journey';
     $('status').textContent='This destination has no painted preview.';
     $('destinations').selectedIndex=-1;
     document.title='Prometheus · Journeys';
     await city;
     return;
   }
   const d=atlas.districts.find(d=>d.id===district);
   if(route)names.splice(1,3,d.name,route.title,atlas.pillars[id].exterior.title);
   const [a,b,c,e]=await Promise.all([city,photo(d.image),photo(atlas.pillars[id].exterior.image),
     warmThreshold(id,light()?'low':'high').catch(err=>light()?Promise.reject(err):warmThreshold(id,'standard')).then(blob=>photo(URL.createObjectURL(blob)))]);
   images=[a,b,c,c,e];
   $('play').disabled=false;
   $('status').textContent=still()?'Calm motion':'';
   update();schedule();
 }catch{
   $('status').textContent='Could not load the paintings. Check your connection and retry.';
   $('play').setAttribute('aria-label','Play');$('play').title='Retry';$('play').disabled=false;$('play').onclick=()=>location.reload();
 }
}
start();
