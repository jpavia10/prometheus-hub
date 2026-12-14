// Optional, public art only. Positions measured on the three interim plates.
// No weather lookup, preference writer, room data or per-frame simulation.
const freeze = Object.freeze;
export const variants=freeze(['dawn','day','dusk','night','rain','snow']);
const grades={
  dawn:  ['#f3c5aa','#c2b9cd','#ffb378',.43,.34],
  day:   ['#fff8ef','#fafcff','#ffdfad',.14,.12],
  dusk:  ['#e6ad9a','#776c96','#ff9245',.56,.80],
  night: ['#48608a','#243552','#819def',.12,1],
  rain:  ['#6e8292','#4b536a','#bad6e2',.14,.9],
  snow:  ['#afbdcf','#8793a7','#fff9ea',.23,.7]
};
function profile(id,width,anchor,peers,sky) {
  const uv=([x,y,w,h])=>freeze([x/width,y*2/width,w/width,h*2/width]);
  const assetRef=id==='city'?'scenes/city.jpg':id==='hearth'?'exteriors/hearth.webp':'scenes/hearth-district.jpg';
  return freeze({id,version:1,assetRef:'city-atlas/'+assetRef,districtId:'hearth-district',
    paletteId:'aegean',logicalSize:freeze([width,width/2]),maskRefs:freeze({}),
    allowedEffects:freeze(['window','air','precipitation']),defaultAmbience:'quiet',maxIntensity:.84,
    audioProfile:'silent',actionRefs:freeze(['hearth']),privacy:'decor-public',staticFallback:'hearth',
    homeUV:uv(anchor),secondary:freeze(peers.map(uv)),sky});
}
export const profiles=freeze({
  // Always the balcony opening between the green shutters, above the red maple.
  city:profile('city',2896,[387,588,14,50],[[529,608,5,15],[2241,1130,7,18],[291,1279,9,14]],.45),
  'hearth-district':profile('hearth-district',1774,[770,282,39,87],
    [[934,279,22,55],[664,459,29,45],[920,432,31,47],[844,420,9,18]],.16),
  hearth:profile('hearth',1774,[897,176,96,191],
    [[621,506,86,86],[1136,481,24,48],[883,592,64,41]],.08)
});
export function treatment(snapshot,still=false) {
  const s=snapshot||{};
  if(s.version!==1||!variants.includes(s.variant)||s.mode==='scene-free'||s.ambience==='off'||
    !['explore','work','rest'].includes(s.mode)||!Number.isFinite(s.intensity))return null;
  const k=Math.max(0,Math.min(.84,s.intensity,s.mode==='work'?.35:1));
  const motion=!still&&s.tier==='high'&&s.motionAllowed===true&&s.mode!=='work';
  return {variant:s.variant,k,motion,phase:s.phase,precip:s.variant==='snow'||s.variant==='rain'};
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
function lamp(c,box,strength,main){
  const [x,y,w,h]=box;
  c.save();c.globalAlpha=Math.min(1,strength);
  const radius=Math.max(10,Math.min(105,Math.sqrt(w*h)));
  halo(c,x,y,radius*1.5,radius*1.8,[[0,'#ffac54ed'],[.26,'#ff7b207d'],[.56,'#ff791128'],[1,'#ff631000']]);
  halo(c,x,y+h*.46,w*1.15,h*.24,[[0,'#ffd7a26b'],[1,'#ec642100']]);
  c.save();c.translate(x-w*.5,y-h*.5);
  const core=c.createLinearGradient(0,0,0,h);
  core.addColorStop(0,'#f87d2a5c');core.addColorStop(.64,'#ffb237be');core.addColorStop(.95,'#ffe8ac7d');
  c.fillStyle=core;
  for(let row=0;row<3;row++)for(let col=0;col<2;col++) {
    c.globalAlpha=Math.min(1,strength*(.66+.21*row-.14*col));
    c.fillRect(col*w*.54,row*h*.342,w*.46,h*.315);
  }
  c.restore();
  if(main){
    c.globalAlpha=Math.min(1,strength);
    halo(c,x-w*.18,y+h*.14,radius*.24,radius*.32,[[0,'#fff5cd'],[.3,'#ffb54196'],[1,'#ffa04200']]);
    c.fillStyle='#ffe6a88a';c.fillRect(x-w*.65,y+h*.53,w*1.3,Math.max(1,h*.025));
  }
  c.restore();
}
function precipitation(c,w,h,snow) {
  let seed=581;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const count=Math.min(410,Math.round(w*h/2900)+64);
  for(let i=0;i<count;i++){
    const x=random()*w,y=random()*h,z=random()**3;
    c.globalAlpha=.2+z*.56;
    if(snow){
      const r=.7+2.9*z;
      halo(c,x,y,r,r,[[0,'#fffdea'],[.46,'#eef4ffcd'],[1,'#dce7fe00']]);
    }else{
      const s=6+18*z;
      c.beginPath();c.moveTo(x,y);c.lineTo(x-s*.28,y+s);
      c.strokeStyle='#dce7fc99';c.lineWidth=.55+.57*z;c.stroke();
    }
  }
  c.globalAlpha=1;
}
// Cached precipitation is translated by the compositor. Window light is
// repainted only when the camera, art, dimensions or reader revision changes.
export function paint(c,p,v,w,h,g){
  c.clearRect(0,0,w,h);
  const [,,color,light,warmth]=grades[g.variant];
  const u=locate(p,v,w,h),horizon=locate(p,v,w,h,[.5,p.sky,0,0])[1];
  const opacity=g.k/.84;
  c.globalAlpha=opacity*light;
  halo(c,w*.85,horizon,w*.72,h*.56,[[0,color+'bd'],[.52,color+'4a'],[1,color+'00']]);
  c.globalAlpha=opacity*(g.precip?.43:.22);
  const y=Math.min(h*.55,Math.max(h*.08,horizon));
  halo(c,w*.46,y,w,h*.31,[[0,'#bddbf190'],[1,'#b1bce500']]);
  c.globalAlpha=1;
  for(const uv of p.secondary)lamp(c,locate(p,v,w,h,uv),warmth*opacity*.5,false);
  lamp(c,u,warmth*opacity,true);
  if(p.id==='city'&&g.variant!=='day'){
    const [xp,yp,ww,hh]=locate(p,v,w,h,[.93,.335,.038,.115]);
    const reflection=c.createLinearGradient(xp-ww*.5,yp,xp+ww*.5,yp);
    reflection.addColorStop(0,'#ffb37b00');reflection.addColorStop(.5,'#ffb66797');reflection.addColorStop(1,'#ffb37b00');
    c.fillStyle=reflection;
    for(let i=0;i<41;i++){
      c.globalAlpha=opacity*(1-i/45)*(.53+.36*Math.sin(i*1.7));
      c.fillRect(xp-ww*.5,yp+hh*i/41,ww,Math.max(.55,hh*.008));
    }
    c.globalAlpha=1;
  }
}
export async function mount(container,{profile,world,signal,assets}){
  const {glass,layer,weather,readView,locateHome}=assets;
  const a=layer.getContext('2d'),b=weather.getContext('2d');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false,dead=false,prev='',atmosphere=null,stop;
  function render(){
    if(dead||paused)return;
    const {view:v,w,h,reduced}=readView();
    const g=treatment(world.snapshot(),still.matches||reduced||navigator.connection?.saveData);
    if(!g||!a||!b){
      container.hidden=true;locateHome(null);return;
    }
    container.hidden=false;
    const [top,base]=grades[g.variant];
    const key=[v.s,v.x,v.y,w,h,g.variant,g.phase,g.k,g.motion,devicePixelRatio].join('/');
    if(key===prev)return;
    prev=key;
    const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(1950000/(w*h)));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    const dim=g.precip?({night:.22,dusk:.09,dawn:.045}[g.phase]||0):0;
    const sky='linear-gradient(170deg,'+top+' 0%,'+base+' 76%)';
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
    a.setTransform(width/w,0,0,height/h,0,0);paint(a,profile,v,w,h,g);
    const fog=[w,h,g.variant,g.motion,g.k].join('/');
    if(fog!==atmosphere){
      atmosphere=fog;weather.getAnimations().forEach(a=>a.cancel());
      weather.hidden=!g.precip;weather.style.opacity=g.k;
      if(g.precip){
        const snow=g.variant==='snow';
        weather.width=width;weather.height=height;
        b.setTransform(width/w,0,0,height/h,0,0);precipitation(b,w,h,snow);
        if(g.motion)weather.animate([{transform:'translate(3%, -15%)',opacity:0},
          {opacity:.83*g.k,offset:.18},{opacity:.84*g.k,offset:.8},
          {transform:'translate(-3%, 15%)',opacity:0}],
          {duration:snow?7600:1460,iterations:Infinity,easing:'linear'});
      }else weather.width=weather.height=1;
    }
    locateHome(locate(profile,v,w,h));
  }
  function pause(){paused=true;weather.getAnimations().forEach(a=>a.pause());}
  function resume(){if(!dead){paused=false;weather.getAnimations().forEach(a=>a.play());prev='';render();}}
  function dispose(){
    if(dead)return;
    dead=true;stop?.();still.removeEventListener('change',render);
    signal.removeEventListener('abort',dispose);
    weather.getAnimations().forEach(a=>a.cancel());container.hidden=true;
    layer.width=layer.height=weather.width=weather.height=1;
  }
  if(signal.aborted)dispose();
  else {
    signal.addEventListener('abort',dispose,{once:true});
    still.addEventListener('change',render);
    stop=world.subscribe(render);
  }
  return freeze({pause,resume,dispose,project:render});
}
