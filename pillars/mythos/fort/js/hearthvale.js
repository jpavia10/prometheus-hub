// Hearthvale, second survey. These are fixed control points in game tiles.
// The same grid drives the ground, Atlas, actors, routes and home simulation.
// Shape, place names and spacing are provisional until the phone playtest.
import { HN, CELL, WATER } from "./land.js";
export const ORIGINAL="hearthvale-1", HEARTHVALE="hearthvale-2";
export const MILL_BANK=[2419,2460];

const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const mix=(x,y,t)=>x+(y-x)*t;
const bell=x=>Math.exp(-x*x);

// Interpolate between landmarks once per survey. Flatten tangents at
// headlands so an inlet cannot overshoot the channel between the spits.
function profile(points){
  const slopes=points.slice(1).map(([x,y],i)=>(y-points[i][1])/(x-points[i][0]));
  const tangent=points.map((_,i)=>{
    const a=slopes[i-1],b=slopes[i];
    return i===0?b:i===slopes.length?a:a*b>0?2*a*b/(a+b):0;
  });
  let k=0;
  return Float32Array.from({length:HN},(_,j)=>{
    const t=(j+.5)*CELL;
    while(k<points.length-2&&points[k+1][0]<t)k++;
    const [x,y]=points[k],[u,v]=points[k+1],w=u-x,p=clamp((t-x)/w);
    return mix(y,v,smooth(p))+p*(1-p)*w*((1-p)*tangent[k]-p*tangent[k+1]);
  });
}

// North and east of the water. A hooked headland west of the estuary
// shelters the fishing grounds. The gap to the southwest faces sunset.
const coast=profile([
  [0,1170],[117,1135],[207,1280],[336,1195],[458,1480],[710,1610],
  [980,1430],[1050,1508],[1360,1700],[1550,2100],[1690,2250],[1780,2610],
  [1890,2880],[1985,2750],[2060,2720],[2140,2452],[2200,2425],[2250,2515],
  [2315,2485],[2370,2600],[2440,2670],[2500,2720],[2560,2770],
  [2630,2850],[2675,3005],[2710,3200],[2810,3370],[2935,3200],
  [3060,3120],[3200,3275],[3360,3250],[3515,3495],[3600,3460],
  [3680,3750],[3800,3880],[3980,4350],[4060,4170],[4220,4020],
  [4420,4280],[4590,4230],[4700,4350],[4810,4750],[5000,4820]
]);
// Birchwater runs south from a tarn in the high saddle. The straight
// reach below the elbow leaves room on both banks for a mill and its yard.
const river=profile([
  [0,3230],[430,3210],[610,3040],[865,3110],[1070,2860],[1260,2900],
  [1440,2560],[1580,2520],[1730,2270],[1940,2310],[2020,2230],[2110,2340],
  [2220,2380],[2310,2310],[2360,2340],[2415,2392],[2450,2401],
  [2480,2401],[2540,2374],[2572,2294],[2730,2185],[5000,2185]
]);
const fork=profile([[0,1330],[610,1470],[760,1430],[940,1820],[1080,1750],
  [1350,1940],[1490,2180],[1600,2160],[1730,2270],[5000,2270]]);
const gorge=profile([[0,4350],[890,4395],[1190,4260],[1550,3890],[1800,3640],
  [2010,3530],[2280,3620],[2500,3430],[2790,3400],[2950,3240],
  [3160,3330],[3470,3250],[5000,3250]]);
const divide=profile([[0,785],[705,415],[1390,260],[1910,380],[2540,210],[2940,250],
  [3270,585],[3590,715],[3980,1050],[4270,925],[4660,1580],[5000,1760]]);

