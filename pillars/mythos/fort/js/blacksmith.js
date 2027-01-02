/* The hammer and the two hands use actor 33 in army-gl. The right hand
   lands on the centre of a blank .014 thick on the existing anvil. */
import { MAT as M } from "./build.js";
import { ANVIL_TOP } from "./ironwork.js";
import { stackMetal } from "./bloomery.js";

const iron={m:M.METAL,c:"#38363a"}, leather={m:M.CLOTH,c:"#663923"},
  steel={m:M.METAL,c:"#abb9c1"}, oak={m:M.PLANK,c:"#8a5231"},
  copper={m:M.METAL,c:"#d99c54"}, orange={m:M.GLOW,c:"#ff7720"}, bright={m:M.GLOW,c:"#ffe290"};
const X=.30, Z=.36, GX=-.014, GZ=.706, GY=.134, TAU=Math.PI*2;
const blanks={tools:"hotAxe",arms:"hotBlade",mail:"hotRings",shoes:"hotShoe",arrows:"hotPoint"};

export function grindstand(B){
  if(B.lod===2){B.box(GX,0,GZ,.17,.14,.12,{m:M.PLANK,c:"#6e492e"});return;}
  // Sturdy A-frame timber cradle resting flush on the flagstones with an oak
  // water-drip trough underneath to keep the spinning stone centered at GY.
  B.box(GX,.012,GZ,.19,.020,.14,{m:M.PLANK,c:"#5e4028"});
  B.box(GX,.032,GZ,.17,.034,.11,{m:M.PLANK,c:"#6e492e"});
  B.poly([[GX-.072,.067,GZ+.042],[GX+.072,.067,GZ+.042],[GX+.072,.067,GZ-.042],[GX-.072,.067,GZ-.042]],{m:M.WATER,c:"#3b5b6b",ao:1});
  for(const s of [-1,1]){
    for(const sign of [-1,1])B.bar([GX+.085*sign,.018,GZ+s*.06],[GX,GY,GZ+s*.06],.023,oak);
    B.box(GX-.006,GY-.01,GZ+s*.06,.041,.023,.032,iron);
  }
  B.bar([GX,GY,GZ-.09],[GX,GY,GZ+.09],.014,iron);
  B.mid(()=>{
    B.box(GX-.092,GY-.012,GZ,.024,.014,.095,iron);
    B.bar([GX-.092,.028,GZ],[GX-.092,GY-.012,GZ],.012,oak);
  });
}

// Crossed hammers, brass collars, stone arcade bosses and braced arches
// distinguish the master shop even when the upper floor is seen from behind.
export function guild(B,l){
  if(l<3)return;
  const coat=l===5?{m:M.SLATE,c:"#344558"}:{m:M.PLANK,c:"#72523c"};
  B.mid(()=>{
    for(const x of [-.68,-.096,.49,1.1]){
      B.box(x,.094,-.097,.068,.036,.068,copper);
      B.box(x,.568,-.097,.072,.026,.072,iron);
    }
    B.box(.20,.471,-.055,.338,.17,.038,coat);
    B.bar([.035,.645,-.02],[.365,.645,-.02],.014,copper);
    B.bar([.035,.471,-.02],[.365,.471,-.02],.014,copper);
    for(const s of [-1,1]){
      B.bar([.20-s*.062,.492,-.021],[.20+s*.071,.613,-.021],.013,copper);
      B.bar([.20+s*.046,.630,-.02],[.20+s*.088,.588,-.02],.025,steel);
    }
    if(l<5)return;
    for(const x of [-.394,.797]){
      for(const side of [-1,1]){
        B.bar([x+side*.26,.422,-.09],[x+side*.14,.583,-.09],.042,oak);
        B.bar([x+side*.14,.583,-.09],[x,.644,-.09],.04,oak);
        B.box(x+side*.255,.438,-.09,.05,.022,.055,copper);
      }
    }
    // Iron-banded ridge finials crowning the twin guild roof gables.
    for(const s of [-1,1]){
      const x=.22+s*.807;
      B.box(x,1.047,-.59,.075,.143,.075,iron);
      B.cone(x,1.19,-.59,.061,.147,6,copper);
    }
  });
}

