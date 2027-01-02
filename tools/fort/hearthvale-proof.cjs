// Run the same route against both checkouts served on 127.0.0.1:8787.
// node tools/fort/hearthvale-proof.cjs before|after [phone|desktop]
// No seeded save or custom artwork. Fixed summer light and a deterministic
// camera for the matched field shots. The Atlas and sunset use the real UI.
const {chromium}=require("playwright");
const fs=require("node:fs"), assert=require("node:assert/strict");
const [tag,screen]=process.argv.slice(2);
const dir=process.env.FORT_EVIDENCE||"evidence";
fs.mkdirSync(dir,{recursive:true});
const repo=(process.env.FORT_URL||"http://127.0.0.1:8787")+"/pillars/mythos/fort/";
async function compare(browser,mobile){
  const name=tag+"-"+(mobile?"phone":"desktop");
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const errors=[],requests=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,120))});
  p.on("request",r=>{if(r.url().includes("/world/"))requests.push(r.url())});
  p.setDefaultTimeout(95000);
  const snap=async label=>{
    await p.evaluate(()=>document.fonts.ready);
    await p.screenshot({path:dir+"/"+name+"-"+label+".jpg",quality:89});
  };
  const button=text=>p.getByRole("button",{name:text,exact:true});
  try{
    await p.goto(repo+"?keep&crew&hour=15&season=summer",{waitUntil:"domcontentloaded"});
    await p.waitForFunction(()=>window.__fortReady,null,{polling:200});
    if(tag==="clearing"||tag==="old-clearing"){
      await p.locator("#boot").waitFor({state:"detached"});
      await p.evaluate(()=>__fort.draw());
      await snap("choice");
      console.log(name,await p.evaluate(()=>({...__fort.S.cam,phase:__fort.C.R.opening.phase})));
      if(tag==="clearing")assert.deepEqual(errors,[]);
      return;
    }
    const start=await p.evaluate(()=>{
      const f=__fort,{W,S,C}=f,R=C.R,o=R.opening;
      if(!o.confirmCampSite(o.previewSite.x,o.previewSite.y).ok)throw Error("Invalid clearing");
      for(const target of ["unloading_and_building","camp_complete"]){
        for(let i=0;i<4000&&o.phase!==target;i++)R.step(.1);
        if(o.phase!==target)throw Error(o.phase);
        S.directArrival?.();f.draw();
      }
      W.advanceKingdoms();C.keep();f.draw();
      return {id:W.index.hash,active:W.campaign.active,plots:S.land.plots.map(q=>q.owner),
        site:o.selectedSite,folk:R.folk,phase:o.phase,saved:!C.bad};
    });
    assert.equal(start.folk,9);assert.equal(start.saved,true);
    assert.deepEqual(start.plots,["joseph"]);
    console.log(name,start.id,start.phase);
    await button("Atlas").click();
    await snap("atlas");
    const mill=await button("Mill bank").count();
    if(tag!=="before")assert.equal(mill,1);
    if(mill){
      await button("Mill bank").click();
      const spot=await p.evaluate(()=>[__fort.S.cam.x,__fort.S.cam.y]);
      assert.deepEqual(spot,[2419,2460]);
      await button("Atlas").click();
    }
    await button("Southwest dusk").click();
    await p.evaluate(()=>__fort.draw());
    await snap("dusk");
    await button("Return to the map").click();
    await p.waitForFunction(()=>!document.body.hasAttribute("data-lookout"));
    if(tag==="orders"){
      await work(p,snap,button);
      assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
      console.log("PASS",name,"forester");
      return;
    }
    await p.evaluate(()=>{
      const s=__fort.S;
      for(const b of document.querySelectorAll("body > :not(#view)"))b.style.setProperty("visibility","hidden","important");
      __fort.hold(15);
      window.pose=(x,y,z,yaw)=>{
        Object.assign(s.cam,{x,y,z,yaw,turn:0});
        s.view();__fort.C.T.draw(__fort.C.R,0);s.frame(0);
      };
    });
    if(tag==="saplings"||tag==="old-saplings"){
      await growth(p,snap,name,mobile);
      assert.deepEqual(errors,[]);
      return;
    }
    const views=[["woods",2497,2498,mobile?6.9:10.5,.42],
      ["mill",2412,2460,mobile?9:13,-.37],["harbor",2498,2716,mobile?7:10,.63]];
    let measure;
    for(const [label,...pose] of views){
      await p.evaluate(args=>window.pose(...args),pose);
      await snap(label);
      if(label!=="woods")continue;
      measure=await p.evaluate(async([x,y,z,yaw])=>{
        const s=__fort.S,gl=s.renderer.getContext(),buf=new Uint8Array(4),times=[];
        for(let i=0;i<45;i++){
          await new Promise(requestAnimationFrame);
          const t=performance.now();
          window.pose(x+4*Math.sin(i*.17),y,z,yaw);
          gl.readPixels(2,2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
          if(i>=5)times.push(performance.now()-t);
        }
        const sorted=times.slice().sort((a,b)=>b-a);
        return {samples:times,worst5:(sorted[0]+sorted[1])/2,p95:sorted[2],
          heap:performance.memory.usedJSHeapSize,geometry:s.renderer.info.memory,draw:{calls:s.stats.calls,triangles:s.stats.tris}};
      },pose);
    }
    const report={viewport,start,millShortcut:!!mill,views,measure,errors,requests};
    fs.writeFileSync(dir+"/"+name+"-field.json",JSON.stringify(report,null,2));
    assert.deepEqual(requests,[]);
    if(tag!=="before")assert.deepEqual(errors,[]);
    console.log(name,measure.worst5,"ms",errors);
  }catch(e){
    console.log(errors);
    await snap("failure").catch(()=>{});
    throw e;
  }finally{await p.close();}
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
    "--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist","--enable-precise-memory-info"]});
  try{for(const mobile of screen?[screen==="phone"]:[true,false])await compare(b,mobile);}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

