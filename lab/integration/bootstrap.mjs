/* Explicit isolated lab only; no production opt-in or persistent flags. */
import {createIntegrationHost} from "./host.mjs";
import {attachCityScene} from "./city-scene.mjs";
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
    let scene=null,wasUnlocked=mayRead();
    const syncLock=()=>{
      const next=mayRead();if(next!==wasUnlocked){wasUnlocked=next;host.refresh();}
      scene?.project();
    };
    // Observe only direct body children (lock and First Fire dialogs), not
    // scene animation changes. Never qualify weather while the lock is closed.
    const observer=new MutationObserver(syncLock);observer.observe(document.body,{childList:true});
    const attach=()=>{
      if(scene||!window.__ptxAtlasView||new URLSearchParams(location.search).has("hearth-light"))return;
      scene=attachCityScene({host,...window.__ptxAtlasView,mayRead});
      window.__ptxSceneProject=()=>scene?.project();
      scene.project();
    };
    window.addEventListener("ptx:atlas-ready",attach);window.addEventListener("pk:lock",syncLock);
    attach();
    motion.addEventListener?.("change",sync);connection?.addEventListener?.("change",sync);
    const cleanup=e=>{if(!e.persisted){observer.disconnect();scene?.dispose();delete window.__ptxSceneProject;window.removeEventListener("ptx:atlas-ready",attach);window.removeEventListener("pk:lock",syncLock);motion.removeEventListener?.("change",sync);connection?.removeEventListener?.("change",sync);window.removeEventListener("pagehide",cleanup);}};
    window.addEventListener("pagehide",cleanup);
  }catch(e){console.warn("Shared preview host unavailable; transition adapter may use its labelled fallback.");}
  await import("../transitions/adapter/boot.mjs");
}
