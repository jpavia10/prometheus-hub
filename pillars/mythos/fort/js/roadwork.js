// Fit the two sides separately to the paid tiles. A smoothed centreline
// with a fixed offset would fold back over itself at a tight inside bend.
import { line, along } from "./routes.js";
import { MAT, tone } from "./build.js";

const paved=t=>t==="road"||t==="street";
const direction=(a,b)=>a&&b&&Math.abs(b.x-a.x)+Math.abs(b.y-a.y)===1
  ? [b.x-a.x,b.y-a.y] : null;

export function surveyRoad(tiles,land,ox,oz,ground){
  if(!tiles.length||!tiles.every(t=>paved(t.type)))return null;
  const rows=[];
  for(let i=0;i<tiles.length;i++){
    const tile=tiles[i],x=tile.x+.5,z=tile.y+.5,stone=tile.type==="street";
    const from=direction(tiles[i-1],tile),to=direction(tile,tiles[i+1]);
    let a=from||to,b=to||from;
    if(!a){
      // A single addition can face an existing neighbour. Do not span
      // across the two unowned corners between diagonal tiles.
      const east=paved(land.name?.(tile.x-1,tile.y))||paved(land.name?.(tile.x+1,tile.y));
      a=b=east?[1,0]:[0,1];
    }
    const edge=d=>{
      const [u,v]=a,[j,k]=b;
      const start=[x-.5*u-d*v,z-.5*v+d*u],end=[x+.5*j-d*k,z+.5*k+d*j];
      const corner=[x-d*(v+k),z+d*(u+j)];
      return line(u===j&&v===k?[start,end]:[start,corner,end]);
    };
    const width=stone ? .458 : .428,sides=[edge(-width),edge(width)];
    const slices=stone?5:4;
    const section=t=>{
      const [l,r]=sides.map(q=>along(q,t*q.L));
      return [0,.5,1].map(f=>{
        const X=l[0]+(r[0]-l[0])*f,Z=l[1]+(r[1]-l[1])*f;
        return [X-ox,land.heightAt(X,Z)-ground,Z-oz];
      });
    };
    let prev=section(0);
    for(let n=1;n<=slices;n++){
      const next=section(n/slices);
      rows.push({stone,start:prev,end:next,first:n===1,last:n===slices&&!to});
      prev=next;
    }
  }
  return rows;
}

function onRow(edge,f,lift){
  const i=f>.5?1:0,t=f*2-i;
  const [x,y,z]=edge[i].map((v,j)=>v+(edge[i+1][j]-v)*t);
  return [x,y+lift+.018*(1-Math.abs(f*2-1)),z];
}
function patch(B,row,left,right,height,material){
  const a=onRow(row.start,left,height),b=onRow(row.start,right,height);
  const c=onRow(row.end,right,height),d=onRow(row.end,left,height);
  const top=[a,b,c,d];
  B.poly(top,{...material,uv:top.map(p=>[p[0],p[2]])});
}

// Keep the work clock, delivered bill, crews and teardown. Grade the
// ground first, then seat staggered courses or tamp two wheel tracks.
export function layRoad(B,rows,stages){
  let seq=0;
  for(const [i,row] of rows.entries()){
    const [a,b]=[row.start[1],row.end[1]];
    const ang=Math.atan2(a[0]-b[0],a[2]-b[2]);
    const part=(stage,how,w)=>B.part(stage,seq++,how,{ang,w,row:i,lift:i});
    part(stages.ground,"grade",row.stone ? .42 : 1);
    const bed={m:MAT.SOIL,c:i%3?"#90714e":"#886b48",ao:.96};
    patch(B,row,0,.5,.018,bed);
    patch(B,row,.5,1,.018,bed);
    if(!row.stone){
      for(const s of [.20,.69])patch(B,row,s,s+.11,.026,{m:MAT.SOIL,c:"#6b5139",ao:.75});
      continue;
    }
    const joints=i%2?[0,.12,.36,.61,.86,1]:[0,.23,.49,.76,1];
    for(let j=1;j<joints.length;j++){
      part(stages.footing,"lay",.31);
      const value=.82+.25*((i*5+j*7)%13)/12;
      const mat={m:MAT.COBBLE,c:tone("#a6a092",value),ao:1};
      const lo=joints[j-1]+.006,hi=joints[j]-.006;
      patch(B,row,lo,hi,.036+.003*((i+j)%3),mat);
    }
  }
  B.part(-1);
}
