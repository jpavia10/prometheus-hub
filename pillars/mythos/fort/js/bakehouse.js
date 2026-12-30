import { batch } from "./gait.js";
import { MAT as M } from "./build.js";
import { breadWork, foodOrigin, foodShop } from "./grist.js";
import { localRig } from "./milldrive.js";
import { parcelKit } from "./granary.js";
import { PIECE } from "./goods.js";

const oak={m:M.PLANK,c:"#854920",ao:1}, maple={...oak,c:"#cca46d"}, iron={m:M.METAL,c:"#50392c",ao:1};
const clamp=x=>Math.min(1,Math.max(0,x)), slide=x=>clamp(x)**2*(3-2*clamp(x));
const mouth=l=>l<3?.275:l===3?.287:.217;
const rest=.347, bench=.089, grip=.168, rise=.050;
export function bakePose(p,l) {
  // Load, withdraw the empty peel, pick up the same batch and draw it.
  const load=slide((p-.18)/.14),draw=slide((p-.74)/.14);
  const hearth=load-draw, pull=slide((p-.32)/.075)-slide((p-.665)/.075);
  const extension=hearth-pull;
  const path=v=>rest-(rest-.141)*v;
  const z=path(extension), rack=path(hearth), h=bench-.028*extension;
  return {x:mouth(l),z,h,rack,loafY:bench+.009-.028*hearth-.009*pull,
    handZ:z+grip,handY:h+rise, proof:.62+.38*slide(p/.21), crust:Math.floor(4*slide((p-.36)/.37)+.00001),
    pressing:Math.sin(Math.PI*8*clamp(p/.18))};
}
function bun(B,k){
  // Smooth proofed dough, a darker foot and two pale cuts through the crust.
  const c=["#ffe8b5","#ffda95","#ffbc68","#ec963d","#d87729"][k];
  B.lathe(0,0,[[.007,0],[.009,.003],[.0085,.007],[.006,.010],[0,.011]],9,{m:M.PLAIN,c,ao:1});
  B.lathe(0,0,[[.0071,0],[.0091,.003]],9,{c:k>2?"#9d4a18":"#dba872",ao:1});
  for(const a of [-.0028,.0028])B.bar([a-.0015,.0102,-.004],[a+.0015,.0104,.004],.0018,{c:k>1?"#ffdc92":"#fff2c9",ao:1});
}
export const BAKE_PARTS={
  ...Object.fromEntries([0,1,2,3,4].map(k=>["loaf"+k,B=>bun(B,k)])),
  peelBoard(B){
    B.box(0,0,0,.082,.008,.102,{...maple,bottom:1,taper:.002});
    B.box(0,.002,.052,.044,.008,.020,iron);
    B.bar([0,.007,.045],[0,rise,grip],.011,oak);
    B.box(0,rise-.005,grip,.079,.010,.010,maple);
    for(const s of [-1,1])B.box(s*.033,rise-.006,grip,.008,.012,.012,iron);
  }
};
export function bakerBench(B,l) {
  const x=mouth(l);
  for(const s of [-1,1])for(const d of [-1,1])
    B.box(x+s*.041,.01,rest+d*.038,.012,.071,.012,oak);
  B.box(x,.081,rest,.113,.008,.114,{...maple,bottom:1});
  B.box(x,.044,rest,.095,.01,.012,oak);
}

// Only the live batch is on the peel. A finished roll appears on the
// counter in place of it when Trades credits the yard. Do not credit twice.
export function baking(c,T,y,night,put,shown){
  const R=c.realm,S=c.S,{b}=y;
  if(R.works?.[b.id]||c.peek?.on?.b.id===b.id)return;
  const o=foodOrigin(b,S);
  if(!o||!shown(S.project(o.x,o.h,o.z),S.cam.z*1.3))return;
  const q=breadWork(R,batch(y,R)), k=o.k||1;
  const rig=localRig(T,o);
  const baker=q.active&&R.people&&night<.9&&c.part(b.id+"/peel",p=>p.w===b.id&&R.people.age(p)>=16);
  // A loaf cannot move itself through the air if nobody is at the bench.
  const a=bakePose(q.p,b.level||1);
  if(!baker){
    const inOven=q.p>=.32&&q.p<.74;
    a.rack=inOven?.141:rest;
    a.loafY=inOven?bench-.028:bench+.009;
  }
  const slide=baker&&q.p<.18?.007*a.pressing:0;
  rig("peelBoard",a.x*k,(baker?a.h:bench)*k,(baker?a.z+slide:rest)*k,0,k);
  if(!q.charge)return;
  const n=Math.floor(q.output), rows=Math.ceil(n/4);
  for(let i=0;i<n;i++){
    const row=Math.floor(i/4), width=Math.min(4,n-row*4);
    const u=(i%4-(width-1)/2)*.019, v=(row-(rows-1)/2)*.019;
    rig("loaf"+a.crust,(a.x+u)*k,a.loafY*k,(a.rack+v+slide)*k,0,k*a.proof);
  }
  if(baker){
    const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),x=k*a.x,z=(a.handZ+slide)*k+.067;
    const base=.016*k;
    put("man",o.x+cs*x+sn*z,o.z+cs*z-sn*x,o.h+base,o.yaw+Math.PI,
      37,a.handY*k-base,.56,[.21,.11,.06],null,1,baker);
  }
}

