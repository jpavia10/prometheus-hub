/* Moving stone on a single painted tile. Terrain owns the ledge and timber
   supports. The wheel, trolley, line and stone are instanced separately. */
import { MAT as M } from './build.js';
import { localRig } from './milldrive.js';
import { quarryGrade, quarryOrigin, quarryPose, quarryKey, TRACK, BED, LOAD, REACH, MAST, FACE } from './stonework.js';

const timber={m:M.PLANK,c:'#67381d'}, oak={m:M.LOG,c:'#a86838'}, end={m:M.LOG,c:'#be8954'};
const iron={m:M.METAL,c:'#3e4042'}, brass={m:M.METAL,c:'#c58632'}, rope={m:M.LOG,c:'#d5ad70'};
const slate={m:M.FLAG,c:'#746e66'}, chalk={m:M.ASHLAR,c:'#cdbfa5'}, cut={m:M.FLAG,c:'#e5d3b4'};
const clay={m:M.SOIL,c:'#805942'}, tau=2*Math.PI;

// The bench is cut in courses with a fractured face and an iron wedge line.
function bed(B){
  B.box(0,-.042,0,.967,.076,.955,slate);
  for(let i=0;i<3;i++){
    const x=-.319+i*.32;
    B.box(x,.034,-.14,.315,.054,.402,i===1?slate:chalk);
    B.box(x,.034,.246,.315,.024,.358,i===0?chalk:slate);
    B.box(x,.028,-.378,.312,.094+.028*(i%2),.193,slate);
    B.mid(()=>B.box(x-.021,.119+(i%2)*.028,-.377,.243,.043,.166,i===1?cut:chalk));
  }
  for(const s of [-1,1])B.box(0,.056,TRACK+.06*s,.798,.046,.031,timber);
  B.box(-.301,.042,-.041,.301,.105,.122,chalk);
  B.mid(()=>{
    for(let j=0;j<7;j++){
      const x=-.427+.039*j;
      B.box(x,.146,-.038,.008,.004,.107,slate);
      if(!(j%2))B.box(x,.15,.001,.013,.02,.021,iron);
    }
    for(let i=0;i<11;i++){
      const x=-.444+(i%5)*.041,z=.365-.057*(i%3);
      B.at(x,.054,z,i*1.72,()=>B.box(0,0,0,.035,.012+.004*(i%4),.047,i%3?cut:slate));
    }
  });
}

export function quarryFace(B,l){
  const grade=quarryGrade({level:l});
  bed(B);
  if(grade===1){
    // Timber rails, iron dogs and a rack of spare handspikes.
    for(let j=0;j<3;j++){
      const z=-.335+j*.063;
      B.log([.071,.19,z],[.433,.19,z],.025,oak);
    }
    for(const x of [.128,.382])B.bar([x,.073,-.178],[x,.283,-.315],.027,timber);
    B.mid(()=>B.bar([.04,.066,-.09],[.36,.267,-.27],.014,iron));
  }else if(grade===2){
    for(const s of [-1,1]){
      const x=.395*s;
      for(const d of [-1,1]){
        B.box(x,.035,TRACK+d*.233,.114,.1,.117,chalk);
        B.bar([x,.096,TRACK+d*.233],[x,.687,TRACK+d*.041],.045,oak);
      }
      B.box(x,.493,TRACK,.048,.044,.269,timber);
      B.bar([x,.506,TRACK],[x-s*.168,.664,TRACK],.033,timber);
    }
    for(const d of [-1,1]){
      B.box(0,.659,TRACK+d*.055,.946,.071,.046,timber);
      B.mid(()=>B.box(0,.73,TRACK+d*.055,.958,.009,.049,iron));
    }
  }else{
    for(const s of [-1,1]){
      B.box(0,.071,MAST+s*.124,.674,.048,.067,timber);
      B.box(s*.128,.066,MAST,.055,.052,.54,oak);
    }
    B.cyl(0,.115,MAST,.148,.115,10,chalk);
    B.cyl(0,.230,MAST,.125,.034,12,iron);
    B.cyl(0,.263,MAST,.083,.104,10,timber);
    B.mid(()=>{
      for(let i=0;i<10;i++)B.cyl(.107*Math.sin(tau*i/10),.264,MAST+.107*Math.cos(tau*i/10),.008,.016,5,brass);
    });
  }
  B.fine(()=>{
    // Safe footing at the edge of the cut and an ochre spoil bank.
    for(let i=0;i<5;i++)B.box(.212+i*.048,.041,.354,.043,.031,.189,i%2?oak:timber);
    for(let i=0;i<3;i++)B.box(-.325+i*.057,.158,-.352,.048,.027+i*.011,.112,clay);
  });
}

