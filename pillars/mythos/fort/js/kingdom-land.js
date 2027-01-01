/* A single local country. Geography, distances, place names and the edge
   crossings are provisional. Reuse the existing tile, plot and height grid.
   East = +x. South = +y. The harbour must be inside the founding plot. */
import { Land, MAP, PLOT, HN, CELL, WATER, hash2 } from "./land.js";
import { World } from "./world.js";
import { groves } from "./woods.js";
import { HEARTHVALE, ORIGINAL, survey } from "./hearthvale.js";

const clamp = n => Math.min(1, Math.max(0, n));
const ease = n => (n = clamp(n), n * n * (3 - 2 * n));
const mix = (a, b, t) => a + (b - a) * t;
const bell = n => Math.exp(-n * n);
export function noise(x, y, seed) {
  const i = Math.floor(x), j = Math.floor(y), u = ease(x-i), v = ease(y-j);
  return mix(mix(hash2(i,j,seed), hash2(i+1,j,seed), u),
    mix(hash2(i,j+1,seed), hash2(i+1,j+1,seed), u), v);
}
function shore(x) {
  const t = x - 2500, blend = ease((Math.abs(t)-36)/360);
  const cove = 112*Math.sin(t/196) + 57*Math.sin(t/87) + 178*Math.sin(t/495)
    + 55*(noise(x/62,11,4)-.5) + 22*(noise(x/21,7,11)-.5);
  return 2720 + .83*t + blend*cove;
}
export const ANCHORAGE = [2492,2728];
export const LANDING = [2505,2714];
export const CHANNEL = [ANCHORAGE,[2370,2850],[2100,3140],[1480,3530],[970,4210],[620,MAP+8]];
export const PASSES = [
  [[2500,2500],[2525,2340],[2584,2210],[2560,2020],[2654,1770],[2588,1420],[2700,1110],[2780,825],[2650,560],[2680,380],[2820,-8]],
  [[2500,2500],[2630,2498],[2790,2464],[3120,2380],[3410,2435],[3600,2410],[3920,2240],[4180,2270],[4460,2170],[4720,2260],[MAP+8,2110]],
  [[2500,2500],[2474,2570],[2498,2650],LANDING]
];
export const LOCATIONS = [
  ["Hearthvale",2500,2500],["Westhaven",...LANDING],["Birchwater",2220,2380],
  ["Iron Teeth",4000,1050],["North Pass",2750,800],["East Road",4500,2180]
];

// Noise is evaluated once on load, never per frame. The two lowland
// channels share a floodplain. The last few metres of the harbour are
// deliberately sheltered from coast noise, to preserve a deep approach.
function paint(land, radius=HN/2) {
  const H = land.H = new Float32Array(HN*HN), F = land.F = new Uint8Array(HN*HN);
  const banks = Float32Array.from({length:HN}, (_,i) => shore((i+.5)*CELL));
  const woods = land.grove = groves([2500,2500]);
  for(let j=HN/2-radius;j<HN/2+radius;j++){
    const y=(j+.5)*CELL;
    const river=2290+148*Math.sin(y/201)+57*Math.sin(y/73)+17*Math.sin(y/26);
    const fork=river-1.18*(1900-y)+105*Math.sin((y-1900)/115);
    const brook=3510+158*Math.sin(y/342)+40*Math.sin(y/71)+16*Math.sin(y/26);
    for(let i=HN/2-radius;i<HN/2+radius;i++){
      const k=j*HN+i;
      const x=(i+.5)*CELL, d=banks[i]-y;
      if(d < -115){ H[k]=WATER-13; continue; }
      const home=Math.hypot(x-2500,y-2500), quay=Math.hypot(x-2500,y-2720);
      const n=(scale,s)=>noise(x/scale,y/scale,s);
      const rough=n(213,3)*.52+n(91,5)*.26+n(39,7)*.15+n(17,9)*.07;
      const shoreSlope=mix(.28,.047+.32*ease((rough-.47)*6),ease((quay-32)/112));
      if(d<=0){ H[k]=WATER-Math.min(13,-d*shoreSlope); continue; }
      const drift=(n(350,13)-.5)*430+(n(86,4)-.5)*88;
      const valley=Math.min(Math.abs(x-river), y<1900 ? Math.abs(x-fork) : 5000, Math.abs(x-brook)*1.35);
      const ridge=1-Math.abs(rough*2-1);
      const spine=bell((x-y-2790+drift)/960)+.62*bell((x+y-1550+drift)/620);
      const hills=spine*(28+160*ridge**4)+38*ease((n(524,25)-.29)*1.9)*rough;
      const field=ease((home-105)/600);
      let h=.8+field*(hills+16*(rough-.38))+.55*n(48,4);
      h=Math.max(.6,h);
      // A gentle upper valley flanks each wet bed. Draw and collision
      // both read the same filtered height field, including near bridges.
      h=mix(WATER-4.6, mix(.8,h,ease((valley-28)/275)),ease((valley-11)/15));
      h=Math.min(h,WATER+d*shoreSlope);
      h=mix(1.25,h,ease((home-85)/72));
      H[k]=h;
      if(h<=WATER+.5) continue;
      const cover=ease((n(140,31)*.56+n(42,21)*.30+n(15,7)*.14-.39)*4.25)
        *ease((h-WATER-.5)/2)*(1-ease((h-54)/53))*ease((quay-25)/25);
      F[k]=Math.round(255*mix(home<100 ? woods(x,y) : 0, cover,ease((home-78)/26)));
    }
  }
}
export function homeland({simulationOnly=false,geography=HEARTHVALE}={}) {
  if(geography!==HEARTHVALE&&geography!==ORIGINAL)throw new Error("Unrecognized home landscape");
  const index={v:1,version:"kingdoms-1",hash:geography,map:MAP,
    plots:[{owner:"joseph",center:[2500,2500],radius:PLOT/2,name:"Hearthvale",color:"#cfab60",count:0}],
    landforms:[],roads:[],highways:PASSES,kingdoms:true};
  const land=new Land(index);
  // Inactive simulation needs collision samples for the settlement and
  // patrol margin only. No textures, vegetation batches or render graph.
  const radius=simulationOnly?128:HN/2;
  if(geography===ORIGINAL)paint(land,radius);
  else survey(land,radius,noise);
  const world=new World(index,land,{joseph:[]});
  world.sharedJoseph=[];
  return world;
}

// Neither the normal Fort save nor its sync credentials belong to this world.
export function worldStorage(store, guest=false) {
  const prefix=guest ? "ph.guest.kingdoms.1." : "ph.kingdoms.1.";
  const key=k=>prefix+k;
  return {getItem:k=>store.getItem(key(k)),setItem:(k,v)=>store.setItem(key(k),v),
    removeItem:k=>store.removeItem(key(k)), temporary:store.temporary};
}
