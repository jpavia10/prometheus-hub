/* The camp landing. Gangs already own each load until they finish stacking.
   Draw that very load on the tackle, then let the yard ledger take over. */
import { MAT as M } from "./build.js";
import { BENCH, SITE, CAMP } from "./bench.js"; import { campAt } from "./campcrew.js";
import { timberOrigin, localRig } from "./milldrive.js";

const tau=Math.PI*2, oak={m:M.LOG,c:"#875632"}, dark={m:M.PLANK,c:"#593523"};
const iron={m:M.METAL,c:"#414047"}, rope={m:M.LOG,c:"#dab272"};
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const posts=SITE.posts, center=(posts[0]+posts[1])/2, beam=SITE.beam;
const height=l=>l>3?1.027:.667;
export const LANDING_PARTS={
  millSpinCable(B){B.box(0,0,0,.007,.001,.007,{...rope,s1:1});},
  millSpinDrum(B){
    B.log([0,0,-.048],[0,0,.048],.044,rope);
    for(const s of [-1,1])B.log([0,0,s*.046],[0,0,s*.065],.065,iron);
    for(let i=0;i<6;i++)B.bar([0,0,.07],[.092*Math.sin(i*tau/6),.092*Math.cos(i*tau/6),.07],.014,oak);
    B.log([0,0,.07],[0,0,.086],.017,rope);
  },
  yardBench(B){
    B.log([-.57,0,0],[-.004,0,0],.05,oak);
    B.log([.004,0,0],[.45,0,0],.05,oak);
  },
};

// Rough timber skids give way to a capstan and finally a braced lifting gantry.
export function landing(B,l){
  const {skids,v,h:H,seat}=SITE;
  for(const x of skids){
    B.bar([x,H[0],v[0]],[x,H[1],v[1]],.047,oak);
    B.box(x,.018,v[0]+.023,.076,.064,.081,dark);
    for(const z of [v[0]+.083,v[1]-.093])B.box(x,.047,z,.028,.105,.03,iron);
  }
  // The rack stands out in front of the shed, where nothing hides it. Split
  // wood is behind it, along the edge (yardstock.js, CAMP).
  const {x:rx,z:rz,c,pitch}=CAMP.logs;
  for(const z of [rz-.20,rz+.20]){
    B.box(rx,.026,z,c*pitch+.064,.036,.053,oak);
    for(const s of [-1,1])B.box(rx+s*(c*pitch/2+.014),.024,z,.028,.476,.038,dark);
  }
  // From the landing up to the bench, and a third trestle for the long end.
  for(const x of [skids[0]+.055,skids[1]-.075])B.bar([x,H[0]-.008,v[0]+.023],[x,.162,BENCH.z+.08],.040,oak);
  B.mid(()=>{
    const e=BENCH.x-.82, z=BENCH.z;
    for(const q of [-1,1])B.bar([e-.05*q,.02,z+q*.085],[e+.03*q,.245,z-q*.055],.028,dark);
    // A log to sit on when there is nothing to do.
    B.log([seat.u[0],.054,seat.v],[seat.u[1],.054,seat.v],.031,oak);
  });
  if(l<2){
    B.mid(()=>{
      for(const z of [.48,.65,.82])B.log([-.574,.091,z],[.195,.091,z],.022,oak);
    });
    return;
  }
  const h=height(l);
  for(const x of posts){
    if(l>3)B.box(x,.023,.522,.158,.154,.185,{m:M.ASHLAR,c:"#988473"});
    B.box(x,.03,.522,.074,h+.012,.088,dark);
    B.bar([x,.066,.94],[x,h*.71,.522],.035,oak);
    const s=x>0?-1:1;
    B.bar([x,h-.23,.522],[x+.205*s,h,.522],.04,oak);
    B.box(x,h-.112,.522,.083,.041,.095,iron);
    B.mid(()=>B.box(x,.188,.522,.09,.06,.103,iron));
  }
  B.box(center,h,.522,1.522,.063,.082,oak);
  for(const x of [center-.3,center+.3]){
    B.box(x,h-.063,.522,.061,.133,.094,iron);
    B.log([x,h-.018,.557],[x,h-.018,.59],.024,rope);
  }
  if(l>3){
    B.box(center,h+.087,.522,1.535,.026,.131,dark);
    for(const s of posts){
      B.cone(s,h+.105,.522,.064,.143,6,{m:M.METAL,c:"#a26938"});
      B.bar([s,.61,.522],[s,.94,.245],.039,dark);
    }
    for(let i=0;i<10;i++)B.box(center+(i-4.5)*.145,h+.046,.522,.056,.042,.11,iron);
  }
}