function wheel(B){
  const p=(i,r,z)=>[r*Math.cos(i*tau/16),r*Math.sin(i*tau/16),z];
  for(const z of [-.025,.025])for(let i=0;i<16;i++){
    B.bar(p(i,.158,z),p(i+1,.158,z),.016,timber);
    if(!(i%2))B.bar([0,0,z],p(i,.159,z),.014,oak);
  }
  for(let i=0;i<16;i++)B.bar(p(i,.149,-.033),p(i,.149,.033),.016,end);
  B.log([0,0,-.103],[0,0,.055],.032,iron);
  B.log([0,0,-.073],[0,0,-.035],.036,rope);
  B.log([0,0,.055],[0,0,.066],.019,brass);
  B.log([0,.122,.028],[0,.122,.066],.012,brass);
}

export const STONE_PARTS={
  stoneJib(B){
    // Origin at the turntable. Axle is at y=.545 in plot space.
    B.box(0,.302,0,.085,.594,.083,timber);
    for(const s of [-1,1]){
      B.box(.044*s,.818,.074,.034,.064,.646,oak);
      B.bar([.039*s,.366,.02],[.039*s,.83,.294],.03,oak);
      B.bar([.039*s,.366,0],[.039*s,.846,-.21],.027,timber);
      B.bar([.044*s,.452,-.09],[.044*s,.605,-.185],.027,timber);
    }
    for(const y of [.338,.511,.812,.885])B.box(0,y,0,.107,.024,.107,iron);
    B.cyl(0,.877,0,.043,.088,8,oak);
    B.cone(0,.959,0,.061,.081,8,brass);
    for(const z of [-.238,.378])B.bar([0,.957,0],[0,.87,z],.009,rope);
    B.log([-.069,.84,REACH],[.069,.84,REACH],.026,iron);
    B.bar([0,.545,-.156],[0,.869,-.185],.009,rope);
    B.bar([0,.869,-.185],[0,.869,REACH],.009,rope);
    B.box(0,.719,-.195,.175,.094,.084,slate);
    B.log([-.098,.545,-.156],[.098,.545,-.156],.021,iron);
    B.box(0,.504,-.156,.174,.086,.066,oak);
  },
  stoneTrolley(B){
    for(const z of [-.064,.064]){
      B.box(0,.627,z,.116,.032,.187,iron);
      B.box(0,.644,z*1.77,.037,.125,.026,iron);
      B.log([0,.762,z-.034],[0,.762,z+.034],.032,brass);
    }
    B.log([0,.65,-.08],[0,.65,.082],.033,rope);
  },
  millSpinStoneWheel:wheel,
  millSpinStoneRoller(B){
    B.log([0,0,-.097],[0,0,.097],.025,oak);
    B.log([0,0,.097],[0,0,.101],.024,end);
    B.bar([0,0,.102],[.02,0,.102],.005,iron);
  },
  stoneLoad(B){
    B.box(0,0,0,.19,LOAD,.149,chalk);
    B.box(0,LOAD-.011,0,.177,.013,.139,cut);
    B.fine(()=>{
      for(let i=0;i<6;i++)B.box(-.073+.028*i,.014,.074,.005,.079+.009*(i%3),.002,slate);
    });
  },
  stoneSling(B){
    for(const s of [-1,1]){
      B.bar([.066*s,.004,-.078],[.066*s,.004,.078],.011,iron);
      for(const d of [-1,1]){
        B.bar([.066*s,.004,.078*d],[.066*s,LOAD,.078*d],.011,rope);
        B.bar([.066*s,LOAD,.078*d],[0,LOAD+.093,0],.009,rope);
      }
    }
  },
  stoneHook(B){
    B.box(0,.012,0,.039,.05,.026,iron);
    B.log([0,.037,.012],[0,.037,.019],.012,brass);
    B.ring(0,.004,0,.015,.004,9,{m:M.METAL,c:'#452f1a',up:1});
  },
  stoneSpall(B){ B.box(0,0,0,.015,.016,.028,cut); }
};