export const SMITH_PARTS={
  millSpinHone(B){
    for(const d of [-1,1])B.ring(0,0,.012*d,.068,.025,B.lod?9:18,{m:M.FLAG,c:"#aaa38d",up:1});
    for(let i=0;i<4;i++){
      const q=i*TAU/4;
      B.bar([0,0,0],[.068*Math.cos(q),.068*Math.sin(q),0],.026,oak);
    }
    B.bar([0,0,-.039],[0,0,.039],.037,copper);
    B.bar([0,.058,.035],[0,.084,.022],.011,iron);
    B.bar([0,0,.09],[.054,0,.09],.012,copper);
    B.bar([.054,0,.09],[.054,0,.116],.013,oak);
  },
  smithTongs(B){
    for(const d of [-1,1]){
      B.bar([-.038+d*.009,.003,.066],[-.012-d*.013,.006,0],.006,iron);
      B.bar([-.012-d*.013,.006,0],[-.010-d*.013,.006,-.021],.008,iron);
    }
    B.box(-.029,.007,.033,.011,.006,.011,copper);
  },
  hotAxe(B){
    B.box(0,0,0,.047,.014,.066,orange);
    B.box(0,0,.03,.077,.012,.02,bright);
    B.box(0,.003,-.026,.018,.012,.012,iron);
  },
  hotBlade(B){
    B.box(0,0,0,.032,.014,.139,orange);
    B.bar([-.014,.008,-.064],[0,.007,-.103],.010,bright);
    B.bar([.014,.008,-.064],[0,.007,-.103],.010,bright);
    B.bar([0,.008,.061],[0,.007,.103],.011,leather);
    B.bar([0,.012,.058],[0,.012,-.089],.006,bright);
  },
  hotRings(B){
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      B.ring(i*.018,.006+.002*(i%2),j*.018,.009,.003,8,(i+j)%2?orange:bright);
  },
  hotShoe(B){
    const point=t=>[.025*Math.sin(t),.007,.026-.026*Math.cos(t)];
    for(let i=-4;i<4;i++)B.bar(point(i*.55),point((i+1)*.55),.013,i%2?orange:bright);
  },
  hotPoint(B){
    for(let i=-1;i<=1;i++){
      B.box(i*.02,0,.016,.009,.014,.042,orange);
      for(const s of [-1,1])B.bar([i*.02,.007,-.019],[i*.02+s*.008,.007,.012],.007,bright);
    }
  }
};

for(const name of Object.values(blanks)){
  // Use the exact same geometry with cooled metal materials.
  SMITH_PARTS[name+"Cold"]=B=>SMITH_PARTS[name]({
    box:(...args)=>B.box(...args.slice(0,-1),steel),
    ring:(...args)=>B.ring(...args.slice(0,-1),steel),
    bar:(...args)=>B.bar(...args.slice(0,-1),args.at(-1)===leather?leather:steel)
  });
}

export function drawSmith(rig,y,p,man,detail,vapour){
  if(y.b.level>1)rig("millSpinHone",GX,GY,GZ,p.wheel);
  if(detail)stackMetal(rig,"ironBillet",1.20,-.17,y.tray.iron,5,.027);
  if(!y.run||!blanks[p.product])return;
  const {progress:k,finish:f,quench:q}=p, grind=p.grind&&f===1&&q===0;
  const to=p.grind?f*(1-q):0, start=1-p.take;
  const x=X+.62*start+(GX-X)*to;
  const z=Z-.13*start+(GZ-Z)*to+(.72-Z)*(p.grind?q:f);
  const arc=.044*Math.sin(Math.PI*start)+.057*Math.sin(Math.PI*f);
  const h=ANVIL_TOP+.042*start+arc+.040*to-.081*q+(p.grind?.040*Math.sin(Math.PI*q):0);
  // The edge cools beneath the waterline. Retain the silhouette of each blank.
  rig(q>.84?blanks[p.product]+"Cold":blanks[p.product],x,h,z);
  rig("smithTongs",x,h,z);
  const striking=k>=.13&&k<.72;
  const u=x-.1225, v=z+.03275;
  let atBench=false;
  if(striking)atBench=man(u,v,Math.PI/2,33,p.lift,["hammer"]);
  else{
    // The tongs hand follows the steel from the fire to the anvil,
    // on to the moving stone for blades and down to the water.
    atBench=man(u,v,Math.PI/2,36,h);
  }
  if(detail&&atBench&&p.active){
    if(p.impact>=0){
      const a=p.impact;
      for(let i=0;i<12;i++){
        const angle=i*2.4, r=(.135+.054*Math.cos(i*4))*a;
        rig("coalSpark",X+r*Math.cos(angle),h+.014+(.18+.16*Math.sin(i*5))*a-.213*a*a,
          Z+r*Math.sin(angle),0,1.13*(1-a),angle);
      }
    }
    if(grind)for(let i=0;i<6;i++){
      const v=(p.wheel/TAU+i/6)%1;
      rig("coalSpark",x+.18*v,h+.03*v-.19*v*v,z+.024*Math.cos(i),0,.85*(1-v));
    }
    if(q>.76)for(let i=0;i<6;i++){
      const t=((q-.76)*5+i/6)%1;
      vapour(x+.073*Math.sin(i*2.4)*t,.127+.18*t,z+.035*Math.cos(i*2.4),.033+t*.037,.47*(1-t));
    }
  }
}
