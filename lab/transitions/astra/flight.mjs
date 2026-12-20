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
const rect=(x,y,w,h)=>'left:'+(x-w/2)+'px;top:'+(y-h/2)+'px;width:'+w+'px;height:'+h+'px;transform-origin:center;';
const place=([x,y,w])=>at(x,y)+' scale('+w/900+')';
const mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const glow=(host,x,y,w,h,color)=>el(host,rect(x,y,w,h)+'background:radial-gradient(ellipse closest-side,#fff9dcee,'+color+'80 22%,'+color+'00)');
function inlay(host,shot,hue,animate,door){
 const art=el(host,'inset:0'),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('width','900');svg.setAttribute('height','450');svg.setAttribute('fill','none');
 for(const [w,col] of [[6,hue+'35'],[2.2,'#ffb83896'],[.7,'#fffce3']]){
  const path=document.createElementNS(ns,'path');
  path.setAttribute('d',shot.trim);path.setAttribute('stroke',col);path.setAttribute('stroke-width',w);svg.append(path);
 }
 art.append(svg);
 animate(art,[[0,0],[door?.12:.41,0],[door?.38:.59,.9],[.82,.09],[1,0]]);
 shot.lamps.forEach(([x,y],i)=>{
  const f=glow(host,x,y,94,113,hue),t=(door?.08:.4)+i*.045;
  animate(f,[[0,0],[t,0,'scale(.2)'],[t+.16,1,'scale(1.2)'],[.99,0,'translateY(-7px) scale(.5)']]);
 });
}
export function wake(host,animate,x,y,cool,phase){
 const W=innerWidth,H=innerHeight,r=clamp(Math.min(W,H)*.77,190,510);
 const hue=cool?'#6ddfff':'#ff7624';
 const p=el(host,'left:'+x+'px;top:'+y+'px;width:0;height:0');
 const s=phase==='door'?.6:1;
 animate(glow(p,0,0,r*1.4*s,r*1.4*s,hue),[[0,0],[.21,0,'scale(.15)'],[.49,.91,'scale(.84)'],[.73,0,'scale(1.49)']]);
 animate(glow(p,0,0,r*2.7*s,11,hue),[[0,0],[.32,0,'scale(.03)'],[.49,1,'scale(1.1)'],[.72,0,'scale(1.42,.12)']]);
 if(phase==='district'){
  // Two arcing wakes of light divide around the lens and follow the bank.
  for(const sign of [-1,1]){
   const arc=el(p,rect(0,0,r*2,r*2));
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','-250 -250 500 500');svg.setAttribute('width','100%');svg.setAttribute('height','100%');
   for(let n=0;n<5;n++){
    const a=sign*(78+n*3),b=sign*(91+n*7);
    for(const [size,color] of [[8,hue+'30'],[2.5,hue+'ac'],[1,'#fff6ca']]){
     const path=document.createElementNS(svg.namespaceURI,'path'),d=sign*size;
     path.setAttribute('d','M0 0C'+[a,-b*.33,-a*.44,-b,2.8*a,-1.55*b].join(' ')+'C'+[-a*.44+d,-b+d,a+d,-b*.33+d,0,0].join(' ')+'Z');
     path.setAttribute('fill',color);path.setAttribute('opacity',1/(1+n*.54));svg.append(path);
    }
   }
   arc.append(svg);
   const spin=(a,k)=>'rotate('+((cool?1:-1)*a)+'deg) scale('+k+')';
   animate(arc,[[0,0,spin(-56,.01)],[.23,0,spin(-53,.09)],[.39,.92,spin(-26,.38)],[.51,1,spin(-3,.98)],[.65,.63,spin(17,2)],[.82,0,spin(35,3.7)]]);
  }
 }
 const count=phase==='facade'?31:14;
 for(let i=0;i<count;i++){
  const a=i*2.4,k=2+i*7%10,leaf=cool&&i%3&&phase==='facade',side=i%2?1:-1;
  const part=el(p,rect(0,0,k*(leaf?1.6:.52),k)+'border-radius:'+(leaf?'98% 0 98% 0':'50%')+
   ';background:'+(leaf?'linear-gradient(35deg,#89431b,#ffb835 46%,#fff4a2 50%,#dc870f 63%,#fff5cd)':'linear-gradient(#ffffef,#ffd15c,#ff6227)')+';box-shadow:0 0 7px #ffad3dad');
  const rad=.36+.13*(i%6),dx=phase==='door'?side*W*(.08+.16*rad):Math.cos(a)*W*.74*rad;
  const dy=phase==='door'?-H*.52*rad:Math.sin(a)*H*.71*rad;
  const drift=t=>at(dx*t+side*29*Math.sin(t*Math.PI),dy*t-38*Math.sin(t*Math.PI))+' rotate('+(a*60+t*side*230)+'deg) scale('+((leaf?Math.cos(t*7):.55)*(.2+t*1.55))+','+(.2+t*(leaf?1.6:2.2))+')';
  const o=.13+(i%8)*.031;
  animate(part,[[0,0,drift(0)],[o,0,drift(.05)],[o+.19,1,drift(.18)],[o+.39,.85,drift(.47)],[o+.56,0,drift(1)]]);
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
    animate(after,[[0,0,place(arrive)],[.36,0,place(arrive)],[.44,.12,place(mix(arrive,settle,.31))],[.53,.93,place(mix(arrive,settle,.86))],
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
   wake(root,animate,u,v,cool,door?'door':district?'district':'facade');
  }
  for(const type of ['pointerdown','keydown','pagehide','resize'])window.addEventListener(type,skip,{capture:true,signal:ctrl.signal});
  signal?.addEventListener('abort',skip,{once:true,signal:ctrl.signal});
  if(signal?.aborted)skip({type:'abort'});
  await Promise.allSettled(run.map(a=>a.finished));
 }finally{ctrl.abort();root.remove();run.forEach(a=>a.cancel())}
}
