/* What a workshop has made and nobody has fetched yet, in a yard of its own (Joseph, 30 Dec 2026: "since we're going to have realistic storage stockpiles in production buildings then you'll be able to tell if it's idle
   also. Without a cheesy way to look at it"; 26 Dec, of Stronghold: beam for beam, seventy stored look like seventy, and never without bounds).
   Every yard is staked out for just what it may hold (production.js: 420 where things are felled, dug or caught, 260 at a workshop). A log is a log and a beam a beam; what comes in sacks, casks and baskets lies in tens.
   It is filled from its ends, a length between two stakes at a time and from the ground up. So a full yard is full to the last stake, and that is when the work stops; an empty one is bare skids; and in one that is
   half full with people carrying, all is well. No sign, no number. Nothing is decided here: it reads what lies there and draws it. */
import { USE, PIECE } from "./goods.js";
import { sortAt } from "./timber.js";
import { PILE, FULL } from "./production.js";
import { HIGH, DEEP, SOLE, WIDE } from "./yardkit.js";
import { timberOrigin } from "./milldrive.js";
import { coreKey } from "./estate.js";
import { ASIDE } from "./woodkit.js";
import { TYPES } from "./pieces.js";

const HP=Math.PI/2;

/* things that lie one by one. size: what a single one takes up, across, up and along */
const LOOSE={
  logs:{kit:"ys_log",size:[.0215,.0205,.45]}, beams:{kit:"ys_beam",size:[.0215,.0206,.45]}, planks:{kit:"ys_plank",size:[.0325,.0148,.45]},
  firewood:{kit:"ys_billet",size:[.0305,.0282,.212]}, stone:{kit:"p_stone",size:[.066,.046,.078],k:1}, iron:{kit:"p_iron",size:[.034,.020,.070],k:1},
  brick:{kit:"ys_brick",size:[.034,.018,.050],k:1}, ashlar:{kit:"yard_ashlar",size:[.048,.028,.071],k:1}, ore:{kit:"yard_ore",size:[.035,.028,.036],k:1}, coal:{kit:"yard_coal",size:[.035,.028,.036],k:1},
};
export const loose=g=>!!LOOSE[g];
/* how many of it make one thing that is seen */
export const lot=g=>LOOSE[g]?1:PIECE;

/* n equal boxes in a space w by h by d, as large as they will go: how many across, up and in, and how large */
export function pack([bx,by,bz],n,w,h=HIGH,d=DEEP,most=4) {
  for(let k=most;k>.2;k-=.01){
    const c=Math.floor(w/(bx*k)+1e-6), l=Math.floor(h/(by*k)+1e-6), r=Math.floor(d/(bz*k)+1e-6);
    if(c*l*r>=n)return {c,l,r,k};
  }
  return {c:1,l:n,r:1,k:.2};
}
const plans=new Map();
/* How a good is laid up in a yard for `room` of them. Sticks lie side by side, and their number across and up is the yard's own measure. "packs": sacks, casks and baskets of any kind, stacked together */
export function planOf(g,room) {
  const key=g+"|"+room; let p=plans.get(key);
  if(!p){
    const q=LOOSE[g], w=WIDE[room]-.03, n=q?room:Math.ceil(room/PIECE), size=q?q.size:[.105,.085,.115];
    const f=q&&!q.k ? {c:Math.floor(w/size[0]),r:Math.max(1,Math.floor(DEEP/size[2])),k:1} : pack(size,n,w);
    if(!f.l){f.l=Math.ceil(n/(f.c*f.r)); if(f.l*size[1]>HIGH+1e-6)Object.assign(f,pack(size,n,w));}
    /* spread evenly, so that the last column ends at the last stake */
    p={...f,g,kit:q?q.kit:"",pitch:q&&!q.k&&f.k===1?size[0]:w/f.c,rise:size[1]*f.k,step:DEEP/f.r,n,w};
    /* the columns between one stake and the next */
    const m=room===PILE?4:3; p.bays=Array.from({length:m+1},(_,i)=>Math.round(i*f.c/m));
    plans.set(key,p);
  }
  return p;
}
/* where the k-th piece of a plan lies: [column, layer, row]. A length between two stakes is filled from the ground up before the next is begun. tight: another kind shares the yard, and every column goes to its full height before
   the next, so that together they never need more room than there is */
