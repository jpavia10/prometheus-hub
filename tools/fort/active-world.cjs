// Serve the checkout on localhost:8787 and run with Playwright installed.
// Commands: launch | survey before | survey after | trip rivergate | trip lantern_vale desktop | live rivergate | recovery
// Only the survey deliberately hides the HUD. Only recovery injects a damaged save.
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
const [task,name,size]=process.argv.slice(2),root="http://127.0.0.1:8787/pillars/mythos/fort/";
const dir=process.env.FORT_EVIDENCE||"evidence";
fs.mkdirSync(dir,{recursive:true});
const out=(file,value)=>fs.writeFileSync(dir+"/"+file+".json",JSON.stringify(value,null,2));
const ready=async p=>{
  await p.waitForFunction(()=>window.__fortReady||document.querySelector("#retry")?.hidden===false,null,{polling:200,timeout:95000});
  if(!await p.evaluate(()=>window.__fortReady))throw Error(await p.locator("#bootline").innerText());
};
const snap=async(p,file)=>{
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:dir+"/"+file+".jpg",quality:84});
};
const stats=p=>p.evaluate(()=>{
  const f=window.__fort,{S,W,C:{R}}=f,g=W.campaign,L=S.land;
  return {ms:performance.now(),plots:L.plots.map(p=>p.owner),towns:Object.entries(W.towns).map(([k,v])=>[k,v.length]),
    phase:R.opening.phase,active:g?.active,site:R.opening.selectedSite?.x,hero:R.hero.m.id,away:R.hero.m.abroad,
    time:R.t,sim:W.inactiveCost,left:g?.remaining,order:g?.state.order?.phase,gold:R.res.gold,day:g?.foreign.get("rivergate").c.day,
    log:g?.state.chronicle.map(x=>x.event),crossing:W.lastCrossing?.ms,heap:performance.memory.usedJSHeapSize,
    memory:S.renderer.info.memory,atlasBytes:L.tiles.byteLength+L.fields.byteLength+L.far.byteLength,
    bad:f.C.bad,cam:S.cam,crews:[...f.C.T.crews].filter(([k,v])=>v.n).map(([k,v])=>[k,v.n])};
});
async function launch(p){
  await p.goto(root,{waitUntil:"domcontentloaded"});
  await p.getByRole("button",{name:/Start new fort/}).click();
  await p.getByRole("button",{name:/Skip/}).first().click({timeout:15000}).catch(()=>{});
  await ready(p);
  const a=await stats(p);
  assert.deepEqual(a.plots,["joseph"]);assert.equal(a.phase,"site_selection");assert.deepEqual(a.towns,[["joseph",0]]);
  await snap(p,"launch-phone");out("launch-phone",a);
}
async function survey(p,file,mobile){
  await p.goto(root+"?keep&crew&hour=15&season=summer",{waitUntil:"domcontentloaded"});await ready(p);
  const load=await stats(p);
  await p.evaluate(()=>{
    const f=window.__fort,s=f.S;s.directArrival=null;delete document.body.dataset.arrival;
    for(const b of document.querySelectorAll("body > :not(#view)"))b.style.setProperty("visibility","hidden","important");
    Object.assign(s.cam,{x:2500,y:2500,z:Math.min(innerWidth,innerHeight)/5600,yaw:-.55,turn:0,pitch:.75});
    s.hour=15;s.view();f.C.T.draw(null,0);s.frame(0);
  });
  await snap(p,file);
  const samples=await p.evaluate(async n=>{
    const s=__fort.S,gl=s.renderer.getContext(),buf=new Uint8Array(4),times=[];
    for(let i=0;i<n+5;i++){
      await new Promise(requestAnimationFrame);
      const t=performance.now();s.cam.x=2500+50*Math.sin(i*.14);s.view();s.frame(1/60);
      gl.readPixels(2,2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      if(i>=5)times.push(performance.now()-t);
    }
    return times;
  },mobile?60:40);
  const ordered=samples.slice().sort((a,b)=>b-a);
  const tail=ordered.slice(0,Math.ceil(samples.length*.05)),worst5=tail.reduce((a,b)=>a+b)/tail.length;
  console.log(file,{ms:load.ms,heap:load.heap,plots:load.plots,worst5});
  return {load,after:await stats(p),worst5,p95:ordered[tail.length],samples};
}
async function run(){
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--enable-precise-memory-info"]});
  try{
    for(const mobile of task==="survey"&&!size?[true,false]:[size!=="desktop"]){
      const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
      const errors=[],world=[],file=name+"-"+(mobile?"phone":"desktop");
      p.on("request",r=>{if(r.url().includes("/world/"))world.push(r.url().split("/").pop())});
      p.on("pageerror",e=>{errors.push(e.message);console.error(e.stack?.slice(0,400));});
      p.on("console",m=>{if(m.type()==="error"){console.error(m.text().slice(0,160));errors.push(m.text().slice(0,160));}});
      p.setDefaultTimeout(75000);
      try{
        if(task==="launch")await launch(p);
        else if(task==="survey")out(file,{...await survey(p,file,mobile),world,errors});
        else if(task==="trip"||task==="live")await trip(p,task==="live"?"live-"+file:file);
        else if(task==="recovery")await recovery(p);
        else throw Error("unknown command");
        assert.deepEqual(errors,[]);if(name!=="before")assert.deepEqual(world,[]);
        console.log("PASS",task,file);
      }catch(e){await snap(p,"failure-"+task).catch(()=>{});throw e;}
      finally{await p.close();}
    }
  }finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});

