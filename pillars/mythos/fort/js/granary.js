/* A parcel is a porter load (goods.PIECE). The 2x2 house has two ranks of
   racks flanking a cart-width aisle. Cases and open measures sit on their
   own boards, never balanced on the produce in the row below. */
import { MAT as M, tone } from "./build.js";
import { parcelFor } from "./provisions.js";
import { PIECE } from "./goods.js";

const plank={m:M.PLANK,c:"#925c32",ao:1}, oak={...plank,c:"#59351e"},
  brass={m:M.METAL,c:"#d7a245",ao:1}, ink={...brass,c:"#413c32"},
  flax={m:M.CLOTH,c:"#cba374",ao:1};
const grain={grain:"#e3ae50",wheat:"#f1bd55",rye:"#ab7348",oats:"#f2dfa4",barley:"#d9943a",beans:"#933a23",flour:"#fff5d8",salt:"#eeeada"};
const orchard={greens:"#609343",fruit:"#b8391b",eggs:"#ffedbd",grapes:"#684061",bread:"#d98e38"};
const cool={fish:"#789da0",venison:"#903820",ham:"#c15b46",mutton:"#c87f6f",smoked:"#7d3920"};

// Heights and counts are baked into a bounded set of instanced kits.
// A part-filled sack has a rolled collar at the fill line. Crates show
// one visible piece per unit. A sealed jar takes a wax tally on the side.
function sack(B,c,n) {
  const h=.011+.0039*n, cloth={...flax,c:n===PIECE?"#d5ae79":"#b48a58"};
  B.lathe(0,0,[[.026,0],[.034,.009],[.033,h*.84],[.03,h],[.028,h+.004],[.025,h+.002]],9,cloth);
  B.lathe(0,0,[[.033,.006],[.034,.01]],9,oak);
  B.lathe(0,0,[[.025,h],[.021,h+.005],[0,h+.008]],9,{c,ao:1});
  B.fine(()=>{
    for(let i=0;i<5;i++){
      const a=i*2.4,r=.006+i*.003;
      B.box(Math.sin(a)*r,h+.005,Math.cos(a)*r,.004,.003,.006,{c:tone(c,i%2?1.14:.75),ao:1});
    }
  });
}
function tray(B,g,c,n) {
  const dark=g in cool, wood=dark?oak:plank;
  B.box(0,0,0,.07,.006,.069,wood);
  for(const s of [-1,1]){
    B.box(s*.033,.006,0,.005,.032,.068,wood);
    for(const h of [.005,.021])B.box(0,h,s*.032,.069,.012,.005,wood);
  }
  for(let i=0;i<n;i++){
    const x=(i%3-1)*.019,z=(Math.floor(i/3)%3-1)*.019;
    const y=i<9?.006:.029;
    const colour=tone(c,[1,.78,1.17,.88][i%4]);
    if(dark) {
      B.box(x,y,z,.016,.020,.018,{c:colour,ao:1,taper:.002});
      B.fine(()=>B.box(x,y+.019,z,.004,.002,.013,{c:"#e5c797",ao:1}));
    } else {
      B.cyl(x,y,z,.009,.016,6,{c:colour,ao:1,r2:.011});
      B.cone(x,y+.016,z,.011,.009,6,{c:colour,ao:1});
      if(g==="bread")B.box(x,y+.023,z,.003,.002,.012,{c:"#ffdaa0",ao:1});
      if(g==="fruit")B.box(x,y+.023,z,.006,.003,.004,{c:"#608235",ao:1});
    }
  }
}
function amphora(B,n) {
  const red={m:M.PLAIN,c:"#ad4721",ao:1};
  B.lathe(0,0,[[.015,0],[.025,.012],[.025,.033],[.011,.045],[.013,.054],[0,.054]],9,red);
  for(const s of [-1,1])B.bar([s*.012,.047,0],[s*.027,.026,0],.006,red);
  B.cyl(0,.053,0,.014,.006,8,brass);
  B.lathe(0,0,[[.0255,.012],[.0255,.012+.002*n]],9,brass);
}
function wheel(B,n) {
  const rind={c:"#dc882b",ao:1};
  for(let i=0;i<n;i++){
    const x=(i%2-.5)*.032,z=(Math.floor(i/2)%2-.5)*.032;
    B.cyl(x,Math.floor(i/4)*.016,z,.015,.016,9,{...rind,top:{c:"#ffdb86",ao:1}});
  }
}
export const pantryModels={
  // Removable slats rest on the rack rails. Only fit the next shelf
  // where a completed row needs to support more stock.
  lot_slat(B) {
    B.box(0,0,0,.488,.006,.173,{...plank,c:"#ad7645",bottom:1});
    for(const v of [-.083,.083])B.box(0,-.004,v,.492,.009,.008,oak);
  }
};
for(const [g,c] of Object.entries({...grain,...orchard,...cool,jar:0,cheese:0})){
  for(let n=1;n<=PIECE;n++){
    pantryModels["lot_"+g+"_"+n]=B=>{
      if(g in grain)sack(B,c,n);
      else if(g==="jar")amphora(B,n);
      else if(g==="cheese")wheel(B,n);
      else tray(B,g,c,n);
    };
  }
}
export function parcelKit(g,n){
  const {form}=parcelFor(g);
  const name="lot_"+(form==="jar"?"jar":g)+"_"+n;
  if(pantryModels[name])return name;
  return {sack:"bin_sack",lock:"bin_lock",cask:"bin_cask",bale:"bin_bale"}[form]||"bin_case";
}

