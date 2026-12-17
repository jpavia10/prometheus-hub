import {PAGE_SIZE,MAX_INDEX,MAX_PREVIEW_PIXELS,openArchive,scanIndex,readPhoto,exactPhoto,supportedRaster,metadata,filterPage,thumbnail,urlPool,photoId,photoRef} from "./gallery-core.mjs";
const $=id=>document.getElementById(id),el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n;};
const pool=urlPool(URL,PAGE_SIZE),viewerPool=urlPool(URL,1),dialog=$("photo-dialog");
let db=null,rows=[],page=0,epoch=0,openEpoch=0,refreshEpoch=0,selected=null,returnFocus=null,ended=false,truncated=false,invalid=0,thumbQueue=Promise.resolve();
function status(value){$("gallery-status").textContent=value;}
function allowed(){
 try{return !ended&&!document.getElementById("pk-lock")&&(!localStorage.getItem("prometheus.lock.hash")||sessionStorage.getItem("prometheus.lock.open")==="1");}
 catch{return false;}
}
function filters(){return {source:$("source").value,album:$("album").value,tag:$("tag").value,query:$("search").value,page};}
function options(id,values,label){
 const select=$(id),old=select.value;select.replaceChildren(new Option(label,""));
 for(const x of [...new Set(values)].filter(Boolean).sort((a,b)=>a.localeCompare(b)))select.add(new Option(x,x));
 if([...select.options].some(x=>x.value===old))select.value=old;
}
function clearTiles(){epoch++;pool.clear();$("gallery").replaceChildren();}
function draw(){
 clearTiles();if(!allowed())return;const token=epoch,result=filterPage(rows,filters());page=result.page;
 $("prev").disabled=page===0;$("next").disabled=page>=result.pages-1;
 $("page-label").textContent="Page "+(page+1)+" of "+result.pages;
 status(result.total+" matching photos · "+rows.length+" indexed"+(truncated?" · index limit reached; archive continues beyond this view":"")+(invalid?" · "+invalid+" invalid/conflicting identities held aside":""));
 if(!result.items.length)$("gallery").append(el("p","No local photos match. Import through Argus tools, or change the filter.","note"));
 const jobs=[];
 for(const m of result.items){
  const b=el("button",undefined,"tile");b.type="button";b.dataset.photoId=m.id;
  const slot=el("span",m.hasBlob?"Loading preview…":"Stored image missing","thumb"),cap=el("span",undefined,"caption");
  cap.append(el("strong",m.caption),el("small",[m.pillar,m.pairId,m.at.slice(0,10)].filter(Boolean).join(" · ")));
  b.append(slot,cap);b.onclick=()=>open(m.id);$("gallery").append(b);
  if(m.hasBlob)jobs.push({m,slot});
 }
 // One thumbnail decode at a time, including during rapid page changes.
 // Obsolete jobs release their transient bitmap and never publish a URL.
 thumbQueue=thumbQueue.catch(()=>{}).then(async()=>{
  for(const {m,slot} of jobs){
   if(token!==epoch||ended)return;
   try{const source=await readPhoto(db,m.key);if(token!==epoch||ended)return;const blob=await thumbnail(source);
    if(token!==epoch||ended)return;
    if(!blob){slot.textContent="Preview unavailable";continue;}
    const img=el("img");img.alt="";img.decoding="async";img.src=pool.add(blob);slot.replaceChildren(img);
   }catch{if(token===epoch)slot.textContent="Preview unavailable";}
  }
 });
}
function showMeta(m){
 const dl=$("photo-meta");dl.replaceChildren();
 for(const [label,val] of [["Stable reference",photoRef(m.id)],["Source",m.pillar],["Album / pair",m.pairId],["Role",m.role],["Recorded at",m.at],["Dimensions",m.width&&m.height?m.width+" × "+m.height:null],["Stored bytes",m.bytes===null?null:m.bytes.toLocaleString()],["Quality score",m.grade===null?null:m.grade+"%"],["Perceptual hash",m.hash],["Tags",m.tags.join(", ")]])dl.append(el("dt",label),el("dd",val||"Not recorded"));
}
function clearViewer(){openEpoch++;viewerPool.clear();$("photo-preview").replaceChildren();$("photo-meta").replaceChildren();}
async function open(id){
 if(!allowed())return;
 clearViewer();const token=openEpoch;selected=id;
 returnFocus=document.activeElement;
 $("photo-title").textContent="Photo reference";$("photo-status").textContent="Reading the selected photo…";
 if(!dialog.open)dialog.showModal();$("photo-close").focus();
 if(photoId(location.hash)!==id)history.replaceState(null,"",location.pathname+location.search+"#rec="+encodeURIComponent(photoRef(id)));
 try{
  const row=await exactPhoto(db,id);
  if(token!==openEpoch||!dialog.open||!allowed())return;
  const m=metadata(row);
  if(!m||m.id!==id){$("photo-status").textContent="This exact photo is not available on this device. No substitute was fetched.";$("photo-title").textContent="Unavailable photo";return;}
  $("photo-title").textContent=m.caption;showMeta(m);
  if(!m.hasBlob){$("photo-status").textContent="The exact metadata exists, but the stored image is missing.";return;}
  if(!supportedRaster(row.blob)){$("photo-status").textContent="Stored format is not supported for local raster preview. Metadata retained.";return;}
  if(!m.width||!m.height||m.width*m.height>MAX_PREVIEW_PIXELS||m.bytes>32*1024*1024){$("photo-status").textContent="Photo exceeds the local inspection budget, or its dimensions are unknown. Metadata remains available.";return;}
  const img=el("img");img.alt=m.caption;
  const u=viewerPool.add(row.blob);img.src=u;
  img.onerror=()=>{if(token!==openEpoch)return;viewerPool.release(u);$("photo-preview").replaceChildren();$("photo-status").textContent="Stored photo could not be decoded. Metadata retained.";};
  img.onload=()=>{if(token===openEpoch)$("photo-status").textContent="Showing the exact stored local image. Nothing has been copied to another archive.";};
  $("photo-preview").append(img);
 }catch(e){if(token===openEpoch)$("photo-status").textContent=e.message;}
}
function closeViewer({keepHash=false,restore=true}={}){
 const old=selected,focus=returnFocus;
 selected=null;returnFocus=null;clearViewer();
 if(!keepHash&&old!==null&&photoId(location.hash)===old)history.replaceState(null,"",location.pathname+location.search);
 if(dialog.open)dialog.close(); // release URL and invalidate async work before the native close event
 if(restore&&allowed()){if(focus?.isConnected&&focus!==document.body&&focus!==$("photo-close"))focus.focus();else $("search").focus();}
}
dialog.addEventListener("cancel",e=>{e.preventDefault();closeViewer();});
dialog.addEventListener("close",()=>{if(!dialog.open&&selected!==null)closeViewer();});
$("photo-close").onclick=()=>closeViewer();
$("photo-link").onclick=async()=>{const id=selected;if(!id)return;try{await navigator.clipboard.writeText(location.href);if(selected===id)$("photo-status").textContent="Exact photo link copied.";}catch{if(selected===id)$("photo-status").textContent="Clipboard unavailable. Copy the photo link from the address bar."; }};
async function refresh(){
 if(!allowed())return;
 const t=++refreshEpoch,current=()=>t===refreshEpoch&&allowed();
 clearTiles();if(dialog.open)closeViewer({keepHash:true,restore:false});status("Reading metadata only…");
 try{
  if(!db){
   const opened=await openArchive();
   if(!current()){opened?.close();return;}
   db=opened;
  }
  const index=await scanIndex(db,MAX_INDEX,current);
  if(!current())return;
  rows=index.rows.sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id));truncated=index.truncated;invalid=index.invalid;
  options("source",rows.map(r=>r.pillar),"All sources");options("album",rows.map(r=>r.pairId),"All albums");options("tag",rows.flatMap(r=>r.tags),"All tags");
  page=0;draw();const target=photoId(location.hash);if(target)open(target);
 }catch(e){if(current()){db?.close();db=null;rows=[];draw();status(e.message);}}
}
for(const id of ["source","album","tag","search"])$(id).addEventListener(id==="search"?"input":"change",()=>{page=0;draw();});
$("prev").onclick=()=>{page--;draw();$("gallery").scrollIntoView({block:"start",behavior:"instant"});};
$("next").onclick=()=>{page++;draw();$("gallery").scrollIntoView({block:"start",behavior:"instant"});};
$("list").onclick=()=>{const active=$("gallery").classList.toggle("list");$("list").setAttribute("aria-pressed",String(active));$("list").textContent=active?"Grid view":"List view";};
$("refresh").onclick=refresh;
window.addEventListener("hashchange",()=>{if(!allowed())return;const id=photoId(location.hash);if(id)open(id);else if(dialog.open)closeViewer();});
function suppress(){
 refreshEpoch++;closeViewer({keepHash:true,restore:false});clearTiles();db?.close();db=null;rows=[];page=0;invalid=0;truncated=false;
 for(const [id,label] of [["source","All sources"],["album","All albums"],["tag","All tags"]])options(id,[],label);
 $("photo-title").textContent="Photo reference";$("photo-status").textContent="";$("page-label").textContent="";$("search").value="";
 status("Local archive locked or unavailable.");
}
let previousAllowed=null;
function syncLock(){
 const next=allowed();
 if(next===previousAllowed)return;
 previousAllowed=next;document.querySelector("main").inert=!next;$("gallery-lock-note").hidden=next;
 if(next)refresh();else suppress();
}
const lockObserver=new MutationObserver(syncLock);lockObserver.observe(document.body,{childList:true});
window.addEventListener("pk:lock",syncLock);
window.addEventListener("storage",e=>{if(e.key===null||e.key==="prometheus.lock.hash"||e.key==="prometheus.lock.open")syncLock();});
window.addEventListener("pagehide",()=>{ended=true;previousAllowed=null;suppress();});
window.addEventListener("pageshow",e=>{if(e.persisted){ended=false;syncLock();}});
window.__argusGalleryMetrics=()=>({tiles:document.querySelectorAll("#gallery .tile").length,thumbUrls:pool.size(),viewerUrls:viewerPool.size(),metadataRows:rows.length,previewBudget:PAGE_SIZE});
syncLock();
