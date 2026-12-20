import {wake,prime,star,shaft,veil,bloom} from './optics.mjs';
// Traced at 900 x 450 on the installed, public plates. Aim and landing
// refer to the same building at two scales. All animated values composite.
const shots={
 theatre:{aim:[252,263],land:[408,171],zoom:2.22,
  trim:'M314 114L406 72 523 110 511 116 318 119 M348 131V185L358 204 368 183V131 M451 131V186L460 206 473 181V131',
  lamps:[[323,211],[475,219],[398,211],[445,232]],
  near:'0 191,216 272,267 294,344 310,389 322,415 370,467 327,489 330,523 389,550 406,572 315,584 294,606 284,621 309,648 379,711 397,769 304,900 288,900 450,0 450'},
 acropolis:{aim:[501,96],land:[521,112],zoom:3.24,
  trim:'M291 81L533 11 641 60 640 69 437 46 291 90 M435 32L535 18 626 56 M471 75V139 M511 81V163 M551 84V165 M594 87V167',
  lamps:[[453,122],[524,132],[580,133],[610,137]],
  near:'0 205,73 216,126 259,148 373,231 372,329 422,419 378,423 274,502 243,809 211,828 233,844 270,900 249,900 450,0 450'},
 dionysia:{aim:[407,181],land:[442,244],zoom:3.6,
  trim:'M277 111V217L302 255 326 214V112 M556 112V216L584 253 614 217V111 M399 309V169H489V309 M203 69L442 -13 678 66 671 72 205 76',
  lamps:[[187,266],[676,265],[466,244],[301,185],[583,184]]},
 athenaeum:{aim:[524,127],land:[518,227],zoom:3.9,
  trim:'M429 351L428 58 616 11 616 357 M440 348L495 344 495 61 439 73Z M540 47L607 29 606 348 540 347Z M427 362H590',
  lamps:[[529,182],[517,356],[295,212],[723,172]],
  near:'0 375,221 368,337 386,478 395,650 406,795 424,900 427,900 450,0 450'}
};
const el=(p,css)=>{
 const e=document.createElement('div');
 e.style.cssText='position:absolute;pointer-events:none;transform-origin:0 0;'+css;
 p.append(e);return e;
};
const at=(x,y)=>'translate3d('+x+'px,'+y+'px,0)';
const place=([x,y,w])=>at(x,y)+' scale('+w/900+')';
const mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

