/* The camera of the opening, in the playable scene. He looks over an empty valley and chooses; then it stands where they will come from and lets them come, turning and nearing a little all the while, until they are there; and then it
   drifts over the camp while they set it up. Positions come from the walk and the chosen clearing (camp-walkin.js, camp-raising.js). No duplicate movie world, no advancing the town here.
   Joseph, 31 Dec 2026: the caravans "literally raced in". Half of that was the camera: it never goes as fast as a man walks now. */
import { onWay } from "./camp-walkin.js";
import { PARK, TENTS } from "./camp-raising.js";
const ease = t => (t=Math.min(1,Math.max(0,t)), t*t*(3-2*t));
const mix = (a,b,u) => a+(b-a)*u;
/* From where he chose to where they come from it goes dark for a moment, as between two pictures: to fly over the land would be the very haste he did not like. Seconds: dark at the first, light again at the second */
const DARK = .8, LIGHT = 2;
export const veil = (op, ahead = 0) => { const t = op?.walk && op.phase === "wagons_pathing" ? op.elapsedSec-op.pathStart+ahead : 9; return t < DARK ? ease(t/DARK) : 1-ease((t-DARK-.1)/(LIGHT-DARK)); };

/* how near it may be: the whole camp across the screen, and above the words at the foot of it */
function framing(S) {
  const tall = S.w < S.h, sin = S.sp || .62, room = S.h*(tall ? .66 : .72);
  return { tall, sin, room, camp: Math.min(S.w/(tall ? 4.75 : 5.2), room/(5.6*sin), 190) };
}
/* stands so that (x, y) is in the middle of what the words leave free */
function over(S, x, y, z, yaw, f) { const d = (S.h-f.room)/2*.86/(z*f.sin); return { x: x+Math.sin(yaw)*d, y: y+Math.cos(yaw)*d, z, yaw }; }

/* the corners of the camp, and so where its middle is on the screen and how wide it is when it is seen from yaw: what the shots below are measured for is the view from the front */
const EDGE = [[-2.15, 1.05], [-2.15, 2.05], [2.05, -.9], [-1.5, -.9], [-.1, -1.75], [1.5, -1], [-1.5, 1.3], [1.6, 1.3], ...PARK.flatMap(q => [-1, 1].map(e => [q.x+Math.sin(q.yaw)*e*(e > 0 ? q.len+.6 : q.len), q.y+Math.cos(q.yaw)*e*(e > 0 ? q.len+.6 : q.len)]))];
function seen(yaw) { const s = Math.sin(yaw), c = Math.cos(yaw), X = EDGE.map(([x,y]) => x*c-y*s), D = EDGE.map(([x,y]) => x*s+y*c), a = (Math.min(...X)+Math.max(...X))/2, d = (Math.min(...D)+Math.max(...D))/2; return { x: a*c+d*s, y: -a*s+d*c, w: Math.max(...X)-Math.min(...X) }; }
const FROM = seen(.10), fit = (yaw) => { const q = seen(yaw); return { x: q.x-FROM.x, y: q.y-FROM.y, k: Math.min(1, FROM.w/q.w) }; };