// Use one complete machine for the shop and upgrade pictures. In the town
// the parts below are drawn separately so they can move without a rebuild.
export function quarryPreview(B,l){
  quarryFace(B,l);
  const grade=quarryGrade({level:l}),p=quarryPose(grade,.56);
  if(grade===3){
    B.at(0,0,MAST,p.tilt,()=>{
      STONE_PARTS.stoneJib(B);
      B.at(.112,.545,-.156,Math.PI/2,()=>wheel(B));
    });
  }else if(grade===2)B.at(p.x,0,p.z,0,()=>STONE_PARTS.stoneTrolley(B));
  else for(let j=-3;j<=3;j++)B.at(j*.108,BED-.024,TRACK,0,()=>STONE_PARTS.millSpinStoneRoller(B));
  if(grade>1){
    B.bar([p.x,p.hook,p.z],[p.x,p.top,p.z],.01,rope);
    B.at(p.x,p.hook,p.z,0,()=>STONE_PARTS.stoneHook(B));
    B.at(p.x,BED+p.rise,p.z,0,()=>STONE_PARTS.stoneSling(B));
  }
  B.at(p.blockX,BED+p.rise,p.blockZ,0,()=>STONE_PARTS.stoneLoad(B));
}

export function drawStone(T,o,grade,t,active){
  const rig=localRig(T,o),p=quarryPose(grade,t);
  const y=BED+p.rise;
  if(grade===1){
    for(let j=0;j<7;j++){
      const x=(j-3)*.108;
      rig("millSpinStoneRoller",x,BED-.024,TRACK,-Math.max(0,Math.min(.2,p.blockX-x+.10))/.025);
    }
  }else{
    if(grade===3){
      rig("stoneJib",0,0,MAST,0,1,p.tilt);
      const s=Math.sin(p.tilt),c=Math.cos(p.tilt);
      rig("millSpinStoneWheel",.112*c-.156*s,.545,MAST-.112*s-.156*c,p.drum,1,p.tilt+Math.PI/2);
    }else{
      rig("stoneTrolley",p.x,0,p.z);
      rig("millSpinDrum",p.x,.653,p.z+.103,p.drum,.82);
    }
    const s=Math.sin(o.yaw),c=Math.cos(o.yaw);
    T.push(T.kit('millSpinCable'),[o.x+p.x*c+p.z*s,o.h+p.hook+.035,o.z-p.x*s+p.z*c,o.yaw],
      [p.line-.036,.42,0,1]);
    rig("stoneHook",p.x,p.hook,p.z);
    if(p.loaded)rig("stoneSling",p.x,y,p.z);
  }
  // After release the block settles into the collected stock at the foot of
  // the skids. The stock itself belongs to the shared yard, never this pose.
  const clear=Math.max(0,Math.min(1,(t-.84)/.155));
  if(clear<1)rig("stoneLoad",p.blockX,y-.029*clear,p.blockZ+.225*clear,0,1-.4*clear);
  if(active && t<.30){
    const chip=(t/.30*4+.30)%1;
    if(chip<.53)for(let i=0;i<4;i++){
      const u=chip/.53;
      rig("stoneSpall",-FACE+(i-1.5)*.082*u,.212+.087*4*u*(1-u)-.16*u,
        TRACK+.021+.126*u,0,.8*(1-u),i+u*3);
    }
  }
}

export function quarryWork(c,T,put,shown){
  const {realm:R,S,L}=c;
  if(!R?.quarries?.size)return;
  for(const q of R.quarries.values()){
    const b=q.b;
    if(!shown(S.project(b.x+.5,L.heightAt(b.x+.5,b.y+.5),b.y+.5),S.cam.z*1.24))continue;
    if(S.sites?.hides(b.x,b.y))continue;
    const o=quarryOrigin(b,L),grade=quarryGrade(b),live=!R.quarryWait(q);
    drawStone(T,o,grade,q.turn,live);
    const y=R.yards.get(quarryKey(b));
    if(y?.b.id===b.id && y.goods.stone>0){
      const rig=localRig(T,o);
      const n=Math.min(12,Math.ceil(y.goods.stone/8));
      for(let i=0;i<n;i++)rig('stoneLoad',.202+(i%2)*.125,.072+.074*Math.floor(i/4),
        .31+.094*(Math.floor(i/2)%2),0,.605);
    }
    if(!live || !R.people)continue;
    const p=c.part(b.id+'/pit',a=>a.w===b.id,a=>!a.w && R.people.age(a)>=16);
    if(!p)continue;
    const yaw=o.yaw, a=Math.sin(yaw), k=Math.cos(yaw), pick=q.turn<.30;
    const u=-FACE,v=TRACK+.16;
    put('bearded',o.x+k*u+a*v,o.z+k*v-a*u,o.h+.056,yaw+Math.PI,pick?3:0,
        pick?q.turn/.30*tau*4:0,.46,[.23,.12,.048],['pick'],.94,p);
  }
}
