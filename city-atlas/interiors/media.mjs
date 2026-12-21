import {acquire,readAsset,fullFrame} from "../restoration.mjs";
import {validateManifest} from "../../kit/media/media.mjs";
import {ROOM_IDS,roomFor} from "./registry.mjs";

const pin="cfe0a3d78ee87824432934d7bf9d0192af0d967cd30d22e2015220abc5063c4b";
export async function interiorRows(manifest){
  if(validateManifest(manifest).length)throw Error("Invalid manifest");
  const rows=manifest.assets.filter(a=>a.id.startsWith("worlds/interior-"));
  const bytes=new TextEncoder().encode(JSON.stringify(rows));
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),
    b=>b.toString(16).padStart(2,"0")).join("");
  if(rows.length!==ROOM_IDS.length+2||hash!==pin)throw Error("Unknown interior revision");
  return new Map(rows.map(row=>[row.id,row]));
}
let index,maskMap;
async function catalog(signal){
  if(index)return index;
  const response=await fetch(new URL("../../kit/media/manifest.json",import.meta.url),
    {signal,mode:"same-origin",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"});
  if(!response.ok||!response.headers.get("content-type")?.startsWith("application/json"))
    throw Error("Manifest unavailable");
  const rows=await interiorRows(await response.json());
  signal.throwIfAborted();
  return index=rows;
}
async function masks(id,rows,signal){
  if(!maskMap){
    const row=rows.get("worlds/interior-cues@2");
    const data=await readAsset(row,row.variants[0],signal);
    const value=JSON.parse(await data.bytes.text());
    if(value.schema!=="prometheus.interior-cues/1"||value.logicalSize.join(",")!=="1774,887"
      ||!ROOM_IDS.every(k=>Object.hasOwn(value.rooms,k)))throw Error("Cue map mismatch");
    await data.remember();
    signal.throwIfAborted();
    maskMap=value.rooms;
  }
  return maskMap[id];
}

export function tiers({width,height,touch,connection}){
  if(connection?.saveData||connection?.metered||/2g|3g/.test(connection?.effectiveType))return ["low"];
  return (touch?Math.min(width,height):width)<1000?["standard","low"]:["high","low"];
}

// Small, verified public derivative for the painted aperture. Never await
// this on a link. The room itself retains the normal 8K selection and fallback.
export async function warmThreshold(id,quality='standard'){
  const signal=AbortSignal.timeout(4500);
  const row=(await catalog(signal)).get("worlds/interior-"+id+"@1");
  const variant=row.variants.find(v=>v.quality===quality);
  const asset=await readAsset(row,variant,signal);
  await asset.remember();
  return asset.bytes;
}

// On a cold navigation the exterior's warm-up may have been cancelled.
// Read a modest, verified derivative while the gallery itself is starting.
export async function previewArtwork(id,signal){
  const row=(await catalog(signal)).get("worlds/interior-"+id+"@1");
  return acquire(row,row.variants.find(v=>v.quality==="standard"),signal);
}

// One selected room. A warm offline visit can reuse another size after rotation.
export async function openArtwork(id,signal){
  const room=roomFor(id);
  if(!room)throw Error("Unknown room");
  const rows=await catalog(signal);
  const row=rows.get("worlds/interior-"+id+"@1");
  const choices=tiers({width:innerWidth,height:innerHeight,touch:matchMedia("(pointer: coarse)").matches,
    connection:navigator.connection});
  const offline=navigator.onLine===false;
  if(offline)for(const q of ["standard","high"])if(!choices.includes(q))choices.push(q);
  let frame;
  try{frame=await fullFrame("inside-"+id,signal);}catch{signal.throwIfAborted();}
  if(!frame)for(const q of choices){
    try{
      const variant=row.variants.find(v=>v.quality===q);
      frame=await acquire(row,variant,signal,{cachedOnly:offline});
      frame.quality=q;
      break;
    }catch{signal.throwIfAborted();}
  }
  if(!frame)throw Error("No verified picture available");
  try{
    const cues=room.neutral?null:await masks(id,rows,signal).catch(()=>null);
    signal.throwIfAborted();
    return {...frame,cues};
  }catch(e){frame.release();throw e;}
}
