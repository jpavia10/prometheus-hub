// Run against each served checkout using the same camera and opening.
// Submit a normal paid order and step the simulation between screenshots.
// Neither stock, construction progress nor workers are injected.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
const [tag="after",kind="street"]=process.argv.slice(2);
const dir=process.env.FORT_EVIDENCE||"evidence";
fs.mkdirSync(dir,{recursive:true});
const file=dir+"/"+tag+"-phone-"+kind;
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
    "--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",e=>{if(e.type()==="error")errors.push(e.text().slice(0,230))});
  const snap=async k=>p.screenshot({path:file+"-"+k+".jpg",quality:91});
  try{
    await p.goto((process.env.FORT_URL||"http://127.0.0.1:8787")+"/pillars/mythos/fort/?keep&crew&hour=15&season=summer",{waitUntil:"domcontentloaded"});
    await p.waitForFunction(()=>window.__fortReady,null,{timeout:95000});
    await p.locator("#boot").waitFor({state:"detached"});
    const start=await p.evaluate(kind=>{
      const f=__fort,{C,S}=f,R=C.R,o=R.opening;
      if(!o.confirmCampSite(o.previewSite.x,o.previewSite.y).ok)throw Error("No clearing");
      for(const target of ["unloading_and_building","camp_complete"]){
        for(let i=0;i<4500&&o.phase!==target;i++)R.step(.1);
        if(o.phase!==target)throw Error(o.phase);
        S.directArrival?.();f.draw();
      }
      f.hold(15);
      for(const b of document.querySelectorAll("body > :not(#view)"))b.style.setProperty("visibility","hidden","important");
      const plan=[[2491,2487],[2491,2488],[2491,2489],[2491,2490],[2492,2490],[2493,2490]];
      const batch=plan.map(([x,y],i)=>({type:kind,id:"test-strip-"+i,x,y,level:1,rotation:0,owner:"joseph",placed_by:"joseph",placed_at:new Date().toISOString()}));
      window.pathJob=batch;
      if(!f.lay(batch))throw Error("Order refused");
      const w=Object.values(R.works).find(q=>q.tiles?.[0].up[0]?.id===batch[0].id);
      if(!w)throw Error("No active job");
      window.job=w;
      window.pose=(pan=0)=>{
        Object.assign(S.cam,{x:2492.2+pan,y:2489.5,z:76,yaw:.34,turn:0});
        S.view();f.draw();
      };
      window.pose();
      return {plan,count:w.tiles.length,T:w.T,need:w.need,site:!!S.sites};
    },kind);
    assert.equal(start.count,6);
    if(kind==="street")assert.equal(start.need.stone,24);
    const stages=[];
    for(const at of [.15,.42,.68,.89,1]){
      const stage=await p.evaluate(at=>{
        const {C,mine}=__fort,R=C.R,w=window.job;
        const active=()=>Object.values(R.works).includes(w);
        let n=0;
        while(active()&&(at===1||w.t/w.T<at)&&n++<3200){R.step(.1);if(R.events.length)C.frame(0,0);}
        window.pose();
        return {at,t:w.t,T:w.T,hands:w.hands,complete:window.pathJob.filter(b=>mine.get(b.id)).length,
          active:active(),inProgress:__fort.roadsView().summary.roadTilesInProgress};
      },at);
      stages.push(stage);
      if(at<1)assert.ok(stage.inProgress===start.count&&stage.active&&stage.hands>0&&stage.t/stage.T>=at&&stage.complete===0,JSON.stringify(stage));
      else {assert.equal(stage.complete,start.count);assert.equal(stage.inProgress,0);}
      await p.evaluate(()=>window.pose());
      await snap(Math.round(at*100));
      if(at===.68)stage.timing=await p.evaluate(async()=>{
        const s=__fort.S,gl=s.renderer.getContext(),buf=new Uint8Array(4),samples=[];
        for(let i=0;i<45;i++){
          await new Promise(requestAnimationFrame);
          const t=performance.now();
          window.pose(.12*Math.sin(i*.17));
          gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
          if(i>=5)samples.push(performance.now()-t);
        }
        const sorted=samples.slice().sort((a,b)=>b-a);
        return {samples,worst5:(sorted[0]+sorted[1])/2,calls:s.stats.calls,triangles:s.stats.tris};
      });
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(file+".json",JSON.stringify({start,stages,errors},null,2));
    console.log("PASS",tag,kind,stages.at(-1).complete,stages[2].timing.worst5,"ms");
  }catch(e){console.log(errors);await snap("failure").catch(()=>{});throw e;}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
