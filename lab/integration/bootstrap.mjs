/* Explicit isolated lab only; no production opt-in or persistent flags. */
import {createIntegrationHost} from "./host.mjs";
if(document.documentElement.hasAttribute("data-ptx-candidate")){
  let storage=null;try{storage=window.localStorage;}catch{}
  try{
    createIntegrationHost({target:window,doc:document,storage,reducedMotion:matchMedia("(prefers-reduced-motion: reduce)").matches,saveData:!!navigator.connection?.saveData});
  }catch(e){console.warn("Shared preview host unavailable; transition adapter may use its labelled fallback.");}
  await import("../transitions/adapter/boot.mjs");
}
