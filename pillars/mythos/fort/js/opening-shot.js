/* The camera of the opening, in the playable scene. He looks over an empty valley and chooses; then it stands where they will come from and lets them come, turning and nearing a little all the while, until they are there; and then it
   goes from one thing to the next while they set it up. Positions come from the walk and the chosen clearing (camp-walkin.js, camp-raising.js). No duplicate movie world, no advancing the town here.
   Joseph, 31 Dec 2026: the caravans "literally raced in". Half of that was the camera: it never goes as fast as a man walks now. */
import { onWay, wagonAt } from "./camp-walkin.js";
import { PARK, TENTS } from "./camp-raising.js";
const ease = t => (t=Math.min(1,Math.max(0,t)), t*t*(3-2*t));
const mix = (a,b,u) => a+(b-a)*u;
/* From where he chose to where they come from it goes dark for a moment, as between two pictures: to fly over the land would be the very haste he did not like. Seconds: dark at the first, light again at the second */
const DARK = .8, LIGHT = 2;
export const veil = (op, ahead = 0) => { const t = op?.walk && op.phase === "wagons_pathing" ? op.elapsedSec-op.pathStart+ahead : 9; return t < DARK ? ease(t/DARK) : 1-ease((t-DARK-.1)/(LIGHT-DARK)); };

/* how near it may be: the whole camp across the screen, and above the words at the foot of it */
function framing(S, choosing) {
  const tall = S.w < S.h, sin = S.sp || .62, room = S.h*(choosing ? (tall ? .66 : .72) : (tall ? .84 : .82));
  return { tall, sin, room, camp: Math.min(S.w/(tall ? 4.75 : 5.6), room/(6.2*sin), 190) };
}
/* stands so that (x, y) is in the middle of what the words leave free. low: how steeply it looks down, where that is not left to the height it stands at */
function over(S, x, y, z, yaw, f, low = 0, up = (S.h-f.room)/2*.86) { const d = up/(z*(low ? Math.sin(low) : f.sin)); return { x: x+Math.sin(yaw)*d, y: y+Math.cos(yaw)*d, z, yaw, low }; }
/* so near that this many tiles go across, and on a wide screen not more than that many up */
const near = (S, f, wide, low = .60) => Math.min(S.w/wide, f.room/(wide*(f.tall ? 1.5 : .84)*Math.sin(low)), 235);

/* From which side the camp is looked at: from the south, where its wagons stand, unless trees stand between it and whoever looks; then from a little to one side */
const facing = new WeakMap();
function front(op, cx, cy) {
  const key = op.selectedSite, was = key && facing.get(key); if (was !== undefined && key) return was; const near = op.world?.trees?.(cx, cy, 6.5) || []; let best = .10, least = 1e9;
  for (const yaw of [.10, .55, -.40, .95, -.85]) { let n = Math.abs(yaw-.10)*1.6; for (const t of near) { if (t.k === "shrub") continue; const u = t.x-cx, v = t.y-cy, out = u*Math.sin(yaw)+v*Math.cos(yaw), side = u*Math.cos(yaw)-v*Math.sin(yaw); if (out > 1.6 && Math.abs(side) < 2.5) n += out < 5.2 ? 1 : .25; } if (n < least) { least = n; best = yaw; } }
  if (key) facing.set(key, best); return best;
}

/* ---------- the walk in ---------- */
/* Where the middle of them is, without the jolts of any one wagon: the mean over some seconds of the first two */
function among(K, t) { let x = 0, y = 0, n = 0; for (let k = -4; k <= 4; k++) for (const [i, w] of [[0, 1.2], [1, 1]]) { const q = wagonAt(K, i, Math.min(K.total, Math.max(0, t+k*.55))), g = w*(1.2-Math.abs(k)*.2); x += q.x*g; y += q.y*g; n += g; } return [x/n, y/n]; }
/* ---------- what is worth seeing while they set up ---------- */
/* One place after another, each for as long as something happens there, and slowly from one to the next. [when, what to look at, how many tiles across, turned by how much, how low]. The times are those of the plan (camp-raising.js) */
const scenes = new WeakMap();
function beats(P) {
  let L = scenes.get(P); if (L) return L; const q = P.parts, at = (id, k, e = 0, or = 0) => q[id]?.[k]?.[e] ?? or, done = P.T;
  L = [[0, .15, 1.15, 4.3, 0, 0], [3.2, 1.38, 1.20, 2.25, .22, .55]]; const add = (t, ...v) => { if (t > L[L.length-1][0]+5 && t < done-5) L.push([t, ...v]); };
  add(at("tent2", "beams", 0, 20)-7, 1.12, -.02, 2.6, .10, .58); add(at("tent2", "raise", 0, 24)-2, 1.02, -.58, 2.05, .12, .54); add(at("tent2", "pull", 1, 35)+2, .70, .95, 2.9, .12, .60);
  add(at("tent1", "raise", 0, 50)-3, -.12, -.86, 2.8, -.06, .55); add(at("tent1", "pull", 1, 60)+2, -.45, 1.20, 2.55, -.14, .58); add(at("shed", "drag2", 0, 75)-1, -.15, 1.02, 2.35, .02, .55); add(at("shed", "tie0", 1, 92)+1, -.15, 1.00, 3.5, .10, .60);
  add(P.unloaded-6, .1, .95, 4.3, .04, 0); add(at("fire", "smoke", 0, done-3)-2.5, 0, .10, 2.7, 0, .58); scenes.set(P, L); return L;
}
const MOVE = 5.5; /* seconds from one to the next */
function shot(S, f, P, t, face) {
  const L = beats(P); let c = null; for (const [t0, x, y, wide, turn, low] of L) { const z = wide > 4 ? f.camp : near(S, f, wide, low || .62), u = c ? ease((t-t0+MOVE*.35)/MOVE) : 1; if (c && u <= 0) break; c = c ? { x: mix(c.x, x, u), y: mix(c.y, y, u), z: Math.exp(mix(Math.log(c.z), Math.log(z), u)), yaw: mix(c.yaw, face+turn, u), low: mix(c.low, low || PITCH, u) } : { x, y, z, yaw: face+turn, low: low || PITCH }; }
  /* it never stands quite still */ c.yaw += .035*Math.sin(t*.13); c.z *= 1+.02*Math.sin(t*.17); return c;
}
const PITCH = .66; /* how steeply the town is looked at from near by (scene.js) */

