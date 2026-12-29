// The two permanent ovens share one order. Only the working vent breathes.
// No second production slot or lifetime clock is attached to the architecture.
import { MAT as M } from "./build.js";
import { stackMetal } from "./bloomery.js";

const iron={m:M.METAL,c:"#383437"}, bronze={m:M.METAL,c:"#bb7f46"},
  oak={m:M.PLANK,c:"#89512c"}, trim={m:M.LOG,c:"#533420"},
  brick={m:M.BRICK,c:"#9d5034"}, firebrick={m:M.BRICK,c:"#ae7251"},
  soil={m:M.SOIL,c:"#493b2e"}, slab={m:M.FLAG,c:"#736b62"}, clay={m:M.TILE,c:"#764437"};
const TAU=2*Math.PI;
function layout(l){
  return l<3?{x:.20,z:.10,r:.416,h:.342}:l<5?{x:.35,z:.085,r:.315,h:.685}:
    {x:.35,z:.085,r:.315,h:1.05};
}

function pot(B,x,z,r,h,advanced){
  const n=B.lod===2?7:B.lod?10:18;
  B.lathe(x,z,[[r+.022,.024],[r+.022,.085],[r,.099],[r,.292],[.93*r,.354],
    [.75*r,.43],[.53*r,.467],[.088,.493]],n,brick);
  B.lathe(x,z,[[.101,.47],[.091,.53],[.068,h-.10],[.083,h-.085],[.081,h],
    [.057,h],[.057,h-.073]],n,firebrick);
  B.disc(x,h-.061,z,.058,n,soil);
  B.mid(()=>{
    for(const [a,y] of [[r+.006,.132],[r+.008,.26],[.08,h-.099],[.086,h-.042]])
      B.lathe(x,z,[[a,y],[a,y+.021]],n,iron);
    for(let i=1;i<8;i++)B.at(x,0,z,i*TAU/8,()=>{
      B.box(0,.046,r+.019,.078,.072,.017,iron);
      B.box(0,.085,r+.03,.041,.012,.014,bronze);
      B.box(0,.128,r+.012,.022,.147,.016,trim);
      if(advanced)B.box(0,.19,r+.022,.015,.016,.012,bronze);
    });
  });
}
function mouth(B,x,z,r){
  B.box(x,.035,z+r-.021,.276,.213,.087,firebrick);
  B.box(x,.041,z+r+.027,.181,.156,.017,{m:M.PLAIN,c:"#221b17"});
  B.box(x,.026,z+r+.113,.257,.021,.246,slab);
  B.mid(()=>{
    B.box(x,.198,z+r+.038,.242,.022,.033,iron);
    for(const d of [-1,1])B.box(x+d*.105,.035,z+r+.042,.024,.166,.042,iron);
  });
}

