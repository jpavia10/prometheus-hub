"""Reopen a dismissed hearing, meet traders and review decisions in a fresh Fort."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright

SETUP="""async kind=>{
  const F=__fort,{C,S}=F,R=C.R,P=R.people,T=R.court;
  F.setMode("look");R.instant=R.free=R.peace=true;
  const homes=Array.from({length:20},(_,i)=>({type:"house",id:"village"+i,x:2485+i%5*3,
    y:2505+Math.floor(i/5)*3,level:2,owner:"joseph",placed_by:"joseph",
    rotation:0,placed_at:new Date().toISOString()}));
  if(!F.lay(homes))throw Error("No village");
  C.count();R.free=R.instant=false;R.census();P.settle();R.step(.1);C.count();
  F.goTo(2493,2510,48);F.draw(1);
  R.events.length=0;F.voice.hush();
  // The test village needs a pair of eligible adults regardless of its random families.
  if(kind==="wed"){
    const a=T.adults().find(p=>!p.s), b=T.adults().find(p=>p.s && p.f!==a.f);
    for(const p of [a,b]){if(p.wed)P.by(p.wed).wed=0; p.wed=0;p.b+=P.age(p)-25;}
  }
  let c;
  for(let n=0;!c&&n<120;n++)c=T.open(kind);
  if(!c)throw Error("No "+kind+" among "+P.L.length+" villagers");
  for(const e of R.events.splice(0))C.heard(e);
  R.traders.call("east");R.traders.runs.east.until=Date.now()+3600000;
  R.foe.st="offer";R.foe.back=0;R.foe.second();C.keep();
  return [c.t,c.who,c.opts.at(-1).t,!!R.foe.guest, R.traders.runs.east.st];
}"""


def check(br,base,width,out,before):
    phone=width<600
    p=br.new_page(viewport={"width":width,"height":844 if phone else 900},
                  is_mobile=phone,has_touch=phone,service_workers="block")
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    p.set_default_timeout(90000)
    p.goto(base.rstrip("/")+"/pillars/mythos/fort/?keep=1&crew=1&hour=14"+("&worker=1" if phone else ""))
    p.wait_for_function("window.__fortReady===true")

    def tap(sel):
        b=p.locator(sel)
        b.tap() if phone else b.click()

    def reload():
        p.reload()
        p.wait_for_function("window.__fortReady===true")
        p.evaluate("""()=>{const F=__fort,R=F.C.R;
           R.foe.second(); F.voice.hush(); F.draw(1)}""")

    def shot(name):
        if out:
            p.screenshot(path=out/f"{width}-{'before-' if before else ''}{name}.png")

    def news():
        tap("#towns")
        tap("#town-news")
        assert p.locator("#sheet").evaluate("s=>s.dataset.k==='town-news'&&s.scrollWidth<=s.clientWidth+1")

    kind="wed" if phone else "quarrel"
    title,who,choice,chief,arrived=p.evaluate(SETUP,kind)
    print(width,"petition",title,who,chief,arrived,flush=True)
    assert chief and arrived=="here"
    assert title in p.locator("#toast").inner_text()
    tap("#toast .x")
    assert p.evaluate("__fort.C.R.court.on.t")==title
    reload()
    restored=p.evaluate("""()=>{const R=__fort.C.R,c=R.court.on;
      return [c?.t,c?.who,!!R.foe.guest,R.traders.runs.east.st]}""")
    print(width,"restored",restored,flush=True)
    tap("#towns")
    shot("towns")
    if before:
        assert restored[0] is None and not p.locator("#town-news").count()
        assert not errors,errors
        p.close()
        return
    assert restored==[title,who,True,"here"]
    tap("#town-news")
    states=p.locator(".news-visit").evaluate_all("ee=>ee.map(e=>[e.dataset.visit,e.clientHeight,e.scrollWidth-e.clientWidth])")
    print(width,"actions",states,flush=True)
    assert [x[0] for x in states]==["court","offer","trade"]
    assert all(x[1]>=44 and x[2]<=1 for x in states)
    shot("waiting")
    tap('[data-visit="trade"]')
    assert p.locator("#sheet").get_attribute("data-k")=="bazaar"
    tap("#sheet-x")
    news()
    tap('[data-visit="offer"]')
    assert "Send him off" in p.locator("#card").inner_text()
    p.get_by_role("button",name="Send him off",exact=True).click()
    assert p.evaluate("__fort.C.R.foe.st")== "out"
    news()
    tap('[data-visit="court"]')
    assert p.locator("#card h3").inner_text()==title
    shot("hearing")
    tap("#card .judge button:last-child")
    history=p.evaluate("__fort.C.R.court.history")
    print(width,"judgment",[(d['choice'],d['by']) for d in history],flush=True)
    assert history[-1]["choice"]==choice
    reload()
    news()
    assert p.locator(".news-decision").count()==1
    assert title in p.locator(".news-decision").inner_text()
    assert not p.locator('[data-visit="court"]').count()
    shot("outcome")
    p.evaluate("__fort.C.R.traders.leave('east',Date.now())")
    tap('[data-visit="trade"]')
    assert not p.locator(".news-visit").count()
    assert "ended" in p.locator("#sheet").inner_text()
    assert not errors,errors
    p.close()


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("base")
    cli.add_argument("--width",type=int,action="append")
    cli.add_argument("--before",action="store_true")
    cli.add_argument("--out",type=Path)
    args=cli.parse_args()
    if args.out:
        args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader",
                                     "--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for width in args.width or [390,1440]:
            check(br,args.base,width,args.out,args.before)
        br.close()
