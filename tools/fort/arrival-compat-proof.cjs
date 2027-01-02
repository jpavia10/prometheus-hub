// Check the playable opening with the same viewport and sampling window on
// both revisions. The site is chosen via the real confirmation button.
const assert=require("node:assert/strict"),{chromium}=require("playwright"),fs=require("node:fs");
const name=process.argv[2]||"stores",dir=process.env.FORT_EVIDENCE||"evidence";
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
    "--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",e=>{if(e.type()==="error")errors.push(e.text().slice(0,220))});
  const snap=async k=>p.screenshot({path:dir+"/"+name+"-phone-"+k+".jpg",quality:90});
  try{
    await p.goto((process.env.FORT_URL||"http://127.0.0.1:8787")+"/pillars/mythos/fort/?keep&crew&hour=15&season=summer",{waitUntil:"domcontentloaded"});
    await p.waitForFunction(()=>window.__fortReady,null,{timeout:95000});
    await p.locator("#boot").waitFor({state:"detached"});
    const button=p.getByRole("button",{name:/^Make camp$/i});
    if(!await button.count())throw Error(await p.locator("body").innerText());
    const hud=async()=>p.evaluate(()=>{
      const stores=document.querySelector("#stores");
      const read=()=>[...stores.querySelectorAll("b")].map(c=>c.textContent);
      return {label:stores.dataset.founding,values:read(),width:stores.getBoundingClientRect().width,
        blocked:[...stores.querySelectorAll("button")].some(q=>q.disabled),
        clips:[...stores.querySelectorAll("b")].some(c=>c.scrollWidth>c.clientWidth+1)};
    });
    const choosing=await hud();
    await snap("choice");
    await button.first().click();
    const state=await p.evaluate(()=>{
      const f=__fort,{S,C}=f,R=C.R,o=R.opening;
      const step=()=>{R.step(.1);if(R.events.length)C.frame(0,0);};
      for(let i=0;i<2000&&o.phase!=="unloading_and_building";i++)step();
      if(o.phase!=="unloading_and_building")throw Error(o.phase);
      f.hold(15);
      window.shot=frac=>{
        const target=frac*o.plan.T;
        for(let i=0;i<5000&&o.phase==="unloading_and_building"&&(frac===1||o.journey.unloadTime<target);i++)step();
        S.directArrival?.();C.count();f.draw();
        return {phase:o.phase,at:o.journey.unloadTime,total:o.plan.T,folk:R.folk,plots:S.land.plots.map(q=>q.owner)};
      };
      return window.shot(.33);
    });
    console.log(name,state);
    const landed=await hud();
    console.log("stores",choosing,landed);
    await snap("unload");
    const timing=await p.evaluate(async()=>{
      const s=__fort.S,gl=s.renderer.getContext(),buf=new Uint8Array(4),samples=[];
      for(let i=0;i<45;i++){
        await new Promise(requestAnimationFrame);
        const t=performance.now();
        __fort.C.R.step(.1);s.directArrival?.();__fort.draw();
        gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
        if(i>=5)samples.push(performance.now()-t);
      }
      const sorted=samples.slice().sort((a,b)=>b-a);
      return {samples,worst5:(sorted[0]+sorted[1])/2,calls:s.stats.calls,triangles:s.stats.tris};
    });
    const tents=await p.evaluate(()=>window.shot(.72));
    await snap("tents");
    const end=await p.evaluate(()=>window.shot(1));
    assert.equal(end.phase,"camp_complete");assert.equal(end.folk,9);
    assert.deepEqual(end.plots,["joseph"]);assert.deepEqual(errors,[]);
    const town=await hud();
    console.log("town",town);
    if(name.includes("stores")){
      assert.equal(choosing.label,"On the wagons");
      assert.equal(choosing.values.at(-1),"9");assert.ok(choosing.blocked);
      assert.equal(landed.label,"Camp stockpile");assert.equal(landed.values.at(-1),"9");
      assert.ok(landed.values.slice(0,-1).some(n=>+n>0));
      assert.ok(!landed.clips && !choosing.clips);
      assert.equal(town.label,undefined);assert.ok(!town.blocked);
      assert.equal(town.values.at(-1),"9");
    }
    await snap("camp");
    fs.writeFileSync(dir+"/"+name+"-phone-opening.json",JSON.stringify({state,tents,end,timing,errors,choosing,landed,town},null,2));
    console.log("PASS",name,end.phase,timing.worst5);
  }catch(e){console.log(errors);await snap("failure").catch(()=>{});throw e;}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
