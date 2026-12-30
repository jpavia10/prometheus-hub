// The press has one clock, the paid batch in Trades. Moving parts are in
// building coordinates. The casks in the lean-to are permanent fittings.
import { batch } from "./gait.js";
import { MAT as M } from "./build.js";
import { localRig, timberOrigin } from "./milldrive.js";
import { PIECE } from "./goods.js";
const tau=2*Math.PI, clamp=n=>Math.max(0,Math.min(n,1)), ease=n=>clamp(n)**2*(3-2*clamp(n));
const wood={m:M.PLANK,c:"#96572f",ao:1}, light={...wood,c:"#cf9654"}, dark={...wood,c:"#59311e"};
const iron={m:M.METAL,c:"#373635",ao:1}, brass={...iron,c:"#d89737"}, clay={m:M.PLAIN,c:"#99334a",ao:1};
const stone={m:M.ASHLAR,c:"#bdad8f",ao:1};
export const PRESS_VAT=[-.12,.50];
const X=.664,Z=.429,[vatX,vatZ]=PRESS_VAT,pitch=.046;
const count=n=>Math.max(0,Math.floor(n||0));

export function pressCamera(focus,side){
  if(focus===1)return {u:X,v:Z+.038,wide:1.20,tall:1.34,lift:.44,yaw:[.31,-.38,.94,-.99][side]};
  if(focus===2)return {u:-.884,v:.409,wide:1.25,tall:.92,lift:.14,yaw:[-.38,.34,-1,.93][side]};
  return {u:0,v:0,wide:3.93,tall:3.14,lift:.42,yaw:-.24+side*Math.PI/2};
}
export function pressPose(p){
  // Four turns down, then rewind. The platen seats on the skins before
  // the outflow starts. After drainage the bucket leaves for the cellar.
  const turns=4*(ease((p-.26)/.53)-ease((p-.80)/.18));
  const down=turns*pitch, crush=clamp((down-.062)/(.184-.062));
  return {turn:tau*turns,platen:.402-down,
    vat:1-ease((p-.16)/.16),basket:ease((p-.16)/.16),
    fill:p<.79?crush:1-ease((p-.92)/.08),flow:p<.79&&crush>0&&crush<1};
}
export function pressWork(R,y){
  const {run,b}=y;
  const p=run?.T>0&&Number.isFinite(run.t)?clamp(run.t/run.T):0;
  const why=R.stopped?.[b.id]?"Production paused":R.fires?.shut(b.id)?"Closed by fire":
    R.instant?"Instant mode":!(R.trades?.pace(y)>0)?"Waiting for workers":"";
  const charge=count(run?.need?.grapes), output=count(run?.out?.wine);
  const stage=why||(!charge?(y.why==="enough"?"Wine stocked":y.why==="full"?"Waiting for pickup":"Waiting for grapes"):
    p<.16?"Treading grapes":p<.32?"Loading the basket":p<.79?"Pressing grapes":p<.92?"Raising the screw":"Filling casks");
  return {stage,p,charge,output,active:!why&&charge>0&&p<1};
}
export function pressLabel(R,y,stock=false){
  const q=pressWork(R,y), ready=count(y.goods.wine), tray=count(y.tray.grapes);
  let inbound=0;
  for(const h of R.trades.hands||[])if(h.y===y.k&&h.g==="grapes"&&(h.st==="bring"||h.st==="tip"))inbound+=count(h.n);
  const cargo=[tray+" grapes on hand",q.charge&&q.charge+" in use",inbound&&inbound+" inbound"].filter(Boolean).join(" · ");
  if(stock)return [ready+" wine awaiting pickup",cargo];
  return [q.stage,q.charge?q.charge+" grapes → "+q.output+" wine · "+Math.floor(q.p*100)+"% · "+ready+" ready":cargo+" · "+ready+" wine ready"];
}

