import {prime,atmosphere,pass,approach} from './optics.mjs';
// Traced at 900 x 450 on the installed, public plates. Aim and landing
// refer to the same building at two scales. All animated values composite.
const shots={
 theatre:{aim:[252,263],land:[408,171],zoom:2.22,
  near:'0 191,216 272,267 294,344 310,389 322,415 370,467 327,489 330,523 389,550 406,572 315,584 294,606 284,621 309,648 379,711 397,769 304,900 288,900 450,0 450'},
 acropolis:{aim:[501,96],land:[521,112],zoom:3.24,
  near:'0 205,73 216,126 259,148 373,231 372,329 422,419 378,423 274,502 243,809 211,828 233,844 270,900 249,900 450,0 450'},
 dionysia:{aim:[407,181],land:[442,244],zoom:3.6},
 athenaeum:{aim:[524,127],land:[518,227],zoom:3.9,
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

// Reuse one bounded texture per installed painting. A rapidly scaled img
// otherwise keeps asking Android to rasterize newly exposed tiles. Never
// read back pixels, wait for an idle callback, or copy an 8K image on tap.
const textures=new WeakMap();
function texture(im){
 if(textures.has(im))return textures.get(im);
 if(!im.naturalWidth||im.naturalWidth!==2*im.naturalHeight)return;
 try{
  const c=document.createElement('canvas');
  c.width=Math.min(2896,im.naturalWidth);c.height=c.width/2;
  c.getContext('2d',{alpha:false}).drawImage(im,0,0,c.width,c.height);
  c.addEventListener('contextlost',()=>textures.delete(im),{once:true});
  textures.set(im,c);return c;
 }catch{/* The decoded image is also a valid flight surface. */}
}
export function warmPlate(im){
 if(textures.has(im))return;
 const warm=()=>{if(im.isConnected&&!document.hidden&&!window.__ptxPaint?.move)texture(im)};
 if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:450});
 else setTimeout(warm,90);
}

