import {wake,prime,star,shaft,veil,bloom} from "./optics.mjs";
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
function plate(parent, src, css=''){
  const im=layer(parent,css,'img');
  im.src=src;
  return im;
}
function light(parent,x,y,w,h,color='#ffcb78'){
  return layer(parent,'left:'+px(x-w/2)+';top:'+px(y-h/2)+';width:'+px(w)+';height:'+px(h)+
    ';transform-origin:center;background:radial-gradient(ellipse closest-side,#fff8d9dd,'+color+'77 32%,transparent 100%)');
}
function projector(room,animate){
  // The visible lens is at 891,244. Its light lands inside the painted screen.
  shaft(room,animate,892,244,385,206,5,.375,.64,.986,1);
  const gate=layer(room,'left:518px;top:106px;width:374px;height:212px;overflow:hidden;clip-path:polygon(0 0,100% 62%,100% 69%,0 100%)');
  const dust=veil(gate,'pollen',189,110,404,258);
  animate(dust,[[.39,0,xy(32,15)],[.57,.95,xy(11,3)],[.79,.84,xy(-9,-5)],[.975,0,xy(-38,-13)]]);
  const screen=bloom(room,677,221,342,228,'#ffd68c');
  animate(screen,[[.44,0,'scale(.12)'],[.635,.73,'scale(.86)'],[.72,.49,'scale(1.06)'],[.97,0,'scale(1.22)']]);
  star(room,animate,892,244,138,.65,.29,false);
  // The screen occupies the phone crop, with the projector off the right edge.
  for(const side of [-1,1])for(let i=0;i<3;i++){
    star(room,animate,side<0?486:859,273-46*i,43,.56+.092*i,.15,false);
  }
}
function folio(room,animate,inside){
  shaft(room,animate,705,-11,563,218,-56,.29,.62,.98,1);
  const sun=veil(room,'pollen',516,225,411,392);
  animate(sun,[[.3,0,xy(34,-18)],[.57,.93,xy(4,-3)],[.82,.77,xy(-16,5)],[.98,0,xy(-36,12)]]);
  // A three-leaf turn. Shared binding, offset crests, and a bright leading
  // edge that crosses the spine before the last sheet lands.
  const pageShape='polygon(523px 331px,535px 327px,552px 326px,613px 332px,642px 377px,541px 375px,523px 383px)';
  for(let i=0;i<3;i++){
    const t=.446+i*.055;
    const sheet=layer(room,'transform-origin:523px 376px;clip-path:'+pageShape);
    plate(sheet,inside);
    const fold=layer(sheet,'left:512px;top:320px;width:138px;height:68px;background:linear-gradient(93deg,#5b2c11a3,transparent 21%,#fff8bdae 54%,#e8ab4563 76%,#fff6be)');
    animate(fold,[[t,0],[t+.145,.96],[t+.26,.19],[t+.334,0]]);
    const lift=(a,b,y)=>'perspective(400px) translateY('+y+'px) rotateY('+a+'deg) skewY('+b+'deg)';
    animate(sheet,[[t,0,lift(0,0,0)],[t+.027,1,lift(-3,-2,0)],
      [t+.112,1,lift(-56,-15,-2)],[t+.161,1,lift(-89,-21,-3)],
      [t+.21,1,lift(-127,-11,-1)],[t+.284,1,lift(-174,-1,0)],[t+.34,0,lift(-180,0,0)]]);
  }
  const letters=veil(room,'pollen',520,319,192,132);
  animate(letters,[[.45,0,'scale(.2)'],[.61,1,xy(5,-7)+' scale(.88)'],
     [.766,.91,xy(-12,-44)+' scale(1.25)'],[.975,0,xy(-22,-92)+' scale(1.55)']]);
  star(room,animate,524,350,101,.674,.23,false);
  star(room,animate,704,343,63,.755,.2,false);
}
function stage(move,animate,base){
  const {k,back,img,other,bounds,door}=move;
  const {opening,aim:[ax,ay],focus:[fx,fy],leaves}=spec[k];
  const W=innerWidth,H=innerHeight;
  const outside=back?other:img.src, inside=back?img.src:other;
  const room=layer(base,'width:1100px;height:550px');
  plate(room,inside);
  const normal=Math.max(W/1100,H/550);
  const target=[Math.max(W-normal*1100,Math.min(0,W/2-fx*normal)),(H-normal*550)/2,1100*normal];
  const near=normal;
  const startSize=k==='athenaeum'?1:.86;
  const through=(x,y,s)=>xy(Math.min(0,Math.max(W-1100*s,W/2-x*s)),H/2-y*s)+' scale('+s+')';
  const roomEnd=fit(back?bounds:target);
  // Small, deep stage at first sight. The interior travels more slowly than
  // the stone surround. By the time the surround passes, the room covers.
  const mid=through(fx,275,near*1.02);
  animate(room,[[0,1,through(fx,275,near*startSize)],[.29,1,through(fx,275,near*(startSize+.02))],
    [.47,1,mid],[.65,1,through(fx,275,near*1.09)],[.96,1,roomEnd],[1,1,roomEnd]]);
  const bronze=k==='athenaeum';
  prime(bronze);
  if(bronze)folio(room,animate,inside);else projector(room,animate);
  room.style.background='#3c2116';
  const stone=layer(base,'width:1100px;height:550px');
  const hole='polygon(evenodd,0 0,1100px 0,1100px 550px,0 550px,0 0,'+points(opening)+','+points(opening.split(',')[0])+')';
  plate(stone,outside,'clip-path:'+hole);
  const spill=light(stone,ax,ay,172,220);
  animate(spill,[[.08,0,'scale(.15)'],[.31,.46,'scale(.78)'],[.47,.25,'scale(1.15)'],[.6,0,'scale(1.45)']]);
  const floor=layer(stone,'left:'+px(ax-121)+';top:'+px(bronze?435:376)+';width:242px;height:155px;clip-path:polygon(36% 0,66% 0,100% 100%,0 100%);background:linear-gradient(#ffdb8dbb,transparent);transform-origin:50% 0');
  animate(floor,[[.11,0,'scale(.25,.1)'],[.38,.72,'scale(1)'],[.54,0,'scale(1.5)']]);
  for(const [mask,origin,side] of leaves){
    const wing=plate(stone,outside,'clip-path:polygon('+points(mask)+');transform-origin:'+origin);
    if(bronze){
      const swing=deg=>'perspective(560px) rotateY('+(side*deg)+'deg)';
      animate(wing,[[.11,1,swing(0)],[.32,1,swing(34)],[.49,1,swing(79)],[.62,0,swing(89)]]);
    }else animate(wing,[[.12,1,'scaleX(1)'],[.36,1,'scaleX(.72)'],[.55,1,'scaleX(.21)'],[.7,0,'scaleX(.08)']]);
  }
  const shut=plate(stone,outside);
  animate(shut,[[0,1],[.12,1],[.32,0]]);
  const start=fit(back?door:bounds);
  const s=(back?door:bounds)[2]/1100;
  const finish=Math.max(s*2.5,Math.min(s*4.6,W/(bronze?190:73)),H/(bronze?350:138));
  animate(stone,[[0,1,start],[.26,1,through(ax,ay,s*1.28)],
    [.43,1,through(ax,ay,s*1.99)],[.55,1,through(ax,ay,Math.max(s*2.55,finish*.74))],
    [.68,0,through(ax,ay,finish*1.18)],[1,0,through(ax,ay,finish*1.18)]]);
  wake(base,animate,W/2,H/2,bronze,"inside");
  for(const side of [-1,1]){
    const trim=bronze?ax+side*18:ax+side*12;
    const edge=bloom(stone,trim,ay,bronze?18:7,bronze?320:139,bronze?'#ffcd62':'#ff7919');
    animate(edge,[[.045,0],[.21,.82,xy(side*3,0)],[.37,.61,xy(side*(bronze?29:10),0)],
      [.54,0,xy(side*(bronze?81:25),0)]]);
  }
}
export function playThreshold(bridge,plan,reduced,t0){
  const move=bridge.move;
  if(!move)return Promise.resolve({plan,ended:"instant",playedMs:0});
  const {root,img,back,signal,stop}=move;
  if(signal.aborted)return Promise.resolve({plan,ended:'instant',playedMs:0});
  const still=reduced||bridge.still(), simple=still||bridge.light()||!move.other||!move.door;
  const duration=still?430:simple?680:back?1490:1610;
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
  const base=layer(root,'overflow:hidden');
  base.setAttribute('aria-hidden','true');
  if(!simple){
    base.style.background='#3c2116';
    stage(move,animate,base);
    img.style.zIndex='1';
    img.animate([{opacity:1},{opacity:0}],{duration:145,fill:'both'});
  }
  const skip=layer(root,'pointer-events:auto;left:auto;top:auto;bottom:max(18px,env(safe-area-inset-bottom));right:16px;z-index:2;width:72px;height:44px;min-height:44px;display:grid;place-items:center;padding:0;border-radius:24px;border:1px solid #ffe5ba80;background:#160e0acf;color:#fff4df;font:14px system-ui','button');
  skip.textContent='Skip';skip.setAttribute('aria-label','Skip transition');
  skip.onclick=()=>stop('tap');
  root.style.pointerEvents='auto';
  root.setAttribute('role','status');
  root.setAttribute('aria-label',back?'Returning to the entrance':'Stepping inside');
  const out=root.animate([{opacity:1},{opacity:1,offset:simple?.32:.82},{opacity:0}],{duration,fill:'both'});
  out.onfinish=()=>stop('complete');
  return done;
}