async function tick(p,seconds){
  return p.evaluate(n=>{
    const {C,W}=__fort,t=performance.now();
    if(W.simulate){W.simulate(n);W.refresh();}
    else {
      while(n>.001){const d=Math.min(n,1.5);C.R.advance(d);n-=d;}
      W.advanceKingdoms();
    }
    return performance.now()-t;
  },seconds);
}
async function cross(p){
  const time=await p.evaluate(()=>{const g=__fort.W.campaign;return g.remaining-g.passage.duration/2+1;});
  await Promise.all([p.waitForEvent("domcontentloaded"),tick(p,time).catch(e=>{
    if(!e.message.includes("context was destroyed"))throw e;
  })]);await ready(p);
}
async function trip(p,file){
  const evidence=[];
  const record=async stage=>{
    const state={stage,...await stats(p)};
    console.log(stage,state.active,state.time,state.order,state.gold,state.crossing);
    evidence.push(state);
    assert.deepEqual(state.plots,[state.active]);assert.ok(!state.bad);
    return state;
  };
  if(task==="live")await launch(p);
  else {await p.goto(root+"?keep&crew&hour=15&season=summer",{waitUntil:"domcontentloaded"});await ready(p);}
  const initial=await record("new");
  assert.equal(initial.phase,"site_selection");
  await p.evaluate(()=>{
    const f=__fort,{C,W}=f,R=C.R,op=R.opening;
    const a=op.previewSite;
    if(!op.confirmCampSite(a.x,a.y).ok)throw Error("site refused");
    const run=phase=>{
      for(let i=0;i<4000&&op.phase!==phase;i++)R.step(.1);
      if(op.phase!==phase)throw Error(op.phase);
    };
    run("unloading_and_building");C.S.directArrival?.();f.draw();
    run("camp_complete");C.S.directArrival?.();W.advanceKingdoms();C.keep();f.draw();
  });
  const camp=await record("camp");
  assert.equal(camp.phase,"camp_complete");assert.equal(camp.gold,25);
  await snap(p,"camp-"+file);
  await tick(p,5);
  await p.getByRole("button",{name:"Atlas",exact:true}).click({timeout:18000});
  await p.getByRole("button",{name:"Town news",exact:true}).click();
  const row=p.locator("#sheet .van").first();
  await row.waitFor({timeout:10000});
  assert.doesNotMatch(await row.innerText(),/Claude|Gemini|ChatGPT|Grok|Sebastian|Tribute/i);
  await row.click();
  assert.ok(await p.locator("#kingdom-atlas").isVisible());
  await p.locator("#kingdom-atlas").getByRole("button",{name:"Close",exact:true}).click();
  await p.getByRole("button",{name:"Atlas",exact:true}).click({timeout:14000});
  await p.selectOption("#kingdom-atlas select",name);
  await snap(p,"atlas-"+file);
  assert.equal(await p.evaluate(()=>Object.keys(__fort.W.campaign.state.visits).length),0);
  await p.getByRole("button",{name:/Trade visit/}).click();
  await tick(p,4);await p.evaluate(()=>__fort.draw());
  const departing=await record("depart");
  assert.equal(departing.order,"purse");
  await snap(p,"route-"+file);
  await cross(p);
  const crossing=await record("border");
  assert.equal(crossing.active,name);
  const seconds=crossing.left+1;
  const inactiveMs=await tick(p,seconds);
  await tick(p,.1);
  const visit=await record("visit");
  assert.equal(visit.order,"bought");assert.equal(visit.away,true);
  await snap(p,"capital-"+file);
  await p.getByRole("button",{name:"Walk"}).click();
  const at=()=>p.evaluate(()=>__fort.S.eye.at.slice());
  const from=await at();await p.keyboard.down("w");
  await p.evaluate(()=>__fort.W.refresh(.1));await p.keyboard.up("w");
  assert.notDeepEqual(await at(),from);
  await snap(p,"walk-"+file);
  await p.getByRole("button",{name:"Above"}).click();await tick(p,.1);
  await p.reload({waitUntil:"domcontentloaded"});await ready(p);
  const resumed=await record("resumed");
  assert.equal(resumed.order,"bought");assert.equal(resumed.active,name);
  assert.equal(resumed.gold,visit.gold);
  await p.getByRole("button",{name:"Return home"}).click();await cross(p);
  const back=await record("home border");
  await tick(p,back.left+1);await p.evaluate(()=>__fort.draw());
  const returned=await record("returned");
  assert.equal(returned.active,"joseph");assert.equal(returned.away,false);assert.equal(returned.order,"landing");
  assert.equal(returned.hero,camp.hero);assert.equal(returned.site,camp.site);assert.equal(returned.phase,"camp_complete");
  assert.equal(returned.cam.x,camp.cam.x);assert.equal(returned.cam.y,camp.cam.y);
  assert.ok(returned.time>visit.time&&returned.day>visit.day);
  await p.waitForTimeout(500);await snap(p,"home-"+file);
  await tick(p,13);await tick(p,.1);
  const end=await record("unloaded");
  assert.equal(end.order,undefined);
  assert.deepEqual(end.log,["left-home","visited","left-capital","returned","unloaded"]);
  out("journey-"+file,{seconds,inactiveMs,evidence});
}
async function recovery(p){
  await p.addInitScript(()=>{
    if(!location.search)localStorage.setItem("ph.fort.campaign.home.current","{damaged");
  });
  await p.goto(root);await p.locator("#campaign-recovery").waitFor();
  const value=await p.locator("#campaign-recovery a[download]").evaluate(async a=>(await fetch(a.href)).text());
  assert.equal(value,"{damaged");
  await p.locator('#campaign-recovery a[href="?campaign=second"]').click();
  await p.getByRole("button",{name:/Start new fort/}).waitFor();
  assert.equal(await p.evaluate(()=>localStorage.getItem("ph.fort.campaign.home.current")),"{damaged");
}
