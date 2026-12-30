"""Compare isolated, connected and expanded quarries at two viewport sizes."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

LAY = """async ([count,level])=>{
  const F=__fort,{S,C}=F,R=C.R;
  F.choose(null);F.setMode('look');R.instant=R.free=R.peace=true;
  const blocks=Array.from({length:count},(_,i)=>({
    type:'quarry',x:2490+i%(count===4?2:4),y:2508+Math.floor(i/(count===4?2:4)),
    id:'qa'+i,rotation:0,owner:'joseph',level,placed_at:new Date().toISOString(),placed_by:'joseph'}));
  if(!await F.lay(blocks))throw Error("Quarry not placed");
  C.count();F.choose(null);R.free=R.instant=false;
  R.res.stone=100;R.hungry=false;R.census();
  const b=blocks[0],face=()=>R.quarries.get(b.id),tick=()=>F.draw(S.time+.3);
  const {lotSize}=await import('./js/stonework.js');
  const total=()=>Array.from(R.yards.values()).reduce((s,y)=>s+(y.goods.stone||0),0);
  const start=total(),minutes=(1.54-face().turn)*lotSize(b)/face().rate;
  const expected=Array.from(R.quarries.values()).reduce((s,q)=>s+q.rate*minutes,0);
  R.gain(minutes);
  S.cam.yaw=-.38; F.goTo(b.x+(count===4?1:count===1?.5:2),b.y+(count===4?1:count===1?.5:1.5),Math.min(innerWidth/5.4,148));
  tick();
  const state=()=>JSON.stringify([R.res, R.works, total(), [...R.quarries.values()].map(q=>q.turn),
    S.cam.x,S.cam.y,S.cam.z,S.cam.yaw]);
  const meshes=()=>Object.fromEntries([...C.T.crews].filter(([k,v])=>v.n&&/stone|pit|quarry/i.test(k)).map(([k,v])=>[k,v.n]));
  window.P={F,S,C,R,b,blocks,face,tick,total,state,meshes};
  F.choose({x:b.x,y:b.y}); return [expected,total()-start,R.quarries.size];
}"""

def corner_views(page, shots):
    # In this isolated layout freeze only the animation phase, keeping the
    # same stone receipt. The old checkout has a route but no track pieces.
    page.evaluate("""()=>{
      const {F,S,R,face,tick}=P,site=face().cell.site;
      const route=site.tram||site.route;
      const i=route.findIndex((c,j)=>j>0 && j<route.length-1 &&
        route[j-1].x!==route[j+1].x && route[j-1].y!==route[j+1].y);
      if(i<0)throw Error("Missing corner");
      const bend=route[i],t=bend.track;
      const fraction=t?(t.at+t.span/2)/site.trackLength:i/(route.length-1);
      const midpoint=Math.acos(1-2*fraction)/(2*Math.PI);
      F.choose(null);
      window.frame=name=>{
        const whole=name==='full',c=whole?{x:2491.5,y:2509}:bend;
        site.transport=name==='turn'?midpoint:whole?.12:.03;
        S.cam.yaw=whole?-.32:-.12;
        F.goTo(c.x+.5,c.y+.5,whole?184:429);
        tick();tick();
        return [S.stats.calls,S.stats.tris];
      };
    }""")
    for name in ["corner","turn","full"]:
        print(name,page.evaluate("name=>frame(name)",name),flush=True)
        if shots:
            page.screenshot(path=shots/f"{name}.png")


def play(br, args, width):
    phone=width==390
    page=br.new_page(viewport={"width":width,"height":760 if args.corner else 844 if phone else 900},
                     has_touch=phone,is_mobile=phone,service_workers="block")
    page.set_default_timeout(120000)
    errors=[]
    page.on("pageerror",lambda e:(print("pageerror",e,flush=True),errors.append(str(e))))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    if args.profile or args.corner:
        # Repeat the same town, film and manual clock on each checkout.
        page.add_init_script("""(()=>{let seed=159;
          Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
          Date.now=()=>1798500000000;})()""")
    page.goto(args.base.rstrip("/")+"/pillars/mythos/fort/?keep=1&crew=1&hour=14"+("&worker=1" if args.worker else ""))
    page.wait_for_function("window.__fortReady===true")
    def click(b):
        b.tap() if phone else b.click()
    layouts=[(12,5)] if args.corner else [(1,1),(4,3),(12,5)]
    for count,lv in layouts:
        expected,actual,n=page.evaluate(LAY,[count,lv])
        print(width,count,lv,expected,actual,n,flush=True)
        assert n==count and abs(expected-actual)<.00001 and actual>0
        if args.worker:
            page.wait_for_function("""()=>{P.tick();const m=P.S.maker;
              return m?.on && !P.S.lack && ![...m.asked].some(([k])=>/pit|stone/i.test(k));}""",polling=350)
            assert page.evaluate("P.S.maker.failed===0")
        if args.corner:
            corner_views(page,args.shots)
            continue
        if count==12:
            # Match the map camera exactly, regardless of the new Watch framing.
            frame=page.evaluate("""() => {
              const {tick,S}=P;
              tick(); tick();
              const t=performance.now(); tick();
              const {calls,tris,pieces,lod}=S.stats;
              return {calls,tris,pieces,lod,zoom:S.cam.z,submitMs:performance.now()-t};
            }""")
            print("Map frame",width,frame,flush=True)
        if args.profile:
            continue
        state=page.evaluate("P.state()")
        click(page.locator("#card .watch-work"))
        watch=page.locator("#wood-watch")
        watch.wait_for(state="visible")
        def view(label):
            click(watch.get_by_role("button", name=label,exact=True))
            page.evaluate("P.tick()")
            if args.shots:
                page.screenshot(path=args.shots/f"{width}-{'before-' if args.before else ''}{count}-{label}.png")
            return page.evaluate("P.meshes()")
        parts=view("Site")
        print(watch.inner_text()[:180],parts,flush=True)
        if not args.before and count>1:
            assert f"{count} tiles" in watch.inner_text()
            assert parts.get("~p_stone")==int(page.evaluate("P.total()")),parts
            assert parts.get("~pitTruck")==1,parts
            assert parts.get("~stoneJib" if lv==5 else "~stoneTrolley")==1
            view("Hoist")
            view("Landing")
            view("Cart")
            if count==12:
                assert "Returning to the cut" in watch.inner_text()
            assert not page.evaluate("document.documentElement.scrollWidth>innerWidth")
        click(watch.get_by_role("button",name="Back to map",exact=True))
        watch.wait_for(state="detached")
        assert page.evaluate('P.state()')==state
        if not args.before and count==12:
            # Another receipt advances the shuttle. Neither opening nor turning
            # the follow camera is allowed to produce these extra blocks.
            page.evaluate("""()=>{const {R,face,tick}=P,s=face().cell.site;
                R.gain(27/s.cells.reduce((n,c)=>n+c.face.rate,0));tick();}""")
            before=page.evaluate("P.state()")
            click(page.locator("#card .watch-work"))
            watch.wait_for(state="visible")
            click(watch.get_by_role("button",name="Cart",exact=True))
            page.evaluate("P.tick()")
            assert "6 stone to the landing" in watch.inner_text(),watch.inner_text()
            if args.shots:
                page.screenshot(path=args.shots/f"{width}-12-Loaded.png")
            click(watch.get_by_role("button",name="Back to map",exact=True))
            watch.wait_for(state="detached")
            assert page.evaluate("P.state()")==before
        assert not errors,errors
    assert not errors,errors
    print(width,"PASS",flush=True)
    page.close()

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("base")
    cli.add_argument("--before",action="store_true")
    cli.add_argument("--worker",action="store_true")
    cli.add_argument("--corner",action="store_true",help="Inspect the same 12-tile turn before and after the rail change")
    cli.add_argument("--profile",action="store_true")
    cli.add_argument("--width",type=int,action="append")
    cli.add_argument("--shots",type=Path)
    args=cli.parse_args()
    if args.shots: args.shots.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        widths=[1024] if args.corner else args.width or [390,1440]
        for width in widths: play(br,args,width)
        br.close()
