/* The hammer and the two hands use actor 33 in army-gl. The right hand
   lands on the centre of a blank .014 thick on the existing anvil. */
import { MAT as M } from "./build.js";
import { ANVIL_TOP, SMITH_BELLOWS } from "./ironwork.js";
import { stackMetal } from "./bloomery.js";
import { PIECE } from "./goods.js";
import { whole, emitPlume, emitSparks, subtractStaged, stageWorkshopStock } from "./shopwork.js";

const iron={m:M.METAL,c:"#38363a"}, leather={m:M.CLOTH,c:"#663923"},
  steel={m:M.METAL,c:"#abb9c1"}, oak={m:M.PLANK,c:"#8a5231"},
  copper={m:M.METAL,c:"#d99c54"}, orange={m:M.GLOW,c:"#ff7720"}, bright={m:M.GLOW,c:"#ffe290"},
  emberRed={m:M.GLOW,c:"#a83212"}, darkOak={m:M.PLANK,c:"#5b412b"};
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
  },
  millSpinSmithLid(B){
    B.box(.15,.006,0,.30,.016,.156,oak);
    for(const u of [.055,.245]){
      B.box(u,.014,0,.022,.008,.154,iron);
      for(const s of [-1,1])B.box(u,.020,s*.054,.010,.008,.010,copper);
    }
    B.bar([.29,.010,-.065],[.29,.010,.065],.014,darkOak);
  },
  millSpinSmithFold(B){
    B.box(.145,-.009,0,.26,.020,.138,leather);
    for(const s of [-1,1]){
      B.box(.145,-.009,s*.068,.26,.020,.014,leather);
      B.bar([.02,0,s*.075],[.275,0,s*.075],.005,darkOak);
    }
  },
  smithEmbers(B){
    for(let i=0;i<7;i++){
      const a=i*2.4, r=.042+.044*(i%3)/2;
      B.blob(Math.cos(a)*r,.012,Math.sin(a)*r*.75,.028,{...(i%2?emberRed:orange),sq:.48,half:1,seed:i+4,tiny:1});
    }
  },
  smithFire(B){
    for(let i=0;i<5;i++){
      const a=i*1.26, r=(i?0.042:0), h=.095+(i%2)*.048;
      B.cone(Math.cos(a)*r,.01,Math.sin(a)*r*.72,.034-(i?0.006:0),h,5,i%2?orange:bright);
    }
  },
  smithAnvilFlash(B){
    B.disc(0,0,0,.056,8,bright);
  },
  smithBenchTool(B){
    B.bar([0,.008,-.05],[.02,.008,.05],.011,oak);
    B.box(.02,0,.05,.046,.020,.024,steel);
  },
  smithRackSword(B){
    B.bar([0,.02,0],[0,.29,0],.013,steel);
    B.box(0,.28,0,.056,.014,.014,copper);
    B.bar([0,.29,0],[0,.36,0],.011,leather);
  },
  smithPegShoe(B){
    for(const s of [-1,1])B.bar([0,-.005,s*.018],[0,-.045,s*.014],.008,steel);
    B.bar([0,-.005,-.018],[0,.006,0],.008,steel);
    B.bar([0,.006,0],[0,-.005,.018],.008,steel);
  },
  smithStandMail(B){
    const mailIron={m:M.METAL,c:"#7a8088",ao:1}, helmIron={m:M.METAL,c:"#8e959d",ao:1};
    B.box(0,0,0,.10,.014,.10,darkOak);
    B.bar([0,0,0],[0,.18,0],.018,oak);
    B.lathe(0,0,[[.064,.14],[.058,.20],[.045,.255],[.058,.32],[.060,.362],[.026,.388]],B.lod?6:10,mailIron);
    B.mid(()=>{
      for(const q of [-1,1])B.bar([q*.046,.362,0],[q*.088,.27,.01],.034,mailIron);
      B.lathe(0,0,[[.048,.248],[.048,.264]],B.lod?6:10,leather);
    });
    B.lathe(0,0,[[.035,.395],[.037,.435],[.027,.465],[0,.482]],B.lod?6:10,helmIron);
  },
  smithFlatSword(B){
    B.bar([0,.008,-.14],[0,.008,.13],.013,steel);
    B.box(0,.004,.13,.056,.012,.014,copper);
    B.bar([0,.008,.13],[0,.008,.20],.011,leather);
  },
  smithArrowSheaf(B){
    for(let i=0;i<5;i++){
      const a=i*TAU/5, r=.018;
      B.bar([Math.cos(a)*r,.01,Math.sin(a)*r],[Math.cos(a)*r*.6,.26,Math.sin(a)*r*.6],.007,oak);
      B.box(Math.cos(a)*r*.6,.258,Math.sin(a)*r*.6,.013,.022,.008,steel);
    }
    B.lathe(0,0,[[.026,.11],[.026,.126]],8,leather);
  },
  smithPreHeat(B){
    B.box(0,0,0,.022,.014,.135,orange);
    B.box(0,.003,-.04,.024,.012,.042,bright);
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

export function drawSmith(rig,y,p,man,detail,vapour,auxMan=null){
  const l=y.b.level||1;
  // Articulated forge bellows: hinge stays at the nozzle end; lid opens when active.
  const {x:bx,z:bz,a:ba,hinge:bh,base:by}=SMITH_BELLOWS;
  const hx=bx+bh*Math.sin(ba), hz=bz+bh*Math.cos(ba), bTurn=ba-Math.PI/2;
  const bAngle=p.active?(p.bellows??.06):.06;
  rig("millSpinSmithLid",hx,by,hz,bAngle,1,bTurn);
  const folds=detail?4:2;
  for(let i=1;i<=folds;i++)rig("millSpinSmithFold",hx,by,hz,bAngle*i/folds,1,bTurn);

  // State-driven embers, roaring hearth fire, and chimney smoke plume.
  const ember=p.ember??(p.active?.75:0);
  if(ember>.05){
    rig("smithEmbers",.92,.202,.20,0,.85+.22*ember);
    if(l>=4)rig("smithEmbers",-.26,.202,-.54,0,.72+.18*ember);
  }
  if(p.active){
    const blast=p.blast??0, flicker=.78+.30*blast;
    rig("smithFire",.92,.212,.20,0,flicker,p.progress*TAU*6);
    if(l>=4)rig("smithFire",-.26,.212,-.54,0,flicker*.84,-p.progress*TAU*5);
    if(detail&&blast>.15)emitSparks(rig,"coalSpark",.92,.29,.20,p.progress,5,.09,.22,.9*blast,.08,20);
    if(vapour&&p.progress<.92){
      const top1=.63+(l>3?1.18:l>2?1.02:.84)+.06;
      emitPlume(vapour,.92,top1,.18,p.progress*7,detail?6:3,.14,.38,.058,.095,.44,.06,.03);
      if(l>=4){
        const top2=.63+(l===5?1.16:1.00)+.06;
        emitPlume(vapour,-.26,top2,-.56,p.progress*6+.3,detail?4:2,.12,.34,.050,.085,.38,.05,.025);
      }
    }
  }

  if(l>1)rig("millSpinHone",GX,GY,GZ,p.wheel);
  if(detail)stackMetal(rig,"ironBillet",1.20,-.17,y.tray.iron,5,.027);
  if(!y.run||!blanks[p.product])return;
  // Intermediate work-in-progress: pre-heating bars in the coals and a cooled blank beside the anvil.
  if(detail&&p.progress<.75){
    rig("smithPreHeat",.90,.218,.22,0,.78,.2);
    if(l>=4)rig("smithPreHeat",-.26,.218,-.52,0,.72,-.3);
  }
  if(detail&&p.progress>.50)rig(blanks[p.product]+"Cold",.37,ANVIL_TOP,.39,0,.90,.35);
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
  if(p.active){
    if(striking)atBench=man(u,v,Math.PI/2,33,p.lift,["hammer"]);
    else{
      // The tongs hand follows the steel from the fire to the anvil,
      // on to the moving stone for blades and down to the water.
      atBench=man(u,v,Math.PI/2,36,h);
    }
  }
  if(auxMan&&p.active&&l>=2){
    const ax=bx+.19*Math.sin(ba), az=bz+.19*Math.cos(ba);
    auxMan(ax,az,ba+Math.PI,34,bAngle);
  }
  if(detail&&atBench&&p.active){
    if(p.impact>=0){
      const a=p.impact;
      if(a<.35)rig("smithAnvilFlash",X,h+.016,Z,0,1.15*(1-a/.35));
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

function smithSpecs(y){
  const l=y.b?.level||1, g=y.goods||{}, tr=y.tray||{};
  const arrowSheaves=Math.min(3,Math.floor(whole(g.arrows)/PIECE));
  return [
    // Input stocks (iron billets remain in drawSmith for ironworks.test.mjs compatibility).
    { subtract:false, count:Math.min(6,whole(tr.logs)),
      place:(i,_n,at)=>at("splitLog",-1.24,.028+Math.floor(i/3)*.038,-.02+(i%3-1)*.048,Math.PI/2,.9) },
    { subtract:false, count:Math.min(6,whole(tr.planks)),
      place:(i,_n,at)=>at("ys_plank",-1.24,.014+Math.floor(i/3)*.018,.20+(i%3-1)*.036,0,.62) },
    { subtract:false, count:Math.min(3,Math.ceil(whole(tr.feathers)/PIECE)),
      place:(i,_n,at)=>at("p_feathers",-1.26,.012,.42+(i-1)*.075,i*.6,1) },
    { subtract:false, count:Math.min(18,whole(tr.coal)+whole(tr.charcoal)+(y.run?8:0)),
      place:(i,_n,at)=>{ const a=i*2.4, r=.080*Math.sqrt(i/18); at("fireCoal",.92+Math.cos(a)*r,.122-r*.25,.56+Math.sin(a)*r,a,.72); } },
    // Finished outputs placed 1:1 on the workshop fixtures, clear of the pickup bay.
    { key:"tools", count:Math.min(12,whole(g.tools)),
      place:(i,_n,at)=>{
        if(i<4){ const u=-.19+i*.125, a=.06; at("smithBenchTool",-1.00+u*Math.cos(a),.147,.46-u*Math.sin(a),a,1); }
        else at("smithBenchTool",.22-.52+(i-4)*.14,.42,-.97,Math.PI/2,1);
      } },
    { key:"arms", count:Math.min(l>1?9:3,whole(g.arms)),
      place:(i,_n,at)=>{
        if(l>1){
          if(i<6){ const u=-.18+i*.072, a=.1; at("smithRackSword",-.40+u*Math.cos(a),.01,1.18-u*Math.sin(a),a,1); }
          else { const j=i-6; at("smithFlatSword",-.98+(j-1)*.003,.148,.935+j*.045,Math.PI/2-.05,.95); }
        } else at("smithRackSword",.72+i*.085,.01,-.96,0,.95);
      } },
    { key:"shoes", count:Math.min(l>1?10:4,whole(g.shoes)),
      place:(i,_n,at)=>{
        if(l>1){ const side=i<5?1:-1; at("smithPegShoe",1.30+side*.026,.185,.66+(i%5)*.10,side<0?Math.PI:0,1); }
        else at("smithPegShoe",-1.12+i*.085,.175,.50,Math.PI/2,.9);
      } },
    { key:"mail", count:Math.min(l>3?4:1,whole(g.mail)),
      place:(i,_n,at)=>at("smithStandMail",-.72+i*.22,0,1.24+(i%2)*.05,-.15+i*.1,.98) },
    { key:"arrows", count:arrowSheaves, unit:PIECE,
      place:(i,_n,at)=>at("smithArrowSheaf",-.06+i*.082,0,1.16,i*.4,1) }
  ];
}

export function smithLeft(y){
  return subtractStaged(y.goods,smithSpecs(y));
}

export function smithStock(S,y){
  return stageWorkshopStock(S,y,"smithy","smith/",smithSpecs(y),String(y.b?.level||1));
}