// Each row has a board above the floor and space for 6 x 2 packages.
// Four rows per side leave the back wall for the steps. A second floor
// follows the timber gallery on the fourth and fifth buildings.
const tiers=level=>level===1?1:level===2||level===4?2:3;
const perTier=96, rise=.068;
export function granaryFit(r) {
  const B=r.B,x=(r.x0+r.x1)/2,z=(r.z0+r.z1)/2,level=r.grade;
  const height=.013+tiers(level)*rise;
  r.anchors=[{x,y:r.y,z,a:0}];
  for(const side of [-1,1]){
    const u=x+side*.428;
    B.at(u,r.y,z+.077,0,()=>{
      for(let i=0;i<tiers(level);i++){
        const h=.006+i*rise;
        for(const d of [-1,1])B.box(d*.246,h-.004,0,.012,.011,.76,oak);
        if(!i) {
          B.box(0,h,0,.494,.007,.752,{...plank,c:"#966137",bottom:1});
          B.fine(()=>{for(let j=-5;j<=5;j++)B.box(0,h+.001,j*.063,.478,.0065,.003,oak);});
        }
      }
      for(let j=-2;j<=2;j++){
        for(const d of [-1,1]){
          B.box(d*.249,0,j*.188,.014,height,.014,oak);
          B.box(d*.249,height-.015,j*.188,.016,.011,.016,brass);
        }
        B.box(0,height-.012,j*.188,.502,.011,.011,plank);
      }
      B.box(side*.25,height-.013,0,.015,.013,.766,oak);
      B.bar([side*.25,.015,-.37],[side*.25,height-.015,.37],.009,oak);
      for(let j=0;j<4;j++){
        const v=(j-1.5)*.188;
        B.box(-side*.252,height-.027,v,.006,.029,.067,ink);
        B.box(-side*.256,height-.022,v,.005,.019,.055,{...flax,c:"#f6d994"});
        for(let k=0;k<=j;k++)B.box(-side*.259,height-.02,v-.019+k*.011,.003,.014,.003,oak);
      }
    });
  }
  if(r.floors>1)r.put(r.f?"well":"stairs",x,r.z0+.079,0);
  if(!r.f)r.put("desk",x-.422,r.z0+.075,0);
  else r.put("chest",x+.422,r.z0+.075,0);
}

// Dedicated skids clear of stairs, birds, the cart and the cat. Only dry
// cases wait here. Perishables stay indoors, under cover.
export function receivingSkids(B,level){
  for(const s of [-1,1])B.at(s*.574,.026,.742,0,()=>{
    if(B.lod){B.box(0,0,0,.516,.024,.324,plank);return;}
    for(const u of [-.211,0,.211])B.box(u,0,0,.037,.015,.32,oak);
    for(let i=0;i<7;i++)B.box(0,.015,(i-3)*.047,.517,.009,.042,{...plank,c:i%2?"#ab7a44":"#986131"});
    for(const u of [-.25,.25])for(const v of [-.154,.154]){
      B.box(u,0,v,.016,.068,.016,oak);
      if(level>1)B.box(u,.051,v,.019,.012,.019,ink);
    }
    for(const v of [-.154,.154])B.box(0,.033,v,.515,.015,.011,plank);
  });
}

const dry=g=>["grain","sack"].includes(parcelFor(g).form);
const layouts=new WeakMap();
export function rackPlan(q) {
  if(!q.b)return pack(q);
  const last=layouts.get(q.b);
  const key=q.level+"/"+Object.entries(q.stock).join(";");
  if(last?.key===key)return last.layout;
  const layout=pack(q);
  layouts.set(q.b,{key,layout});
  return layout;
}
function pack(q) {
  const entries=Object.entries(q.stock).filter(([,n])=>n>0);
  const rows=[[],[]], yard=[], reserve={};
  const top=q.level>=4?1:0, slots=perTier*tiers(q.level);
  // Give each variety a parcel on the receiving floor before bulk storage.
  // Bound the work even if a saved town has an unusually large extension.
  for(let pass=0;pass<=(1+top)*slots+36;pass++){
    let put=false;
    for(const [g,count] of entries){
      const left=count-pass*PIECE;
      if(left<=0||reserve[g])continue;
      const n=Math.min(PIECE,left);
      const p={g,n,kit:parcelKit(g,n)};
      if(dry(g)&&yard.length<36&&pass%8===1&&n===PIECE){
        yard.push(p);
      }else{
        let f=top&&dry(g)&&pass>1?1:0;
        if(rows[f].length>=slots)f=top-f;
        if(rows[f].length>=slots){reserve[g]=left;continue;}
        rows[f].push(p);
      }
      put=true;
    }
    if(!put)break;
  }
  return {yard,rows,reserve};
}

export function placeLots(lots,exterior,emit) {
  lots.forEach(({kit,g,n},i)=>{
    const side=i%2?1:-1, j=Math.floor(i/2);
    const col=j%6, row=Math.floor(j/6);
    const x=side*((exterior?.574:.428)+(col-2.5)*.078);
    const z=exterior ? .742+(row-1)*.087 : .077+(Math.floor(row%8/2)-1.5)*.188+(row%2?.043:-.043);
    const y=exterior?.05:.013+Math.floor(row/8)*rise;
    emit(kit,x,y,z,g,n);
  });
}

export function shelfBoards(lots,emit) {
  for(let i=perTier;i<lots.length;i+=24){
    for(let side=0;side<2&&i+side<lots.length;side++)
      emit("lot_slat",side?.428:-.428,.007+Math.floor(i/perTier)*rise,.077+(Math.floor((i%perTier)/24)-1.5)*.188);
  }
}
