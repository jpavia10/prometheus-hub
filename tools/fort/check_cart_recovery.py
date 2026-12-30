"""Cancel one paid wall from a loaded cart, inspect both stops and reload.

Run with the root URL of a served checkout. The warehouse is a fixture.
Only step hauling after paying, so passive income cannot replace lost stone.
"""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright

SETUP = """async cancel=>{
  const F=__fort,{S,C}=F,R=C.R,H=R.haul;
  const {footFor}=await import('./js/pieces.js');
  const block=(type,x,y)=>({type,x,y,level:1,rotation:0,id:type+x,
    owner:'joseph',placed_by:'joseph',placed_at:new Date().toISOString()});
  const wh={...block('warehouse',2492,2508),foot:footFor('warehouse',0)};
  F.setMode('look'); F.choose(null);
  R.free=R.instant=R.peace=true;
  if(!F.lay([wh]))throw Error('Warehouse not built');
  C.count();R.free=R.instant=false;
  R.res.stone=400;R.census();R.places();
  const walls=[block('wall',2484,2516),block('wall',2481,2516)];
  for(const b of walls)if(!F.lay([b]))throw Error('Wall not paid');
  const ids=walls.map(b=>R.layAt(b.x,b.y));
  const cart=()=>H.hands.find(h=>h.cart && h.st==="carry" && h.drops?.length===2);
  for(let i=0;i<1200&&!cart();i++)H.step(.1);
  if(!cart())throw Error('No multi-stop cart');
  const c=cart(), id=c.drops[cancel].id;
  const draw=()=>F.draw(S.time+.4);
  const choose=b=>{F.choose(null);F.goTo(b.x+.5,b.y+.55,Math.min(166,innerWidth/4));draw();
    F.choose({x:b.x,y:b.y});draw()};
  window.trip={C,R,c,H,wh,choose,draw};
  choose(walls[ids.indexOf(id)]);
  return [R.res.stone,c.load.stone,c.drops[1-cancel].id];
}"""


def check(br, base, width, out, before):
    phone=width<500
    page=br.new_page(viewport={"width":width,"height":844 if phone else 900},
                     is_mobile=phone,has_touch=phone,service_workers="block")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.set_default_timeout(60000)
    page.goto(base.rstrip("/")+"/pillars/mythos/fort/?keep=1&hour=14&crew=1"+("&worker=1" if phone else ""))
    page.wait_for_function("window.__fortReady===true")

    def click(parent, label):
        button=parent.get_by_role("button",name=label,exact=True)
        button.tap() if phone else button.click()

    def shot(name):
        if out:
            page.screenshot(path=out/f"{width}-{'before-' if before else ''}{name}.png")

    stock,load,remaining=page.evaluate(SETUP,0 if phone else 1)
    print(width,"paid",stock,load,remaining,flush=True)
    assert (stock,load)==(352,48)
    card=page.locator("#card")
    click(card,"Call it off")
    result=page.evaluate("""()=>{
      const {c,R,C}=trip;C.count();C.keep();
      return [R.res.stone,R.audit().total.stone,c.load.stone,c.drops.map(d=>d.id)];
    }""")
    assert result==[352,400,48,[remaining]],result
    page.locator("#works").tap() if phone else page.locator("#works").click()
    click(page.locator("#sheet"),"Inspect hauling")
    plate=page.locator("#plate-view")
    plate.locator("img").wait_for(state="visible")
    msg=plate.inner_text()
    print(width,"hauling",msg.splitlines()[-6:],flush=True)
    assert plate.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
    if not before:
        assert "Back to storage" in msg and msg.lower().count("24 stone")==2
    shot("hauling")
    click(plate,"Close details")
    page.locator("#sheet").evaluate("s=>s.close()")
    page.evaluate("trip.choose(trip.wh)")
    click(card,"Look inside")
    page.wait_for_function("()=>{trip.draw();return trip.C.peek.on?.b.id===trip.wh.id}",polling=300)
    click(card,"Stock by bay")
    stock=page.locator("#sheet")
    text=stock.inner_text()
    print(width,"stock",text.splitlines()[-9:],flush=True)
    if not before:
        assert "Returning after deliveries" in text and "Collected here" in text
    stock.locator("h3").last.scroll_into_view_if_needed()
    assert stock.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
    shot("stock")
    page.reload()
    page.wait_for_function("window.__fortReady===true")
    audit=page.evaluate("""()=>{
      const R=__fort.C.R,H=R.haul;
      const snapshot=()=>[R.res.stone,R.audit().total.stone,R.audit().heaps.stone||0,
        Object.keys(R.works),Object.values(R.works)[0]?.got.stone||0];
      const before=snapshot();
      const job=Object.values(R.works)[0];
      for(let i=0;i<1800&&(R.res.stone<376||!job?.got.stone);i++)H.step(.1);
      return [before,snapshot()];
    }""")
    print(width,"reopen and finish",audit,flush=True)
    if before:
        assert audit[0][1]==376,audit
    else:
        assert audit==[[352,400,24,[remaining],0],[376,400,0,[remaining],24]],audit
    assert not errors,errors
    page.close()


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("base")
    cli.add_argument("--out",type=Path)
    cli.add_argument("--width",type=int,action="append")
    cli.add_argument("--before",action="store_true")
    args=cli.parse_args()
    if args.out:
        args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader",
                                 "--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for width in args.width or [390,1440]:
            check(br,args.base,width,args.out,args.before)
        br.close()
