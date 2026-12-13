/* Logical scene camera. Pixels of source art never enter the navigation math. */
(function(root){
  'use strict';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const cover=(w,h,W,H)=>Math.max(W/w,H/h);
  function constrain(v,w,h,W,H,angle=0,maxScale=Infinity){
    const a=angle*Math.PI/180,c=Math.abs(Math.cos(a)),d=Math.abs(Math.sin(a));
    const hx=(W*c+H*d)/2,hy=(W*d+H*c)/2;
    const floor=Math.max(2*hx/w,2*hy/h);
    const s=clamp(v.s,floor,Math.max(floor,maxScale));
    const rx=Math.min(w/2,hx/s),ry=Math.min(h/2,hy/s);
    return {s,x:clamp(v.x,rx,w-rx),y:clamp(v.y,ry,h-ry)};
  }
  function requiredAt(x,y,u,v,w,h,W,H){
    const eps=1e-6;
    return Math.max(u/Math.max(eps,x),v/Math.max(eps,y),(W-u)/Math.max(eps,w-x),(H-v)/Math.max(eps,h-y));
  }
  function resize(v,w,h,oldW,oldH,W,H,maxScale=Infinity){
    return constrain({...v,s:v.s*cover(w,h,W,H)/cover(w,h,oldW,oldH)},w,h,W,H,0,maxScale);
  }
  function canvasCity(v,srcW,srcH,W,H,cssW,cssH){
    const sx=v.s*2896/srcW*W/cssW,sy=v.s*1448/srcH*H/cssH;
    return {x:W/2-v.x/2896*srcW*sx,y:H/2-v.y/1448*srcH*sy,w:srcW*sx,h:srcH*sy};
  }
  root.AtlasCamera=Object.freeze({cover,constrain,requiredAt,resize,canvasCity});
})(typeof window==='undefined'?globalThis:window);
