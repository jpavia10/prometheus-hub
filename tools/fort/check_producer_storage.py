"""Exercise the actual haulers and open inventory card in an isolated town."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

SETUP = """async ()=>{
  const F=window.__fort,{C,S}=F,R=C.R;
  const {footFor}=await import('./js/pieces.js');
  const piece=(type,x,y)=>({id:type+"-works",type,x,y,level:1,rotation:0,
    foot:footFor(type,0),owner:"joseph",placed_by:"joseph",placed_at:new Date().toISOString()});
  const camp=piece("lumber",2492,2508),wh=piece("warehouse",2484,2516);
  const mill=piece("sawmill",2501,2507),house=piece("manor",2495,2497);
  F.setMode("look");R.free=R.instant=R.peace=true;
  if(!await F.lay([camp,wh,mill,house]))throw Error("No settlement");
  C.count();R.instant=R.free=false;R.census();
  Object.assign(R.res,{logs:650,beams:0,planks:0});
  const y=R.yards.get(mill.id),H=R.haul,Q=R.trades;
  y.goods.beams=y.capacity;
  y.tray.logs=40;
  Q.step(.1);
  if(y.run || y.tray.logs!==40 || !y.halted)throw Error("Mill spent inputs while full");
  function visit(b){
    F.choose(null);F.goTo(b.x+.5,b.y+.5,96);F.draw(S.time+.1);
    F.choose({x:b.x,y:b.y});F.draw(S.time+.1);
  }
  function tick(until){
    for(let i=0;i<3000;i++){
      H.step(.1);S.time+=.1;
      if(until()){F.draw(S.time+.1);return}
    }
    throw Error("Carrier did not reach expected state");
  }
  const load=()=>H.hands.find(h=>h.of===mill.id && h.st==="back" && h.load?.beams);
  visit(mill);
  window.prod={H,Q,R,y,visit,mill,camp,wh,tick,load};
  return [y.capacity,y.goods.beams,R.res.beams];
}"""

def check(browser, base, width, out):
    phone=width<600
    page=browser.new_page(viewport=dict(width=width,height=844 if phone else 900),
                          is_mobile=phone,has_touch=phone,service_workers="block")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.set_default_timeout(90000)
    page.goto(base.rstrip("/")+"/pillars/mythos/fort/?keep=1&hour=14&crew=1")
    page.wait_for_function("window.__fortReady===true")
    panel=page.locator("#card .bi-panel")
    def capture(name):
        panel.wait_for(state="visible")
        panel.evaluate("e=>e.scrollIntoView({block:'center'})")
        body=panel.inner_text()
        print(width,name,body.replace("\n"," ")[:285],flush=True)
        assert "Contract cap" not in body and panel.get_attribute("data-source")=="astra-live"
        assert panel.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        if out: page.screenshot(path=out/f"{width}-{name}.png")
        return body
    assert page.evaluate(SETUP)==[260,260,0]
    assert "Full" in capture("full")
    # Keep the same building selected. A booked cart is still empty.
    state=page.evaluate("""()=>{
      const {tick,H,mill,Q,y,R}=prod;
      tick(()=>H.hands.some(h=>h.yard===mill.id && h.st==='lift'));
      Q.step(.1);
      return [y.full,y.tray.logs,R.res.beams];
    }""")
    assert state==[True,40,0],state
    lifted=page.evaluate("""()=>{
      const {tick,load,Q,y,R,wh}=prod;
      tick(()=>!!load());const h=load();Q.step(.1);
      return [y.goods.beams,h.load.beams,R.res.beams,!!y.run,h.store===wh.id];
    }""")
    print(width,"lift",lifted,flush=True)
    assert lifted[0]+lifted[1]==260 and lifted[2:]==[0,True,True],lifted
    page.wait_for_function("""n=>{__fort.news.frame(true);return document.querySelector('.bi-cap b')?.textContent===String(n)}""",arg=lifted[0])
    assert "carrying out" in capture("pickup").lower()
    dropped=page.evaluate("""()=>{
      const {tick,R,y}=prod;
      tick(()=>R.res.beams>0);
      return [R.res.beams,y.goods.beams];
    }""")
    assert dropped[0]==lifted[1],dropped
    page.evaluate("()=>prod.visit(prod.camp)")
    capture("camp")
    page.evaluate("()=>prod.visit(prod.wh)")
    assert panel.get_attribute("data-source")=="contract-storage"
    print(width,"delivered",dropped,"errors",errors,flush=True)
    assert not errors,errors
    page.close()

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("base")
    cli.add_argument("--width",type=int,action="append")
    cli.add_argument("--out",type=Path)
    args=cli.parse_args()
    if args.out: args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader",
                                     "--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for width in args.width or [390,1440]: check(br,args.base,width,args.out)
        br.close()
