"""Run against a served checkout in an isolated profile with seeded supplies.
Only setup uses instant placement. No writing to the production clock, job or inventory in transit.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright


SETUP = """async ([type,level,side])=>{
 const F=__fort,{C,S}=F,R=C.R,{footFor}=await import('./js/pieces.js');
 const b={id:'proof-'+type,type,level,x:2492,y:2508,rotation:side,foot:footFor(type,side),
    owner:'joseph',placed_at:new Date().toISOString(),placed_by:'joseph'};
 R.instant=true;R.free=true;R.peace=true;F.setMode('look');
 if(!F.lay([b]))throw Error('Plot refused');
 C.count();F.choose(null);R.instant=false;R.free=false;
 Object.assign(R.res,{logs:1400,beams:1100,planks:900,stone:1700,food:900,iron:type==='smithy'?250:0,
   ore:type==='forge'?140:0,charcoal:type==='forge'?80:0,tools:0});
 R.hungry=false;R.census();R.fellers.muster();
 S.cam.yaw=-.24;F.goTo(b.x+1,b.y+.74,134);
 const yard=()=>R.yards.get(b.id),draw=()=>F.draw(S.time);
 const tick=()=>{R.step(.045);S.time+=.045;for(const e of R.events.splice(0))C.heard(e)};
 const until=test=>{for(let n=0;n<10000;n++){if(test())return;tick()}throw Error(type+" stalled")};
 const state=()=>JSON.stringify([yard()?.run,yard()?.tray,yard()?.goods,R.res,S.cam.x,S.cam.y,S.cam.yaw,S.cam.z]);
 window.workshop={R,b,F,S,C,yard,draw,tick,until,state};
 until(()=>yard()?.run);const y=yard(),run=y.run;
 until(()=>run.t/run.T>=.38);
 draw();F.choose({x:b.x,y:b.y});
 return {need:run.need,out:run.out,staff:R.people.L.filter(p=>p.w===b.id).length};
}"""

VIEW = """()=>{
 const {C,draw}=workshop; draw();
 const d=document.querySelector('#wood-watch[open]');
 if(d.scrollWidth>d.clientWidth)throw Error('Watch work overflow');
 for(const el of d.querySelectorAll('button:not([hidden])')){
   const r=el.getBoundingClientRect();
   if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||r.width<44||r.height<44)
     throw Error('Unusable control '+el.textContent);
 }
 return [d.innerText,[...C.T.crews].filter(([k,v])=>v.n&&k.startsWith("~")).map(([k])=>k)];
}"""

FINISH = """()=>{
 const {yard,until,tick,R,b,draw}=workshop,y=yard(),run=y.run,t=run.t;
 R.pauseProduction(b.id,true);
 for(let i=0;i<40;i++)tick();
 draw();
 if(yard()!==y || run.t!==t || y.run!==run)throw Error('Lost a paused order');
 R.pauseProduction(b.id,false);
 const old={...y.goods};until(()=>y.run!==run);
 for(const [k,n] of Object.entries(run.out))
   if((y.goods[k]||0)!==(old[k]||0)+n)throw Error('Receipt '+k);
 draw();return y.goods;
}"""


def exercise(browser, root, shop, level, side, phone, folder):
    page = browser.new_page(viewport=dict(width=390 if phone else 1000, height=844 if phone else 660),
                            has_touch=phone, is_mobile=phone, service_workers="block")
    page.set_default_timeout(120000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(root.rstrip("/") + "/pillars/mythos/fort/?keep=1&crew=1&hour=14" + ("&worker=1" if phone else ""))
    page.wait_for_function("window.__fortReady===true")
    batch = page.evaluate(SETUP, [shop, level, side])
    tab, part = {"forge": ("Bellows", "~millSpinLid"), "smithy": ("Anvil", "~smithTongs"),
                 "charcoal": ("Clamp", "~clampGate")}[shop]
    print(shop, level, side, batch, flush=True)
    before = page.evaluate("workshop.state()")

    def press(scope, name):
        button = page.locator(scope).get_by_role("button", name=name, exact=True)
        button.tap() if phone else button.click()

    press("#card", "Watch work")
    press("#wood-watch", tab)
    page.wait_for_function("k=>{workshop.draw();return workshop.C.T.crews.get(k)?.n>0}", arg=part, polling=450)
    label, shown = page.evaluate(VIEW)
    assert part in shown and "%" in label and "→" in label, (shown, label)
    if folder:
        page.screenshot(path=folder / f"{shop}-{level}.jpg", quality=92)
    yaw = page.evaluate("workshop.S.cam.yaw")
    press("#wood-watch", "Turn")
    assert page.evaluate("workshop.S.cam.yaw") != yaw
    if phone:
        press("#wood-watch", "Back to map")
    else:
        page.keyboard.press("Escape")
    page.wait_for_selector("#wood-watch", state="detached")
    assert page.evaluate("workshop.state()") == before, "Camera wrote to simulation or failed to restore"
    print("delivered", page.evaluate(FINISH), flush=True)
    assert not errors, errors
    page.close()


CHAIN = """async level=>{
 const F=window.__fort,{S,C}=F,R=C.R,{footFor}=await import('./js/pieces.js');
 const {mineState}=await import('./js/winding.js');
 const list=['mine','forge','smithy','charcoal'].map((type,i)=>({
   id:'chain-'+type,type,owner:'joseph',placed_by:'joseph',placed_at:new Date().toISOString(),
   x:i?2493+6*i:2492,y:2508,rotation:0,level:i===0?level:i===2?1:3,foot:footFor(type)
 }));
 R.free=true;R.instant=true;R.peace=true;F.setMode("look");
 if(!F.lay(list))throw Error("Chain placement failed");
 C.count();F.choose(null);R.free=false;R.instant=false;
 Object.assign(R.res,{coal:0,iron:0,ore:0,charcoal:0,tools:0,food:900,stone:175,logs:900,beams:300,planks:190});
 R.hungry=false;R.fellers.muster();R.census();
 const b=list[0],yard=i=>R.yards.get(list[i].id);
 const pit=()=>mineState(R,b),draw=()=>F.draw(S.time);
 const tick=(dt=.05)=>{R.step(dt);S.time+=dt;for(const e of R.events.splice(0))C.heard(e)};
 const to=t=>{for(let j=0;j<24000;j++){
   if(pit().turn>=t){draw();return pit().turn}
   tick(.015)
 }throw Error("No ore")};
 window.workshop={F,C,S,R,b,yard,pit,tick,to,draw};
 S.cam.yaw=-.24;F.goTo(b.x+1,b.y+.74,134);
 to(.28);F.choose({x:b.x,y:b.y});
 return [yard(0).winding.g,pit().turn,pit().rate];
}"""

OUTPUT = """()=>{
 const {R,b,pit,yard,tick,draw}=workshop;
 const before=pit().turn;
 R.pauseProduction(b.id,true);
 for(let i=0;i<45;i++)tick();
 draw();if(before!==pit().turn)throw Error("Paused hoist moved");
 R.pauseProduction(b.id,false);
 for(let i=0;i<31;i++)tick();
 if(before===pit().turn)throw Error("Hoist stuck after resume");
 const orders={};
 for(let k=0;k<30000;k++){
   tick();
   for(let i=1;i<4;i++){
     const y=yard(i);
     if(y?.run)orders[y.b.type]??={need:y.run.need,out:y.run.out};
   }
   if(yard(2)?.goods?.tools) return {orders,receipt:yard(2).goods,skill:[...R.kit.skill.values()]};
 }
 throw Error("No tools delivered "+JSON.stringify(orders));
}"""


def chain(browser, root, folder, level):
    phone = level == 3
    page = browser.new_page(viewport=dict(width=390 if phone else 900, height=844 if phone else 640),
                            has_touch=phone, is_mobile=phone, service_workers="block")
    errors = []
    page.set_default_timeout(120000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(root.rstrip("/") + "/pillars/mythos/fort/?keep=1&crew=1&hour=14" + ("&worker=1" if phone else ""))
    page.wait_for_function("window.__fortReady===true")
    good, turn, rate = page.evaluate(CHAIN, level)
    assert good == "ore" and turn >= .28 and rate > 0
    print("Mine", level, good, turn, rate, flush=True)
    for tab in ["Watch work", "Shaft"] + (["Cart"] if level > 1 else []):
        if tab == "Cart":
            page.evaluate("workshop.to(.592)")
        button = page.get_by_role("button", name=tab, exact=True)
        button.tap() if phone else button.click()
        if tab == "Watch work":
            continue
        part = "~millSpinCable" if tab == "Shaft" else "~oreFrame"
        page.wait_for_function("k=>{workshop.draw();return workshop.C.T.crews.get(k)?.n>0}", arg=part, polling=450)
        label, parts = page.evaluate(VIEW)
        assert "ore/min" in label and part in parts
        if folder:
            page.screenshot(path=folder / f"mine-{level}-{tab}.jpg", quality=92)
    page.keyboard.press("Escape")
    page.wait_for_selector("#wood-watch", state="detached")
    if level == 5:
        result = page.evaluate(OUTPUT)
        print("Zero ore and iron to tools", result, flush=True)
        assert result["orders"] == {
            "charcoal": {"need": {"logs": 20}, "out": {"charcoal": 12}},
            "forge": {"need": {"ore": 20, "charcoal": 5}, "out": {"iron": 20}},
            "smithy": {"need": {"iron": 12}, "out": {"tools": 3}},
        }, result
        assert result["receipt"]["tools"] == 3
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root")
    parser.add_argument("--shots", type=Path)
    parser.add_argument("--chromium")
    parser.add_argument("--shop", choices=["forge", "charcoal", "smithy", "mine"])
    opts = parser.parse_args()
    if opts.shots:
        opts.shots.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=opts.chromium, args=[
            "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for i, shop in enumerate([opts.shop] if opts.shop else ["forge", "smithy", "charcoal", "mine"]):
            # Legacy grade 2 mines already have rails and must offer the Cart view.
            levels = (1, 2, 3, 5) if shop == 'mine' else (1, 3, 5)
            for j, level in enumerate(levels):
                if shop == "mine":
                    chain(browser, opts.root, opts.shots, level)
                else:
                    exercise(browser, opts.root, shop, level, (i + j) % 4, (i+j) % 2 == 0, opts.shots)
        browser.close()
