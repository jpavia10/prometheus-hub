import {prime,atmosphere,pass,pool,tint} from "./optics.mjs";
// A door in two paintings. All masks are stationary in the painting's own
// 1100 x 550 reference frame. Only transforms and opacity run on the clock.
const cinema = {
  opening:'498 225,505 224,505 218,578 218,578 224,584 225,583 378,508 378,508 334,498 322',
  aim:[542,290], focus:[675,209],
  leaves:[
    ['498 216,538 216,530 259,525 277,517 294,503 315,517 310,518 332,525 375,498 378','498px 310px',-1],
    ['557 217,585 217,585 377,577 377,581 294,572 276,566 261','584px 291px',1]
  ]
};
const library = {
  opening:'531 83,752 27,752 395,744 400,740 418,725 419,721 437,530 433',
  aim:[637,259], focus:[517,360],
  leaves:[
    ['530 82,618 62,620 435,529 434','530px 256px',-1],
    ['654 53,753 26,753 399,744 400,740 418,725 419,721 439,655 436','753px 240px',1]
  ]
};
const spec = {dionysia:cinema,athenaeum:library};
const px = n => n+'px';
const xy = (x,y) => 'translate3d('+px(x)+','+px(y)+',0)';
const fit = ([x,y,w]) => xy(x,y)+' scale('+w/1100+')';
const points = s => s.split(',').map(pair=>pair.split(' ').map(px).join(' ')).join(',');
function layer(parent, css='', tag='div'){
  const el=document.createElement(tag);
  el.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;transform-origin:0 0;pointer-events:none;'+css;
  if(tag==='img')el.alt='';
  parent.append(el);
  return el;
}
// 21 Dec 2026 (Claude): Joseph's S24 recording showed flat dark and brown rectangles for a few frames going in and a
// dark screen coming out: compositor tiles the phone had not drawn yet. An <img> inside a moving, scaling layer is
// re-drawn into tiles at every new scale, which a phone cannot finish in time at DPR 3. Each painting is now
// decoded before the journey starts (preload) and copied once into a canvas: the GPU then only moves and scales
// a finished texture, so there is nothing left to draw tile by tile. A picture that failed to decode keeps the
// old <img> path. region (in the 1100 x 550 frame) copies only the part a cut-out needs.
const decoded=new Map();
let generation=0;
export function preload(sources,ms=420){
  const ticket=generation;
  const wait=[...new Set(sources.filter(Boolean))].filter(src=>!decoded.has(src)).map(src=>{
    const im=new Image();im.decoding='async';im.src=src;
    return im.decode().then(()=>{if(ticket===generation)decoded.set(src,im)}).catch(()=>{});
  });
  return Promise.race([Promise.all(wait),new Promise(r=>setTimeout(r,ms))]);
}
export function forget(){generation++;decoded.clear()}
function plate(parent, src, css='', region=null){
  const im=decoded.get(src);
  if(!im){
    const old=layer(parent,css,'img');
    old.src=src;
    return old;
  }
  const c=layer(parent,css,'canvas');
  const k=im.naturalWidth/1100, [x,y,w,h]=region||[0,0,1100,im.naturalHeight/k];
  c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
  try{c.getContext('2d').drawImage(im,x*k,y*k,w*k,h*k,0,0,c.width,c.height)}
  catch{
    c.remove();
    const fallback=layer(parent,region?'left:'+px(-x)+';top:'+px(-y)+';width:1100px;height:550px':css,'img');
    fallback.src=src;return fallback;
  }
  return c;
}
// The doorway cut has its own frame: its whole picture fills its box.
function platePicture(parent,src){
  const im=decoded.get(src);
  if(!im){const old=layer(parent,'','img');old.src=src;return old}
  const c=layer(parent,'','canvas');
  c.width=im.naturalWidth;c.height=im.naturalHeight;
  try{c.getContext('2d').drawImage(im,0,0)}
  catch{c.remove();const fallback=layer(parent,'','img');fallback.src=src;return fallback}
  return c;
}
function cutout(parent,src,box,mask,origin,pic=null){
  const [x,y,w,h]=box;
  const shift=pair=>pair.split(' ').map((n,i)=>px(Number.parseFloat(n)-box[i])).join(' ');
  const path=mask.split(',').map(shift).join(',');
  const node=layer(parent,'left:'+px(x)+';top:'+px(y)+';width:'+px(w)+';height:'+px(h)+
    ';overflow:hidden;clip-path:polygon('+path+');transform-origin:'+shift(origin));
  if(decoded.has(src))plate(node,src,'',box);
  else plate(node,src,'left:'+px(-x)+';top:'+px(-y)+';width:1100px;height:550px');
  // Where a leaf crosses the doorway cut, that part is lifted from the denser picture.
  if(pic&&overlap(pic.box,box))sharp(node,pic,null,[x,y]);
  return node;
}
const overlap=([X,Y,W,H],[x,y,w,h])=>x<X+W&&X<x+w&&y<Y+H&&Y<y+h;
// 21 Dec 2026 (Claude): the doorway cut kept by the bridge (bridge.js, sharpen). It sits exactly
// over the same part of the full plate and in the same transformed layer, so it moves with the
// stone and only adds detail. Its edges feather into the plate below, which has the same picture.
function sharp(parent,near,hole,[ox,oy]=[0,0]){
  const [x,y,w,h]=near.box;
  const local=hole?'clip-path:polygon(evenodd,0 0,'+px(w)+' 0,'+px(w)+' '+px(h)+',0 '+px(h)+',0 0,'+
    hole.split(',').map(pair=>pair.split(' ').map((n,i)=>px(Number.parseFloat(n)-[x,y][i])).join(' ')).join(',')+','+
    hole.split(',')[0].split(' ').map((n,i)=>px(Number.parseFloat(n)-[x,y][i])).join(' ')+');':'';
  // Only the cut's inner edges feather. An edge on the painting's border stays hard.
  const edge=(a,lo,hi)=>'linear-gradient('+a+',transparent,#000 '+(lo?8:0)+'%,#000 '+(hi?92:100)+'%,transparent)';
  const feather='mask-image:'+edge('90deg',x>1,x+w<1099)+','+edge('180deg',y>1,y+h<549)+
    ';-webkit-mask-composite:source-in;mask-composite:intersect;';
  const node=layer(parent,'left:'+px(x-ox)+';top:'+px(y-oy)+';width:'+px(w)+';height:'+px(h)+';overflow:hidden;'+local+feather);
  platePicture(node,near.src);
  return node;
}
function folio(room,animate,inside){
  // A three-leaf turn. Shared binding, offset crests, and a bright leading
  // edge that crosses the spine before the last sheet lands.
  const pageShape='523 331,535 327,552 326,613 332,642 377,541 375,523 383';
  for(let i=0;i<3;i++){
    const t=.446+i*.055;
    const sheet=cutout(room,inside,[520,320,126,68],pageShape,'523 376');
    const fold=layer(sheet,'left:-8px;top:0;width:138px;height:68px;background:linear-gradient(93deg,#5b2c11a3,transparent 21%,#fff8bdae 54%,#e8ab4563 76%,#fff6be)');
    animate(fold,[[t,0],[t+.145,.96],[t+.26,.19],[t+.334,0]]);
    const lift=(a,b,y)=>'perspective(400px) translateY('+y+'px) rotateY('+a+'deg) skewY('+b+'deg)';
    animate(sheet,[[t,0,lift(0,0,0)],[t+.027,1,lift(-3,-2,0)],
      [t+.112,1,lift(-56,-15,-2)],[t+.161,1,lift(-89,-21,-3)],
      [t+.21,1,lift(-127,-11,-1)],[t+.284,1,lift(-174,-1,0)],[t+.34,0,lift(-180,0,0)]]);
  }
  const pageLight=pool(room,521,349,234,85,'#ffd081');
  animate(pageLight,[[.41,0,xy(66,1)],[.633,.57,xy(0,-2)],[.93,0,xy(-76,0)]]);
}
const unit=1100/450;
const pathOf=coords=>coords.map(p=>p.map(n=>Math.round(n*unit)).join(' ')).join(',');
const parse=path=>path.split(',').map(pair=>pair.split(' ').map(Number));
function crop(mask){
  const p=parse(mask), xs=p.map(a=>a[0]), ys=p.map(a=>a[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  return [x,y,Math.max(...xs)-x,Math.max(...ys)-y];
}
// An opening follows the architecture. Only hinged doors have solid leaves.
// An open loggia, table or gangway can never grow an invented door.
function aperture({gate:[l,t,r,b,kind],focus,panels}){
  const cx=(l+r)/2,cy=(t+b)/2,rx=(r-l)/2,ry=(b-t)/2;
  const arch=['arch','round','vault','half'].includes(kind);
  const cap=Math.min(rx,ry*.78);
  const arc=(a,z,h,y)=>Array.from({length:17},(_,i)=>{
    const angle=a+(z-a)*i/16;
    return [cx+rx*Math.cos(angle),y+h*Math.sin(angle)];
  });
  const quad=(a,c)=>[[a,t],[c,t],[c,b],[a,b]];
  const contour=panels?[...panels[0].slice(0,-2),...panels[1].slice(0,-1),panels[0].at(-1)]:
    kind==='oval'?arc(0,2*Math.PI,ry,cy):
    arch?[[l,b],...arc(Math.PI,2*Math.PI,cap,t+cap),[r,b]]:quad(l,r);
  const leaves=[];
  function leaf(coords,edge,side){
    leaves.push([pathOf(coords),pathOf([[edge,cy]]),side]);
  }
  if(panels){
    leaf(panels[0],l,-1);
    leaf(panels[1],r,1);
  }else if(kind==='vault'){
    leaf([[l,b],...arc(Math.PI,1.5*Math.PI,cap,t+cap),[cx,b]],l,-1);
    leaf([[cx,b],...arc(1.5*Math.PI,2*Math.PI,cap,t+cap),[r,b]],r,1);
  }
  if(kind==='pair'){leaf(quad(l,cx),l,-1);leaf(quad(cx,r),r,1)}
  if(kind==='left'||kind==='round')leaf(contour,l,-1);
  if(kind==='right')leaf(contour,r,1);
  if(kind==='half')leaf([[cx,t+cap],[r,t+cap*.72],[r,b],[cx,b-ry*.17]],r,1);
  if(kind==='ajar')leaf([[l,t],[l+rx*.74,t+ry*.2],[l+rx*.74,b-ry*.21],[l,b]],l,-1);
  if(kind==='drape'){
    leaf([[l,t],[cx,t],[l+rx*.43,cy],[l+rx*.17,cy+ry*.15],[l+rx*.42,b],[l,b]],l,-1);
  }
  return {opening:pathOf(contour),aim:[cx*unit,cy*unit],focus,leaves,
    width:rx*2*unit,height:ry*2*unit,sill:b*unit,kind};
}
// Follow the inlaid brass ellipse on the Observatory's chart. The glints
// follow the perspective of the table and leave its engraved lines visible.
function meridian(room,animate){
  for(let i=0;i<9;i++){
    const a=(1.05+i*.116)*Math.PI,t=.42+i*.042;
    const x=561+165*Math.cos(a),y=415+40*Math.sin(a);
    const star=pool(room,x,y,i===4?38:17,10,'#ffd17e');
    animate(star,[[t,0],[t+.064,.91],[t+.21,0]]);
  }
  const north=pool(room,560,388,60,22,'#87caff');
  animate(north,[[.54,0],[.69,.8],[.89,0]]);
}
// A single beat at the far end of the move. The surface is a local cut
// from the arriving room, sampled at exactly the same scale as the plate.
function accent(room,src,{mask,gesture,inner},animate){
  const shape=pathOf(parse(mask)),box=crop(shape),[x,y,w,h]=box,color=tint(inner[0]);
  const origin=(x+w/2)+' '+y;
  const piece=cutout(room,src,box,shape,origin);
  const pose=(a,b=0)=>'perspective(620px) rotate('+a+'deg) rotateX('+b+'deg)';
  const turn=gesture==='swing'?7:gesture==='balance'?3:0;
  if(turn){
    animate(piece,[[.38,0,pose(0)],[.46,.96,pose(-turn*.7)],[.565,1,pose(-turn)],[.753,1,pose(turn*.57)],[.94,0,pose(0)]]);
  }else if(gesture==='lift'){
    piece.style.transformOrigin='10% 88%';
    animate(piece,[[.41,0,pose(0)],[.47,1,pose(-1,5)],[.63,1,pose(-6,38)],[.76,1,pose(-4,26)],[.9,0,pose(0)]]);
  }else if(gesture==='wings'){
    piece.style.transformOrigin='50% 70%';
    animate(piece,[[.37,0,pose(0)],[.46,1,pose(-1,12)],[.61,1,pose(0,46)],[.84,1,pose(0,-5)],[.93,0,pose(0)]]);
  }else animate(piece,[[.36,0],[.46,1],[.81,1],[.93,0]]);
  if(gesture==='orbit'||gesture==='fan'){
    const ring=layer(piece,'inset:-60%;width:220%;height:220%;transform-origin:center;'+
      'background:conic-gradient(from 0deg,transparent 51%,'+color+'00 66%,'+color+'77 83%,#fff9cae8 88%,transparent 91%)');
    animate(ring,[[.36,0,'rotate(-130deg)'],[.58,.83,'rotate(-14deg)'],[.8,.58,'rotate(116deg)'],[.94,0,'rotate(162deg)']]);
  }else if(gesture==='strings'||gesture==='windows'){
    const n=gesture==='strings'?9:3;
    for(let i=0;i<n;i++){
      const t=.38+i*.32/n,lit=pool(piece,(i+.5)*w/n,h*.53,w*1.56/n,h*1.72,color);
      animate(lit,[[t,0],[t+.085,.76],[t+.216,0]]);
    }
  }else{
    const rise=gesture==='climb',water=gesture==='ripple';
    const sheen=layer(piece,'width:100%;height:100%;background:'+(water?
      'repeating-linear-gradient(-6deg,transparent 0 9%,#d5f7ff80 11%,transparent 14% 17%)':
      'linear-gradient(112deg,transparent 15%,'+color+'60 41%,#fff9dbde 51%,'+color+'38 58%,transparent 78%)'));
    animate(sheen,[[.35,0,xy(-w,rise?h*.4:0)],[.585,water?.57:.79,xy(-w*.09,0)],
      [.79,.64,xy(w*.46,rise?-h*.19:0)],[.93,0,xy(w,0)]]);
  }
}
function stage(move,animate,base){
  const {k,back,img,other,bounds,door,near:doorway}=move;
  const route=globalThis.AstraRoutes?.room(k);
  const shape=route?aperture(route):spec[k];
  const {opening,aim:[ax,ay],focus:[fx,fy],leaves}=shape;
  const color=route?tint(route.inner[0]):'#ffb346';
  const W=innerWidth,H=innerHeight;
  const outside=back?other:img.src, inside=back?img.src:other;
  const room=layer(base,'width:1100px;height:550px');
  plate(room,inside);
  const normal=Math.max(W/1100,H/550);
  const target=[Math.max(W-normal*1100,Math.min(0,W/2-fx*normal)),(H-normal*550)/2,1100*normal];
  const roomEnd=fit(back?bounds:move.landing||target);
  const clamp=(x,lo)=>Math.max(lo,Math.min(0,x));
  // On a narrow display, catch the telescope above the parapet before
  // settling on the meridian. A wide view already sees both at once.
  const reveal=k==='observatory'?Math.min(236,W/normal*.9):0;
  const explored=back&&bounds.some((n,i)=>Math.abs(n-target[i])>2);
  const depth=(scale,pan)=>{
    if(explored){
      // Back out from the user's current pan and zoom. Do not whip the
      // camera back across the panorama to the original arrival point.
      return fit([W/2+(bounds[0]-W/2)*scale,H/2+(bounds[1]-H/2)*scale,bounds[2]*scale]);
    }
    const z=normal*scale;
    return xy(clamp(W/2-(fx+reveal*pan)*z,W-1100*z),(H-550*z)/2)+' scale('+z+')';
  };
  // Keep a trace of the room beneath the door so its tiles are drawn
  // before the opening. At opacity zero Chromium can discard the layer.
  room.style.opacity='.004';
  animate(room,[[0,.004,depth(1,1)],[.062,.004,depth(1,1)],[.116,1,depth(1,1)],
    [.29,1,depth(1.008,.98)],[.41,1,depth(1.03,.88)],[.55,1,depth(1.064,.55)],
    [.64,1,depth(1.069,.30)],[.73,1,depth(1.048,.11)],[.84,1,depth(1.013,.017)],
    [.95,1,roomEnd],[1,1,roomEnd]]);
  const bronze=k==='athenaeum';
  prime(route?route.inner[0]!=='fire':bronze);
  if(k==='observatory')meridian(room,animate);
  else if(route)accent(room,inside,route,animate);
  if(bronze)folio(room,animate,inside);
  atmosphere(room,route?'inside-'+k:bronze?'folio':'projector',{animate,phase:'inside'});
  const stone=layer(base,'width:1100px;height:550px');
  const open=!leaves.length;
  const hole='polygon(evenodd,0 0,1100px 0,1100px 550px,0 550px,0 0,'+points(opening)+','+points(opening.split(',')[0])+')';
  // A view through an opening, over a piano or across a chessboard has
  // no solid leaves. Feather both resolutions together in painting space.
  const surround=open?layer(stone,'mask-image:radial-gradient(ellipse '+px(shape.width*.74)+' '+px(shape.height*.73)+
    ' at '+px(ax)+' '+px(ay)+',transparent 19%,#0006 56%,#000 98%)'):stone;
  plate(surround,outside,open?'':'clip-path:'+hole);
  if(doorway)sharp(surround,doorway,open?null:opening);
  const spill=pool(stone,ax,ay,route?shape.width*1.5:bronze?287:172,route?shape.height*1.23:bronze?389:220,color);
  animate(spill,[[.08,0,'scale(.15)'],[.31,.46,'scale(.78)'],[.47,.25,'scale(1.15)'],[.6,0,'scale(1.45)']]);
  if(!open){
    const w=shape.width|| (bronze?190:86);
    const floor=pool(stone,ax,shape.sill||(bronze?435:376),w*1.76,68,color);
    animate(floor,[[.14,0,'scale(.15,.12)'],[.37,.64,'scale(.78,.38)'],[.54,0,'scale(1.35,.78)']]);
  }
  for(const [mask,origin,side] of leaves){
    const box=route?crop(mask):bronze?[side<0?528:652,23,104,420]:[side<0?497:555,215,42,167];
    const wing=cutout(stone,outside,box,mask,origin,doorway);
    if(bronze||route&&shape.kind!=='drape'){
      const swing=deg=>'perspective(560px) rotateY('+(-side*deg)+'deg)';
      animate(wing,[[.145,1,swing(0)],[.205,1,swing(7)],[.285,1,swing(31)],
        [.38,1,swing(61)],[.475,1,swing(82)],[.55,0,swing(89)]]);
    }else animate(wing,[[.12,1,'scaleX(1)'],[.36,1,'scaleX(.72)'],[.55,1,'scaleX(.21)'],[.7,0,'scaleX(.08)']]);
  }
  const shut=layer(stone);
  plate(shut,outside);
  if(doorway)sharp(shut,doorway,null);
  animate(shut,[[0,1],[.12,1],[open?.36:.19,0]]);
  const entry=back?door:bounds,start=fit(entry);
  stone.style.transform=start;
  // Move the point under the camera from its actual screen position.
  // Recentring in a single keyframe used to jerk low and off-axis doors.
  const s=entry[2]/1100,x0=entry[0]+ax*s,y0=entry[1]+ay*s;
  const soft=!doorway&&s*(globalThis.devicePixelRatio||1)>2.1;
  const approach=(travel,pan)=>{
    const z=s*(1+travel*(soft?.59:1.58));
    return xy(clamp(x0+(W/2-x0)*pan-ax*z,W-1100*z),
      clamp(y0+(H/2-y0)*pan-ay*z,H-550*z))+' scale('+z+')';
  };
  animate(stone,[[0,1,start],[.05,1,start],[.121,1,approach(.013,.054)],
    [.195,1,approach(.051,.18)],[.278,1,approach(.125,.43)],
    [.36,1,approach(.248,.71)],[.432,soft?.78:1,approach(.395,.9)],
    [.51,soft?.27:.82,approach(.615,.99)],[.578,soft?0:.34,approach(.82,1)],
    [.65,0,approach(1,1)]]);
  pass(base,animate,W/2,H/2,route?route.inner[0]!=='fire':bronze);
  if(route){
    if(open)return;
    const gleam=pool(stone,ax,ay,Math.max(8,shape.width*.07),shape.height*.94,color);
    animate(gleam,[[.07,0],[.24,.81,'scaleX(1)'],[.43,.28,'scaleX(4)'],[.58,0,'scaleX(6)']]);
    return;
  }
  for(const side of [-1,1]){
    const trim=bronze?ax+side*18:ax+side*12;
    const edge=pool(stone,trim,ay,bronze?18:7,bronze?320:139,bronze?'#ffcd62':'#ff7919');
    animate(edge,[[.045,0],[.21,.82,xy(side*3,0)],[.37,.61,xy(side*(bronze?29:10),0)],
      [.54,0,xy(side*(bronze?81:25),0)]]);
  }
}
export async function playThreshold(bridge,plan,reduced,t0){
  const move=bridge.move;
  if(!move)return Promise.resolve({plan,ended:"instant",playedMs:0});
  const {root,img,back,signal,stop}=move;
  const minimum=move.lead?960:1200;
  // The native link has already navigated. Leave the registered first
  // frame on screen for a bounded decode, and never delay a skip.
  if(!bridge.light()&&!reduced&&!bridge.still()&&move.door){
    // Decode once, in parallel with the room's independent preview. A
    // late painter can never extend the move or restart it after a skip.
    const spare=(move.deadline??Infinity)-performance.now()-minimum;
    const wait=Math.max(0,Math.min(move.lead?780:500,spare-20));
    if(img.complete&&img.naturalWidth)decoded.set(img.src,img);
    const textures=preload([img.src,move.ready?null:move.other,move.near?.src],wait);
    await new Promise(resolve=>{
      const finish=()=>{clearTimeout(timer);signal.removeEventListener('abort',finish);resolve();};
      const timer=setTimeout(finish,wait);
      signal.addEventListener('abort',finish,{once:true});
      Promise.all([textures,move.ready]).then(finish,finish);
    });
    if(move.incoming)decoded.set(move.other,move.incoming);
  }
  if(signal.aborted){forget();return {plan,ended:move.ended||'instant',playedMs:0}}
  const budget=move.deadline==null?Infinity:move.deadline-performance.now();
  // A warm door already in motion has used part of the 1.8s budget. Keep
  // its opening if there is time left for the swing and reveal together.
  const still=reduced||bridge.still(), simple=still||bridge.light()||!move.other||!move.door||
    !decoded.has(img.src)||!decoded.has(move.other)||budget<minimum;
  if(move.lead&&!simple){
    move.lead.pause();
    const {left,top,width}=img.getBoundingClientRect();
    move.bounds=[left,top,width];
  }
  move.dissolve=simple;
  // Respect the existing adapter deadline, including cold document work.
  const wideCold=!bridge.guided&&innerWidth>=1000;
  const duration=Math.min(Math.max(0,budget),still?430:simple?680:wideCold?(back?1320:1390):back?1490:1610);
  const first=performance.now();
  let last,raf,firstFrameMs,maxFrameMs=0;
  const done=new Promise(resolve=>{
    bridge.end=ended=>{
      cancelAnimationFrame(raf);
      resolve({plan:{...plan,mode:simple?'crossfade':'painted',durationMs:duration},
        ended,playedMs:performance.now()-first,firstFrameMs,maxFrameMs});
    };
  });
  function sample(t){
    if(last!==undefined)maxFrameMs=Math.max(maxFrameMs,t-last);
    else firstFrameMs=Math.max(0,t-t0);
    last=t;raf=requestAnimationFrame(sample);
  }
  raf=requestAnimationFrame(sample);
  function animate(el,keys){
    const frames=keys.map(([offset,opacity,transform])=>({offset,opacity,...(transform?{transform}:{})}));
    if(frames[0].offset)frames.unshift({...frames[0],offset:0});
    if(frames.at(-1).offset<1)frames.push({...frames.at(-1),offset:1});
    return el.animate(frames,{duration,fill:'both',direction:back?'reverse':'normal'});
  }
  if(!bridge.guided){
    const skip=layer(root,'pointer-events:auto;left:auto;top:auto;bottom:max(18px,env(safe-area-inset-bottom));right:16px;z-index:2;width:72px;height:44px;min-height:44px;display:grid;place-items:center;padding:0;border-radius:24px;border:1px solid #ffe5ba80;background:#160e0acf;color:#fff4df;font:14px system-ui','button');
    skip.textContent='Skip';skip.setAttribute('aria-label','Skip transition');
    skip.onclick=()=>stop('tap');
  }
  root.style.pointerEvents='auto';
  root.setAttribute('role','status');
  root.setAttribute('aria-label',back?'Returning to the entrance':'Stepping inside');
  try{
    if(!simple){
      const base=layer(root,'overflow:hidden');
      base.setAttribute('aria-hidden','true');
      root.prepend(base);
      stage(move,animate,base);
      img.style.zIndex='1';
      img.animate([{opacity:1},{opacity:0}],{delay:42,duration:95,fill:'both'});
    }
  }finally{forget()}
  const out=root.animate([{opacity:1},{opacity:1,offset:simple?.32:.82},{opacity:bridge.guided&&!simple?1:0}],{duration,fill:'both'});
  out.onfinish=()=>stop('complete');
  return done;
}