/* From which side the camp is looked at: from the south, where its wagons stand, unless trees stand between it and whoever looks; then from a little to one side */
const facing = new WeakMap();
function front(op, cx, cy) {
  const key = op.selectedSite, was = key && facing.get(key); if (was !== undefined && key) return was; const near = op.world?.trees?.(cx, cy, 6.5) || []; let best = .10, least = 1e9;
  for (const yaw of [.10, .55, -.40, .95, -.85]) { let n = Math.abs(yaw-.10)*1.6; for (const t of near) { if (t.k === "shrub") continue; const u = t.x-cx, v = t.y-cy, out = u*Math.sin(yaw)+v*Math.cos(yaw), side = u*Math.cos(yaw)-v*Math.sin(yaw); if (out > 1.6 && Math.abs(side) < 2.5) n += out < 5.2 ? 1 : .25; } if (n < least) { least = n; best = yaw; } }
  if (key) facing.set(key, best); return best;
}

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
    // Show the edge of the wood and the approach before choosing a camp.
    const survey = Math.min(S.w/23, f.room/(21*f.sin), 36);
    target = over(S, cx, cy+.6, survey, .42, f);
  } else {
    const K = op.walk; if (!K) return;
    const t = op.elapsedSec-op.pathStart+ahead, walking = op.phase === "wagons_pathing";
    /* they come down the screen towards us, out of the wood at its top; as they near the clearing the view comes round to the front of it */
    const W = K.W[0], from = onWay(W, Math.max(W.L-13.6, K.s0[0]+1)), face = front(op, cx, cy), raw = Math.atan2(cx-from[0], cy-from[1]), yaw0 = raw+Math.round((face-raw)/(2*Math.PI))*2*Math.PI, yawA = yaw0+Math.sign(face-yaw0)*(f.tall ? .16 : .85), FRONT = face+(yaw0-face)*.27, near = f.camp, far = Math.min(near*1.36, f.room/(5.2*f.sin));
    if (walking) {
      if (S.lastArrival === "site_selection") S.chooseAt = {...c}; if (t < DARK && S.chooseAt) { S.lastArrival = op.phase; return; }
      const r = Math.min(1, t/K.total), u = still ? .5 : .5*r+.5*ease(r), k = still ? .5 : u*(.86+.14*r), yaw = mix(yawA, FRONT, still ? .3 : u*u), q = fit(yaw);
      target = over(S, mix(from[0], cx+q.x, k), mix(from[1], cy+.9+q.y, k), still ? Math.min(far, f.room/(11*f.sin)) : mix(far, near*q.k, u), yaw, f);
    } else {
      /* first the wagons and the stacks, then over to the tents, and back for the whole of it when the fire is lit */
      const P = op.plan, v = Math.min(1, (t-K.total)/P.T), close = still ? 0 : ease(v/.12)*(1-ease((v-.80)/.18)), tents = still ? 0 : ease((v-.20)/.24)*(1-ease((v-.80)/.18));
      const yaw = still ? face : mix(FRONT, face, ease(v/.34)), q = fit(yaw);
      target = over(S, cx+q.x+close*mix(.10, -.02, tents), cy+q.y+mix(.9, .45, ease(v/.3))+close*mix(.45, -.70, tents), near*q.k*(1+(f.tall ? 0 : .10)*close), yaw, f);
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
    const width=1-ease((u-14+Math.cos(v*.73)*2)/4); /* fort238: wood flanks the clearing, not 6 tiles west of it */
    const band=width*ease(edge/.82)*(1-ease((Math.abs(v)-6)/5))*ease((u+20)/6);
    /* fort239: the flank must not stand in the camp itself. The suggested
       clearing is at u=12 and its footprint spans v -2..3.7 (tree check
       v -2.6..4, |u-12|<2.6); fort238 grew dense trees through that whole
       rectangle, so every nearby site was red and the camp could not be
       founded. Carve the clearing out of both woods; timber still stands
       a few tiles north, south and west of it. */
    const clear=(1-ease((Math.abs(u-12)-3.4)/1.5))*(1-ease((Math.abs(v-.7)-4)/1.3));
    return Math.max(base(x,y),band)*(1-clear);
  };
  land.grove=Object.assign(margin,{list:base.list});
  // Unlike the paved highways, this narrow trail has no broad verge.
  land.trailTrees=(x,y)=>x>x0-18 && x<x0+17 && Math.abs(y-y0)>1.42 &&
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
export function markClearing(canvas,S,site,dark=0) {
  if (!site && !(dark > .004)) { if (!canvas.hidden) canvas.hidden = true; return; }
  if (!site) { /* between two pictures */ if (canvas.hidden) canvas.hidden = false; canvas.dataset.view = "dark"; if (canvas.width !== 2) canvas.width = canvas.height = 2; const g = canvas.getContext("2d"); g.clearRect(0,0,2,2); g.fillStyle = `rgba(12,10,7,${dark.toFixed(3)})`; g.fillRect(0,0,2,2); return; }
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
  for (const q of TENTS) stand(x+.5+q.x,y+.5+q.y,q.yaw,q.w/2,q.l/2,"#e9dcb82e");
  const [u,v]=project(x+.5,y+.5);
  g.translate(u,v);g.fillStyle="#271c10";g.strokeStyle=edge;g.lineWidth=1.8;
  g.beginPath();g.arc(0,0,17,0,Math.PI*2);g.fill();g.stroke();
  g.beginPath();g.moveTo(-10,6);g.lineTo(0,-7);g.lineTo(10,6);g.closePath();
  g.moveTo(0,-7);g.lineTo(0,6);g.moveTo(-3,-10);g.lineTo(0,-7);g.lineTo(3,-10);g.stroke();
}