export function slot(p,k,tight) {
  const per=p.l*p.r;
  if(tight||k>=p.c*per){const c=Math.floor(k/per), q=k-c*per; return [c,Math.floor(q/p.r),q%p.r];}
  let b=0; while(k>=p.bays[b+1]*per)b++;
  const x=p.bays[b], wide=p.bays[b+1]-x, q=k-x*per, h=Math.floor(q/(wide*p.r)), s=q-h*wide*p.r;
  return [x+s%wide,h,Math.floor(s/wide)];
}
/* The pieces of a yard: [good, how-manieth, across, up, in, how large, model]. goods: what lies there. box(g): how large a sack or a cask of it is.
   The first kind begins at the left, the last at the right, and what else there is follows on the first. What stands beside a yard that is already full (the relief load a woodpile may take in winter) lies on beyond the stakes */
export function setOut(goods,room,box=()=>[.09,.075,.09]) {
  const has=g=>(goods[g]||0)>=(lot(g)>1?.5:1), one=USE.filter(g=>LOOSE[g]&&has(g)), packs=[];
  for(const g of USE)if(!LOOSE[g]&&has(g))for(let i=0;i<Math.ceil(goods[g]/PIECE-.05);i++)packs.push(g);
  const L=packs.length?[...one,""]:one, out=[], w=WIDE[room]-.03; let left=0;
  L.forEach((g,i)=>{
    const p=planOf(g||"packs",room), n=g?Math.floor(goods[g]+1e-6):packs.length, back=i>0&&i===L.length-1, tall=new Map();
    for(let k=0;k<n;k++){
      const [c,h,r]=slot(p,k,L.length>1), u=(back?w+.011-(c+.5)*p.pitch:left-(L.length>1?.011:0)+(c+.5)*p.pitch)-w/2, v=(r-(p.r-1)/2)*p.step;
      if(g){out.push([g,k,u,SOLE+h*p.rise,v,p.k,p.kit]);continue;}
      /* each stands on what is under it, whatever that is */
      const a=packs[k], [bx,by,bz]=box(a), high=HIGH/p.l, z=Math.min(p.pitch*.97/bx,p.step*.97/bz,high/by), at=c+"/"+r, y=tall.get(at)||0;
      /* a sack, a cask or a pot stands on the one below it. What is flat or small would leave a full yard looking half empty: that goes in crates, and only the top one shows what is in it */
      if(by*z>high*.72){tall.set(at,y+by*z);out.push([a,k,u,SOLE+y,v,z,"p_"+a]);continue;}
      const m=Math.min(p.pitch*.98/.142,p.step*.98/.140,high/.094); tall.set(at,y+.094*m); out.push(["crate",k,u,SOLE+y,v,m,"ys_crate"]);
      const q=Math.min(.122*m/bx,.120*m/bz,.105*m/by); /* it is heaped up to the rim, and a little over */ out.push([a,k,u,SOLE+y+Math.max(.014,.112-by*q/m)*m,v,q,"p_"+a]);
    }
    if(!back)left+=Math.ceil(n/(p.l*p.r))*p.pitch;
  });
  return out;
}

/* Only for as long as there is somebody to see it: a crew that is not on the picture has nothing in its hands */
export const stillOut=(y,t)=>{const o=ASIDE.get(y);return o&&Math.abs(t-o.at)<1.5?o:null;};
export const kindOf=(woods,k,n)=>woods?sortAt(woods,k+.5,n):"";

