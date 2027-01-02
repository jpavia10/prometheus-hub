/* A single local country. Geography, distances, place names and the edge
   crossings are provisional. Reuse the existing tile, plot and height grid.
   East = +x. South = +y. The harbour must be inside the founding plot. */
import { Land, MAP, PLOT, HN, hash2 } from "./land.js";
import { World } from "./world.js";
import { HEARTHVALE, survey } from "./hearthvale.js";

const clamp = n => Math.min(1, Math.max(0, n));
const ease = n => (n = clamp(n), n * n * (3 - 2 * n));
const mix = (a, b, t) => a + (b - a) * t;
export function noise(x, y, seed) {
  const i = Math.floor(x), j = Math.floor(y), u = ease(x-i), v = ease(y-j);
  return mix(mix(hash2(i,j,seed), hash2(i+1,j,seed), u),
    mix(hash2(i,j+1,seed), hash2(i+1,j+1,seed), u), v);
}
export const ANCHORAGE = [2492,2728];
export const LANDING = [2505,2714];
export const CHANNEL = [ANCHORAGE,[2370,2850],[2100,3140],[1480,3530],[970,4210],[620,MAP+8]];
export const PASSES = [
  [[2500,2500],[2503,2481],[2500,2464],[2502,2451],[2515,2432],[2524,2414],[2523,2380],[2525,2340],[2584,2210],[2560,2020],[2654,1770],[2588,1420],[2700,1110],[2780,825],[2650,560],[2680,380],[2820,-8]],
  [[2500,2500],[2516,2501],[2532,2506],[2545,2506],[2562,2499],[2575,2495],[2593,2496],[2630,2498],[2790,2464],[3120,2380],[3410,2435],[3600,2410],[3920,2240],[4180,2270],[4460,2170],[4720,2260],[MAP+8,2110]],
  [[2500,2500],[2496,2518],[2482,2542],[2474,2570],[2479,2602],[2495,2630],[2498,2650],[2494,2672],[2496,2687],[2503,2702],LANDING]
];
export const LOCATIONS = [
  ["Hearthvale",2500,2500],["Westhaven",...LANDING],["Birchwater",2270,1730],
  ["Iron Teeth",4000,1050],["North Pass",2750,800],["East Road",4500,2180]
];

export function homeland({simulationOnly=false}={}) {
  const index={v:1,version:"kingdoms-1",hash:HEARTHVALE,map:MAP,
    plots:[{owner:"joseph",center:[2500,2500],radius:PLOT/2,name:"Hearthvale",color:"#cfab60",count:0}],
    landforms:[],roads:[],highways:PASSES,kingdoms:true,valley:true};
  const land=new Land(index);
  // Inactive simulation needs collision samples for the settlement and
  // patrol margin only. No textures, vegetation batches or render graph.
  const radius=simulationOnly?128:HN/2;
  survey(land,radius,noise);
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
