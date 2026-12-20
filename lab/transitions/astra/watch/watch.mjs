// One-tap review of the actual player modules, warmed before playback.
// No private records, stored preferences, synthetic clicks or navigation notes.
import {fly} from '../flight.mjs';
import {playThreshold} from '../threshold.mjs';
import {warmThreshold} from '../../../../city-atlas/interiors/media.mjs';
import {roomCamera} from '../../../../city-atlas/interiors/navigation.mjs';
import {roomFor} from '../../../../city-atlas/interiors/registry.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),frame=$('frame');
const base=new URL('../../../../',import.meta.url);
const lib=location.pathname.endsWith('/athenaeum/')||new URLSearchParams(location.search).get('to')==='athenaeum';
const id=lib?'athenaeum':'dionysia',district=lib?'acropolis':'theatre';
const title=lib?'Athenaeum':'Cinema';
const names=['First Fire',lib?'Acropolis':'Theatre District',title,lib?'Library doors':'Stage door',roomFor(id).title];
const map=[0,1,2,3,4,3,2,1,0];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const light=!!(navigator.connection?.saveData||navigator.connection?.metered||/2g|3g/.test(navigator.connection?.effectiveType));
let i=0,auto=!reduced.matches&&!light,timer,busy=false,controller,images,atlas;
const still=()=>reduced.matches||light;
$('other').textContent=lib?'Cinema':'Library';
$('other').href=new URL(lib?'?to=cinema':'?to=athenaeum',import.meta.url.replace(/watch\.mjs$/,'')).href;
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
 frame.alt=names[n];$('title').textContent=names[n];
 $('play').textContent=auto?'Pause':i===8?'Replay':'Play';
 $('prev').disabled=busy||!i;$('next').disabled=busy||i===8;
 [...$('track').children].forEach((el,k)=>el.classList.toggle('lit',k<i));
}
function schedule(){
 clearTimeout(timer);
 if(auto&&!busy&&!document.hidden)timer=setTimeout(()=>step(1),i===4?1200:i===0?680:410);
}
function inside(back,signal){
 const root=document.createElement('div'),img=new Image();
 const door=crop(3),bounds=back?crop(4):door;
 root.style.cssText='position:absolute;inset:0;overflow:hidden;z-index:4';
 img.src=images[back?4:3].src;place(img,bounds);root.append(img);stage.append(root);
 const bridge={still,light:()=>light,move:{root,img,k:id,back,door,bounds,other:images[back?3:4].src,signal,
   stop(reason){bridge.end?.(reason);root.remove()}}};
 signal.addEventListener('abort',()=>bridge.move.stop('skip'),{once:true});
 frame.src=images[back?3:4].src;place(frame,crop(back?3:4));
 return playThreshold(bridge,{},still(),performance.now()).finally(()=>root.remove());
}
async function step(dir){
 const j=i+dir;
 if(busy||!images||j<0||j>8)return;
 clearTimeout(timer);busy=true;controller=new AbortController();
 const n=map[i],m=map[j],s=Math.min(n,m),reverse=m<n,signal=controller.signal;
 document.body.classList.add('running');update();$('title').textContent=names[m];
 try{
   if(s===3)await inside(reverse,signal);
   else await fly({host:stage,old:images[s],fresh:images[s+1],from:crop(s),to:crop(s+1),
     id:s===0?district:id,door:s===2,reverse,calm:still(),signal});
   i=j;
 }catch{auto=false;$('status').textContent='Playback interrupted. Use Next to retry.'}
 finally{controller=null;busy=false;document.body.classList.remove('running')}
 if(i===8)auto=false;
 update();schedule();
}
function manual(dir){if(!busy){auto=false;clearTimeout(timer);step(dir)}}
$('prev').onclick=()=>manual(-1);$('next').onclick=()=>manual(1);
$('play').onclick=()=>{
 if(!images)return;
 if(i===8){i=0;auto=true}else auto=!auto;
 if(!auto)controller?.abort();
 if(!busy)update();schedule();
};
stage.onpointerdown=()=>controller?.abort();
addEventListener('keydown',e=>{
 if(e.key==='Escape'){auto=false;clearTimeout(timer);controller?.abort();if(images&&!busy)update()}
 if(e.key==='ArrowRight')manual(1);
 if(e.key==='ArrowLeft')manual(-1);
},true);
addEventListener('resize',()=>{if(images&&!busy)update()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);controller?.abort()}else if(images)schedule()});
async function photo(src){
 const im=new Image();im.src=new URL(src,base).href;await im.decode();return im;
}
async function start(){
 try{
   const city=photo('city-atlas/scenes/city.jpg').then(im=>{frame.src=im.src;return im});
   atlas=await (await fetch(new URL('city-atlas/atlas.json',base))).json();
   const d=atlas.districts.find(d=>d.id===district);
   const [a,b,c,e]=await Promise.all([city,photo(d.image),photo(atlas.pillars[id].exterior.image),
     warmThreshold(id,light?'low':'standard').then(blob=>photo(URL.createObjectURL(blob)))]);
   images=[a,b,c,c,e];
   $('play').disabled=false;
   $('status').textContent=still()?'Calm motion':'';
   update();schedule();
 }catch{
   $('status').textContent='Could not load the paintings. Check your connection and retry.';
   $('play').textContent='Retry';$('play').disabled=false;$('play').onclick=()=>location.reload();
 }
}
start();