const whole=n=>Math.max(0,Math.floor(n||0));
// A three-by-three landing with four courses fits the ordinary pickup
// ceiling, including the final 20 flour. Older excess stays in the pile.
export const millLanding=n=>Math.min(36*PIECE,whole(n));
export const onBoard=n=>Math.min(36,Math.max(0,Math.floor(n||0)));
export function bakeryLeft(y){
  const oven=y.b.type==="bakery", g=oven?"food":"flour";
  const n=oven?onBoard(y.goods[g]):millLanding(y.goods[g]);
  return n?{...y.goods,[g]:y.goods[g]-n}:y.goods;
}

// Stationary supplies use the existing laid-goods cache. An input tray has
// already left town stock, while collection piles still belong to the yard.
export function kitchenStock(S,y) {
  const {b}=y;
  if(!foodShop(b.type)||S.sites?.hides(b.x,b.y))return false;
  const o=foodOrigin(b,S);
  if(!o)return false;
  const [u,v]=S.project(o.x,o.h,o.z), margin=S.cam.z*1.7+80;
  if(u< -margin||v< -margin||u>S.w+margin||v>S.h+margin)return true;
  const oven=b.type==="bakery", k=o.k||1, c=Math.cos(o.yaw),s=Math.sin(o.yaw);
  const fl=whole(y.tray?.flour), grain=whole(y.tray?.grain);
  const rolls=oven?onBoard(y.goods.food):0, finished=oven?0:millLanding(y.goods.flour);
  if(fl||grain||rolls||finished)S.laid.heap("pantry/"+b.id,[b.type,o.x,o.z,o.h,o.yaw,k,fl,grain,rolls,finished].join("/"),add=>{
    const place=(name,x,h,z,a=0,scale=1)=>add(name,o.x+k*(c*x+s*z),o.h+h*k,o.z+k*(c*z-s*x),o.yaw+a,.38,k*scale);
    // Share the filled and part-filled sacks with the granary. Each
    // stack has its own base so a half sack never supports a full one.
    const wind=b.type==="windmill";
    for(const [g,n] of [["flour",fl],["grain",grain]]){
      for(let j=0;j<Math.min(36,Math.ceil(n/PIECE));j++){
        const name=parcelKit(g,Math.min(PIECE,n-j*PIECE));
        if(oven)place(name,-.445,.016+.058*Math.floor(j/3),.43-.074*(j%3)-(g==="grain"&&fl?.222:0));
        else if(wind)place(name,.775+.078*(j%2),.025+.058*Math.floor(j/6),.12+.08*(Math.floor(j/2)%3));
        else place(name,-.125+.08*(j%3),.023+.058*Math.floor(j/6),.54+.08*(Math.floor(j/3)%2));
      }
    }
    for(let j=0;j<Math.ceil(finished/PIECE);j++){
      const col=j%3, row=Math.floor(j/3)%3;
      place(parcelKit("flour",Math.min(PIECE,finished-j*PIECE)),
        (wind?.693:.17)+col*.078,.026+.058*Math.floor(j/9),(wind?.428:.484)+row*.078);
    }
    for(let i=0;i<rolls;i++){
      const front=i<18, j=i%18;
      place("loaf4",(front?.005:0)+(j%6-2.5)*.029,front?.086:.145,(front?.37:.305)+(Math.floor(j/6)-1)*.021,0,1.13);
    }
  });
  return true;
}
