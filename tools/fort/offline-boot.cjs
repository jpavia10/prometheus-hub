// Install only the standalone Fort worker in an empty browser context.
// Leave the game unopened until the network is cut.
const {chromium}=require("playwright");
const fs=require("node:fs"),assert=require("node:assert/strict");
const {spawn}=require("node:child_process"),{once}=require("node:events");
const name=process.argv[2]||"offline";
const dir=process.env.FORT_EVIDENCE||"evidence";
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
    "--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
  const server=spawn("python3",["-u","-m","http.server","0","--bind","127.0.0.1","--directory",process.argv[3]||"."],{stdio:["ignore","pipe","ignore"]});
  const done=once(server,"exit");
  try{
    const [message]=await once(server.stdout,"data");
    const port=String(message).match(/port (\d+)/)[1],root="http://127.0.0.1:"+port;
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    const seed=await context.newPage();
    const path="/pillars/mythos/fort/";
    await seed.goto(root+path+"fort.css");
    await seed.evaluate(async path=>{
      await navigator.serviceWorker.register("/sw.js",{scope:path});
      await navigator.serviceWorker.ready;
    },path);
    const install=await seed.evaluate(async path=>{
      const names=await caches.keys();
      const cache=await caches.open(names.find(n=>n.startsWith("ph-guest-game-")));
      return {entries:(await cache.keys()).length,garrison:!!(await cache.match(path+"js/garrison-counts.js"))};
    },path);
    console.log("installed",install);
    await seed.close();
    server.kill();
    await done;
    await assert.rejects(fetch(root+path+"fort.css"));
    await context.setOffline(true);
    const p=await context.newPage(),faults=[],missing=[];
    p.on("requestfailed",r=>{if(/\.(js|json)($|\?)/.test(r.url()))missing.push(r.url().split('/').pop())});
    p.on("pageerror",e=>faults.push(e.message));
    await p.goto(root+path+"?keep&crew&hour=15&season=summer",{waitUntil:"domcontentloaded"});
    const button=p.getByRole("button",{name:/^Make camp$/i});
    let ready=false,camp=null;
    try{
      await button.first().waitFor({state:"visible",timeout:install.garrison?80000:9000});
      await p.waitForFunction(()=>window.__fortReady,null,{timeout:60000});
      await p.locator("#boot").waitFor({state:"detached"});
      ready=await p.evaluate(()=>navigator.onLine===false && !!navigator.serviceWorker.controller);
    }catch(e){ console.log(e.message.slice(0,220)); }
    await p.screenshot({path:dir+"/"+name+"-phone.jpg",quality:89});
    if(ready){
      await button.first().click();
      camp=await p.evaluate(()=>{
        const {C,S}=__fort, R=C.R;
        for(let n=0;n<5000&&R.opening.phase!=="camp_complete";n++){
          R.step(.1);
          if(R.events.length)C.frame(0,0);
        }
        C.count();
        S.directArrival?.();
        __fort.draw();
        return {phase:R.opening.phase,people:R.folk,online:navigator.onLine};
      });
      await p.screenshot({path:dir+"/"+name+"-camp.jpg",quality:89});
    }
    const report={install,ready,camp,missing,faults};
    console.log(JSON.stringify(report));
    fs.writeFileSync(dir+"/"+name+".json",JSON.stringify(report,null,2)+"\n");
    assert.ok(ready && install.garrison);
    assert.deepEqual(camp,{phase:"camp_complete",people:9,online:false});
    assert.deepEqual(missing,[]);
    assert.deepEqual(faults,[]);
  }finally{if(!server.killed)server.kill();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
