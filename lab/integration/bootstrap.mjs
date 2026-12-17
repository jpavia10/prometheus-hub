/* The lab keeps Grok's complete adapter. The production trial mounts only
   the shared world and native atlas navigation through this same boot path. */
import {bootAtlas} from "./city-host.mjs";
if(document.documentElement.hasAttribute("data-ptx-candidate")){
  try { bootAtlas(); } catch { console.warn("Shared preview unavailable"); }
  await import("../transitions/adapter/boot.mjs");
}
