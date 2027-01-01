/* Survey the actual height fields. Paint relief only when the player opens a
   chart, keep the moving caravan on a separate layer. No fetched tiles. */
import { HN, MAP, WATER, hash2 } from "./land.js";
import { LOCATIONS, PASSES, CHANNEL } from "./kingdom-land.js";
import { SIDE, xy } from "./kingdom-council.js";

const N=896;
const clip=x=>Math.max(0,Math.min(x,1));
const lerp=(a,b,t)=>a+(b-a)*t;
function sample(grid,n,x,y){
  x=Math.max(0,Math.min(n-1.01,x));y=Math.max(0,Math.min(n-1.01,y));
  const a=Math.floor(x),b=Math.floor(y),i=b*n+a;
  return lerp(lerp(grid[i],grid[i+1],x-a),lerp(grid[i+n],grid[i+n+1],x-a),y-b);
}
function relief(g,land,province){
  const n=province?SIDE:HN, h=province?.height||land.H, w=province?.forest||land.F;
  const scale=province?1:1/180, level=province?0:WATER;
  const pixel=g.createImageData(N,N), data=pixel.data;
  const H=(x,y)=>(sample(h,n,x,y)-level)*scale, step=n/N;
  for(let y=0,i=0;y<N;y++){
    for(let x=0;x<N;x++,i+=4){
      const u=(x+.5)*step-.5,v=(y+.5)*step-.5;
      const height=H(u,v), f=sample(w,n,u,v)/(province?1:255);
      const light=(H(u+step,v+step)-H(u-step,v-step))*12+
        (H(u+step*4,v+step*4)-H(u-step*4,v-step*4))*2.8;
      const noise=hash2(x,y,71)-.5, rim=Math.min(x,y,N-1-x,N-1-y);
      let r,e,b;
      if(height<=0){
        const depth=clip(-height*(province?6:17)),glow=1-depth;
        const ripple=(Math.sin(128*depth+noise*.32)+1)*glow*6;
        const foam=depth<.075?50:0;
        r=16+48*glow+foam+ripple;e=54+85*glow+foam+ripple;b=73+74*glow+foam+ripple;
      }else{
        const stone=clip((height-.19)*4),snow=clip((height-.44+noise*.05)*7);
        const wood=clip(f*1.35),sand=clip(1-height*(province?42:180));
        r=lerp(lerp(168-wood*112,149,stone),232,snow)+sand*44;
        e=lerp(lerp(160-wood*68,130,stone),231,snow)+sand*27;
        b=lerp(lerp(91-wood*26,113,stone),221,snow)+sand*17;
        const shade=1+Math.tanh(light)*.43+noise*(.04+.22*wood);
        r*=shade;e*=shade;b*=shade;
      }
      const ink=1-.21*clip(1-rim/60);
      data[i]=r*ink+noise*13;data[i+1]=e*ink+noise*12;data[i+2]=b*ink+noise*9;data[i+3]=255;
    }
  }
  g.putImageData(pixel,0,0);
  // Small crowns over wooded slopes. Shadows point away from the northwest.
  for(let y=2;y<N;y+=3) for(let x=2;x<N;x+=3){
    const u=x*step,v=y*step,f=sample(w,n,u,v)/(province?1:255);
    const q=hash2(x,y,61);
    if(f<.26||q>f*.53||H(u,v)<.012) continue;
    const a=x+hash2(y,x)*4,b=y+q*6,k=1.1+2.4*hash2(x,y,81);
    g.fillStyle="rgba(15,32,22,.37)";g.beginPath();g.arc(a+1,b+1,k,0,7);g.fill();
    g.fillStyle="rgba(127,146,69,.56)";g.beginPath();g.arc(a,b-1,k*.75,0,7);g.fill();
  }
}
function route(g,points,sea=false){
  g.lineJoin="round";g.lineCap="round";g.beginPath();
  points.forEach(([x,y],i)=>i?g.lineTo(x*N,y*N):g.moveTo(x*N,y*N));
  if(!sea){g.lineWidth=6;g.strokeStyle="#3827128c";g.stroke();}
  g.setLineDash(sea?[10,10]:[]);g.lineWidth=sea?3:2.7;
  g.strokeStyle=sea?"#c5ece7":"#f3d394";g.stroke();g.setLineDash([]);
}
function mark(g,x,y,label,big=false){
  x=Math.min(N-19,Math.max(19,x*N));y=Math.min(N-19,Math.max(19,y*N));
  g.save();g.translate(x,y);g.rotate(Math.PI/4);
  const q=big?17:11;
  g.fillStyle="#271f18";g.strokeStyle="#ffe3a0";g.lineWidth=3;
  g.fillRect(-q,-q,q*2,q*2);g.strokeRect(-q,-q,q*2,q*2);
  g.fillStyle="#eac677";g.fillRect(-q*.38,-q*.38,q*.76,q*.76);g.restore();
  g.font=big?"bold 36px Outfit,sans-serif":"bold 30px Outfit,sans-serif";
  const pad=g.measureText(label).width/2+14;
  g.textAlign="center";g.strokeStyle="rgba(23,24,19,.94)";g.lineWidth=7;g.fillStyle="#fff2cd";
  const a=Math.max(pad,Math.min(N-pad,x)),b=y<76 || label==="Westhaven"?y+51:y-(big?35:25);
  g.strokeText(label,a,b);g.fillText(label,a,b);
}
const normal=([x,y])=>[x/MAP,y/MAP];
export const chartPoint=i=>xy(i).map(x=>(x+.5)/SIDE);
export const jobs={food:"Fields",stone:"Quarry",iron:"Mines",wood:"Forest"};
export function chart(canvas,land,realm){
  canvas.width=canvas.height=N;
  const g=canvas.getContext("2d");
  relief(g,land,realm?.map);
  if(realm){
    const {map:m,c}=realm;
    for(const at of [...c.sites.map(s=>s.at),m.port]) route(g,m.trail(at).map(chartPoint));
    for(const s of c.sites) mark(g,...chartPoint(s.at),jobs[s.good]);
    mark(g,...chartPoint(m.center),m.p.capital,true);
    mark(g,...chartPoint(m.port),m.p.gate==="sea"?"Port":"Pass");
  }else{
    for(const r of PASSES) route(g,r.map(normal));
    route(g,CHANNEL.map(normal),true);
    for(const [i,[name,x,y]] of LOCATIONS.entries()){
      if(name==="Birchwater"){
        const u=x/MAP*N,v=y/MAP*N;
        g.save();g.translate(u-15,v-8);g.rotate(.31);
        g.font="italic 30px Georgia,serif";g.textAlign="right";
        g.strokeStyle="#123238";g.lineWidth=6;g.fillStyle="#cef4ef";
        g.strokeText(name,0,0);g.fillText(name,0,0);
        g.restore();continue;
      }
      mark(g,x/MAP,y/MAP,name,i===0);
    }
    g.save();g.translate(206,677);g.rotate(.42);g.fillStyle="#e5f1e9b0";
    g.font="italic 34px Outfit,sans-serif";g.textAlign="center";g.fillText("The Western Sea",0,0);g.restore();
  }
  g.lineWidth=2;g.strokeStyle="#edd399a8";g.strokeRect(8,8,N-16,N-16);
  g.strokeStyle="#f4db9a";g.fillStyle="#f4db9a";
  g.font="bold 25px Outfit,sans-serif";g.textAlign="center";g.lineWidth=2;
  g.fillText("N",48,43);g.beginPath();g.moveTo(48,48);g.lineTo(61,99);g.lineTo(48,88);g.lineTo(36,99);g.closePath();g.fill();
}