// Start exactly where the ox team has stopped. Turn the short way to line up
// with the skids. Higher grades take up the slack, lift, traverse, then lower.
export function unloading(g,origin,length,ground,k) {
  const dx=g.x-g.bx, dz=g.y-g.by, yaw=Math.atan2(dx,dz), off=.12-length/2;
  const target=origin.yaw+Math.PI/2, turn=target-yaw;
  const high=g.b.level>=2, reach=ease((k-.03)/.84);
  const lift=high?ease(k/.33)*(1-ease((k-.68)/.32)):0;
  const a=origin.yaw, x=origin.x+Math.cos(a)*center+Math.sin(a)*SITE.land,
    z=origin.z-Math.sin(a)*center+Math.cos(a)*SITE.land;
  return {
    x:mix(g.bx+Math.sin(yaw)*off,x,reach),z:mix(g.by+Math.cos(yaw)*off,z,reach),
    h:mix(ground+.008+.052*length,origin.h+.166,reach)+lift*(g.b.level>3?.441:.24),
    a:yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*reach,
    length:mix(length,.88,reach),lift
  };
}

export function line(T,from,to){
  const [x,y,z]=from, dx=to[0]-x, dy=to[1]-y, dz=to[2]-z;
  const d=Math.hypot(dx,dy,dz);
  if(d>.001)T.push(T.kit("millSpinCable"),[x,y,z,Math.atan2(-dz,dx)],
    [d-.001,.42,-Math.atan2(Math.hypot(dx,dz),dy),1]);
}

export function landLoad(T,L,g,name,length,k){
  const o=timberOrigin(g.b,L);
  if(!o)return false;
  const a=unloading(g,o,length,L.heightAt(g.bx,g.by),k);
  const s=Math.sin(a.a), c=Math.cos(a.a);
  T.push(T.kit(name),[a.x+s*a.length/2,a.h-.052*a.length,a.z+c*a.length/2,a.a],[0,-.01-g.sd,0,a.length]);
  if(g.b.level>=2){
    for(const side of [-1,1]){
      const u=center+.30*side,v=beam, d=a.length*side*.32;
      line(T,[a.x+d*s,a.h,a.z+d*c],
        [o.x+Math.cos(o.yaw)*u+Math.sin(o.yaw)*v,o.h+height(g.b.level)-.018,o.z-Math.sin(o.yaw)*u+Math.cos(o.yaw)*v]);
    }
  }
  return true;
}

// The first length goes on the bench between the dogs. All the others lie in
// the rack in front, and split wood along the edge of the ground, one for one
// (yardstock.js, campYard). Of a camp with a crew at work the bench is drawn as
// they have it (campcrew.js).
export function campStock(rig,y){
  if((y.goods.logs||0)>0)rig("yardBench",BENCH.x,BENCH.y,BENCH.z);
}

// The drum on the right-hand post, low enough to be turned by hand.
export const DRUM=SITE.drum, drumTurn=(l,k)=>tau*ease(k/.33)*(1-ease((k-.68)/.32))*(l>3?1.65:1);
export function campWork(c,T,put,shown,stackTime,big=1){
  const {realm:R,L,S}=c;
  for(const y of R.yards?.values()||[]){
    const b=y.b;
    if(b?.type!=="lumber" || !b.foot || S.sites?.hides(b.x,b.y))continue;
    const o=timberOrigin(b,L);
    if(!o || !shown(S.project(o.x,o.h,o.z),3*S.cam.z))continue;
    const rig=localRig(T,o);
    if(b.level>=2){
      const g=R.fellers.gangs.find(g=>g.id===b.id&&g.st==="stack"&&g.job!=="split");
      const k=g?g.t/stackTime:0;
      rig("millSpinDrum",posts[1],DRUM,beam+.088,drumTurn(b.level,k));
    }
    campAt(c,T,put,y,o,big);
  }
}