export async function fly({host,old,fresh,from,to,id,reverse,calm,door,signal,stage}){
 const route=globalThis.AstraRoutes, area=route?.district(id);
 const shot=shots[id]||area||route?.room(id);if(!shot||!old||!fresh)return;
 const W=innerWidth,H=innerHeight,cool=id==='acropolis'||id==='athenaeum'||!!shot.outer&&shot.outer[0]!=='fire';
 const district=id==='theatre'||id==='acropolis'||!!area;
 const duration=calm?390:door?1380:district?1700:1580;
 const root=el(host,'inset:0;overflow:hidden;z-index:3;isolation:isolate');
 root.setAttribute('aria-hidden','true');root.dataset.flight=id;
 const ctrl=new AbortController(),run=[],cold=[];
 let raf;
 function animate(node,keys){
  if(keys[0][0]>0)keys.unshift([0,...keys[0].slice(1)]);
  if(keys.at(-1)[0]<1)keys.push([1,...keys.at(-1).slice(1)]);
  run.push(node.animate(keys.map(([offset,opacity,transform])=>({offset,opacity,...(transform?{transform}:{})})),
   {duration,fill:'both',direction:reverse?'reverse':'normal'}));
 }
 function plate(im){
  const node=el(root,'left:0;top:0;width:900px;height:450px');
  const paint=!calm&&textures.get(im);
  const copy=paint||new Image();
  if(!paint){
   copy.alt='';copy.decoding='sync';copy.src=im.src;
   if(!calm)cold.push(()=>{
    const c=texture(im);
    if(c){c.style.cssText=copy.style.cssText;copy.replaceWith(c)}
   });
  }
  copy.style.cssText='width:900px;height:450px;max-width:none;display:block';
  node.append(copy);return node;
 }
 function skip(e){
  if(e.type==='keydown'&&e.key!=='Escape'||e.type==='resize'&&W===innerWidth)return;
  if(e.type==='pointerdown'&&e.target.closest?.('a,button,nav,summary'))return;
  if(e.type==='pointerdown'||e.type==='keydown'){e.preventDefault();e.stopImmediatePropagation()}
  run.forEach(a=>a.finish());
 }
 try{
  const before=door?null:plate(old),after=plate(fresh);
  if(calm){
   // A quiet door dissolves over the mounted start, without moving it.
   if(before)animate(before,[[0,1,place(from)],[1,1,place(from)]]);
   if(door&&reverse)animate(after,[[0,1,place(from)],[1,0,place(from)]]);
   else animate(after,[[0,0,place(to)],[1,1,place(to)]]);
  }else{
   prime(cool);
   const [x,y]=shot.land;
   const u=clamp(to[0]+x*to[2]/900,W*.22,W*.78),v=clamp(to[1]+y*to[2]/900,H*.29,H*.62);
   const view=([a,b],w,px=u,py=v)=>[clamp(px-a*w/900,W-w,0),clamp(py-b*w/900,H-w/2,0),w];
   const bank=id==='acropolis'||id==='dionysia'?1:-1;
   if(door){
    animate(after,Array.from({length:25},(_,i)=>{
      const t=i/24;
      return [t,1,place(mix(from,to,1-(1-t)**3*(1+3*t)))];
    }));
   }else{
    approach(before,id,animate);
    const aim=view(shot.aim,from[2]*1.29,W*(.5+bank*.08),H*(id==='acropolis'?.37:.49));
    const end=view(shot.aim,Math.max(from[2]*1.22,to[2]*shot.zoom));
    const arrive=view(shot.land,to[2]*1.05),settle=view(shot.land,to[2]*1.14,u-bank*W*.024,v-H*.018);
    // One continuous curve through the pan and push. Give the two views
    // a little time at their common vanishing point before settling.
    const ease=k=>k*k*(3-2*k);
    const u0=Array.from({length:37},(_,i)=>i/36);
    animate(before,u0.map(t=>{
      const a=clamp(t/.347,0,1),z=clamp((t-.24)/.341,0,1);
      const between=mix(mix(from,aim,ease(a)),end,ease(z));
      return [t,1-ease(clamp((t-.553)/.085,0,1)),place(between)];
    }));
    animate(after,u0.map(t=>{
      const a=clamp((t-.36)/.25,0,1),z=clamp((t-.60)/.4,0,1);
      const between=mix(mix(arrive,settle,ease(a)),to,ease(z));
      return [t,ease(clamp((t-.427)/.094,0,1)),place(between)];
    }));
   }
   if(shot.near){
    const near=new Image();
    near.alt='';near.src=fresh.src;near.style.cssText=after.firstChild.style.cssText;
    near.style.cssText+=';position:absolute;inset:0;clip-path:polygon('+shot.near.split(',').map(p=>p.split(' ').join('px ')+'px').join(',')+');transform-origin:'+x+'px '+y+'px';
    after.append(near);
    animate(near,door?[[0,0,'scale(1)'],[.18,.86,'scale(1.004)'],[.49,1,'scale(1.035)'],[.7,0,'scale(1.05)'],[1,0]]:
      [[0,0,'scale(1.06)'],[.45,0,'scale(1.06)'],[.62,1,'scale(1.032)'],[.82,.87,'scale(1.008)'],[1,0,'scale(1)']]);
   }
   atmosphere(after,id,{animate,phase:door?'door':'arrival'});
   pass(root,animate,u,v,cool,door);
  }
  for(const type of ['pointerdown','keydown','pagehide','resize'])window.addEventListener(type,skip,{capture:true,signal:ctrl.signal});
  signal?.addEventListener('abort',skip,{once:true,signal:ctrl.signal});
  if(signal?.aborted)skip({type:'abort'});
  // After the opening paint the overlay owns the view. Put the real
  // destination at its final camera NOW, not on the frame we uncover it.
  // The quiet door uses the existing view as its lower crossfade layer.
  if(!calm||!door)raf=requestAnimationFrame(()=>{
   raf=requestAnimationFrame(()=>{
    cold.forEach(prepare=>prepare());
    stage?.();
   });
  });
  await Promise.allSettled(run.map(a=>a.finished));
 }finally{cancelAnimationFrame(raf);ctrl.abort();root.remove();run.forEach(a=>a.cancel())}
}
