/* Player's 3 x 2 plot. The structure, stocks and motion are separate so that
   building sites can erect the same beams that are visible in the finished mill. */
import { MAT as M } from "./build.js";
import { floor, lamp, barrel } from "./big.js";
import { DRIVE as D, deckX, stageX, SKID, STAGE } from "./milldrive.js";

const timber={m:M.PLANK,c:"#5f3624"}, oak={m:M.LOG,c:"#9b6340"}, iron={m:M.METAL,c:"#444145"};
const stone={m:M.ASHLAR,c:"#b4a18a"}, plaster={m:M.PLASTER,c:"#e1c293"}, leather={m:M.PLANK,c:"#b97e44"};
const tile={m:M.TILE,c:"#a64d30"}, slate={m:M.SLATE,c:"#544b48"}, straw={m:M.THATCH,c:"#b39452"};
const wall={m:M.SIDING,c:"#8c5d3d"}, bright={m:M.PLANK,c:"#dfac6a"};
const gold={m:M.METAL,c:"#d39c50"};
const roof=(B,x,h,z,w,rise,d,o)=>{
  B.gable(x,h,z,w,rise,d,{...o,gable:wall,e:.055});
  B.box(x,h+rise-.012,z,w+.13,.036,.055,{...timber,erect:"cap"});
  B.mid(()=>{
    for(const s of [-1,1]){
      B.box(x,h-.059,z+s*(d/2+.045),w+.11,.043,.033,timber);
      for(const u of [-1,1]) B.bar([x+u*(w/2+.052),h+rise,z],
        [x+u*(w/2+.052),h-.048,z+s*(d/2+.064)],.037,{...oak,erect:"rafter"});
    }
  });
};
const foot=(B,x,z,H,lv)=>{
  B.box(x,.022,z,.128,lv>1?.102:.052,.133,{...stone,erect:"pad"});
  B.box(x,.02,z,.069,H-.02,.078,{...(lv===1?oak:timber),erect:"post"});
  B.mid(()=>{
    for(const s of [-1,1])B.bar([x,H-.20,z],[x+s*.166,H-.045,z],.031,{...oak,erect:"brace"});
    if(lv>1) B.box(x,.128,z,.078,.037,.089,iron);
  });
};
function rack(B,l){
  // The receiving bay, under the left eave. Air gaps under the stack.
  for(const x of [-.84,.04,.93]) for(const s of [-1,1]) {
    B.box(x+s*.234,.025,-.465,.055,.046,.464,timber);
    B.mid(()=>B.box(x+s*.234,.07,-.69,.048,.265,.051,oak));
  }
  const h=l<3?.56:l<5?.76:.98;
  for(const z of [-.848,-.16]){
    // The open front receives the long plate. The two-pit mill
    // instead needs the lifting frame for its taller travelling rail.
    const lifted=z===-.16 && (l<3 || l===5);
    B.box(0,h-.063,z,2.68,.077,.064,{...timber,erect:lifted?"bearer":"tie"});
    for(const x of [-1.26,-.403,.49,1.31])foot(B,x,z,h,l);
  }
  B.box(.02,.055,-.853,2.57,h-.14,.032,l===1?oak:wall);
  B.mid(()=>{
    for(const x of [-1.26,-.403,.49,1.31])B.box(x,h-.04,-.50,.063,.051,.82,{...oak,erect:"tie"});
    for(let i=0;i<11;i++)B.box(-1.22+i*.244,h-.066,-.075,.047,.064,.12,oak);
  });
  if(l===1) {
    roof(B,.02,h,-.5,2.67,.27,.78,straw);
    for(let i=0;i<8;i++)B.bar([-1.27+i*.36,h+.284,-.5],[-1.27+i*.36,h-.027,-.067],.019,{...oak,erect:"rafter"});
    return;
  }
  // Half-timbered drying loft with individual vent slats and hoist doors.
  const height=l<3?.13:l<5?.275:.39, top=h+height;
  B.box(.02,h,-.50,2.61,height,.69,l>3?plaster:wall);
  for(const x of [-1.26,-.403,.49,1.31])B.box(x,h,-.141,.066,height,.043,timber);
  B.box(.015,top-.047,-.13,2.69,.052,.062,timber);
  for(const x of [-.83,.04,.9]){
    B.mid(()=>{
      for(const s of [-1,1])B.bar([x+s*.38,h,-.119],[x+s*.185,top-.034,-.119],.028,timber);
      B.box(x,h+.022,-.11,.31,height-.073,.034,{m:M.PLAIN,c:"#271c1b"});
      for(let i=0;i<5;i++)B.box(x+(i-2)*.066,h+.019,-.078,.031,height-.061,.025,oak);
      B.box(x,h+.014,-.088,.385,.024,.097,leather);
    });
  }
  roof(B,.02,top,-.5,2.68,l>3?.36:.29,.781,l>3?tile:slate);
  if(l<5)return;
  // Gabled lantern over the pinion bay. Copper finial, louvres and ridge.
  B.box(.445,top+.184,-.52,.538,.302,.415,wall);
  for(const x of [.21,.68])B.box(x,top+.18,-.307,.045,.318,.047,timber);
  B.mid(()=>{for(let i=0;i<4;i++)B.box(.445,top+.245+i*.061,-.281,.404,.033,.038,bright);});
  roof(B,.445,top+.49,-.52,.562,.191,.47,slate);
  B.mid(()=>{
    B.cyl(.445,top+.68,-.52,.014,.194,7,iron);
    B.cone(.445,top+.834,-.52,.032,.07,7,gold);
    B.box(.506,top+.747,-.52,.117,.049,.013,gold);
  });
}
function headrig(B){
  // Flume and wheel pit. The older mill already had a raised leat.
  B.box(-.946,.022,.452,1.017,.109,.427,stone);
  B.box(-.947,.131,.452,.959,.008,.314,{m:M.WATER,c:"#458193"});
  for(const z of [.257,.668])B.box(-.946,.13,z,1.005,.05,.052,stone);
  for(const x of [-1.379,-.537])B.box(x,.135,.452,.076,.038,.365,stone);
  for(const x of [-1.405,-1.279])foot(B,x,.031,1.298,5);
  B.box(-1.349,1.27,.132,.228,.051,.93,oak);
  for(const s of [-1,1])B.box(-1.35+s*.112,1.27,.12,.03,.12,.95,timber);
  B.box(-1.35,1.321,.11,.18,.009,.914,{m:M.WATER,c:"#548591"});
  // Bearing blocks behind the wheel train. The driving shaft projects to the front.
  for(const x of [D.wheel,D.idler,D.crank]){
    B.box(x,.024,-.045,.112,D.axle+.094,.117,timber);
    B.box(x,D.axle-.067,-.053,.175,.134,.136,iron);
    B.log([x,D.axle,-.09],[x,D.axle,x===D.wheel?.46:x===D.crank?.828:.14],.041,iron);
  }
  // Two cheeks guide the sash. The dog runs *between* the outer rails.
  for(const z of [.237,.754]){
    for(const x of [D.crank-.075,D.crank+.075]){
      B.box(x,.024,z,.053,.83,.05,oak);
      B.mid(()=>{for(const h of [.074,.548,.795])B.box(x,h,z,.069,.035,.065,iron);});
    }
    B.box(D.crank,.85,z,.262,.036,.082,timber);
    B.mid(()=>B.bar([D.crank-.105,.867,z],[D.crank-.105,1.052,-.092],.03,timber));
  }
  for(const z of [.402,.588]){
    for(const x of [-.38,.087,.717,1.24])B.box(x,.024,z,.076,.136,.075,timber);
    B.box(.394,.16,z,1.79,.042,.053,oak);
    B.box(.394,.202,z,1.79,.008,.039,iron);
  }
  B.mid(()=>{
    for(let j=0;j<29;j++)B.box(-.446+j*.06,.179,.618,.026,.016,.016,iron);
    for(const x of [-.44,1.238])B.box(x,.17,.495,.047,.034,.316,timber);
  });
  // A shuttered water gate. The exposed drive is added by driveMill.
  for(const x of [-1.44,-1.26])B.box(x,1.27,.546,.038,.284,.035,iron);
}