/* ---- where it goes ---- */
/* How high everything stands on a building's own ground, in a grid of small squares, told from its model */
const CELL=.04, LOW=.034; /* paving and trodden earth are lower than this, a cart's rails are not */
export function reliefOf(p,idx,w,d) {
  const a=Math.round(w/CELL), b=Math.round(d/CELL), H=new Float32Array(a*b);
  for(let i=0;i<idx.length;i+=3){
    const q=[idx[i]*3,idx[i+1]*3,idx[i+2]*3]; if(Math.max(p[q[0]+1],p[q[1]+1],p[q[2]+1])<LOW)continue;
    const [A,B,C]=q, s=Math.max(Math.abs(p[A]-p[B]),Math.abs(p[B]-p[C]),Math.abs(p[C]-p[A]),Math.abs(p[A+2]-p[B+2]),Math.abs(p[B+2]-p[C+2]),Math.abs(p[C+2]-p[A+2])), n=Math.max(1,Math.ceil(s/CELL*1.5));
    for(let e=0;e<=n;e++)for(let f=0;f<=n-e;f++){
      const g=n-e-f, x=(p[A]*e+p[B]*f+p[C]*g)/n, y=(p[A+1]*e+p[B+1]*f+p[C+1]*g)/n, z=(p[A+2]*e+p[B+2]*f+p[C+2]*g)/n;
      const u=Math.floor((x+w/2)/CELL), v=Math.floor((z+d/2)/CELL); if(y<LOW||u<0||v<0||u>=a||v>=b)continue; if(y>H[v*a+u])H[v*a+u]=y;
    }
  }
  return {a,b,w,d,H};
}
/* A free place for a yard on that ground: [x, z, turned a quarter], or null. toward: where one looks from, on the ground. It likes the edge, the front, and to be seen */
export function placeOn(R,w,d,toward=[.7071,.7071]) {
  const {a,b,H}=R; let best=null, low=1e9;
  const busy=new Int32Array((a+1)*(b+1)); for(let v=0;v<b;v++)for(let u=0;u<a;u++)busy[(v+1)*(a+1)+u+1]=(H[v*a+u]>0?1:0)+busy[v*(a+1)+u+1]+busy[(v+1)*(a+1)+u]-busy[v*(a+1)+u];
  for(const turn of [0,1]){
    const cw=Math.ceil((turn?d:w)/CELL), cd=Math.ceil((turn?w:d)/CELL);
    for(let v=0;v+cd<=b;v++)for(let u=0;u+cw<=a;u++){
      if(busy[(v+cd)*(a+1)+u+cw]-busy[v*(a+1)+u+cw]-busy[(v+cd)*(a+1)+u]+busy[v*(a+1)+u])continue;
      /* what stands between it and whoever looks */ let hid=0; const mu=u+cw/2, mv=v+cd/2;
      for(let t=5;t<44;t+=2){const x=Math.floor(mu+toward[0]*t), z=Math.floor(mv+toward[1]*t); if(x<0||z<0||x>=a||z>=b)break; if(H[z*a+x]>.16+t*CELL*.78){hid++;}}
      const edge=Math.min(u,a-u-cw,b-v-cd)*CELL, cost=edge*1.5+(b-v-cd)*CELL*.55+hid*.22+turn*.04;
      if(cost<low-1e-9){low=cost;best=[(u+cw/2)*CELL-R.w/2,(v+cd/2)*CELL-R.d/2,turn];}
    }
  }
  return best;
}

