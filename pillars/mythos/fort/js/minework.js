import { clocked } from "./gait.js";
import { timberOrigin,localRig } from "./milldrive.js";
import { line } from "./woodlanding.js";
import { headHeight,pulleyRadius,mineState } from "./winding.js";

export function mineGear(T,o,l,p,received){
  const rig=localRig(T,o), low=l===1;
  const x=low?.85:.95, z=low?.50:.53, r=pulleyRadius(l);
  const H=headHeight(l), axis=low?H-.02:H+.015+r;
  const point=(u,y,v)=>[o.x+u*Math.cos(o.yaw)+v*Math.sin(o.yaw),o.h+y,
    o.z+v*Math.cos(o.yaw)-u*Math.sin(o.yaw)];
  const eye=p.height+.15;
  // The head wheel sits between its existing bearings. The first tripod
  // sends the line straight through a fixed eye to the hand windlass.
  if(!low)rig("millSpinSheave",x,axis,z,-p.wheel,r/.115,Math.PI/2);
  const drop=low?0:r;
  line(T,point(x,eye,z+drop),point(x,axis,z+drop));
  rig(received&&p.loaded?"millSpinBucketFull":"millSpinBucket",x,eye,z+drop,-1.83*p.tip);
  if(low){
    rig("millSpinWinch",x+.34*Math.sin(.3),.205,z+.34*Math.cos(.3),p.height/.033,1,Math.PI/2+.3);
    return;
  }
  if(received&&p.unload>0&&p.unload<1){
    for(let i=0;i<3;i++){
      const d=p.unload;
      rig("redOre",x-.14-.24*d,H-.055-.46*d,z+r+(i-1)*.027,0,.48,i*1.42);
    }
  }
  rig("millSpinWinch",x,.29,z-.4,p.height/.036,1,Math.PI/2);
  // Wheel contact on rails at .052. The bin pivots on the left trunnion,
  // while the frame and the four flanged wheels stay on the track.
  for(const d of [-1,1])rig("millSpinTruck",0,.078,p.cart+d*.062,p.cart/.026,1,Math.PI/2);
  rig("oreFrame",0,.084,p.cart);
  rig(received&&p.full?"millSpinTubFull":"millSpinTub",-.075,.109,p.cart,1.41*p.dump);
  if(received&&p.spill>0&&p.spill<1){
    for(let i=0;i<4;i++){
      const a=p.spill;
      rig("redOre",-.142-.147*a,.187-.109*a*a,p.cart+.047*(i-1.5),0,.65);
    }
  }
}

export function mineWork(c,T,put,shown,night){
  const R=c.realm,S=c.S;
  if(!R?.has?.mine||!R.yards||S.cam.z<14)return;
  for(const y of R.yards.values()){
    const b=y.b;
    if(b.type!=="mine"||y.k!==b.id||R.works?.[b.id])continue;
    const o=timberOrigin(b,c.L);
    if(!o||!shown(S.project(o.x,o.h,o.z),S.cam.z*3))continue;
    const {pose,why,turn}=mineState(clocked(R),b);
    mineGear(T,o,b.level||1,pose,!!y.winding);
    if(why||night>.9||!R.people)continue;
    const k=Math.cos(o.yaw),s=Math.sin(o.yaw);
    const actor=(name,u,v,a,act,phase,gear)=>{
      const w=c.part(b.id+"/"+name,q=>q.w===b.id&&R.people.age(q)>=16);
      if(w)put("man",o.x+k*u+s*v,o.z+k*v-s*u,o.h+.026,o.yaw+a,act,phase,.60,
        [.12,.075,.04],gear,1,w);
    };

    if(b.level>1){

      const moving=turn>.07&&turn<.55||turn>.70&&turn<.99;
      // Walk along the rail with the carriage. Face the direction of travel.
      const heading=turn>.7?Math.PI:0;
      actor("truck",.163,pose.cart,moving?heading:-Math.PI/2,moving?1:5,moving?pose.cart*25:turn*42);
      actor("pit",.75,.154,Math.PI/2,5,pose.height/.036);
    }else actor("pit",1.164,.773,-Math.PI/2+.3,5,pose.height/.033);
    actor("face",-.64,.265,Math.PI,3,turn*12*Math.PI,["pick"]);
  }
}
