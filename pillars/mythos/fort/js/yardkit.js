/* The timber a workshop's yard is staked out with, and the sticks that lie in it (yardstock.js says how many, and where) */
import { MAT as M } from "./build.js";
import { BARK } from "./timber.js";
import { PILE, FULL } from "./production.js";
const OAK={m:M.PLANK,c:"#6b4a30"}, DARK={m:M.PLANK,c:"#4d3423"};
/* clear height between the stakes, and how far they reach in. What lies there fills it to the top when the yard holds all it may */
export const HIGH=.31, DEEP=.46, SOLE=.034;
/* how wide a yard is. One stick more than it needs, because two kinds that share a yard each begin a column of their own */
export const WIDE={[PILE]:.645,[FULL]:.475};
const stick=(len,kind)=>B=>{const K=BARK[kind]||{c:"#8a6a4c",end:"#d2a266"};B.log([0,.0102,-len/2],[0,.0102,len/2],.0102,{c:K.c,end:K.end});};
/* a sawn piece: its long sides, and its two lighter ends */
const sawn=(B,w,h,l,c,end,taper=0)=>{B.box(0,0,0,w,h,l,{m:M.BARE,c,ao:1,taper});for(const s of [-1,1]){const x=w/2-taper*.3,z=s*(l/2+.0006),q=[[-x,.0008,z],[x,.0008,z],[x-taper,h-.0008,z],[-x+taper,h-.0008,z]];B.poly(s>0?q:q.reverse(),{m:M.BARE,c:end,ao:1});}};
const frame=room=>B=>{
  const w=WIDE[room], d=DEEP, X=w/2+.012, Z=d/2+.016, n=room===PILE?4:3;
  B.box(0,-.01,0,w+.13,.020,d+.15,{m:M.SOIL,c:"#5f4c38"});
  /* boards on edge round the trodden ground: this far and no farther */
  for(const s of [-1,1]){B.box(0,0,s*(d/2+.075),w+.15,.026,.014,OAK);B.box(s*(w/2+.068),0,0,.014,.026,d+.15,OAK);}
  for(const s of [-1,1])B.box(0,.010,s*d*.30,w+.02,.024,.034,DARK);
  for(let i=0;i<=n;i++)for(const s of [-1,1]){
    const x=(i/n-.5)*2*X;
    B.box(x,0,s*Z,.019,SOLE+HIGH+(i%n?.012:.040),.019,i%n?OAK:DARK);
  }
  B.mid(()=>{for(const s of [-1,1]){B.box(s*X,SOLE+HIGH+.012,0,.017,.020,2*Z,OAK);B.box(0,SOLE+HIGH*.52,-Z-.011,w+.03,.016,.010,OAK);}});
};
export const YARD_KITS={
  ...Object.fromEntries(["","oak","pine","ash","yew","birch"].flatMap(k=>[["ys_log"+(k?"_"+k:""),stick(.44,k)],["ys_pole"+(k?"_"+k:""),stick(.62,k)]])),
  /* fresh from the saw, and so much lighter than anything that has stood in the weather */
  ys_beam(B){sawn(B,.0198,.0192,.44,"#c79a5e","#e2bb80");},
  ys_plank(B){sawn(B,.0302,.0126,.44,"#dcb67c","#efd3a0");},
  ys_billet(B){sawn(B,.0275,.0255,.205,"#8f6a47","#dcb27a",.005);},
  ys_brick(B){B.box(0,0,0,.034,.0172,.050,{m:M.BARE,c:"#b4583a",ao:1});},
  /* what lies at a building site, as thick and as long as its stack there wants it (stockyard.js, freight.js): one sees piece beside piece, and the pale ends of what has been cut */
  /* no two alike: three tones of each */ ...Object.fromEntries([["#a88c6a","#8f7556","#b89a76"],["#b59468","#a6845a","#c2a47a"],["#cdb083","#bd9e70","#d8be94"]].flatMap((K,g)=>K.map((c,i)=>[["site_log","site_beam","site_plank"][g]+i,g?(B)=>{const [w,h,l]=g>1?[.0258,.0090,.235]:[.0164,.0166,.236];sawn(B,w,h,l,c,["#d9bd90","#cfae7e","#e2cba4"][i]);}:(B)=>B.log([0,.0102,-.1025],[0,.0102,.1025],.0102,{c,end:["#d8b784","#c9a672","#e0c496"][i]})]))),
  /* an open crate for what is small or flat; its own height is one layer of the yard. What it holds stands in it */
  ys_crate(B){const w=.142,d=.140,h=.094,C={m:M.PLANK,c:"#e0bd8c"},P={m:M.PLANK,c:"#b58d60"};B.box(0,0,0,w,.012,d,P);for(const e of [-1,1]){for(let i=0;i<3;i++){B.box(0,.012+i*.028,e*(d/2-.005),w,.022,.010,C);B.box(e*(w/2-.005),.012+i*.028,0,.010,.022,d-.02,C);}for(const f of [-1,1])B.box(e*(w/2-.014),.010,f*(d/2-.014),.012,h-.012,.012,P);}},
  ["ys_yard"+PILE]:frame(PILE), ["ys_yard"+FULL]:frame(FULL),
  /* cordwood at a lumber camp: a low rick between end posts, along the edge of its ground */
  ys_cord(B){for(const s of [-1,1]){B.box(0,0,s*.445,.44,.020,.03,DARK);for(const x of [-.215,.215])B.box(x,0,s*.457,.022,.275,.022,OAK);B.bar([-.215,.20,s*.457],[.215,.05,s*.457],.012,OAK);}
    for(const x of [-.13,.13])B.box(x,0,0,.030,.022,.90,DARK);},
};
