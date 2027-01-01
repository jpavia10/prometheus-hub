/* The camera of the opening, in the playable scene. He looks over an empty valley and chooses; then it stands where they will come from and lets them come, turning and nearing a little all the while, until they are there; and then it
   drifts over the camp while they set it up. Positions come from the walk and the chosen clearing (camp-walkin.js, camp-raising.js). No duplicate movie world, no advancing the town here.
   Joseph, 31 Dec 2026: the caravans "literally raced in". Half of that was the camera: it never goes as fast as a man walks now. */
import { onWay } from "./camp-walkin.js";
import { PARK, TENTS, TENT } from "./camp-raising.js";
const ease = t => (t=Math.min(1,Math.max(0,t)), t*t*(3-2*t));
const mix = (a,b,u) => a+(b-a)*u;
const SWING = 3.2; /* seconds from where he chose to where they come from */

/* how near it may be: the whole camp across the screen, and above the words at the foot of it */
function framing(S) {
  const tall = S.w < S.h, sin = S.sp || .62, room = S.h*(tall ? .66 : .72);
  return { tall, sin, room, camp: Math.min(S.w/(tall ? 4.25 : 5.4), room/(5.6*sin), 190) };
}
/* stands so that (x, y) is in the middle of what the words leave free */
function over(S, x, y, z, yaw, f) { const d = (S.h-f.room)/2*.86/(z*f.sin); return { x: x+Math.sin(yaw)*d, y: y+Math.cos(yaw)*d, z, yaw }; }

/* ahead: how far the picture is before the game's own tenth of a second */
export function trackOpening(S, op, still = false, ahead = 0) {
  if (!op || op.established || op.phase === "camp_complete" || op.phase === "convoy_arriving") return;
  const c = S.cam, f = framing(S), site = op.selectedSite || op.previewSite;
  const cx = site ? site.x+.5 : op.entryPoint[0]+12.5;
  const cy = site ? site.y+.5 : op.entryPoint[1]+.5;
  let target;
  if (op.phase === "site_selection") {
    // After this shot the player owns the camera until confirmation.
    if (S.lastArrival === op.phase) return;
    target = over(S, cx-.8, cy+.4, Math.min(f.camp*.72, 84), .50, f);
  } else {
    const K = op.walk; if (!K) return;
    const t = op.elapsedSec-op.pathStart+ahead, walking = op.phase === "wagons_pathing";
    /* they come from the top of the screen towards us, and grow as they come */
    const u = ease(t/K.total), W = K.W[0], from = onWay(W, Math.max(W.L-10.2, K.s0[0]+2.5)), yaw0 = Math.atan2(cx-from[0], cy-from[1]);
    const side = f.tall ? -.36 : -.95, yawA = yaw0+side, turn = (v) => mix(yawA, .42, v), near = f.camp, far = Math.min(near*.80, f.room/(8.2*f.sin));
    if (walking) {
      const k = still ? .5 : u; target = over(S, mix(from[0], cx, .22+.78*k), mix(from[1], cy+.35, .22+.78*k), still ? Math.min(far, f.room/(11*f.sin)) : mix(far, near, k), turn(k), f);
      if (!still) { if (S.lastArrival === "site_selection" || !S.chooseAt) S.chooseAt = {...c}; const enter = ease(t/SWING); if (enter < 1) for (const key of ["x","y","z","yaw"]) target[key] = mix(S.chooseAt[key], target[key], enter); }
    } else {
      /* first the wagons and the stacks, then over to the tents, and back for the whole of it when the fire is lit */
      const P = op.plan, v = Math.min(1, (t-K.total)/P.T), close = still ? 0 : ease(v/.10)*(1-ease((v-.80)/.17)), tents = still ? 0 : ease((v-.20)/.22)*(1-ease((v-.80)/.17));
      target = over(S, cx+close*mix(.28, -.10, tents), cy+.35+close*mix(.85, -.75, tents), near*(1+.20*close), still ? .42 : .42-.16*Math.sin(v*Math.PI), f);
    }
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
  const plot=(tx,ty,w,h,fill,rope)=>quad([[tx,ty],[tx+w,ty],[tx+w,ty+h],[tx,ty+h]],fill,rope);
  function quad(points,fill,rope) {
    const corners=points.map(([u,v])=>project(u,v));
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
  plot(x-1.95,y-2,4.9,5.7,valid?"#ffd78c17":"#d4543c4a",true);
  const st=site.stagingArea;
  plot(st.x0,st.y0,st.w,st.h,"#d9b16c4a",false);
  /* where each wagon will stand, and the three tents */
  const stand=(a,b,yaw,w,l,fill)=>quad([[-w,-l],[w,-l],[w,l],[-w,l]].map(([u,v])=>[a+u*Math.cos(yaw)+v*Math.sin(yaw),b-u*Math.sin(yaw)+v*Math.cos(yaw)]),fill,false);
  for (const [i,bay] of site.wagonBays.entries()) stand(bay.x,bay.y,bay.yaw||0,.19,PARK[i%3].len,"#4f2c1c73");
  for (const q of TENTS) stand(x+.5+q.x,y+.5+q.y,q.yaw,TENT.w/2,TENT.l/2,"#e9dcb82e");
  const [u,v]=project(x+.5,y+.5);
  g.translate(u,v);g.fillStyle="#271c10";g.strokeStyle=edge;g.lineWidth=1.8;
  g.beginPath();g.arc(0,0,17,0,Math.PI*2);g.fill();g.stroke();
  g.beginPath();g.moveTo(-10,6);g.lineTo(0,-7);g.lineTo(10,6);g.closePath();
  g.moveTo(0,-7);g.lineTo(0,6);g.moveTo(-3,-10);g.lineTo(0,-7);g.lineTo(3,-10);g.stroke();
}
