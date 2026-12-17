/* Read-only Argus gallery over the existing canonical IndexedDB store.
   Nothing in this module writes photos, storage mirrors or another pillar. */
import "./photo-policy.js";
const policy=globalThis.ArgusPhotoPolicy;
export const PAGE_SIZE=24,MAX_INDEX=50000,THUMB_EDGE=320,MAX_PREVIEW_PIXELS=25000000;
const string=(v,n)=>typeof v==="string"?v.slice(0,n):"";
const dim=v=>Number.isFinite(v)&&v>0?v:null;
export const supportedRaster=blob=>typeof Blob!=="undefined"&&blob instanceof Blob&&/^image\/(?:png|jpeg|webp|gif|avif|bmp|x-ms-bmp)$/i.test(blob.type);
export function metadata(row){
 if(!policy.allowPhoto(row)||!["string","number"].includes(typeof row.id)||(typeof row.id==="number"&&!Number.isFinite(row.id))||!String(row.id)||String(row.id).length>512)return null;
 return {id:String(row.id),key:row.id,caption:string(row.caption,500)||"Untitled photo",pillar:string(row.pillar,100)||"Unknown source",pairId:string(row.pairId,200),role:string(row.pairRole,100),at:string(row.at,64),width:dim(row.width),height:dim(row.height),grade:typeof row.grade==="number"&&Number.isFinite(row.grade)?row.grade:null,hash:string(row.dhash,32),tags:Array.isArray(row.tags)?row.tags.filter(x=>typeof x==="string").slice(0,30).map(x=>x.slice(0,100)):[],hasBlob:typeof Blob!=="undefined"&&row.blob instanceof Blob,bytes:typeof Blob!=="undefined"&&row.blob instanceof Blob?row.blob.size:null};
}
export function photoRef(id){return "argus/photo/"+encodeURIComponent(String(id));}
export function photoId(hash){
 try{const m=/^#rec=([^&]+)$/.exec(hash||"");if(!m)return null;const ref=decodeURIComponent(m[1]),p=/^argus\/photo\/([^/@]+)$/.exec(ref);if(!p)return null;const id=decodeURIComponent(p[1]);return id&&id.length<=512?id:null;}catch{return null;}
}
export function filterPage(rows,{source="",album="",tag="",query="",page=0}={}){
 const terms=String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
 const filtered=rows.filter(r=>(!source||source===r.pillar)&&(!album||album===r.pairId)&&(!tag||r.tags.includes(tag))&&terms.every(t=>[r.caption,r.pillar,r.id,r.pairId,r.role,...r.tags].join(" ").toLowerCase().includes(t)));
 const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
 const current=Math.max(0,Math.min(pages-1,Number.isInteger(page)?page:0));
 return {total:filtered.length,pages,page:current,items:filtered.slice(current*PAGE_SIZE,(current+1)*PAGE_SIZE)};
}
export function openArchive(factory=globalThis.indexedDB){
 return new Promise((resolve,reject)=>{
  if(!factory)return reject(Error("Local photo storage is unavailable."));
  const req=factory.open("prometheus-argus");
  let absent=false,settled=false;
  req.onupgradeneeded=()=>{absent=true;req.transaction.abort();};
  req.onerror=()=>{if(settled)return;settled=true;absent?resolve(null):reject(Error("Local archive could not be opened."));};
  req.onblocked=()=>{if(settled)return;settled=true;reject(Error("Archive is busy. Close other upgrading tabs and retry."));};
  req.onsuccess=()=>{const db=req.result;if(settled){db.close();return;}settled=true;if(!db.objectStoreNames.contains("photos")){db.close();return resolve(null);}db.onversionchange=()=>db.close();resolve(db);};
 });
}
export function scanIndex(db,limit=MAX_INDEX,shouldContinue=()=>true){
 if(!db)return Promise.resolve({rows:[],truncated:false,invalid:0});
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("photos","readonly"),req=tx.objectStore("photos").openCursor();
  const rows=[],seen=new Set(),conflicts=new Set();let truncated=false,invalid=0;
  req.onsuccess=()=>{if(!shouldContinue()){try{tx.abort();}catch{}return;}const c=req.result;if(!c)return;if(c.value&&!policy.allowPhoto(c.value)){c.continue();return;}const m=metadata(c.value);if(!m){invalid++;c.continue();return;}if(seen.has(m.id)){conflicts.add(m.id);invalid++;c.continue();return;}
   if(rows.length>=limit){truncated=true;return;}seen.add(m.id);rows.push(m);c.continue();};
  tx.oncomplete=()=>resolve({rows:rows.filter(r=>!conflicts.has(r.id)),truncated,invalid:invalid+conflicts.size});
  tx.onerror=tx.onabort=()=>reject(Error("Photo metadata index could not be read."));
 });
}
export function readPhoto(db,key){
 if(!db)return Promise.resolve(null);
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("photos","readonly"),r=tx.objectStore("photos").get(key);
  tx.oncomplete=()=>resolve(policy.allowPhoto(r.result)?r.result:null);
  tx.onerror=tx.onabort=()=>reject(Error("Photo is unavailable."));
 });
}
export function exactPhoto(db,id){
 if(!db)return Promise.resolve(null);
 if(typeof id!=="string"||!id||id.length>512)return Promise.reject(Error("Invalid photo identity."));
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("photos","readonly"),store=tx.objectStore("photos");
  const a=store.get(id);
  const b=Number.isFinite(Number(id))&&String(Number(id))===id?store.get(Number(id)):null;
  tx.oncomplete=()=>{
   if(a.result&&!policy.allowPhoto(a.result)||b?.result&&!policy.allowPhoto(b.result))return resolve(null);
   if(a.result&&b?.result)return reject(Error("Conflicting stored photo identities. No image selected."));
   const row=a.result||b?.result;resolve(row&&String(row.id)===id?row:null);
  };
  tx.onerror=tx.onabort=()=>reject(Error("Photo is unavailable."));
 });
}
/** Ring uses the same bounded preview policy as the gallery. No raw bytes retained in the index. */
export function ringCandidates(rows){
 return rows.filter(m=>m.hasBlob&&m.width&&m.height&&m.width*m.height<=MAX_PREVIEW_PIXELS&&m.bytes<=32*1024*1024).slice(0,PAGE_SIZE);
}
export async function thumbnail(row){
 const m=metadata(row);if(!m||!m.hasBlob||!supportedRaster(row.blob)||!m.width||!m.height||m.width*m.height>MAX_PREVIEW_PIXELS||m.bytes>32*1024*1024)return null;
 const scale=Math.min(1,THUMB_EDGE/Math.max(m.width,m.height)),width=Math.max(1,Math.round(m.width*scale)),height=Math.max(1,Math.round(m.height*scale));
 let bmp,cv;try{
  bmp=await createImageBitmap(row.blob,{resizeWidth:width,resizeHeight:height,resizeQuality:"medium"});
  cv=document.createElement("canvas");cv.width=width;cv.height=height;
  const ctx=cv.getContext("2d");if(!ctx)return null;ctx.drawImage(bmp,0,0,width,height);
  return await new Promise(resolve=>cv.toBlob(resolve,"image/webp",0.8));
 }catch{return null;}finally{bmp?.close();if(cv)cv.width=cv.height=1;}
}
export function urlPool(api=URL,limit=PAGE_SIZE+1){
 const urls=new Set();
 return Object.freeze({add(blob){if(urls.size>=limit)throw Error("Photo URL budget reached.");const u=api.createObjectURL(blob);urls.add(u);return u;},release(u){if(urls.delete(u))api.revokeObjectURL(u);},clear(){for(const u of urls)api.revokeObjectURL(u);urls.clear();},size:()=>urls.size});
}
