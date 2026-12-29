"""Exercise both mills and both bread recipes against a served Fort checkout.

Run python tools/fort/check_grist.py http://localhost:8000/ --out /tmp/grist
The profile is disposable. Only placement and initial stores use fixtures.
The normal simulation pays for, advances and delivers each order.
"""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright


SETUP = """async ([type,l,face,coarse])=>{
 const F=__fort,{C,S}=F,R=C.R,{footFor}=await import('./js/pieces.js');
 const block=(k,level,x,y,r=0)=>({id:'sample-'+k,type:k,level,x,y,rotation:r,owner:'joseph',placed_by:'joseph',placed_at:new Date().toISOString(),...(footFor(k,r)?{foot:footFor(k,r)}:{})});
 const b=block(type,l,2492,2508,face), isOven=type==='bakery';
 const L=[b,...(isOven?[]:[block("bakery",1,2498,2508)])];
 R.instant=R.free=R.peace=true;F.setMode('look');
 if(!await F.lay(L))throw Error("Cannot place "+type);
 C.count();F.choose(null);R.instant=R.free=false;
 Object.assign(R.res,{food:365,flour:isOven&&!coarse?80:0,logs:170,stone:210});
 R.larder={wheat:90,oats:80,rye:70,bread:125};R.hungry=false;R.census();R.fellers.muster();
 const y=()=>R.yards.get(b.id);
 const tick=()=>{R.step(.05);S.time+=.05;for(const e of R.events.splice(0))C.heard(e)};
 function until(ok){for(let i=0;i<4500;i++){if(ok())return;tick()}throw Error("Stopped "+JSON.stringify([R.has,y()?.why,y()?.tray,y()?.run,R.res.food,R.cap.food,R.larder]))}
 const camera=()=>[S.cam.x,S.cam.y,S.cam.yaw,S.cam.z],state=()=>JSON.stringify([y()?.run,y()?.tray,y()?.goods,R.res,camera()]);
 const draw=()=>F.draw(S.time+1.3), select=()=>F.choose({x:b.x,y:b.y});
 const go=p=>{until(()=>y()?.run&&y().run.t/y().run.T>=p);draw()};
 S.cam.yaw=-.24+face*Math.PI/2;F.goTo(b.x+(isOven?.5:1),b.y+(isOven?.5:1),isOven?290:135);
 go(isOven?.84:.42);select();
 window.A={F,S,C,R,b,y,tick,until,go,select,state,draw,camera};
 return y().run
}"""