/* ---- laying it out in the town ---- */
const fr=v=>v-Math.floor(v), corners=[[0,0],[1,0],[0,1],[1,1]];
/* a stone in the middle of a stack is never seen; leaving it out leaves the picture as it is */
function seen(L) {
  const at=new Map(), key=(g,c,h,r)=>g+"|"+c+"|"+h+"|"+r, cell=q=>[Math.round(q[2]*2e3),Math.round(q[3]*2e3),Math.round(q[4]*2e3)], S=new Map();
  for(const q of L){const g=q[0]; if(!LOOSE[g]||LOOSE[g].size[2]>.2)continue; let o=S.get(g); if(!o)S.set(g,o={u:new Set(),h:new Set(),v:new Set()}); const [u,h,v]=cell(q); o.u.add(u);o.h.add(h);o.v.add(v);}
  for(const o of S.values())for(const k of ["u","h","v"])o[k]=new Map([...o[k]].sort((a,b)=>a-b).map((x,i)=>[x,i]));
  const spot=q=>{const o=S.get(q[0]); if(!o)return null; const [u,h,v]=cell(q); return [o.u.get(u),o.h.get(h),o.v.get(v)];};
  for(const q of L){const t=spot(q); if(t)at.set(key(q[0],...t),1);}
  return L.filter(q=>{const t=spot(q); if(!t)return true; const [c,h,r]=t, on=(a,b,d)=>at.has(key(q[0],c+a,h+b,r+d)); return !(on(1,0,0)&&on(-1,0,0)&&on(0,0,1)&&on(0,0,-1)&&on(0,1,0));});
}
/* Hounds are fed and baths are heated, and nothing comes of it that could be fetched: an empty yard there would say that they are idle. And nobody stacks coins in the street before a bank */
export const NO_YARD=new Set(["kennels","bathhouse","bank"]);
/* sites: what draws all that lies about (sites.js). One of these for a town */
export class Yards {
  constructor(sites){this.sites=sites;this.relief=new Map();this.spots=new Map();this.last=new Map();this.boxes=new Map();}
  /* how large a sack, a cask or a basket of it is, told from its model */
  box(g){let b=this.boxes.get(g);if(!b){const q=this.sites.S.laid.kit("p_"+g),a=q&&q.g;if(!a)return [.09,.075,.09];a.computeBoundingBox();const {min,max}=a.boundingBox;this.boxes.set(g,b=[Math.max(.02,2*Math.max(-min.x,max.x)),Math.max(.012,max.y),Math.max(.02,2*Math.max(-min.z,max.z))]);}return b;}
  /* Where the yard of this building is: {x, z, h, yaw}, or null while its model is still being made. On its own ground where there is room for it; otherwise before its front, beside the door */
  spot(y,room){
    const b=y.b, f=b.foot||[0,0,1,1,b.rotation||0], sig=[b.x,b.y,b.level||1,...f].join(), old=this.spots.get(b.id); if(old&&old.sig===sig)return old;
    const {S,L,R}=this.sites, x0=b.x-f[0], z0=b.y-f[1], cx=x0+f[2]/2, cz=z0+f[3]/2, yaw=(f[4]||0)*HP, c=Math.cos(yaw), s=Math.sin(yaw); let g=-9; for(const [u,v] of [...corners,[.5,.5]])g=Math.max(g,L.heightAt(x0+.2+u*(f[2]-.4),z0+.2+v*(f[3]-.4)));
    if(b.foot&&!f[5]){
      const key=coreKey(b.type,true)+":"+(b.level||1); let q=this.relief.get(key);
      if(!q){const m=S.geoCache.get(key+"|0"); if(!m)return null; const [w,d]=f[4]&1?[f[3],f[2]]:[f[2],f[3]]; this.relief.set(key,q=reliefOf(m.attributes.position.array,m.index.array,w,d));}
      const at=placeOn(q,WIDE[room]+.15,DEEP+.17,[.7071*(c-s),.7071*(s+c)]);
      if(at){const [u,v,turn]=at,o={sig,x:cx+c*u+s*v,z:cz-s*u+c*v,h:g+.024,yaw:yaw+turn*HP,own:1};this.spots.set(b.id,o);return o;}
    }
    /* before the front: along the wall, to one side of the door, where nothing stands */
    const dx=y.x-cx, dz=y.y-cz, nx=Math.abs(dx)/f[2]>Math.abs(dz)/f[3]?Math.sign(dx):0, nz=nx?0:Math.sign(dz)||1, half=(nx?f[3]:f[2])/2, out=-.5+(DEEP+.15)/2+.03; let best=null;
    for(const a of [.66,-.66,half-WIDE[room]/2-.08,WIDE[room]/2+.08-half,.34,-.34]){
      const x=y.x+nx*out-nz*a, z=y.y+nz*out+nx*a, t=L.name(Math.floor(x),Math.floor(z)); let k=0; for(const e of [-1,1]){const n=L.name(Math.floor(x-nz*e*WIDE[room]*.5),Math.floor(z+nx*e*WIDE[room]*.5)); if(n&&!TYPES[n].surface)k+=9; else if(n)k+=1;} if(t&&!TYPES[t].surface)k+=9;
      if(!best||k<best.k)best={k,x,z};
    }
    let h=-9; for(const e of [-.3,.3])for(const o of [-.25,.25])h=Math.max(h,L.heightAt(best.x+e,best.z+o));
    const o={sig,x:best.x,z:best.z,h:h+.006,yaw:Math.atan2(nx,nz)}; this.spots.set(b.id,o); return o;
  }
  /* What is shown of it. A town at work changes some yard or other in every moment, and each change means laying the picture out anew: so they are looked at once a second, but a load that is fetched is gone at once */
  now(id,y){
    const t=this.sites.S.time, n=USE.reduce((a,g)=>a+Math.floor(y.goods[g]||0),0), o=this.last.get(id);
    if(o&&t>=o.t&&Math.floor(t)===Math.floor(o.t)&&Math.abs(n-o.n)<4)return o;
    /* what is still at the saw or on somebody's shoulder is not here yet; it is drawn where it is (campcrew.js, sawcrew.js) */
    const less=stillOut(y,t), goods={}; for(const g of USE){const v=(y.goods[g]||0)-(less?less[g]||0:0); if(v>0)goods[g]=LOOSE[g]?Math.floor(v+1e-6):v;}
    /* one length is always on the bench, says campYard; but the crew has told us of it already */ if(less&&less.logs!==undefined&&(y.goods.logs||0)>=1)goods.logs=Math.max(0,Math.floor((y.goods.logs||0)-less.logs+1e-6))+1;
    const q={t,n,goods,woods:y.woods?{...y.woods}:null}; this.last.set(id,q); return q;
  }
  forget(live){for(const k of this.last.keys())if(!live.has(k))this.last.delete(k);}
  /* one yard. Returns false when it can't be shown yet, and then it is drawn as it always was */
  paint(id,y,near){
    const room=y.capacity===FULL?FULL:PILE, camp=y.b.type==="lumber"&&timberOrigin(y.b,this.sites.L), at=camp||this.spot(y,room); if(!at)return false;
    if(!near(at.x,at.z,Math.max(150,this.sites.S.cam.z)))return true;
    const q=this.now(id,y), C=Math.cos(at.yaw), D=Math.sin(at.yaw), put=(add,name,u,h,v,k=1,turn=0,seed=0)=>add(name,at.x+C*u+D*v,at.h+h,at.z-D*u+C*v,at.yaw+turn,seed,k), Q=this.sites.S.laid, kinds=q.woods?Object.values(q.woods).map(v=>Math.round(v/4)).join("."):"";
    const sig=[at.x,at.z,at.yaw,room,...USE.filter(g=>q.goods[g]>0).map(g=>g+(LOOSE[g]?q.goods[g]:Math.ceil(q.goods[g]/PIECE-.05))),kinds].join("/");
    if(camp)Q.heap(id,sig,add=>campYard(q,(...a)=>put(add,...a)),true);
    else Q.heap(id,sig,add=>{put(add,"ys_yard"+room,0,0,0); for(const [g,k,u,h,v,z,kit] of seen(setOut(q.goods,room,g=>this.box(g))))put(add,kit+(g==="logs"?kindOf(q.woods,k,q.goods.logs):""),u,h,v,z,0,fr(k*.618));},true);
    return true;
  }
}
/* The lumber camp has two of its own. Timber lies its full length in the rack at the front, twenty across and twenty-one high: that is four hundred and twenty. Split wood is set up behind it, along the edge of the yard */
export const CAMP={logs:{x:-1.203,z:.600,h:.062,c:20,pitch:.0207,rise:.0205,l:21}, firewood:{x:-1.2,z:-.42,h:.022,c:28,pitch:.0308,rise:.0282,l:8,r:2,step:.214}};
export function campYard(q,put){
  const a=CAMP.logs, b=CAMP.firewood, n=Math.floor(q.goods.logs||0), m=Math.floor(q.goods.firewood||0);
  /* the first log is on the bench (woodlanding.js) */
  for(let k=0;k<n-1;k++)put("ys_pole"+kindOf(q.woods,k,n),a.x+(k%a.c-(a.c-1)/2)*a.pitch,a.h+Math.floor(k/a.c)*a.rise,a.z,1,0,fr(k*.618));
  put("ys_cord",b.x,0,b.z);
  const bay=7, per=bay*b.r*b.l;
  for(let k=0;k<m;k++){const g=Math.floor(k/per), e=k-g*per, h=Math.floor(e/(bay*b.r)), s=e-h*bay*b.r; put("ys_billet",b.x+(Math.floor(s/bay)-.5)*b.step,b.h+h*b.rise,b.z+((g*bay+s%bay)-(b.c-1)/2)*b.pitch,1,HP,fr(k*.618));}
}
