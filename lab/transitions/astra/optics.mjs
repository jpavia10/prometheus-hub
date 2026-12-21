// All positions are in the painting, including the particles. Only the
// foreground rush moves in viewport space. Textures are transparent VFX.
const cache=new Map();
let air,ready;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function quiet(){
  const c=navigator.connection;
  return reduced.matches||c?.saveData||c?.metered||/2g|3g/.test(c?.effectiveType);
}
export function prime(library){
  if(quiet())return;
  for(const name of ['defocus','drift',...library?['clerestory']:['shutter','smoulder']]){
    if(cache.has(name))continue;
    const img=new Image();
    img.fetchPriority='low';
    img.src=new URL('./light/'+name+'.webp',import.meta.url).href;
    cache.set(name,img.decode().then(()=>img.src).catch(()=>{cache.delete(name);return null}));
  }
  // A cold or unsupported GPU never holds the first paint or a link.
  // On a new document the adapter is already racing the navigation cap.
  // Composite the light and fine dust first. Start the GPU at rest there.
  if(!air&&!window.__ptxPaint?.move&&navigator.onLine!==false&&typeof WebGL2RenderingContext!=='undefined'){
    air=new Promise(resolve=>requestAnimationFrame(()=>{
      const start=()=>{
        if(quiet()||document.hidden){air=null;resolve();return}
        import('./air.mjs').then(m=>m.createAir()).then(paint=>{ready=!!paint;resolve(paint)}).catch(()=>resolve());
      };
      if(window.requestIdleCallback)requestIdleCallback(start);else setTimeout(start,80);
    }));
  }
}
function layer(parent,css=''){
  const e=document.createElement('div');
  e.style.cssText='position:absolute;pointer-events:none;inset:0;overflow:visible;'+css;
  parent.append(e);return e;
}
function patch(host,name,x,y,w,h,css=''){
  const e=layer(host,'inset:auto;left:'+(x-w/2)+'px;top:'+(y-h/2)+'px;width:'+w+'px;height:'+h+'px;background-size:100% 100%;background-repeat:no-repeat;'+css);
  cache.get(name)?.then(src=>{if(e.isConnected&&src)e.style.backgroundImage='url("'+src+'")'});
  return e;
}
const tr=(x,y,z=1,r=0)=>'translate3d('+x+'px,'+y+'px,0) rotate('+r+'deg) scale('+z+')';
export function pool(host,x,y,w,h,color='#ffb346'){
  return patch(host,null,x,y,w,h,'background:radial-gradient(ellipse closest-side,#fff7d9ed,'+color+'83 19%,'+color+'2a 53%,transparent 100%)');
}
function breathe(node,ms,frames,offset=0){
  node.animate(frames.map(([opacity,transform])=>({opacity,transform})),
    {duration:ms,delay:-offset,iterations:Infinity,direction:'alternate',easing:'ease-in-out'});
}
function flame(host,x,y,s,phase){
  const glow=pool(host,x,y-3,112*s,142*s,'#ff6713');
  breathe(glow,950+phase,[[.54,'scale(.86)'],[.84,'scale(1.14)'],[.68,'scale(.94)'],
    [.88,'scale(1)'],[.59,'scale(.91)'],[.76,'scale(1.05)']],phase);
  if(!ready){
    const ash=patch(host,'defocus',x,y-s*47,87*s,149*s);
    breathe(ash,1970+phase,[[.36,tr(-6,36,.58)],[1,tr(0,0)],[.18,tr(22,-37,1.33,8)]],phase+940);
  }
  for(let j=0;j<2;j++){
    const smoke=patch(host,'smoulder',x,y-71*s,107*s,(154+12*j)*s,'transform-origin:50% 94%');
    const a=j?1:-1;
    breathe(smoke,2400+j*630+phase,[[.37,tr(0,0,.82,a*11)],[.88,tr(0,-3,1.08,-a*5)],[.26,tr(0,-13,1.18,-a*16)]],j*1840+phase);
  }
}
function sunlight(host,x,y,w,h,k){
  const sun=patch(host,'clerestory',x,y,w,h,'transform-origin:72% 0');
  breathe(sun,5170,[[k*.6,'rotate(-1.6deg)'],[k,'rotate(.7deg)'],[k*.78,'rotate(-.2deg)']],1730);
  const fog=patch(host,'drift',x-23,y+33,w*.84,h*.72);
  breathe(fog,6510,[[.22,tr(-68,13,1.1)],[.65,tr(15,-8)],[.34,tr(53,-35,1.15)]],2870);
}
function beam(host){
  // Keep the optical centre fixed, even at the edge of a portrait crop.
  const node=patch(host,'shutter',695,244,394,230,'transform-origin:right center');
  breathe(node,1730,[[.69,'rotate(5.4deg)'],[.93,'rotate(5deg)'],[.75,'rotate(5.2deg)'],[.85,'rotate(5.4deg)']],461);
  // The fabric responds to the light, but the image remains the actual
  // empty screen. Mask away the two hanging curtains and the footlights.
  const fabric=layer(host,'clip-path:polygon(605px 120px,735px 116px,776px 208px,804px 243px,808px 327px,546px 316px,548px 249px,589px 193px);background:linear-gradient(120deg,#251c3200 42%,#211a3094 60%,#5d282170 100%)');
  breathe(fabric,2330,[[.78,'none'],[.38,'none'],[.65,'none'],[.48,'none']]);
  const lens=pool(host,892,244,130,103,'#ffba62');
  breathe(lens,1300,[[.64,'scale(.86)'],[.93,'scale(1.07)'],[.74,'scale(.97)']]);
  const glow=pool(host,670,216,340,244,'#ffcc8f');
  breathe(glow,2660,[[.19,'scale(.93)'],[.46,'scale(1.02)'],[.28,'scale(1)']]);
  const haze=patch(host,'drift',702,226,381,217);
  breathe(haze,4300,[[.62,tr(33,16,.94)],[.83,tr(-47,-16,1.08)]],1700);
}
const centres={
  theatre:[411,207,303,252],dionysia:[446,248,214,305],
  acropolis:[516,143,344,287],athenaeum:[518,209,261,370],
  projector:[684,224,322,173],folio:[521,272,305,272]
};
const palette={
  fire:'#ff741b',sun:'#ffcb70',paper:'#ffdb9a',leaf:'#e2c354',petal:'#ee91af',
  stars:'#70aaff',brass:'#ffad43',glass:'#59d8d5',sea:'#77dbff',rain:'#99beee'
};
export const tint=kind=>palette[kind];
function sceneFor(key){
  const inside=key.startsWith('inside-');
  const registry=globalThis.AstraRoutes;
  const shot=inside?registry?.room(key.slice(7)):registry?.room(key)||registry?.district(key);
  const field=inside?shot?.inner:shot?.outer;
  if(!field)return;
  const [kind,x,y,w]=field,s=inside?1100/450:2;
  return {inside,kind,cx:x*s,cy:y*s,w:w*s,h:w*s*.87};
}
// A bounded plane centred on the actual instrument, tree, lamp or pool.
// The same registration is used in flight, after landing and on return.
function localAir(host,{kind,cx:x,cy:y,w,h}){
  const color=tint(kind);
  if(kind==='fire')flame(host,x,y,w/232,197);
  else if(['stars','sea','rain'].includes(kind)){
    const mist=patch(host,'drift',x,y,w*1.32,h*.75);
    breathe(mist,6100,[[.27,tr(-41,14,1.15)],[.54,tr(34,-8,1)]],2520);
  }else if(kind==='sun'||kind==='leaf'){
    sunlight(host,x,y-h*.27,w*1.2,h*1.11,kind==='sun'?.29:.18);
  }else if(kind==='petal'){
    // A canopy softens the light, leaving the foreground in open shade.
    const air=patch(host,'drift',x,y-h*.12,w*1.12,h*.73);
    breathe(air,5300,[[.12,tr(-46,14)],[.39,tr(21,-7)],[.22,tr(50,-18)]],1300);
  }else if(kind==='paper'){
    // Low reflected light, parallel to the page rather than a roof beam.
    const edge=pool(host,x,y+h*.036,w*.72,h*.13,color);
    breathe(edge,3400,[[.09,tr(-22,0,.82,-3)],[.29,tr(0,0,1,1)],[.14,tr(14,0)]],670);
  }else if(kind==='brass'){
    const rim=pool(host,x-w*.11,y-h*.03,w*.06,h*.39,color);
    breathe(rim,3560,[[.09,tr(0,0,1,22)],[.52,tr(6,4,.93,16)],[.16,tr(8,7,1,13)]],410);
  }
  const reflection=kind==='sea';
  const source=pool(host,x,y,w*.64,reflection?h*.14:h*.67,color);
  breathe(source,3100,[[.12,'scale(.82)'],[.34,'scale(1.14)'],[.19,'scale(.94)']],760);
  if(reflection||kind==='stars'||kind==='glass'){
    for(let j=0;j<3;j++){
      const bar=pool(host,x+(j-1)*w*.09,y+(j-1)*h*.045,w*(.27+.19*j),3+j,color);
      breathe(bar,1350+431*j,[[0,tr(-19,0,.6)],[.61,tr(0,0,1.05)],[0,tr(14,0,.87)]],1120*j);
    }
  }
  // Softly feather the extent of the small GPU field. No full-screen mask.
  return layer(host,'inset:auto;left:'+x+'px;top:'+y+'px;width:460px;height:320px;'+
    'transform:translate(-50%,-50%) scale('+w/344+');mask-image:radial-gradient(ellipse closest-side,black 62%,transparent)');
}
export function atmosphere(parent,key,{animate,phase='rest'}={}){
  if(quiet())return;
  const scene=sceneFor(key);
  if(!centres[key]&&!scene)return;
  const lib=scene?scene.kind!=='fire':key==='athenaeum'||key==='acropolis'||key==='folio';
  prime(lib);
  const inside=scene?.inside||key==='projector'||key==='folio',width=inside?1100:900;
  const host=layer(parent,'contain:layout paint;width:'+width+'px;height:'+width/2+'px;transform-origin:0 0;overflow:hidden');
  host.dataset.air=key;host.setAttribute('aria-hidden','true');
  const [x,y,w,h]=centres[key]||[scene.cx,scene.cy,scene.w,scene.h];
  // A cool penumbra gives the eye room to adjust before a warm reveal.
  const dark=lib?'#081f28':'#200d12';
  const emitter=scene?localAir(host,scene):host;
  if(scene){
    // Leave a generous amount of open sky on narrow crops.
    layer(host,'background:radial-gradient(ellipse '+Math.max(310,w)+'px '+Math.max(255,h)+'px at '+x+'px '+y+'px,transparent 25%,'+dark+'18 72%,'+dark+'43 115%)');
  }else layer(host,'background:radial-gradient(ellipse '+w*.89+'px '+h*.88+'px at '+x+'px '+y+'px,transparent 21%,'+dark+'33 66%,'+dark+'6e 114%),linear-gradient(0deg,#0b0e1b44,transparent 48%)');
  switch(key){
    case 'theatre':
      [[324,214,.48],[475,220,.58],[398,210,.34],[445,233,.5]].forEach((a,i)=>flame(host,...a,178*i));
      break;
    case 'acropolis':
      sunlight(host,515,96,483,347,.96);
      break;
    case 'dionysia':
      flame(host,188,278,1.11,716);flame(host,677,278,1.08,254);flame(host,466,245,.54,45);
      flame(host,433,253,.28,450);
      break;
    case 'athenaeum':
      sunlight(host,524,181,404,501,.72);
      // The opening emits a line of warm light. It falls away outside
      // the door and broadens in the implied reflection on the marble.
      for(const [cx,cy,cw,ch] of [[520,192,28,344],[519,348,52,129],[511,377,124,25]]){
        const seam=pool(host,cx,cy,cw,ch);
        breathe(seam,2720,[[.27,'scale(.91)'],[.52,'scale(1.07)']]);
      }
      break;
    case 'projector':
      beam(host);
      break;
    case 'folio':
      sunlight(host,550,183,486,487,.85);
      flame(host,704,345,.41,121);
      break;
  }
  const grain=scene&&['glass','sea','rain','stars'].includes(scene.kind)?.38:1;
  const fall=patch(host,'defocus',x,y,w,h);
  breathe(fall,6460,[[.71*grain,tr(lib?32:-16,22,1.01,5)],[.93*grain,tr(-8,-14,1.18,-4)],[.6*grain,tr(-37,-44,1.34,-9)]],1870);
  if(inside&&!ready){
    const fine=patch(host,'defocus',x+14,y-12,w*.71,h*.87);
    breathe(fine,3370,[[.91*grain,tr(21,8,1,178)],[.67*grain,tr(-22,-24,1.08,169)]],780);
  }
  if(phase==='rest'){
    host.style.opacity='.83';
  }else{
    const start=phase==='door'?0:phase==='inside'?.24:.34;
    const peak=phase==='door'?.41:.625;
    animate(host,[[start,start?0:.83],[peak,1],[.86,.94],[1,.83]]);
    // Local bloom and rolling smoke at the source, never a white-out.
    const volume=patch(host,'drift',x,y,w*1.5,h);
    animate(volume,[[start,0,tr(44,28,.63)],[peak,.95,tr(0,0)],[1,0,tr(-58,-52,1.28)]]);
    const hotspot=pool(host,x,key==='folio'?348:y,w*.99,h*.89,scene?tint(scene.kind):lib?'#ffca64':'#ff7819');
    animate(hotspot,[[start,0,'scale(.25)'],[peak-.06,lib?.48:.57,'scale(.77)'],[.905,0,'scale(1.42)']]);
  }
  air?.then(paint=>{if(host.isConnected&&!quiet())paint?.(emitter,scene?.kind||key)}).catch(()=>{});
  return host;
}
// The very first light is in the city painting. Each basket keeps its own
// register as the camera passes the bridge. The hill catches the sunset.
export function approach(parent,id,animate){
  const shot=globalThis.AstraRoutes?.room(id)||globalThis.AstraRoutes?.district(id);
  if(shot){
    const [x,y]=shot.aim, span=shot.district?124:78;
    const glint=pool(parent,x,y,span,span*.76,tint(shot.outer[0]));
    animate(glint,[[0,0,'scale(.64)'],[.22,.54,'scale(1.06)'],[.51,0,'scale(1.42)']]);
    return;
  }
  const hill=id==='acropolis'||id==='athenaeum';
  const far=id==='theatre'||id==='acropolis';
  const from=far?0:.83;
  const air=layer(parent);
  if(hill){
    const shaft=patch(air,'clerestory',far?505:515,far?87:96,far?166:483,far?132:347,'transform-origin:70% 0');
    animate(shaft,[[0,from,'rotate(-1deg)'],[.29,.86,'rotate(1.5deg)'],[.52,.27,'rotate(1deg)'],[.64,0]]);
  }else{
    const lamps=far?[[222,283],[247,278],[270,285]]:[[324,214],[398,210],[445,233],[475,220]];
    const r=far?24:52;
    lamps.forEach(([x,y],i)=>{
      const glow=pool(air,x,y,r,r*1.28,'#ff7511');
      animate(glow,[[0,from,'scale(.81)'],[.19+i*.042,.94,'scale(1.04)'],[.45,.52,'scale(1.26)'],[.58,0,'scale(1.37)']]);
    });
  }
}
// Soft, close particles crossing the entrance pupil. The camera overtakes
// them while the sharply focused fragments stay on their own source plane.
export function pass(root,animate,x,y,lib,door=false){
  const side=lib?-1:1,w=Math.min(innerWidth*1.4,innerHeight*1.21);
  const shade=layer(root,'background:radial-gradient(ellipse 66% 73% at '+x+'px '+y+'px,transparent 25%,#100e1d68 74%,#100a13b0)');
  animate(shade,[[0,0],[.38,.89],[.61,.77],[1,0]]);
  for(let j=0;j<2;j++){
    const t=j*.086,sign=j?1:-1;
    const dust=patch(root,'defocus',x+sign*w*.16,y,w*.96,w*.76);
    animate(dust,[[.045+t,0,tr(0,29,.49)],[.32+t,.82,tr(0,9,.86)],
      [.49+t,.97,tr(w*.073*sign,-8,1.37,4*side)],[.89+t,0,tr(w*.51*sign,-117,2.44,15*side)]]);
  }
  if(door)return;
  const haze=patch(root,'drift',x,y,w*1.5,w);
  animate(haze,[[.15,0,tr(-side*w*.26,0,.62)],[.456,.84,tr(0,0,1)],[.75,0,tr(side*w*.52,-w*.2,1.86)]]);
}
