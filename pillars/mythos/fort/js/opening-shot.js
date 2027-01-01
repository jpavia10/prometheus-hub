/* A camera track in the playable scene. Positions come from the convoy and
   the chosen clearing. No duplicate movie world, no advancing the town here. */
const ease = t => (t=Math.min(1,Math.max(0,t)), t*t*(3-2*t));
const mix = (a,b,u) => a+(b-a)*u;

export function trackOpening(S, op, still = false) {
  if (!op || op.established || op.phase === "camp_complete") return;
  const c = S.cam, [x,y] = op.wagons[0].pos;
  const narrow = S.w < S.h;
  const near = Math.min(365,S.w/2.08,S.h/2.9);
  const wide = Math.min(112,S.w/7.45,S.h/5.55);
  const select = Math.min(78,S.w/11.8,S.h/9.1);
  const site = op.selectedSite || op.previewSite;
  const cx = site ? site.x+.5 : op.entryPoint[0]+12.5;
  const cy = site ? site.y+.5 : op.entryPoint[1]+.5;
  let target;
  if(op.phase === "convoy_arriving") {
    const u = Math.min(1,op.elapsedSec/(op.journey?.approach || 2));
    const rise = ease((u-.52)/.48), span = ease((u-.18)/.52);
    target = still ? {x:op.entryPoint[0]+2,y,z:select,yaw:0} : {
      x:mix(x-.03-.95*span,cx-1.5,rise), y:mix(y+.08,cy+.7,rise),
      yaw:mix(mix(narrow?-1.42:-.66,-.88,span),.14,rise),
      z:mix(mix(near,near*.7,span),select,rise)
    };
  } else if(op.phase === "site_selection") {
    // After this shot the player owns the camera until confirmation.
    if(S.lastArrival === op.phase) return;
    target = {x:cx-1.5,y:cy+.7,z:select,yaw:.14};
  } else if(op.phase === "wagons_pathing") {
    const dist=Math.hypot(x-cx-2,y-cy-2);
    const nearCamp=ease(1-dist/4);
    const elapsed = op.elapsedSec - (op.pathStart ?? op.elapsedSec-2);
    const enter = ease(elapsed/1.25);
    target={x:mix(x-.55,cx+.63,nearCamp),y:mix(y,cy+1.25,nearCamp),
      z:mix(near*.57,wide,nearCamp),yaw:mix(-.84,-.16,nearCamp)};
    if(still)target={x:cx+.5,y:cy+1,z:wide,yaw:0};
    else {
      if (S.lastArrival==="site_selection") S.chooseAt={...c};
      if (enter<1 && S.chooseAt) for(const key of ["x","y","z","yaw"]) {
        target[key]=mix(S.chooseAt[key],target[key],enter);
      }
    }
  } else {
    const p = op.campBuildProgressSec / op.campBuildRequiredSec;
    const unload = op.journey ? op.journey.unloadTime/op.journey.unload : 1;
    const move = still ? 0 : ease(unload/.34)*(1-ease((unload-.67)/.33));
    const build = still ? 0 : ease(p/.17)*(1-ease((p-.72)/.28));
    target={x:cx+.63+move*1.09-build*.58,y:cy+1.25-move*.32-build*1.35,
      z:wide*(1+.5*move+.42*build),yaw:still?0:-.16+.34*ease(p)};
  }
  Object.assign(c,target); S.lastArrival=op.phase; S.view();
}

/* Grow a local woodland beside the western approach. The very same trees
   can be logged by the first lumber crew. The lane is clear down the middle. */
