/* Quarry floors, cut faces, shared headgear and the journey to the landing.
   Keep the individual shop preview available outside the player town. */
import { rolling } from './gait.js';
import { MAT as M } from './build.js';
import { localRig } from './milldrive.js';
import { PILE } from './production.js';
import { PIT_GAUGE, PIT_AXLE, PIT_STUB, PIT_LEAD, PIT_ARC, railPoint, quarryGrade, quarryOrigin, quarryPose, pitStage, pitStock, pitCart, pitCargo, TRACK, BED, LOAD, REACH, MAST, FACE } from './stonework.js';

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
  support(B,grade);
}
function support(B,grade,bench=true){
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
    if(bench)for(let i=0;i<3;i++)B.box(-.325+i*.057,.158,-.352,.048,.027+i*.011,.112,clay);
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

// A small palette of reusable parts. The same placement list is handed to
// the terrain batches and the construction compiler, including on upgrades.
export function pitFloor(B,l){
  const base={m:M.SOIL,c:["#ae9774","#aa967b","#b4a183","#bea983"][l-1]};
  B.box(0,-.19,0,1.002,.226,1.002,base);
  if(B.lod===2)return;
  // Flag fragments and the traces of removed blocks. No stock here.
  for(let i=0;i<6;i++){
    const u=((i*23+7*l)%31)/36-.415, v=((i*13+l*19)%23)/30-.39;
    B.at(u,.035,v,(i+l)*.36,()=>B.box(0,0,0,.05+.013*i,.005,.039,{...base,c:i%2?"#dac49d":"#806c55"}));
  }
}

// Local north. Each outer side carries one run of the same stratum. Stepped
// seams and an uneven cap keep long stretches from reading as a wall.
export function pitLedge(B,l){
  const n=(l-1)%2, high=l>2;
  // A ledge is a cut through continuous rock, with an uneven broken rim.
  // Each lift retreats from the one below it. Leave low edges open to view.
  const seam=["#867355","#b59970","#998064","#cdb38c","#a58a63"];
  const count=high?4+n:1+n;
  if(B.lod===2){
    B.box(0,.024,-.406,1,count*.09,.185,{m:M.FLAG,c:seam[1],taper:.02});
    return;
  }
  for(let j=0;j<count;j++){
    const y=.019+j*.088, d=.233-.031*j, last=j===count-1;
    let x=-.5;
    const pieces=last?4:2;
    for(let i=0;i<pieces;i++){
      const seed=(j*7+3*n+5*i)%11;
      const w=i===pieces-1?.5-x:1/pieces+.012*(seed-5);
      const depth=d+.006*seed;
      B.box(x+w/2,y,-.5+depth/2,w+.002,.093+(last?.008*seed:0),depth,
        {m:M.FLAG,c:seam[(j+Number(last&&seed>7))%5],taper:last?.019:.006,erect:"stone"});
      if(!B.lod&&!last&&j!==1)
        B.box(x+w/2,y+.068,-.504+depth,w,.009,.019,{m:M.SOIL,c:"#64533f"});
      x+=w;
    }
  }
  B.fine(()=>{
    // Talus, drill scars and a few larger slabs with a broken edge.
    for(let i=0;i<12;i++){
      const x=-.433+i*.077, z=-.235+.013*((i*7+n)%6), k=(i+3*n)%4;
      B.at(x,.033,z,i*2.67,()=>B.box(0,0,0,.039+.019*k,.017+.017*k,.054+.018*k,
        {m:M.FLAG,c:seam[(i+n)%5],taper:.014}));
    }
    if(high)for(let j=0;j<4;j++){
      const u=-.35+.51*n+.037*j;
      B.bar([u,.048,-.185],[u+.013,.205,-.272],.007,slate);
    }
  });
}
// Full sleepers across a straight, radial sleepers through a curve. Sweep
// both faces of the rail through shared sections so the joints stay closed
// even at inspection zoom. Each tile ends exactly at its neighbour's gauge.
function tramBed(B,l,kind){
  const bend=kind==="pitBend", stub=kind==="pitStub", stop=stub||kind==="pitEnd", steel=l>=3;
  const length=bend?2*PIT_LEAD+PIT_ARC:stub?PIT_STUB+.125:stop?.625:1;
  const count=bend?7:stub?2:stop?5:8;
  const side={...(steel?iron:timber),erect:"tie"};
  const crown={...side,c:steel?"#878179":"#986038"};
  if(B.lod<2)for(let i=0;i<count;i++){
    const p=railPoint(kind,(i+.5)*length/count);
    B.at(p.x,0,p.z,p.yaw,()=>{
      B.box(0,.035,0,.218,.016,.032,{...oak,erect:"bearer"});
      if(!B.lod)for(const sign of [-1,1])
        B.box(sign*(PIT_GAUGE/2+.015),.051,0,.01,.011,.012,iron);
    });
  }
  const steps=B.lod===2?4:B.lod===1?8:16;
  const stations=bend?[0,...Array.from({length:steps+1},(_,i)=>PIT_LEAD+PIT_ARC*i/steps),length]:[0,length];
  for(const sign of [-1,1]){
    const offset=sign*PIT_GAUGE/2;
    if(!bend){
      B.box(offset,.051,(length-1)/2,.017,.016,length,{...side,top:crown});
      continue;
    }
    let prev;
    for(const d of stations){
      const {x,z,yaw}=railPoint(kind,d);
      const edge=(r,y)=>[x+Math.cos(yaw)*r,y,z-Math.sin(yaw)*r];
      const left=offset-.0085,right=offset+.0085;
      const q=[edge(left,.051),edge(left,.067),edge(right,.067),edge(right,.051)];
      if(prev){
        B.poly([prev[1],q[1],q[2],prev[2]],crown);
        B.poly([prev[1],prev[0],q[0],q[1]],side);
        B.poly([prev[3],prev[2],q[2],q[3]],side);
      }
      prev=q;
    }
  }
  if(stop){
    B.box(0,.067,length-.506,.212,.041,.027,{...timber,erect:"tie"});
    B.mid(()=>{for(const x of [-.073,.073])B.box(x,.066,length-.506,.019,.046,.032,iron);});
  }
}
export const pitRail=(B,l)=>tramBed(B,l,"pitRail");
export const pitBend=(B,l)=>tramBed(B,l,"pitBend");
export const pitStub=(B,l)=>tramBed(B,l,"pitStub");
export const pitEnd=(B,l)=>tramBed(B,l,"pitEnd");
export function pitCut(B,l){
  const n=l-1;
  // Two different stations. Keep stock, scored rock and loose tools clear
  // of the central track and the ledge on a corner.
  B.box(-.117,.034,-.169,.299,.061+.006*n,.117,{...slate,taper:.009});
  B.box(-.123,.093+.006*n,-.17,.274,.047,.108,chalk);
  B.mid(()=>{
    for(let i=0;i<7;i++){
      const u=-.237+i*.037;
      B.box(u,.14+.006*n,-.17,.006,.004,.103,clay);
      if(i%2===0)B.box(u,.142+.006*n,-.151,.012,.019,.016,iron);
    }
    if(n){
      for(const x of [.149,.204,.259])B.bar([x,.046,-.116],[x,.225,-.221],.015,oak);
      B.bar([.117,.186,-.2],[.294,.186,-.2],.018,timber);
    }else for(let j=0;j<3;j++)B.box(.211,.04+j*.024,-.142,.147,.025,.072,j===1?slate:chalk);
  });
}
export function pitDock(B,l){
  for(const x of [-.188,.186])B.box(x,.034,.275,.025,.025,.25,{...timber,erect:"bearer"});
  for(let i=0;i<6;i++)B.box(0,.05,.169+i*.042,.414,.013,.039,{...oak,erect:"deck"});
  for(const s of [-1,1])B.box(s*.201,.061,.278,.015,.052,.244,timber);
  if(l<2)return;
  for(const s of [-1,1]){
    const x=s*.213;
    B.box(x,.032,.401,.029,.265,.03,{...oak,erect:"post"});
    B.bar([x,.168,.4],[x-s*.083,.272,.4],.014,timber);
  }
  B.box(0,.272,.397,.484,.032,.032,{...timber,erect:"tie"});
  B.mid(()=>{
    B.box(0,.22,.414,.148,.057,.012,{m:M.PLANK,c:"#385957"});
    for(let i=0;i<Math.min(l,5);i++)B.box((i-(l-1)/2)*.022,.231,.424,.01,.034,.006,brass);
  });
}
export function pitHead(B,l){
  // Only a designated anchor gets the frame, bearing, skids and raised rail.
  for(const s of [-1,1])B.box(0,.035,TRACK+.06*s,.798,.067,.026,{...timber,erect:"bearer"});
  support(B,l>=4?3:l>=3?2:1,false);
  if(l>=5){
    // Treadwheel brake house and shaft beside the geared drum.
    for(const x of [.169,.376])for(const z of [-.38,-.198]){
      B.box(x,.034,z,.024,.278,.026,{...oak,erect:"post"});
      B.box(x,.041,z,.043,.046,.043,chalk);
    }
    B.box(.272,.305,-.289,.283,.035,.265,{m:M.PLANK,c:"#774123",erect:"canopy"});
    B.bar([.17,.247,-.19],[.373,.101,-.19],.018,timber);
    B.log([.067,.168,-.248],[.397,.168,-.248],.019,iron);
    B.mid(()=>B.box(.263,.327,-.29,.292,.016,.057,brass));
  }
}

function pitTruck(B){
  for(const x of [-PIT_GAUGE/2,PIT_GAUGE/2])for(const z of [-PIT_AXLE,PIT_AXLE])
    B.log([x-.011,.03,z],[x+.011,.03,z],.03,iron);
  B.box(0,.05,0,.151,.019,.197,timber);
  for(const s of [-1,1]){
    B.box(.076*s,.064,0,.013,.041,.199,oak);
    B.box(0,.064,.096*s,.158,.044,.013,timber);
  }
  B.mid(()=>{for(const x of [-.06,.06])B.box(x,.054,.097,.012,.057,.016,iron);});
}
function pitDrill(B){
  B.box(0,0,0,.014,.145,.014,iron);
  B.box(0,.121,0,.09,.035,.035,timber);
  B.box(0,.018,0,.018,.014,.018,brass);
}

export const STONE_PARTS={
  pitTruck, pitDockWide, pitDrill,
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

// Every visible stock block has the warehouse's stone gauge, one for one. The
// dock is measured for one yard: four hundred and twenty blocks reach its top
// rail, and there the cutting stops. A pit that spreads over several yards
// brings it all to the same dock, so that one is laid out twice as wide. A
// working load is a pose, not stock.
export const DOCK={cols:10,rows:5,pitch:.0385,step:.0455,rise:.0236,h:.064,z:.186};
export function dockRoom(site){
  const room=site.yards.reduce((n,y)=>n+(y.capacity||PILE),0)||PILE, wide=room>PILE;
  return {room,wide,cols:wide?DOCK.cols*2:DOCK.cols};
}
export const dockCount=site=>Math.max(0,Math.floor(pitStock(site))-pitCargo(site));
export function dockHeap(Q,L,site,near){
  const c=site.dock;
  if(!c || c.dockYaw===undefined)return;
  const x=c.x+.5,z=c.y+.5;
  if(!near(x,z))return;
  const n=dockCount(site),yaw=(site.cells.length>1?0:((c.face?.b?.rotation||0)&3)*Math.PI/2)+c.dockYaw;
  const s=Math.sin(yaw),k=Math.cos(yaw),h=L.heightAt(x,z),{rows,pitch,step,rise}=DOCK,{cols,wide,room}=dockRoom(site);
  if(!n && !wide)return;
  Q.heap("dock/"+c.x+","+c.y,[x,z,yaw,n,room].join("/"),add=>{
    const half=cols/2;
    if(wide)add("pitDockWide",x,h,z,yaw,0,1);
    for(let i=0;i<n;i++){
      // One half of a wide dock is filled before the other is begun.
      const full=half*rows*Math.ceil(room/(cols*rows)), side=wide&&i>=full?1:0, q=i-side*full, w=wide?half:cols;
      const a=q%w,b=Math.floor(q/w)%rows,l=Math.floor(q/(w*rows));
      const u=(a+side*half-(cols-1)/2)*pitch,v=DOCK.z+b*step;
      add("p_stone",x+k*u+s*v,h+DOCK.h+l*rise,z-s*u+k*v,yaw,i*.618%1,.51);
    }
  },true);
}
// Bearers and end stakes for the part of a wide dock beyond its deck.
function pitDockWide(B){
  for(const z of [.19,.36])B.box(0,.034,z,.80,.028,.032,{...timber});
  for(const s of [-1,1])for(const z of [.165,.392])B.box(s*.398,.02,z,.024,.34,.024,{...oak});
  for(const s of [-1,1])B.box(s*.398,.33,.278,.022,.022,.25,{...timber});
}
function shuttle(T,L,site){
  const cart=pitCart(site,L);
  if(!cart)return;
  const rig=localRig(T,cart);
  rig("pitTruck",0,0,0);
  // Use the same six units on the way in and on the apron after unloading.
  const n=cart.load;
  for(let i=0;i<n;i++)rig("p_stone",(i%2-.5)*.048,.07,(Math.floor(i/2)-1)*.049,0,.51);
}
export function quarryWork(c,T,put,shown){
  const {realm:R,S,L}=c;
  if(!R?.quarries?.size)return;
  const visible=new Set();
  for(const q of R.quarries.values()){
    const {b,cell}=q;
    if(!cell||!shown(S.project(b.x+.5,L.heightAt(b.x+.5,b.y+.5),b.y+.5),S.cam.z*1.24))continue;
    if(S.sites?.hides(b.x,b.y))continue;
    const o=quarryOrigin(b,L),site=cell.site,live=!R.quarryWait(q),t=pitStage(rolling(q,'turn',R));
    if(site.cells.length>1)o.yaw=0;
    visible.add(site);
    if(!cell.head&&cell.landing)continue;
    if(!cell.head)o.yaw=cell.cutYaw;
    else if(cell.headYaw!=null)o.yaw=cell.headYaw;
    const rig=localRig(T,o);
    const p=live&&R.people&&c.part(b.id+'/pit',a=>a.w===b.id,a=>!a.w && R.people.age(a)>=16);
    if(cell.head){
      drawStone(T,o,cell.machine,t,live);
      if(site.grade===5&&site.cells.length>1)
        rig("millSpinStoneWheel",.396,.168,-.248,t*tau*3,.59,Math.PI/2);
    }else{
      const stroke=p?(t*(cell.variant%2?3:4))%1:0,height=.146+.006*(cell.variant%2);
      rig("pitDrill",-.163,height+.046*(1-Math.cos(stroke*tau)),-.151);
      if(p&&stroke<.38&&S.cam.z>34){
        const u=stroke/.38;
        for(let i=0;i<3;i++)rig("stoneSpall",-.163+(i-1)*.122*u,height+u*(.29-.382*u),
          -.112+.074*u,0,.77*(1-u),u*5+i);
      }
    }
    if(!p)continue;
    const yaw=o.yaw,a=Math.sin(yaw),k=Math.cos(yaw),pick=!cell.head||t<.3;
    // Work from the side of the bench, clear of the shuttle.
    const aside=!cell.head&&cell.track;
    const u=cell.head?-FACE:aside?.079:-.188,v=cell.head?TRACK+.16:aside?-.14:.016;
    put('bearded',o.x+k*u+a*v,o.z+k*v-a*u,o.h+.046,yaw+(aside?-Math.PI/2:Math.PI),pick?3:0,
      pick?t*tau*(cell.head?4/.30:cell.variant%2?3:4):0,.46,[.23,.12,.048],['pick'],.94,p);
  }
  for(const site of visible)shuttle(T,L,rolling(site,'transport',R));
}