function glade(u,v){
  const x=(u+.23*v+3)/1.12,y=v-.25*u;
  return Math.sqrt(x*x+y*y);
}
function heartwood(x,y,noise){
  const u=x-2500,v=y-2500;
  if(Math.abs(u)>126||Math.abs(v)>126)return 0;
  const edge=23+10*(noise(x/15,y/15,72)-.5)+6*noise(x/9,y/9,54);
  const brake=.69+.31*noise(x/18,y/18,67);
  const meadow=smooth((Math.hypot((u-68)*.81,v+34)-13)/11);
  const bank=smooth((u+79)/11);
  const south=smooth((Math.abs(u+v*.36)-3)/7);
  return smooth((glade(u,v)-edge)/8)*brake*meadow*bank*mix(1,south,smooth((v-17)/17));
}

export function survey(land,radius,noise){
  const H=land.H=new Float32Array(HN*HN), F=land.F=new Uint8Array(HN*HN);
  land.grove=(x,y)=>heartwood(x,y,noise);
  land.campMeadow=(x,y)=>glade(x-2500,y-2500)<20;
  const lo=HN/2-radius,hi=HN/2+radius;
  for(let j=lo;j<hi;j++){
    const y=(j+.5)*CELL;
    const waterX=river[j]+(1-smooth((y-2200)/135))*16*(noise(y/73,0,4)-.5);
    const width=7+4*noise(y/110,8,4)+26*bell((y-446)/83)+9*smooth((y-2480)/81);
    const branch=fork[j]+12*(noise(y/51,1,5)-.5);
    const ravine=gorge[j]+22*(noise(y/76,6,14)-.5);
    for(let i=lo,k=j*HN+lo;i<hi;i++,k++){
      const x=(i+.5)*CELL,u=x-2500,v=y-2500;
      let d=coast[i]-y;
      if(d<-64){H[k]=WATER-14;continue;}
      const quay=Math.sqrt(u*u+(y-2720)**2);
      const grain=noise(x/19,y/19,11),stone=noise(x/76,y/76,4);
      const blend=smooth((quay-43)/115);
      d+=blend*(32*(stone-.5)+13*(grain-.5));
      const slope=mix(.27,.09+.29*smooth((stone-.48)*4),blend);
      if(d<=0){H[k]=WATER-Math.min(14,-d*slope);continue;}
      const home=Math.sqrt(u*u+v*v);
      const rough=stone*.35+grain*.12+noise(x/203,y/203,3)*.53;
      const bank=Math.min(Math.abs(x-waterX)-width+Math.max(0,375-y),
        Math.abs(x-branch)-5+Math.max(0,y-1730),Math.abs(x-ravine)-8+Math.max(0,865-y));
      // The high divide falls away to two spurs and broad, gentler foothills.
      const drift=(rough-.5)*295;
      const spine=bell((y-divide[i]+drift)/525);
      const westWall=bell((x+y-1260+drift)/505)*bell((x-510)/860);
      const crag=bell((x-y-2530+drift)/445)*bell((x-4340)/910);
      const heights=spine*(.56+.55*bell((x-3810)/684))+.78*westWall+.52*crag;
      const flutes=1-Math.abs(rough*2-1);
      const relief=heights*(27+112*flutes**3)+42*smooth((noise(x/477,y/477,26)-.34)*2)*rough;
      let h=1.25+smooth((home-91)/296)*Math.max(-.48,relief+11*(rough-.41));
      h=mix(.94,h,smooth((bank-10)/182));
      h=mix(WATER-4.2,h,smooth((bank+4)/10));
      h=mix(1.25,h,smooth((home-49)/19));
      H[k]=Math.min(h,WATER+d*slope);
      if(H[k]<=WATER+.42)continue;
      const fol=noise(x/124,y/124,31)*.56+noise(x/36,y/36,21)*.31+grain*.13;
      const pasture=bell((x-2645)/137)*bell((y-2350)/122);
      const orchard=bell((x-2240)/140)*bell((y-2270)/120);
      const cover=smooth((fol-.299-.22*pasture-.18*orchard)*4.25)
        *smooth((bank-4)/12)*smooth((d-6)/14)*(1-smooth((h-48)/59))*smooth((quay-29)/25);
      const near=Math.max(Math.abs(u),Math.abs(v));
      const density=near>120?cover:mix(land.grove(x,y),cover,smooth((near-92)/28));
      F[k]=Math.round(255*density);
    }
  }
}