export function pressFrame(B,l){
  B.at(X,0,Z,0,()=>{
    const n=B.lod?12:22;
    B.box(0,.015,0,.83,.052,.44,{...stone,skip:"b"});
    for(const s of [-1,1]){
      const u=s*.332;
      B.box(u,.054,0,.087,.633,.112,l>=3?dark:wood);
      B.mid(()=>{
        B.box(u,.066,0,.112,.063,.141,stone);
        for(const t of [-1,1])B.bar([u,.106,.193*t],[u,.288,.042*t],.044,wood);
        for(const h of [.17,.52,.652])B.box(u,h,0,.097,.029,.123,iron);
        B.bar([u,.436,0],[s*.165,.60,0],.056,wood);
        B.box(u,.56,.079,.039,.118,.012,iron);
        for(const h of [.578,.66])B.bar([u,h,.08],[u,h,.095],.016,brass);
      });
    }
    B.box(0,.57,0,.869,.096,.159,wood);
    B.cyl(0,.56,0,.075,.13,8,iron);
    B.cyl(0,.066,0,.251,.076,n,stone);
    B.mid(()=>{
      B.cyl(0,.682,0,.081,.013,8,brass);
      B.lathe(0,0,[[.243,.14],[.243,.163],[.23,.163],[.23,.14]],n,stone);
      for(let i=0;i<n;i++)B.at(0,0,0,tau*i/n,()=>{
        B.box(0,.15,.193,1.1/n,.198,.022,i%2?wood:light);
        B.fine(()=>B.box(0,.167,.175,.018,.151,.007,dark));
      });
      for(const y of [.18,.29])B.lathe(0,0,[[.208,y],[.208,y+.022]],n,iron);
      for(const s of [-1,1])B.box(.031*s,.125,.282,.011,.044,.142,light);
      B.box(0,.127,.28,.055,.012,.138,dark);
      B.lathe(0,.359,[[.073,.013],[.089,.108],[.077,.108],[.063,.022]],n,wood);
      B.disc(0,.023,.359,.063,n,dark);
      for(const h of [.034,.085])B.lathe(0,.359,[[.073+h*.16,h],[.075+h*.16,h+.011]],n,iron);
      if(l>=3)for(const s of [-1,1])B.box(s*.414,.571,0,.029,.098,.165,brass);
      if(l>=5)for(const s of [-1,1])for(let i=0;i<3;i++)
        B.bar([s*(.14+i*.056),.62,.078],[s*(.14+i*.056),.62,.087],.022,brass);
    });
    if(B.lod===2)B.cyl(0,.15,0,.2,.195,n,wood);
  });
}
const juice={m:M.PLAIN,c:"#b52451",ao:1};
function fruit(B,r,n){
  B.disc(0,0,0,r,14,{...clay,c:"#512143"});
  for(let i=0;i<n;i++){
    const a=i*2.4,d=Math.sqrt((i+.2)/n)*r*.88;
    B.blob(Math.cos(a)*d,.006,Math.sin(a)*d,r*(n>28?.14:.206),
      {m:M.PLAIN,c:["#411c4d","#723762","#542041","#96507a"][i%4],seed:i,tiny:1});
  }
}
export const PRESS_PARTS={
  pressScrew(B){
    B.cyl(0,.025,0,.035,.545,12,dark);
    // Raised helical thread, one pitch for every full turn of the handle.
    for(let i=0;i<110;i++){
      const pt=j=>[.036*Math.sin(j*tau/10),.066+pitch*j/10,.036*Math.cos(j*tau/10)];
      B.bar(pt(i),pt(i+1),.011,light);
    }
    B.cyl(0,.55,0,.054,.072,8,iron);
    B.box(0,.574,0,.759,.029,.029,light);
    B.cyl(0,.62,0,.039,.013,10,brass);
    for(const s of [-1,1]){
      B.box(s*.313,.57,0,.043,.038,.037,iron);
      B.box(s*.378,.567,0,.026,.044,.045,brass);
    }
  },
  pressPlate(B){
    B.cyl(0,0,0,.169,.035,20,wood);
    B.cyl(0,.035,0,.052,.019,12,iron);
    for(const s of [-1,1])B.box(0,.033,.085*s,.266,.022,.033,light);
  },
  pressFruit:B=>fruit(B,.203,44),
  pressSkins:B=>fruit(B,.159,36),
  pressMust:B=>B.disc(0,0,0,.072,15,juice),
  pressFlow:B=>B.box(0,0,0,.025,.005,.147,juice),
  pressDrop:B=>B.cyl(0,0,0,.006,.011,6,juice),
  pressBasket(B){
    B.lathe(0,0,[[.063,0],[.081,.084],[.074,.092],[.055,.022]],11,{m:M.THATCH,c:"#ca8b45"});
    B.lathe(0,0,[[.08,.065],[.082,.077]],11,dark);
    B.disc(0,.023,0,.057,11,dark);
  },
  pressBunch:B=>fruit(B,.067,21),
  pressCask(B){
    B.lathe(0,0,[[.052,0],[.065,.071],[.052,.148]],13,wood);
    B.disc(0,.149,0,.052,13,light);
    for(const h of [.012,.052,.093,.131]){
      const r=.054+.013*(1-Math.abs(h-.07)/.07);
      B.lathe(0,0,[[r,h],[r,h+.009]],13,iron);
    }
    B.box(0,.149,0,.016,.004,.097,clay);
    B.cyl(0,.152,0,.011,.007,7,brass);
  }
};