function inlay(host,shot,hue,animate,door){
 const art=el(host,'inset:0'),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('width','900');svg.setAttribute('height','450');svg.setAttribute('fill','none');
 for(const [w,col] of [[6,hue+'35'],[2.2,'#ffb83896'],[.7,'#fffce3']]){
  const path=document.createElementNS(ns,'path');
  path.setAttribute('d',shot.trim);path.setAttribute('stroke',col);path.setAttribute('stroke-width',w);svg.append(path);
 }
 art.append(svg);
 animate(art,[[0,0],[door?.12:.41,0],[door?.38:.59,.82],[.82,.09],[1,0]]);
 shot.lamps.forEach(([x,y],i)=>{
  const f=bloom(host,x,y,80,91,hue),t=(door?.08:.4)+i*.045;
  animate(f,[[0,0],[t,0,'scale(.2)'],[t+.16,1,'scale(1.2)'],[.99,0,'translateY(-7px) scale(.5)']]);
 });
}
// Source positions in the exterior's 900 x 450 plane. These travel with
// the columns and fire baskets, even when a phone crops one out of view.
function accents(host,animate,id,door){
 const cool=id==='athenaeum'||id==='acropolis';
 if(id==='dionysia'){
   for(const [x,y] of [[188,271],[677,272],[468,243]]){
     const ash=veil(host,'pollen',x,y-30,x===468?38:94,104);
     animate(ash,[[door?.01:.39,0,'translateY(24px) scale(.25)'],
       [.55,.96,'translateY(0) scale(.65)'],[.74,.93,'translateY(-19px) scale(1.03)'],
       [.98,0,'translateY(-55px) scale(1.45)']]);
     star(host,animate,x,y,32,door?.32:.68,.16,false);
   }
 }else if(id==='athenaeum'){
   for(const [x,y] of [[522,74],[522,183],[522,289]]){
     const fire=bloom(host,x,y,38,199,'#ffc147');
     animate(fire,[[door?.03:.39,0,'scale(.2,.3)'],[door?.37:.58,.7,'scale(1)'],[.91,0,'scale(.53,1.14)']]);
   }
   for(const side of [-1,1])for(let i=0;i<4;i++){
     star(host,animate,522+side*(27+i%2*23),308-i*61,24,
       (door?.18:.52)+i*(door?.14:.085)+(side>0?.045:0),.125,i%2===1);
   }
   shaft(host,animate,521,111,283,115,-83,door?.06:.39,.61,.93,.76);
 }else{
   shots[id].lamps.forEach(([x,y],i)=>star(host,animate,x,y,37,.56+i*.071,.14,cool));
 }
}
export async function fly({host,old,fresh,from,to,id,reverse,calm,door,signal}){
 const shot=shots[id];if(!shot||!old||!fresh)return;
 const W=innerWidth,H=innerHeight,cool=id==='acropolis'||id==='athenaeum';
 const district=id==='theatre'||id==='acropolis';
 const duration=calm?390:door?1270:district?1620:1490;
 const root=el(host,'inset:0;overflow:hidden;z-index:3;isolation:isolate');
 root.setAttribute('aria-hidden','true');root.dataset.flight=id;
 const ctrl=new AbortController(),run=[];
 function animate(node,keys){
  if(keys[0][0]>0)keys.unshift([0,...keys[0].slice(1)]);
  if(keys.at(-1)[0]<1)keys.push([1,...keys.at(-1).slice(1)]);
  run.push(node.animate(keys.map(([offset,opacity,transform])=>({offset,opacity,...(transform?{transform}:{})})),
   {duration,fill:'both',direction:reverse?'reverse':'normal'}));
 }
 function plate(im){
  const node=el(root,'left:0;top:0;width:900px;height:450px');
  const copy=new Image();copy.src=im.src;copy.alt='';copy.style.cssText='width:900px;height:450px;max-width:none;display:block';
  node.append(copy);return node;
 }
 function skip(e){
  if(e.type==='keydown'&&e.key!=='Escape'||e.type==='resize'&&W===innerWidth)return;
  if(e.type==='pointerdown'&&e.target.closest?.('a,nav'))return;
  if(e.type==='pointerdown'||e.type==='keydown'){e.preventDefault();e.stopImmediatePropagation()}
  run.forEach(a=>a.finish());
 }
 try{
  const before=plate(old),after=plate(fresh);
  if(calm){
   animate(before,[[0,1,place(from)],[1,1,place(from)]]);
   animate(after,[[0,0,place(to)],[1,1,place(to)]]);
  }else{
   prime(cool);
   const [x,y]=shot.land;
   const u=clamp(to[0]+x*to[2]/900,W*.22,W*.78),v=clamp(to[1]+y*to[2]/900,H*.29,H*.62);
   const view=([a,b],w,px=u,py=v)=>[clamp(px-a*w/900,W-w,0),clamp(py-b*w/900,H-w/2,0),w];
   const bank=id==='acropolis'||id==='dionysia'?1:-1;
   if(door){
    before.remove();
    animate(after,[0,.13,.4,.7,.9,1].map((t,i)=>[t,1,place(mix(from,to,[0,.045,.51,.915,.993,1][i]))]));
   }else{
    const aim=view(shot.aim,from[2]*1.29,W*(.5+bank*.08),H*(id==='acropolis'?.37:.49));
    const end=view(shot.aim,Math.max(from[2]*1.22,to[2]*shot.zoom));
    const arrive=view(shot.land,to[2]*1.05),settle=view(shot.land,to[2]*1.14,u-bank*W*.024,v-H*.018);
    animate(before,[[0,1,place(from)],[.11,1,place(mix(from,aim,.15))],[.25,1,place(mix(from,aim,.84))],[.31,1,place(aim)],
      [.37,1,place(mix(aim,end,.13))],[.48,1,place(mix(aim,end,.77))],[.57,1,place(end)],[.63,0,place(end)],[1,0,place(end)]]);
    animate(after,[[0,0,place(arrive)],[.36,0,place(arrive)],[.435,.07,place(mix(arrive,settle,.31))],[.502,.96,place(mix(arrive,settle,.77))],
      [.61,1,place(settle)],[.75,1,place(mix(settle,to,.51))],[.93,1,place(mix(settle,to,.97))],[1,1,place(to)]]);
   }
   inlay(after,shot,cool?'#76dcff':'#ff7b2c',animate,door);
   if(shot.near){
    const near=after.firstChild.cloneNode(false);
    near.style.cssText+=';position:absolute;inset:0;clip-path:polygon('+shot.near.split(',').map(p=>p.split(' ').join('px ')+'px').join(',')+');transform-origin:'+x+'px '+y+'px';
    after.append(near);
    animate(near,door?[[0,0,'scale(1)'],[.18,.86,'scale(1.01)'],[.49,1,'scale(1.11)'],[.7,0,'scale(1.18)'],[1,0]]:
      [[0,0,'scale(1.16)'],[.45,0,'scale(1.16)'],[.62,1,'scale(1.082)'],[.82,.87,'scale(1.013)'],[1,0,'scale(1)']]);
   }
   accents(after,animate,id,door);
   wake(root,animate,u,v,cool,door?'door':district?'district':'facade');
  }
  for(const type of ['pointerdown','keydown','pagehide','resize'])window.addEventListener(type,skip,{capture:true,signal:ctrl.signal});
  signal?.addEventListener('abort',skip,{once:true,signal:ctrl.signal});
  if(signal?.aborted)skip({type:'abort'});
  await Promise.allSettled(run.map(a=>a.finished));
 }finally{ctrl.abort();root.remove();run.forEach(a=>a.cancel())}
}