/* ahead: how far the picture is before the game's own tenth of a second */
export function trackOpening(S, op, still = false, ahead = 0) {
  if (!op || op.established || op.phase === "convoy_arriving") return;
  /* it is done, and he was still being taken along: where it goes to from here, the whole camp on the screen. After that the picture is his, as it always was (main.js glides there) */
  if (op.phase === "camp_complete") { const was = S.lastArrival, s = op.selectedSite; S.lastArrival = op.phase; return s && op.plan && op.journey && !S.handsOn && was && was !== op.phase ? over(S, s.x+.65, s.y+1.45, framing(S, false).camp*.94, front(op, s.x+.5, s.y+.5), framing(S, false), 0, S.h*.02) : undefined; }
  const choosing = op.phase === "site_selection", c = S.cam, f = framing(S, choosing), site = op.selectedSite || op.previewSite;
  const cx = site ? site.x+.5 : op.entryPoint[0]+12.5;
  const cy = site ? site.y+.5 : op.entryPoint[1]+.5;
  let target;
  if (choosing) {
    // After this shot the player owns the camera until confirmation.
    if (S.lastArrival === op.phase) return; S.handsOn = false;
    // Show the edge of the wood and the approach before choosing a camp.
    const survey = Math.min(S.w/23, f.room/(21*f.sin), 36);
    target = over(S, cx, cy+.6, survey, .42, f);
  } else {
    const K = op.walk; if (!K) return;
    const t = op.elapsedSec-op.pathStart+ahead, walking = op.phase === "wagons_pathing";
    if (walking && S.lastArrival === "site_selection") { S.chooseAt = {...c}; S.handsOn = false; }
    if (walking && t < DARK && S.chooseAt) { S.lastArrival = op.phase; return; }
    /* As soon as he takes hold of it, it is his: he looks where he likes while they work, and the words at the foot of the screen offer to take him along again */
    if (S.handsOn) { if (c.low) { const n = Math.min(.05, S.time-(S.letGo ?? S.time)); c.lowK = Math.max(0, (c.lowK ?? 1)-Math.max(.02, n)); if (!c.lowK) c.low = 0; S.view(); } S.lastArrival = op.phase; return; }
    c.lowK = 1; const face = front(op, cx, cy), W = K.W[0], P = op.plan;
    /* They come out of the wood slantwise towards us, and it goes along with them at their own pace, a little behind them; as they reach the clearing it comes round to the front of it and lets them draw up */
    const from = onWay(W, K.s0[0]+2), to = onWay(W, W.trunk), way = Math.atan2(to[0]-from[0], to[1]-from[1]), turn = Math.atan2(Math.sin(way-face), Math.cos(way-face)), side = face+turn*.62;
    const first = shot(S, f, P, Math.max(0, t-K.total), face); let q;
    if (walking) {
      const r = t/K.total, e = still ? 0 : ease((r-.56)/.44), m = still ? [cx, cy+1.1] : among(K, t-.7), z = mix(near(S, f, 3.35, .58), first.z, e); q = { x: mix(m[0]-cx, first.x, e), y: mix(m[1]-cy, first.y, e), z: z*(1+.10*(1-ease(r/.35))), yaw: mix(side, first.yaw, still ? 1 : ease((r-.40)/.60)), low: mix(.57, first.low, e) };
    } else q = still ? { x: .15, y: 1.15, z: f.camp, yaw: face, low: PITCH } : first;
    target = over(S, cx+q.x, cy+q.y, q.z, q.yaw, f, q.low, S.h*.02);
    /* what is looked at is measured in the camp's own directions, and so is right from whichever side it is seen */
    /* and when he lets it take him along again it goes back there without a jump */
    if (S.returning > 0) { S.returning = Math.max(0, S.returning-.02); const k = ease(1-S.returning); target = { x: mix(c.x, target.x, k), y: mix(c.y, target.y, k), z: mix(c.z, target.z, k), yaw: c.yaw+Math.atan2(Math.sin(target.yaw-c.yaw), Math.cos(target.yaw-c.yaw))*k, low: target.low }; c.lowK = k; }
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
    /* and the side it is seen from is open further out: a tree a few tiles before the camp hides the wagons, the horses and whoever unloads them. The wood stands behind it and along the way in */
    const open=(1-ease((Math.abs(u-11.5)-6.5)/1.5))*ease((v-1.6)/1)*(1-ease((v-9.5)/1.5));
    return Math.max(base(x,y),band)*(1-Math.max(clear,open));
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
