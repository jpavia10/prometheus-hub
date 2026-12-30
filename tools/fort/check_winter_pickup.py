"""Verify firewood collection behind a blocked timber stack in an isolated Fort."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

SETUP = """async ()=>{
  const F=window.__fort,{C,S}=F,R=C.R,E=R.fellers;
  const {footFor}=await import('./js/pieces.js');
  const piece=(type,x,y)=>({id:type+"-winter",type,x,y,level:1,rotation:0,
    foot:footFor(type,0),owner:"joseph",placed_by:"joseph",placed_at:new Date().toISOString()});
  const b=piece("lumber",2492,2508),store=piece("warehouse",2484,2516);
  F.setMode("look");R.free=R.instant=R.peace=true;
  if(!F.lay([b,store]))throw Error("No settlement");
  C.count();R.instant=R.free=false;
  S.setSeason("winter",true);R.census();E.muster();R.res.firewood=0;
  R.res.logs=R.cap.wood-R.res.beams-R.res.planks;
  const yard=()=>R.yards.get(b.id);
  yard().goods.logs=425;
  const draw=()=>F.draw(S.time+.1);
  F.goTo(b.x+.5,b.y+.5,96);draw();F.choose({x:b.x,y:b.y});draw();
  window.camp={b,R,E,S,C,draw,yard};
}"""

RUN = """stop=>{
  const {b,R,E,S,draw,yard}=camp,H=R.haul;
  if(R.hearths.mode(b)!==2)throw Error("Firewood only was not selected");
  const gang=()=>E.gangs.find(g=>g.id===b.id);
  let carried=false,i=0;
  // Isolate these two systems. No gifts, consumers or other industries
  // can change the amount of wood or clear a path for the crew.
  for(;i<4200;i++){
    E.step(.1);H.step(.1);S.time+=.1;
    if(H.hands.some(h=>h.of===b.id&&h.st==="back"&&h.load.firewood>0))carried=true;
    if(stop && gang().st==="split" && gang().t>5)break;
    if(!stop && carried && R.res.firewood>=10)break;
  }
  draw();
  return [gang().st,gang().why,i,yard().goods.logs,R.res.firewood,carried,R.res.wood,R.cap.wood];
}"""


def check(br, base, width, before, out):
    phone=width==390
    page=br.new_page(viewport={"width":width,"height":844 if phone else 900},
                     is_mobile=phone,has_touch=phone,service_workers="block")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.set_default_timeout(90000)
    page.goto(base.rstrip("/")+"/pillars/mythos/fort/?keep=1&hour=14&crew=1"+("&worker=1" if phone else ""))
    page.wait_for_function("window.__fortReady===true")
    page.evaluate(SETUP)

    def click(btn):
        btn.tap() if phone else btn.click()
    card=page.locator("#card")
    click(card.locator('[data-cut="2"]'))
    click(card.get_by_role("button",name="Watch work",exact=True))
    view=page.locator("#wood-watch")
    click(view.get_by_role("button",name="Follow crew",exact=True))
    start=page.evaluate(RUN,True)
    print(width,"cut",start,flush=True)
    page.evaluate("()=>{for(let i=0;i<6;i++)camp.draw()}")
    print(width,view.inner_text().splitlines(),flush=True)
    assert view.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    if out:
        page.screenshot(path=out/f"{width}-{'before-' if before else ''}fuel.png")
    assert start[3]==425 and start[6]==start[7]
    if before:
        assert start[0]=="rest" and start[2]==4200 and start[4]==0
    else:
        assert start[0]=="split" and "Splitting firewood" in view.inner_text()
        done=page.evaluate(RUN,False)
        print(width,"received",done,flush=True)
        assert done[3]==425 and done[4]>=10 and done[5] and done[6]==done[7]
    assert not errors,errors
    page.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base")
    parser.add_argument("--out",type=Path)
    parser.add_argument("--before",action="store_true")
    parser.add_argument("--width",type=int,action="append")
    args=parser.parse_args()
    if args.out:
        args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader",
                                 "--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for width in args.width or [390,1440]:
            check(br,args.base,width,args.before,args.out)
        br.close()