export function pressing(c,T,y,night,put,shown){
  const {S,realm:R}=c,{b}=y;
  if(R.works?.[b.id]||c.peek?.on?.b.id===b.id)return;
  const o=timberOrigin(b,S.land);
  if(!o||!shown(S.project(o.x,o.h,o.z),S.cam.z*2))return;
  const q=pressWork(R,batch(y,R)), a=pressPose(q.p), draw=localRig(T,o);
  draw("pressScrew",X,a.platen,Z,0,1,a.turn);
  draw("pressPlate",X,a.platen,Z);
  if(!q.charge)return;
  const level=.057+.057*a.vat;
  if(a.vat>0)draw("pressFruit",vatX,level,vatZ,0,Math.sqrt(a.vat));
  if(a.basket>0&&q.p<.92)draw("pressSkins",X,Math.min(.16+.166*a.basket,a.platen-.014),Z,0,1-ease((q.p-.8)/.12));
  if(a.fill>0)draw("pressMust",X,.026+.072*a.fill,Z+.359,0,.86+.14*a.fill);
  if(!q.active)return;
  if(a.flow){
    draw("pressFlow",X,.14,Z+.278);
    for(let i=0;i<11;i++){
      const drop=(i/11+q.p*43)%1;
      draw("pressDrop",X,.14-drop*drop*(.114-.072*a.fill),Z+.35+.013*drop);
    }
  }
  if(night>.85||!R.people)return;
  for(let i=0;i<2;i++){
    const m=c.part(b.id+"/press"+i,p=>p.w===b.id&&R.people.age(p)>=16);
    if(!m)continue;
    const tread=q.p<.18, s=i?1:-1;
    const walk=ease((q.p-.18)/.083),along=ease((q.p-.263)/.17),around=ease((q.p-.433)/.05);
    const x=vatX+s*.093+(i?along*(X+.494-vatX-.093):.093*walk);
    const z=vatZ-.367*walk+(i?.325*around:0);
    const up=(level-.01)*(1-walk)+.018*walk+.066*Math.sin(Math.PI*walk);
    const co=Math.cos(o.yaw),si=Math.sin(o.yaw);
    put(m.s?"woman":"man",o.x+co*x+si*z,o.z+co*z-si*x,o.h+up,
      o.yaw+(tread?-s*1.27:walk<1?Math.PI:i?(along<1?1.57:around<1?0:-1.83):0),
      tread||walk<1||i&&around<1?1:5,q.p*(tread?201:71)+i*3.14,.37+i*.3,[.18,.11,.06],null,1,m);
  }
}

const stored=y=>Math.min(24*PIECE,count(y.goods.wine));
export function pressLeft(y){
  const n=stored(y);
  return n?{...y.goods,wine:y.goods.wine-n}:y.goods;
}
export function pressStock(S,y){
  const b=y.b;
  if(b.type!=="winery"||S.sites?.hides(b.x,b.y))return false;
  const o=timberOrigin(b,S.land);
  if(!o)return false;
  const [u,v]=S.project(o.x,o.h,o.z),margin=2*S.cam.z+70;
  if(u< -margin||v< -margin||u>S.w+margin||v>S.h+margin)return true;
  const n=count(y.tray?.grapes), wine=stored(y);
  if(n||wine)S.laid.heap("press/"+b.id,[o.x,o.h,o.z,o.yaw,n,wine].join("/"),add=>{
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    const at=(name,u,h,v,k=1)=>add(name,o.x+c*u+s*v,o.h+h,o.z+c*v-s*u,o.yaw,.48,k);
    for(let i=0;i<Math.ceil(n/PIECE);i++){
      const x=-.817+.18*(i%2),z=.204+.18*(Math.floor(i/2)%3),h=.018+.109*Math.floor(i/6);
      const amount=clamp((n-i*PIECE)/PIECE);
      at("pressBasket",x,h,z);
      at("pressBunch",x,h+.035+.048*amount,z,.68+.32*amount);
    }
    for(let i=0;i<Math.ceil(wine/PIECE);i++)
      at("pressCask",-1.31+.15*(i%3),.019+.157*Math.floor(i/12),.226+.154*(Math.floor(i/3)%4),
        .72+.28*clamp((wine-i*PIECE)/PIECE));
  });
  return true;
}
