/* Explicit same-origin review seam for three actual applications.
   No production page includes this module. A test/review host must first
   mark the real document data-ptx-app-preview; other paths stay neutral.
   One host per document; no persisted preview flags or competing runtime. */
import { previewAppId, interiorUnlocked } from "../transitions/adapter/interior-lifecycle.mjs";
const ROOT = new URL("../../", import.meta.url);
const id = typeof window !== "undefined" && document.documentElement.hasAttribute("data-ptx-app-preview") ?
  previewAppId(location.pathname, ROOT.pathname) : null;
if (id && !window.__ptxAdapter) {
  try {
    if (!window.PrometheusRuntime) {
      const [{createIntegrationHost}, {getSceneProfile}] = await Promise.all([
        import("./host.mjs"), import("../../city-atlas/atmosphere/catalog.mjs")
      ]);
      let storage=null;
      try { storage=window.localStorage; } catch {}
      const mayRead=()=>!!storage&&interiorUnlocked(window,document);
      const motion=matchMedia("(prefers-reduced-motion: reduce)"), connection=navigator.connection;
      const host=createIntegrationHost({target:window,doc:document,storage,mayRead,reducedMotion:motion.matches,saveData:!!connection?.saveData});
      const sync=()=>host.setAccessibility({reducedMotion:motion.matches,saveData:!!connection?.saveData});
      let last=null;
      const project=()=>{
        const next=mayRead();
        if(next===last)return;
        last=next;host.refresh();host.setSceneProfile(next?getSceneProfile(id):null);
      };
      const observer=new MutationObserver(project);observer.observe(document.body,{childList:true});
      const onStorage=e=>{if(e.key===null||e.key==="prometheus.lock.hash"||e.key==="prometheus.lock.open")project();};
      addEventListener("pk:lock",project);addEventListener("storage",onStorage);
      motion.addEventListener?.("change",sync);connection?.addEventListener?.("change",sync);
      addEventListener("pagehide",function cleanup(e){if(!e.persisted){
        observer.disconnect();removeEventListener("pk:lock",project);removeEventListener("storage",onStorage);
        motion.removeEventListener?.("change",sync);connection?.removeEventListener?.("change",sync);
        removeEventListener("pagehide",cleanup);host.dispose();
      }});
      project();
    }
  }catch{console.warn("Isolated application host unavailable; room/transition fallback stays silent.");}
  const boot = await import("../transitions/adapter/boot.mjs");
  await boot.startAdapter();
}
