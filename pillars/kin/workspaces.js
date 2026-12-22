/* Presentation only: reuse existing Kin sections and PK navigation/history.
   No storage, lineage reads, identity joins or writes. Not an authentication gate. */
(function(root){
"use strict";
const household=new Set(["kin-household","kin-circle"]);
function group(id){return household.has(id)?"household":typeof id==="string"&&id.startsWith("ln-")?"lineage":"other";}
root.KinWorkspace=Object.freeze({group});
if(typeof document==="undefined")return;
const nav=document.getElementById("kin-workspaces"),app=document.getElementById("app");
if(!nav||!app)return;
let last=Object.create(null),scheduled=false;
const modes=["household","lineage","other"];
const tabs=()=>[...app.querySelectorAll(".pk-tabs [role=tab][aria-controls]")];
function sync(){
 scheduled=false;
 const list=tabs();if(!list.length)return;
 for(const tab of list){const g=group(tab.getAttribute("aria-controls"));if(tab.dataset.kinGroup!==g)tab.dataset.kinGroup=g;}
 const active=list.find(t=>t.getAttribute("aria-selected")==="true");
 if(!active)return;
 const mode=group(active.getAttribute("aria-controls"));
 last[mode]=active.getAttribute("aria-controls");
 if(document.body.dataset.kinMode!==mode)document.body.dataset.kinMode=mode;
 for(const btn of nav.querySelectorAll("[data-mode]")){
  const g=btn.dataset.mode,on=g===mode,available=list.some(t=>t.dataset.kinGroup===g);
  if(btn.getAttribute("aria-pressed")!==String(on))btn.setAttribute("aria-pressed",String(on));
  if(btn.hidden===available)btn.hidden=!available;
 }
 const desc=nav.querySelector("[data-mode-description]");
 const value=mode==="household"?"The next two weeks, your dates and the people at home. All of it stays on this phone.":mode==="lineage"?"The family tree, its sources and what is still open.":"Everything else that was here.";
 if(desc&&desc.textContent!==value)desc.textContent=value;
}
function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(sync);}}
nav.addEventListener("click",e=>{
 const btn=e.target.closest("[data-mode]");if(!btn||!modes.includes(btn.dataset.mode))return;
 const list=tabs().filter(t=>group(t.getAttribute("aria-controls"))===btn.dataset.mode);
 const next=list.find(t=>t.getAttribute("aria-controls")===last[btn.dataset.mode])||list[0];
 if(next){next.click();sync();}
});
app.addEventListener("keydown",e=>{
 const tab=e.target.closest(".pk-tabs [role=tab]");if(!tab)return;
 if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
 const list=tabs().filter(t=>group(t.getAttribute("aria-controls"))===group(tab.getAttribute("aria-controls")));
 if(!list.length)return;const at=list.indexOf(tab);
 const i=e.key==="Home"?0:e.key==="End"?list.length-1:e.key==="ArrowRight"?(at+1)%list.length:(at-1+list.length)%list.length;
 e.preventDefault();e.stopImmediatePropagation();list[i].click();list[i].focus();sync();
},true);
const observer=new MutationObserver(queue);
function start(){
 // The lineage module mounts the album on DOMContentLoaded. Keep the switch
 // above it, even when the household scripts finish first on a slow connection.
 const wall=document.querySelector(".shell > .kin-wall");
 if(wall && nav.nextElementSibling!==wall)nav.after(wall);
 observer.observe(app,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-selected","aria-controls"]});
 queue();
}
window.addEventListener("pagehide",()=>observer.disconnect());
window.addEventListener("pageshow",start);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
else start();
})(globalThis);
