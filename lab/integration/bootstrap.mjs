/* Explicit isolated lab only; no production opt-in or persistent flags. */
import {createIntegrationHost} from "./host.mjs";
if(document.documentElement.hasAttribute("data-ptx-candidate")){
  let storage=null;try{storage=window.localStorage;}catch{}
  try{
    const motion=matchMedia("(prefers-reduced-motion: reduce)"),connection=navigator.connection;
    const host=createIntegrationHost({target:window,doc:document,storage,reducedMotion:motion.matches,saveData:!!connection?.saveData});
    const sync=()=>host.setAccessibility({reducedMotion:motion.matches,saveData:!!connection?.saveData});
    motion.addEventListener?.("change",sync);connection?.addEventListener?.("change",sync);
    const cleanup=e=>{if(!e.persisted){motion.removeEventListener?.("change",sync);connection?.removeEventListener?.("change",sync);window.removeEventListener("pagehide",cleanup);}};
    window.addEventListener("pagehide",cleanup);
  }catch(e){console.warn("Shared preview host unavailable; transition adapter may use its labelled fallback.");}
  await import("../transitions/adapter/boot.mjs");
}