export function approachWood(land, op) {
  if(!op?.journey || op.established || !land.grove) return;
  const base=land.grove, [x0,y0]=op.entryPoint;
  const margin=(x,y)=>{
    const u=x-x0,v=y-y0;
    const edge=Math.abs(v)-1.02-.22*Math.sin(u*1.88);
    const width=1-ease((u-2+Math.cos(v*.73)*2)/4);
    const band=width*ease(edge/.82)*(1-ease((Math.abs(v)-6)/5))*ease((u+20)/6);
    return Math.max(base(x,y),band);
  };
  land.grove=Object.assign(margin,{list:base.list});
  // Unlike the paved highways, this narrow trail has no broad verge.
  land.trailTrees=(x,y)=>x>x0-18 && x<x0+5 && Math.abs(y-y0)>1.42 &&
    Math.abs(y-y0)<7 && margin(x,y)>.3;
  // Use the terrain's existing distance field for the rutted woodland track.
  // It tapers into grass before the camp. Permanent roads elsewhere are untouched.
  const tex = land.tRoad?.image;
  if(!tex) return;
  const step=5000/tex.width;
  for(let j=Math.floor((y0-8)/step);j<=(y0+8)/step;j++) {
    for(let i=Math.floor((x0-25)/step);i<=(x0+9)/step;i++) {
      const u=(i+.5)*step-x0, v=(j+.5)*step-y0;
      const depth=Math.hypot(Math.max(-18-u,0,u-5),v+.32*Math.sin(.46*u));
      const index=j*tex.width+i;
      tex.data[index]=Math.min(tex.data[index],255*Math.sqrt(depth*1.6/80));
    }
  }
  land.tRoad.needsUpdate=true;
}

/* Draw the actual plan at ground height, above the grass. The camp rope,
   stockpile and three parking bays have distinct shapes even without colour. */
export function markClearing(canvas,S,site) {
  if (!site) { if (!canvas.hidden) canvas.hidden = true; return; }
  if (canvas.hidden) canvas.hidden = false;
  const scale = Math.min(2,devicePixelRatio || 1);
  const {x,y,valid} = site;
  const key=[S.w,S.h,S.cam.x,S.cam.y,S.cam.z,S.cam.yaw,x,y,valid,scale].join("/");
  if(canvas.dataset.view===key)return;
  canvas.dataset.view=key;
  canvas.width=Math.round(S.w*scale);canvas.height=Math.round(S.h*scale);
  const g=canvas.getContext("2d");
  g.scale(scale,scale);g.lineJoin="round";
  const project=(u,v)=>S.project(u,S.land.heightAt(u,v)+.02,v);
  const edge=valid?"#ffe2a3":"#ff9d82";
  function plot(tx,ty,w,h,fill,rope) {
    const corners=[[tx,ty],[tx+w,ty],[tx+w,ty+h],[tx,ty+h]].map(([u,v])=>project(u,v));
    g.beginPath();
    corners.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));g.closePath();
    g.fillStyle=fill;g.fill();
    g.strokeStyle="#281a0daf";g.lineWidth=3;g.stroke();
    g.setLineDash(rope?[5,4]:[]);g.strokeStyle=edge;g.lineWidth=1.5;g.stroke();
    g.setLineDash([]);
    if(rope)for(const [u,v] of corners){
      g.fillStyle=edge;g.beginPath();g.arc(u,v,3,0,Math.PI*2);g.fill();
    }
  }
  plot(x-2,y-2,6,5,valid?"#ffd78c17":"#d4543c4a",true);
  const st=site.stagingArea;
  plot(st.x0,st.y0,st.w,st.h,"#d9b16c4a",false);
  for (const bay of site.wagonBays) plot(bay.x+.07,bay.y+.22,.86,.56,"#4f2c1c73",false);
  const [u,v]=project(x+.5,y+.5);
  g.translate(u,v);g.fillStyle="#271c10";g.strokeStyle=edge;g.lineWidth=1.8;
  g.beginPath();g.arc(0,0,17,0,Math.PI*2);g.fill();g.stroke();
  g.beginPath();g.moveTo(-10,6);g.lineTo(0,-7);g.lineTo(10,6);g.closePath();
  g.moveTo(0,-7);g.lineTo(0,6);g.moveTo(-3,-10);g.lineTo(0,-7);g.lineTo(3,-10);g.stroke();
}