export function burnYard(B,l,earth){
  const {x,z,r,h}=layout(l);
  B.box(0,-.48,0,1.921,.506,1.925,soil);
  if(l<3){
    earth(B,x,z,r,1);
    // A creel of poles over a watch hut.
    B.at(-.533,0,-.369,.41,()=>{
      B.cone(0,.026,0,.341,.553,B.lod?7:12,{m:M.THATCH,c:"#79774c"});
      B.mid(()=>{
        for(let i=0;i<9;i++){
          const a=i*TAU/9+.2;
          B.bar([Math.cos(a)*.371,.01,Math.sin(a)*.371],[-Math.cos(a)*.026,.66,-Math.sin(a)*.026],.019,trim);
        }
        B.poly([[-.08,.026,.342],[.08,.026,.342],[.06,.245,.225],[-.06,.245,.225]],{m:M.CLOTH,c:"#644934"});
      });
    });
    for(let i=0;i<6;i++)B.bar([x-.392+i*.02,.035,z+.295-i*.015],[x-.285+i*.023,.273,z+.161-i*.012],.018,oak);
  }else{
    for(const u of [x,-.407]){
      pot(B,u,z,r,h,l===5);
      if(u<0){
        mouth(B,u,z,r);
        B.box(u,.051,z+r+.047,.187,.152,.018,iron);
        B.box(u,.118,z+r+.06,.064,.013,.018,bronze);
      }
    }
  }
  mouth(B,x,z,r);
  if(l>1){
    // Cooling and sorting under cover, open to the aisle.
    const cx=l<3?.29:0,w=l<3?.92:1.73;
    for(const s of [-1,1])for(const d of [-1,1]){
      const u=cx+s*(w/2-.04),v=-.643+d*.174;
      B.box(u,.025,v,.047,.36,.049,trim);
      B.bar([u,.233,v],[u-.134*s,.365,v],.022,oak);
    }
    B.box(cx,.359,-.643,w,.033,.436,oak);
    B.gable(cx,.386,-.643,w,.174,.433,{...(l<5?{m:M.THATCH,c:"#93804b"}:clay),gable:oak,e:.049});
  }
  if(l===4){
    // Charging gallery between the twin kilns, added at grade 4.
    for(const u of [-.62,.62])B.box(u,.027,-.30,.06,.52,.07,trim);
    B.box(0,.52,-.30,1.35,.04,.20,oak);
    B.mid(()=>{for(let i=0;i<=5;i++)B.box(-.62+i*.248,.60,-.38,.02,.14,.02,trim);
      B.box(0,.70,-.38,1.30,.02,.02,trim);});
  }
  if(l===5){
    // Side access to the tops of the two flues. The railing sits behind the caps.
    for(const u of [-.829,.79]){
      B.box(u,.027,.008,.073,.672,.08,trim);
      B.box(u,.644,.006,.09,.033,.091,bronze);
      B.bar([u,.431,0],[u*.78,.644,-.171],.047,oak);
    }
    B.box(0,.622,-.168,1.76,.049,.218,oak);
    B.mid(()=>{
      for(let i=0;i<=6;i++)B.box(-.83+i*.275,.671,-.24,.023,.159,.027,trim);
      B.box(0,.792,-.24,1.71,.024,.025,trim);
      for(const s of [-1,1])B.bar([-.804+s*.068,.032,.336],[-.804+s*.068,.727,-.106],.018,oak);
      for(let i=0;i<8;i++)B.bar([-.872,.084+i*.082,.304-i*.052],[-.736,.084+i*.082,.304-i*.052],.013,oak);
    });
  }
  for(const [u,v] of [[.286,-.601],[-.44,.755]]){
    B.box(u,.026,v,.503,.035,.245,oak);
    for(const s of [-1,1])B.box(u+s*.24,.061,v,.025,.144,.233,trim);
  }
}
export const BURNER_PARTS={
  millSpinVent(B){
    B.box(0,-.013,0,.144,.026,.129,iron);
    B.bar([0,.01,0],[.111,.061,0],.012,bronze);
    B.box(0,.007,0,.033,.038,.032,trim);
  },
  clampGate(B){
    B.box(.091,0,0,.183,.157,.016,iron);
    for(const v of [.028,.131])B.box(.091,v,.01,.174,.016,.012,bronze);
    for(const u of [.022,.05,.078,.106,.134,.162])B.box(u,.045,.011,.012,.072,.009,trim);
    B.box(.149,.076,.02,.04,.015,.02,bronze);
  },
  emberBed(B){B.box(0,0,0,.156,.032,.011,{m:M.GLOW,c:"#ff671e"})},
  millSpinCoalRake(B){
    B.bar([-.151,0,0],[.079,0,0],.009,oak);
    B.bar([-.151,0,-.05],[-.151,0,.05],.009,iron);
    for(let j=-2;j<=2;j++)B.box(-.151,-.038,j*.021,.008,.038,.008,iron);
  }
};

export function drawBurner(rig,y,p,man,detail,vapour){
  const {x,z,r,h}=layout(y.b.level||1),front=z+r;
  const open=!y.run?0:1-p.cover+p.rake;
  rig("millSpinVent",x,h+.016+.042*p.burn,z,-.21*p.burn);
  rig("clampGate",x-.091,.047,front+.054,0,1,-1.48*open);
  if(detail){
    const stock=(y.tray.logs||0)+(y.tray.firewood||0);
    stackMetal(rig,"splitLog",.286,-.601,stock,5,.087);
    stackMetal(rig,"fireCoal",-.44,.755,y.goods.charcoal,2,.079);
    if(p.burn>0)rig("emberBed",x,.047,front+.038,0,.64+.36*p.burn);
  }
  if(!y.run)return;
  if(p.active&&p.burn>0){
    for(let i=0;i<(detail?8:3);i++){
      const t=(p.progress*11+i*.147)%1;
      vapour(x+Math.sin(t*4+i)*.044*t+.10*t,h+.027+t*.38,z+.037*Math.cos(i)*t,
        (.061+.095*t)*p.burn,(1-t)*.54*p.burn);
    }
  }
  if(detail&&p.cover<1)for(let j=0;j<3;j++)
    rig("splitLog",x,.072+j*.039,front+.087+.137*(1-p.cover),0,.69,Math.PI/2);
  if(p.rake>0){
    const travel=p.rake*.19;
    for(let j=0;j<5;j++)rig("fireCoal",x+(j%3-1)*.046,.066,front+.048+.046*Math.floor(j/3)+travel,0,.74,j*2);
    const pull=Math.sin(p.rake*TAU*3);
    rig("millSpinCoalRake",x+.17+.025*pull,.161,front+.112+travel,.40+.12*pull);
    man(x+.244+.025*pull,front+.112+travel,-Math.PI/2,5,p.rake*TAU*3);
  }else{
    const angle=.13+.87*unitTurn(p.progress);
    man(x+(r+.116)*Math.cos(angle),z+(r+.116)*Math.sin(angle),-Math.PI/2-angle,
       p.burn>0?1:5,p.progress*38);
  }
}
const unitTurn=p=>.5+.5*Math.cos(TAU*(p-.16)/.68);