// Where the logs wait for the saw: two skids from under the eaves to the edge
// of the pit, so that the next one is rolled straight over (sawcrew.js). And
// before it two bearers, on which the boards are set down.
function feeding(B,x,sx){
  const [v0,h0]=SKID.back, [v1,h1]=SKID.front;
  for(const s of [-1,1]){
    const u=x+s*SKID.apart, q=sx+s*STAGE.apart;
    B.bar([u,h0,v0],[u,h1,v1],SKID.thick,oak);
    if(B.lod===2)continue;
    for(const v of [v0+.033,v1-.040])B.box(u,.018,v,.046,h1-.018,.046,timber);
    B.mid(()=>B.bar([u,.030,v0+.063],[u,h1-.035,v1-.070],.026,oak));
    B.box(q,.018,STAGE.v,.044,STAGE.h-.018,.19,oak);
  }
  B.mid(()=>B.box(x,.060,v0+.033,2*SKID.apart-.04,.030,.026,oak));
}

export function millHouse(B,l,pits,pit){
  floor(B,2.94,1.962,{m:l>3?M.FLAG:M.SOIL,c:l>3?"#96846a":"#967958"});
  rack(B,l);
  deckX(l).forEach((x,i)=>feeding(B,x,stageX(l)[i]));
  if(l===5)headrig(B);
  else {
    for(const [x,z] of pits)pit(B,x,z);
    if(l>2){
      for(const x of [-1.31,1.31])foot(B,x,.013,1.04,l);
      B.box(0,1.015,.013,2.77,.06,.07,{...timber,erect:"bearer"});
      B.mid(()=>{
        for(const x of [-1.31,1.31])B.bar([x,1.04,.013],[x,.789,-.12],.054,oak);
        for(const x of [-.63,.63]) {
          B.ring(x,.985,.013,.057,.012,12,{...iron,up:1});
          B.box(x,1.018,.013,.113,.055,.082,iron);
        }
      });
    }
  }
  if(l<3)barrel(B,-1.17,.30);
  else barrel(B,1.32,.067);
  lamp(B,1.29,.53,-.092); B.light(.91,.42,.11,2.3,.62);
}