// Isolated phone interaction check. Set up one forester via the build
// helper. Let a real lumber crew take the tree. Drive both player actions.
async function work(p,snap,button){
  const spot=await p.evaluate(async()=>{
    const f=__fort,R=f.C.R;
    const {footFor}=await import("./js/pieces.js");
    const b={id:"forester-test",type:"forester",level:1,x:2520,y:2478,
      rotation:0,owner:"joseph",placed_by:"joseph",placed_at:new Date().toISOString(),foot:footFor("forester")};
    const lumber={...b,id:"sawmates",type:"lumber",x:2513,y:2480,foot:footFor("lumber")};
    f.lay([lumber]);
    for(let n=0;n<2700 && !R.fellers.W.cut.size;n++)R.step(.1);
    if(!R.fellers.W.cut.size)throw Error("The lumber crew did not fell a tree");
    f.lay([b]);
    for(let n=0;n<3000&&R.works[b.id];n++)R.step(.1);
    if(R.works[b.id]||!f.mine.get(b.id))throw Error("Unfinished forester "+JSON.stringify(R.works[b.id]));
    const w=R.fellers.W;
    f.goTo(b.x,b.y,26);f.choose(b);f.draw();
    for(let y=2460;y<2500;y++)for(let x=2506;x<2547;x++){
      if(w.allowed(x+.5,y+.5))return [x,y];
    }
    throw Error("No room");
  });
  console.log("house complete",spot);
  await snap("forester");
  await button("Plant a grove").click({timeout:8000});
  const xy=await p.evaluate(([x,y])=>{
    __fort.goTo(x,y,24);__fort.draw();return __fort.tileScreen(x,y);
  },spot);
  await snap("planting");
  await p.touchscreen.tap(...xy);
  const orders=await p.evaluate(()=>[...__fort.C.R.fellers.W.orders.values()]);
  assert.ok(orders.some(t=>t.x===spot[0]+.5&&t.y===spot[1]+.5),"missing planting order");
  const stamp=await p.evaluate(()=>{
    const f=__fort,R=f.C.R,F=R.fellers,w=F.W,b=f.mine.get("forester-test");
    const t=[...w.cut.keys()].map(k=>w.tree(k)).find(t=>t&&F.within(b,t.x,t.y));
    if(!t)throw Error("No stump in range of the house");
    f.goTo(t.x,t.y,30);f.wood(t.x,t.y);f.draw();
    return {key:t.key,orders:w.orders.size};
  });
  await button("Remove nearest stump").click({timeout:8000});
  await snap("removal");
  assert.ok(await button("Cancel stump removal").isVisible());
  const result=await p.evaluate(({key})=>{
    const f=__fort,R=f.C.R,w=R.fellers.W;
    f.choose(null);
    for(let n=0;n<3600&&w.orders.size;n++)R.step(.1);
    for(let n=0;n<2100&&![...w.expanded.values()].some(t=>!t.planted);n++)R.step(.1);
    f.C.keep();f.draw();
    return {orders:w.orders.size,tree:!!w.tree(key),newTrees:[...w.expanded.values()].filter(t=>t.planted).length,
      wild:[...w.expanded.values()].filter(t=>!t.planted).length,cleared:w.cleared.size,saved:!f.C.bad};
  },stamp);
  console.log(result);
  assert.equal(result.orders,0);assert.equal(result.tree,false);
  assert.ok(result.newTrees===orders.length&&result.wild>0&&result.cleared===1&&result.saved);
  await p.reload({waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>window.__fortReady,null,{polling:200});
  assert.ok(await p.evaluate(({key})=>{
    const w=__fort.C.R.fellers.W;
    const trees=[...w.expanded.values()];
    return !w.tree(key)&&w.cleared.size===1&&!w.orders.size&&trees.some(t=>t.planted)&&trees.some(t=>!t.planted);
  },stamp));
  fs.writeFileSync(dir+"/orders-phone.json",JSON.stringify({spot,orders,stamp,result,reloaded:true},null,2));
}
// A controlled visual fixture. Same save clock and trees across builds.
// Left to right: oak, birch, pine. Growth advances down the screen.
// Actual planting/clearing and reload are exercised separately by "orders".
async function growth(p,snap,name,mobile){
  const state=await p.evaluate(async(mobile)=>{
    const {SELF}=await import("./js/woods.js");
    const {S,C}=__fort,W=C.R.fellers.W,now=Date.now();
    const anchor=[2494,2496],kinds=["oak","birch","pine"],ages=[.22,.40,.61,1];
    const sample=[];
    for(let j=0;j<ages.length;j++)for(let i=0;i<kinds.length;i++){
      const x=anchor[0]+(i-1)*2.1,y=anchor[1]+(j-1.5)*4;
      const born=now-SELF*((ages[j]-.18)/.82)**1.25;
      const t=W.sprout(x,y,kinds[i],2.7,born,true);
      sample.push([t.k,t.x,t.y,+W.grown(t.key,now).toFixed(2)]);
    }
    S.regrow();
    const pose=[anchor[0],anchor[1]-1.35,mobile?61:72,0];
    window.pose(...pose);
    const a=S.B.tree.list;
    let juveniles=0;
    for(let i=0;i<a.n;i++)if(a.B[i*4]>=16)juveniles++;
    return {sample,pose,juveniles,atlas:S.cards.tCardN.image.width};
  },mobile);
  await snap("summer");
  const measure=await p.evaluate(async pose=>{
    const s=__fort.S,r=s.renderer,gl=r.getContext(),buf=new Uint8Array(4),times=[];
    const [x,y,z,yaw]=pose;
    for(let i=0;i<45;i++){
      await new Promise(requestAnimationFrame);
      const t=performance.now();
      window.pose(x+.25*Math.sin(i*.17),y,z,yaw);
      gl.readPixels(2,2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      if(i>=5)times.push(performance.now()-t);
    }
    const sorted=times.slice().sort((a,b)=>b-a);
    return {samples:times,worst5:(sorted[0]+sorted[1])/2,p95:sorted[2],
      heap:performance.memory.usedJSHeapSize,geometry:r.info.memory,draw:{calls:s.stats.calls,triangles:s.stats.tris}};
  },state.pose);
  await p.evaluate(pose=>{
    const s=__fort.S;
    s.setSeason("winter",true);s.dirty=true;window.pose(...pose);
  },state.pose);
  await snap("winter");
  console.log(name,state.juveniles,measure.worst5,measure.geometry,measure.draw);
  fs.writeFileSync(dir+"/"+name+"-growth.json",JSON.stringify({state,measure},null,2));
  if(tag==="saplings")assert.equal(state.juveniles,9);
}
