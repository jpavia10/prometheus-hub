/* Explicit isolated lab only; no production opt-in or persistent flags. */
import {createIntegrationHost} from "./host.mjs";
import {attachCityScene,presentationView} from "./city-scene.mjs";
if(document.documentElement.hasAttribute("data-ptx-candidate")){
  let storage=null;try{storage=window.localStorage;}catch{}
  const mayRead=()=>{
    try{return !!storage && !document.getElementById("pk-lock") && (!storage.getItem("prometheus.lock.hash")||sessionStorage.getItem("prometheus.lock.open")==="1");}
    catch{return false;}
  };
  try{
    const motion=matchMedia("(prefers-reduced-motion: reduce)"),connection=navigator.connection;
    const host=createIntegrationHost({target:window,doc:document,storage,mayRead,reducedMotion:motion.matches,saveData:!!connection?.saveData});
    const sync=()=>host.setAccessibility({reducedMotion:motion.matches,saveData:!!connection?.saveData});
    let scene=null,plateObserver=null,wasUnlocked=mayRead();
    const syncLock=()=>{
      const next=mayRead();if(next!==wasUnlocked){wasUnlocked=next;host.refresh();}
      scene?.project();
    };
    // Direct body children include the lock, First Fire and Grok overlay/veil.
    // Suspend background work on those changes; do not observe animation subtrees.
    const observer=new MutationObserver(syncLock);observer.observe(document.body,{childList:true});
    const attach=()=>{
      if(scene||!window.__ptxAtlasView||new URLSearchParams(location.search).has("hearth-light"))return;
      const {root,readView}=window.__ptxAtlasView;
      scene=attachCityScene({host,root,readView:()=>presentationView(readView,document),mayRead});
      // A late higher-resolution replacement also needs projection in still mode.
      const plates=root.querySelector("#plates");if(plates){plateObserver=new MutationObserver(()=>scene?.project());plateObserver.observe(plates,{childList:true});}
      window.__ptxSceneProject=()=>scene?.project();
      scene.project();
    };
    const onLockStorage=e=>{if(e.key===null||e.key==="prometheus.lock.hash"||e.key==="prometheus.lock.open")syncLock();};
    window.addEventListener("storage",onLockStorage);
    window.addEventListener("ptx:atlas-ready",attach);window.addEventListener("pk:lock",syncLock);
    document.addEventListener("visibilitychange",syncLock);window.addEventListener("pageshow",syncLock);
    attach();
    motion.addEventListener?.("change",sync);connection?.addEventListener?.("change",sync);
    const cleanup=e=>{if(!e.persisted){observer.disconnect();plateObserver?.disconnect();scene?.dispose();document.removeEventListener("visibilitychange",syncLock);window.removeEventListener("pageshow",syncLock);delete window.__ptxSceneProject;window.removeEventListener("ptx:atlas-ready",attach);window.removeEventListener("pk:lock",syncLock);window.removeEventListener("storage",onLockStorage);motion.removeEventListener?.("change",sync);connection?.removeEventListener?.("change",sync);window.removeEventListener("pagehide",cleanup);}};
    window.addEventListener("pagehide",cleanup);
  }catch(e){console.warn("Shared preview host unavailable; transition adapter may use its labelled fallback.");}
  await import("../transitions/adapter/boot.mjs");
}
