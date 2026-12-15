import test from "node:test";
import assert from "node:assert/strict";
import {scenePolicy,attachCityScene,presentationView} from "../../lab/integration/city-scene.mjs";
test("only actual public scene profiles can mount",()=>{
 for(const id of ["city","hearth-district","hearth","observatory"])assert.equal(scenePolicy(id).mount,true);
 for(const id of ["titan","midas","continuity","interior:hearth","bogus"])assert.equal(scenePolicy(id).mount,false);
 assert.equal(scenePolicy("city",false).mount,false);
});

function fixture(mount){
 const root={dataset:{},children:[],querySelector(){return null;},insertBefore(n){n.parent=this;this.children.push(n);}};
 root.ownerDocument={createElement(){return {dataset:{},style:{},children:[],setAttribute(){},append(...n){this.children.push(...n);},remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}};}};
 let view={id:"city",show:true},allowed=true,reads=0,broken=false;
 const host={runtime:{world:{},interactions:{engine:{activateScene(){}}}},setSceneProfile(){},setGovernorTier(){}};
 const attach=attachCityScene({host,root,readView:()=>{reads++;if(broken)throw Error("camera");return view;},mayRead:()=>allowed,mount});
 return {root,attach,view:v=>{view=v;},permission:v=>{allowed=v;},breakView:()=>{broken=true;},reads:()=>reads};
}
const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
const handle=()=>({dispose(){},pause(){},resume(){},project(){}});
test("failed mount is not retried on every pan; re-entry permits a new attempt",async()=>{
 let calls=0;const f=fixture(()=>{calls++;return Promise.reject(Error("canvas unavailable"));});
 f.attach.project();await settle();assert.equal(calls,1);assert.equal(f.root.dataset.sharedAtmosphere,"unavailable");
 for(let i=0;i<30;i++)f.attach.project();await settle();assert.equal(calls,1);assert.equal(f.root.children.length,0);
 f.view({id:"hearth",show:true});f.attach.project();await settle();assert.equal(calls,2);
 f.view({id:"city",show:true});f.attach.project();await settle();assert.equal(calls,3);f.attach.dispose();
});
test("lock closes before camera read, late mounts are disposed, protected scenes stay neutral",async()=>{
 let resolve,disposed=0;const f=fixture(()=>new Promise(r=>{resolve=r;}));
 f.attach.project();await settle();assert.equal(f.root.children.length,1);
 const before=f.reads();f.permission(false);f.attach.project();assert.equal(f.reads(),before);assert.equal(f.root.children.length,0);assert.equal(f.root.dataset.sharedAtmosphere,"locked");
 resolve({...handle(),dispose(){disposed++;}});await settle();assert.equal(disposed,1);
 f.permission(true);f.view({id:"titan",show:true});f.attach.project();assert.equal(f.root.children.length,0);assert.equal(f.root.dataset.sharedAtmosphere,"neutral");f.attach.dispose();
});
test("missing view or moving destination cannot leave stale atmosphere",async()=>{
 const f=fixture(()=>Promise.resolve(handle()));f.attach.project();await settle();assert.equal(f.root.dataset.sharedAtmosphere,"active");
 f.view({id:"hearth",show:false});f.attach.project();assert.equal(f.root.children.length,0);assert.equal(f.root.dataset.sharedAtmosphere,"paused");
 f.view({id:"hearth",show:true});f.attach.project();await settle();assert.equal(f.root.children.length,1);
 f.breakView();f.attach.project();assert.equal(f.root.children.length,0);assert.equal(f.root.dataset.sharedAtmosphere,"view-unavailable");f.attach.dispose();
});

test("foreground cinema and hidden document suppress background presentation without changing camera state",()=>{
 const original=Object.freeze({id:"city",show:true,view:Object.freeze({x:1,y:2,s:3})});
 let covering=false;const doc={hidden:false,querySelector:s=>covering&&s.includes(".ptx-overlay")?{}:null};
 const read=()=>original;
 assert.equal(presentationView(read,doc).show,true);
 covering=true;assert.equal(presentationView(read,doc).show,false);assert.equal(original.show,true);
 covering=false;doc.hidden=true;assert.equal(presentationView(read,doc).show,false);
 doc.hidden=false;assert.equal(presentationView(read,doc).show,true);
 assert.equal(presentationView(()=>null,doc),null);
});
test("a cinematic pauses one existing mount and resumes it without remounting",async()=>{
 let mounts=0,pauses=0,resumes=0;
 const f=fixture(()=>{mounts++;return Promise.resolve({...handle(),pause(){pauses++;},resume(){resumes++;}});});
 f.attach.project();await settle();const initialResumes=resumes;
 f.view({id:"city",show:false});f.attach.project();assert.equal(pauses,1);assert.equal(f.root.children[0].style.visibility,"hidden");assert.equal(f.root.dataset.sharedAtmosphere,"paused");
 f.view({id:"city",show:true});f.attach.project();assert.equal(mounts,1);assert.equal(resumes,initialResumes+1);assert.equal(f.root.children[0].style.visibility,"visible");f.attach.dispose();
});
test("permission loss before deferred mount cannot leave an active overlay or retry loop",async()=>{
 let mounts=0;const f=fixture(()=>{mounts++;return Promise.resolve(handle());});
 f.attach.project();f.permission(false);await settle();
 assert.equal(mounts,0);assert.equal(f.root.children.length,0);assert.equal(f.root.dataset.sharedAtmosphere,"locked");
 f.permission(true);f.attach.project();await settle();assert.equal(mounts,1);f.attach.dispose();
});