def check(browser, base, shop, width, coarse, out):
    phone = width < 500
    water = shop == "watermill"
    oven = shop == "bakery"
    page = browser.new_page(viewport={"width": width, "height": 844 if phone else 900},
                            is_mobile=phone, has_touch=phone, service_workers="block")
    page.set_default_timeout(150000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.goto(base.rstrip("/") + "/pillars/mythos/fort/?keep=1&hour=14&crew=1" +
              ("&worker=1" if phone else ""))
    page.wait_for_function("window.__fortReady===true")
    batch = page.evaluate(SETUP, [shop, 3 if water or coarse else 5, int(water or coarse), coarse])
    assert batch["need"] == ({"grain": 10} if coarse else {"flour": 10} if oven else {"grain": 20})
    assert batch["out"] == ({"food": 12 if coarse else 17} if oven else {"flour": 20})
    label = f"{width}-{shop}" + ("-grain" if coarse else "")
    panel = page.locator("#wood-watch")
    tab = "Oven" if oven else "Stones"

    def press(name):
        parent = page.locator("#card") if name == "Watch work" else panel
        button = parent.get_by_role("button", name=name, exact=True)
        button.tap() if phone else button.click()
        if name in (tab, "Stock", "Yard"):
            assert button.get_attribute("aria-pressed") == "true", name

    def inspect(view):
        page.evaluate("A.draw()")
        assert page.evaluate("""()=>[...document.querySelectorAll('#wood-watch button:not([hidden])')].every(b=>{
          const r=b.getBoundingClientRect();
          return r.left>=0&&r.right<=innerWidth+.1&&r.height>=44&&r.width>=44&&
                   r.top>=0&&r.bottom<=innerHeight+.1})"""), (label, view)
        if out:
            page.screenshot(path=out / f"{label}-{view}.png")

    state = page.evaluate("A.state()")
    press("Watch work")
    inspect("yard")
    press(tab)
    if oven:
        page.wait_for_function("""n=>{A.draw(); return A.C.T.crews.get('~peelBoard')?.n===1 &&
          A.C.T.crews.get('~loaf4')?.n===n}""", arg=batch["out"]["food"], polling=500)
    else:
        page.wait_for_function("""f=>{A.draw(); return A.C.peek.on?.f===f &&
          A.C.T.crews.get('~gristRunner')?.n===1 && A.C.T.crews.get('~gristDust')?.n>0}""",
                               arg=0 if water else 1, polling=500)
    inspect("work")
    press("Turn")
    inspect("turn")
    press("Yard")
    assert page.evaluate("!A.C.peek.on")
    press("Stock")
    assert "in use" in panel.inner_text()
    press("Back to map")
    panel.wait_for(state="detached")
    assert page.evaluate("A.state()") == state
    press("Watch work")
    press(tab)
    press("Pause production")
    page.evaluate("""()=>{
      const {y,tick,R,b,draw}=A, run=y().run, t=run.t;
      if(!R.stopped[b.id])throw Error('Still active');
      for(let i=0;i<40;i++)tick();
      draw();
      if(y().run!==run||run.t!==t)throw Error('Lost paid batch');
      A.run=run;
    }""")
    assert "paused" in panel.inner_text()
    press("Resume production")
    goods = page.evaluate("""()=>{
      const {y,until,run,R,b,draw}=A;
      if(R.stopped[b.id]||y().run!==run)throw Error('Changed batch');
      const prior={...y().goods};
      until(()=>y().run!==run);
      for(const [g,q] of Object.entries(run.out))
        if(y().goods[g]!==(prior[g]||0)+q)throw Error('Receipt '+g);
      draw();return y().goods;
    }""")
    press("Stock")
    assert "awaiting pickup" in panel.inner_text()
    inspect("stock")
    press("Back to map")
    panel.wait_for(state="detached")
    # The save format folds remaining stocks and work in progress back
    # into town stores. The elapsed production timer is transient.
    # Finished rolls are included in res.food immediately on save and
    # assigned to bread on pantry reconciliation. Compare the aggregate,
    # all labelled grains and the implied bread balance after that step.
    saved = page.evaluate("""()=>{
      const {R,C,b}=A;C.keep();if(C.bad)throw Error("Save failed");
      const s=R.save(), {bread,...other}=s.larder;
      const rolls=Object.values(other).reduce((n,v)=>n-v,s.res.food);
      if (rolls+.03<(bread||0)+(A.y().goods.food||0))throw Error("Missing bread");
      return [b.id,s.res.flour||0,s.res.food,other,rolls];
    }""")
    page.reload()
    page.wait_for_function("window.__fortReady===true")
    checked = page.evaluate("""id=>{
      const {R}=__fort.C; R.pantry();
      const s=R.save(), {bread,...other}=s.larder;
      return [R.blocks().has(id),s.res.flour||0,s.res.food,other,bread||0];
    }""", saved[0])
    assert checked[:4] == [True, *saved[1:4]], (checked, saved)
    # Stored quantities are individually rounded to hundredths.
    assert abs(checked[4] - saved[4]) <= .03, (checked, saved)
    assert not errors, errors
    page.close()
    print(label, batch["need"], "->", goods, "pass", flush=True)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("base", help="Served Hub root URL")
    cli.add_argument("--out", type=Path)
    cli.add_argument("--width", type=int, action="append")
    cli.add_argument("--shop", choices=["windmill", "watermill", "bakery", "coarse"], action="append")
    args = cli.parse_args()
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pl:
        browser = pl.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader",
                                          "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for width in args.width or [390, 1440]:
            for name in args.shop or ["windmill", "watermill", "bakery", "coarse"]:
                check(browser, args.base, "bakery" if name == "coarse" else name,
                      width, name == "coarse", args.out)
        browser.close()
