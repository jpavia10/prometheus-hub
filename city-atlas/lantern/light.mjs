import {illuminate} from './masks.mjs';
// Optional, public art only. Positions measured on the three interim plates.
// No weather lookup, preference writer, room data or per-frame simulation.
const freeze = Object.freeze;
export const variants=freeze(['dawn','day','dusk','night','rain','snow']);
const grades={
  dawn:  ['#f3c5aa','#c2b9cd','#ffb378',.43,.34],
  day:   ['#fff8ef','#fafcff','#ffdfad',.14,.12],
  dusk:  ['#e9b3a0','#645d84','#ff8b47',.52,.87],
  night: ['#586e9e','#233354','#a9bef6',.21,1],
  rain:  ['#6e8292','#4b536a','#bad6e2',.14,.9],
  snow:  ['#c3d5ea','#9aacc5','#fff9ea',.31,.67]
};
function profile(id,width,anchor,sky) {
  const uv=([x,y,w,h])=>freeze([x/width,y*2/width,w/width,h*2/width]);
  const assetRef=id==='city'?'scenes/city.jpg':id==='hearth'?'exteriors/hearth.webp':'scenes/hearth-district.jpg';
  return freeze({id,version:1,assetRef:'city-atlas/'+assetRef,districtId:'hearth-district',
    paletteId:'aegean',logicalSize:freeze([width,width/2]),maskRefs:freeze({lights:'city-atlas/lantern/masks.mjs#'+id}),
    allowedEffects:freeze(['window','air','precipitation']),defaultAmbience:'quiet',maxIntensity:.84,
    audioProfile:'silent',actionRefs:freeze(['hearth']),privacy:'decor-public',staticFallback:'hearth',
    homeUV:uv(anchor),sky});
}
export const profiles=freeze({
  // Always the balcony opening between the green shutters, above the red maple.
  city:profile('city',2896,[387,588,14,50],.255),
  'hearth-district':profile('hearth-district',1774,[770,282,39,87],.16),
  hearth:profile('hearth',1774,[897,176,96,191],.08)
});
export function treatment(snapshot,still=false) {
  const s=snapshot||{};
  if(s.version!==1||!variants.includes(s.variant)||s.mode==='scene-free'||s.ambience==='off'||
    !['explore','work','rest'].includes(s.mode)||!Number.isFinite(s.intensity))return null;
  const k=Math.max(0,Math.min(.84,s.intensity,s.mode==='work'?.35:1));
  const motion=!still&&s.tier==='high'&&s.motionAllowed===true&&s.mode!=='work';
  const allowed=id=>Array.isArray(s.effectIds)&&s.effectIds.includes(id);
  return {variant:s.variant,k,motion,phase:s.phase,
    lights:allowed('window'),air:allowed('air'),limited:still||s.tier!=='high'||s.mode==='work',
    precip:allowed('precipitation')&&(s.variant==='snow'||s.variant==='rain')};
}
export function locate(p,v,width,height,uv=p.homeUV){
  const [w,h]=p.logicalSize;
  return [width/2+(uv[0]*w-v.x)*v.s,height/2+(uv[1]*h-v.y)*v.s,uv[2]*w*v.s,uv[3]*h*v.s];
}
function halo(c,x,y,rx,ry,colors) {
  if(rx<=0||ry<=0)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  for(const [at,color] of colors)g.addColorStop(at,color);
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function precipitation(c,w,h,snow,limited) {
  let seed=581;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const count=Math.min(limited?75:290,Math.round(w*h/2800)+52);
  for(let i=0;i<count;i++){
    const x=random()*w,y=random()*h,z=random()**3;
    // The moving sheet repeats on its centre line. Both copies wrap
    // together, keeping the density constant at loop boundaries.
    for(const shift of [0,h]){
      c.save();c.translate(0,shift);
      c.globalAlpha=.2+z*.56;
      if(snow){
        const r=.7+2.9*z;
        halo(c,x,y,r,r,[[0,'#fffdea'],[.46,'#eef4ffcd'],[1,'#dce7fe00']]);
      }else{
        const s=6+18*z;
        c.beginPath();c.moveTo(x,y);c.lineTo(x-s*.28,y+s);
        c.strokeStyle='#dce7fc99';c.lineWidth=.55+.57*z;c.stroke();
      }
      c.restore();
    }
  }
  c.globalAlpha=1;
}
// Cached precipitation is translated by the compositor. Window light is
// repainted only when the camera, art, dimensions or reader revision changes.
function maskTexture(p,g,image){
  if(!g.lights||!image?.naturalWidth||!image.complete)return null;
  const [W,H]=p.logicalSize;
  const scale=Math.min(1,Math.sqrt((g.limited?900000:1600000)/(W*H)));
  const plate=document.createElement('canvas');
  plate.width=Math.round(W*scale);plate.height=Math.round(H*scale);
  const a=plate.getContext('2d');
  if(!a)return null;
  a.scale(plate.width/W,plate.height/H);
  illuminate(a,p,{...g,k:.84},halo,1);
  // Multiply against the same painting that is on screen. Wood, foliage
  // and iron break up the emission. Black is neutral in the screen pass.
  a.globalCompositeOperation='destination-over';
  a.fillStyle='#000';a.fillRect(0,0,W,H);
  a.globalCompositeOperation='multiply';a.globalAlpha=.57;
  a.drawImage(image,0,0,W,H);
  return plate;
}
export function paint(c,p,v,w,h,g,texture){
  c.clearRect(0,0,w,h);
  const [,,color,light,warmth]=grades[g.variant];
  const horizon=locate(p,v,w,h,[.5,p.sky,0,0])[1];
  const opacity=g.k/.84;
  if(g.air){
    c.globalAlpha=opacity*light;
    halo(c,w*.85,horizon,w*.72,h*.56,[[0,color+'bd'],[.52,color+'4a'],[1,color+'00']]);
    c.globalAlpha=opacity*(g.precip?.43:.15);
    const y=Math.min(h*.55,Math.max(h*.08,horizon));
    halo(c,w*.46,y,w,h*.31,[[0,'#bddbf190'],[1,'#b1bce500']]);
    c.globalAlpha=1;
  }
  if(!g.lights)return;
  c.save();
  c.translate(w/2-v.x*v.s,h/2-v.y*v.s);c.scale(v.s,v.s);
  const phaseBoost=g.precip&&g.phase==='night'?1.17:1;
  const gain=Math.min(1,warmth*phaseBoost);
  if(texture){
    c.globalCompositeOperation='screen';c.globalAlpha=opacity*gain;
    c.drawImage(texture,0,0,...p.logicalSize);
  }else illuminate(c,p,g,halo,gain);
  c.restore();
}
export async function mount(container,{profile,world,signal,assets}){
  const {glass,layer,weather,readView,locateHome}=assets;
  const a=layer.getContext('2d'),b=weather.getContext('2d');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false,dead=false,prev='',atmosphere=null,stop,texture,textureKey;
  function render(){
    if(dead||paused)return;
    const {view:v,w,h,reduced,plate}=readView();
    const g=treatment(world.snapshot(),still.matches||reduced||navigator.connection?.saveData);
    if(!g||!a||!b){
      prev='';atmosphere=null;
      weather.getAnimations().forEach(a=>a.cancel());container.hidden=true;locateHome(null);return;
    }
    container.hidden=false;
    const [top,base]=grades[g.variant];
    const key=[v.s,v.x,v.y,w,h,g.variant,g.phase,g.k,g.motion,g.limited,g.lights,g.air,g.precip,plate?.src,plate?.naturalWidth,devicePixelRatio].join('/');
    if(key===prev)return;
    prev=key;
    const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt((g.limited?1350000:2120000)/(w*h)));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    const dim=g.precip?({night:.22,dusk:.09,dawn:.045}[g.phase]||0):0;
    const sky='linear-gradient(172deg,'+top+' 0%,'+base+' 79%)';
    container.dataset.motion=g.motion?'on':'off';
    if(!g.motion)glass.lastElementChild.getAnimations().forEach(a=>a.cancel());
    if(glass.dataset.variant!==g.variant){
      const baseLayer=glass.firstElementChild,overlay=glass.lastElementChild;
      baseLayer.style.background=overlay.style.background||sky;
      overlay.getAnimations().forEach(a=>a.cancel());overlay.style.background=sky;
      if(g.motion&&glass.dataset.variant)overlay.animate([{opacity:0},{opacity:1}],{duration:680,easing:'ease-in-out'});
      glass.dataset.variant=g.variant;
    }
    glass.style.opacity=String(g.k/.84);
    glass.style.filter='brightness('+(1-dim)+')';
    if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height;}
    const ink=[plate?.src,plate?.naturalWidth,g.limited,g.lights,g.precip?g.variant:'clear'].join('/');
    if(ink!==textureKey){
      if(texture)texture.width=texture.height=1;
      texture=maskTexture(profile,g,plate);textureKey=ink;
    }
    a.setTransform(width/w,0,0,height/h,0,0);paint(a,profile,v,w,h,g,texture);
    const fog=[width,height,g.variant,g.precip,g.motion,g.k,g.limited].join('/');
    if(fog!==atmosphere){
      atmosphere=fog;weather.getAnimations().forEach(a=>a.cancel());
      weather.hidden=!g.precip;weather.style.opacity=g.k;
      if(g.precip){
        const snow=g.variant==='snow';
        const res=Math.min(1.2,ratio,Math.sqrt(820000/(w*h)));
        const tw=Math.max(1,Math.round(w*res)),th=Math.max(1,Math.round(h*res));
        weather.width=tw;weather.height=2*th;
        b.setTransform(tw/w,0,0,th/h,0,0);precipitation(b,w,h,snow,g.limited);
        if(g.motion)weather.animate([
          {transform:'translateY(-50%)'},{transform:'translateY(0)'}],
          {duration:snow?12800:1720,iterations:Infinity,easing:'linear'});
      }else weather.width=weather.height=1;
    }
    locateHome(locate(profile,v,w,h));
  }
  function pause(){paused=true;weather.getAnimations().forEach(a=>a.pause());}
  function resume(){if(!dead){paused=false;weather.getAnimations().forEach(a=>a.play());prev='';render();}}
  function dispose(){
    if(dead)return;
    dead=true;stop?.();still.removeEventListener('change',render);navigator.connection?.removeEventListener?.('change',render);
    signal.removeEventListener('abort',dispose);
    weather.getAnimations().forEach(a=>a.cancel());glass.lastElementChild.getAnimations().forEach(a=>a.cancel());container.hidden=true;
    if(texture)texture.width=texture.height=1;
    layer.width=layer.height=weather.width=weather.height=1;
  }
  if(signal.aborted)dispose();
  else {
    signal.addEventListener('abort',dispose,{once:true});
    still.addEventListener('change',render);navigator.connection?.addEventListener?.('change',render);
    stop=world.subscribe(render);
  }
  return freeze({pause,resume,dispose,project:render});
}
