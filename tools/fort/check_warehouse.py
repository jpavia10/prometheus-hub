"""Exercise real deliveries and inspect stock in an isolated settlement."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright

INIT = """async ({face,site})=>{
  const F=__fort,{S,C}=F,R=C.R;
  const {footFor}=await import('./js/pieces.js');
  const block=(type,x,y,level=1,rotation=0)=>({type,x,y,level,rotation,id:type+x,
    foot:footFor(type,rotation),owner:'joseph',placed_by:'joseph',placed_at:new Date().toISOString()});
  const w=block('warehouse',2492,2508,3,face), g=block('granary',2498,2509,3);
  F.setMode("look");R.free=R.peace=R.instant=true;
  if(!await F.lay([w,g,block('warehouse',2483,2506),block('bank',2496,2498)]))throw Error("Placement failed");
  F.choose(null);C.count();R.instant=R.free=false;
  Object.assign(R.res,{logs:600,beams:470,planks:190,stone:940,iron:150,food:380,
    flour:78,grapes:24,wine:19,cloth:48,tools:44,cheese:21,smoked:16,gold:700});
  R.larder={wheat:165,rye:75,beans:19,bread:70,fruit:51};R.census();R.places();
  if(!await F.lay([block('house',2484,2516)]))throw Error("Build failed");
  const draw=()=>F.draw(S.time+1.25),tick=()=>{R.step(.05);S.time+=.05;for(const e of R.events.splice(0))C.heard(e)};
  for(let i=0;i<1200;i++){
    tick();
    if(R.haul.hands.some(h=>h.st===(site?"load":"carry")&&h.load))break;
  }
  const choose=b=>{F.choose(null);F.goTo(b.x+1,b.y+.55,Math.min(197,innerWidth/4));draw();F.choose({x:b.x,y:b.y});draw()};
  const state=()=>JSON.stringify([R.res,R.larder,R.haul.kept(),R.haul.hands.map(h=>[h.st,h.load])]);
  choose(w);window.W={F,S,C,R,w,g,choose,tick,draw,state};
  return R.haul.hands.filter(h=>h.st===(site?"load":"carry")).map(h=>h.load);
}"""


def check(br, base, width, out, before=False, site=False):
    phone = width < 500
    p = br.new_page(viewport=dict(width=width, height=844 if phone else 900),
                    is_mobile=phone, has_touch=phone, service_workers="block")
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    p.set_default_timeout(120000)
    p.goto(base.rstrip("/")+"/pillars/mythos/fort/?keep=1&hour=14&crew=1"+("&worker=1" if phone and not before else ""))
    p.wait_for_function("window.__fortReady===true")
    cargo = p.evaluate(INIT, {"face":int(phone),"site":site})
    print(width, "before" if before else "after", "cargo", cargo, flush=True)
    assert cargo, "No actual load departed"
    card = p.locator("#card")
    panel = p.locator("#sheet")
    def click(label, parent=card):
        btn = parent.get_by_role("button", name=label, exact=True)
        btn.tap() if phone else btn.click()
    def shot(name):
        if out:
            p.screenshot(path=out/f"{width}-{'before-' if before else ''}{name}.png")
    if site:
        for stage in ["load","carry","drop"]:
            details=p.evaluate("""st=>{
              const {choose,R,state,tick}=W,id="house2484";
              const ready=()=>R.haul.hands.some(h=>h.w===id && h.st===st);
              for(let i=0;i<3000&&!ready();i++)tick();
              if(!ready())throw Error("Never reached "+st);
              const took=state();
              choose({x:2484,y:2516});
              if(took!==state())throw Error("The card changed the stock");
              return R.haul.hands.filter(h=>h.w===id).map(h=>[h.id,h.st,h.load]);
            }""",stage)
            print(width,stage,details,flush=True)
            row=card.locator(".site-freight")
            if not before:
                row.wait_for()
                label=row.inner_text()
                print(label,flush=True)
                assert {"load":"Loading","carry":"to site","drop":"Unloading"}[stage] in label
                assert row.locator("li").count()==len(details)
                assert "NaN" not in label and "undefined" not in label
                assert row.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
                assert not p.evaluate("document.documentElement.scrollWidth>innerWidth")
                row.scroll_into_view_if_needed()
            shot("site-"+stage)
        assert not errors,errors
        print(width,"site PASS",flush=True)
        p.close()
        return
    state = p.evaluate("W.state()")
    if before:
        p.wait_for_function("()=>{W.draw();return W.C.peek.pieces(W.w).length>0}", polling=500)
    click("Look inside")
    p.wait_for_function("()=>{W.draw();return W.C.peek.on?.b.id===W.w.id}", polling=500)
    def check_floor(floor):
        p.wait_for_function("""n=>{W.draw();const v=W.C.peek,o=v.on;
          return o?.f===n && Math.abs(o.h-v.top(o))<.001 && W.S.cuts?.length>0}""",
                            arg=floor, polling=300)
    check_floor(0)
    if not before:
        p.wait_for_function("""()=>{W.draw();return W.C.T.crews.get("~p_iron")?.n>=
            W.R.storage().warehouses.find(s=>s.id===W.w.id).goods.iron}""", polling=400, timeout=30000)
    shot("inside")
    if not before:
        for idx,label in enumerate(["Food","Tools","Wares","All bays"]):
            click(label)
            p.evaluate("W.draw()")
            assert p.evaluate("W.C.peek.on.bay")== [0,1,2,-1][idx]
            if idx==1:
                shot("tools")
        click("Upstairs")
        check_floor(1)
        shot("upstairs")
        click("Ground floor")
        check_floor(0)
    click("Stock by bay")
    panel.wait_for(state="visible")
    shot("stock")
    if not before:
        expected = p.evaluate("""()=>{
           const s=W.R.storage().warehouses.find(e=>e.id===W.w.id);
           const t=s.goods;
           return [(t.logs||0)+(t.beams||0)+(t.planks||0),t.stone,t.iron];
        }""")
        assert p.locator(".bay-cap meter").evaluate_all("mm=>mm.map(m=>m.value)") == expected
        assert not p.evaluate("document.documentElement.scrollWidth>innerWidth||document.querySelector('#sheet').scrollWidth>document.querySelector('#sheet').clientWidth+1")
        click("Town deliveries", panel)
        assert "On the road" in panel.inner_text()
        in_transit = p.evaluate("W.R.audit().inTransit")
        actual = {}
        for load in cargo:
            for item, amount in load.items():
                actual[item] = actual.get(item, 0) + amount
        assert actual == in_transit, (actual, in_transit)
        dispatched = p.evaluate("""async()=>{
          const {warehouseManifest}=await import('./js/inventory.js');
          const t={};
          for(const b of warehouseManifest(W.R).buildings)
            for(const x of b.outgoing)t[x.commodity]=(t[x.commodity]||0)+x.quantity;
          return t;
        }""")
        assert dispatched == actual,(actual,dispatched)
        shot("transit")
        click("Refresh", panel)
        click("This warehouse", panel)
        assert state == p.evaluate("W.state()"), "Viewing the store changed its contents"
        p.keyboard.press("Escape")
        panel.wait_for(state="hidden")
        click("Put the roof back")
        p.evaluate("W.draw();W.choose(W.g)")
        click("Look inside")
        check_floor(0)
        click("Stock by bay")
        count = p.evaluate("Math.floor(W.R.haul.kept().food)")
        assert f"{count} of" in panel.inner_text(), panel.inner_text()
        assert 375 < count <= 380
        shot("granary")
        click("Town deliveries", panel)
        click("This granary", panel)
        assert state == p.evaluate("W.state()")
        saved = p.evaluate("""()=>{W.C.keep();const s=W.R.save();return [s.res.food,s.res.wine,s.res.grapes,s.larder]}""")
        p.reload()
        p.wait_for_function("window.__fortReady===true")
        new = p.evaluate("""()=>{const s=__fort.C.R.save();return [s.res.food,s.res.wine,s.res.grapes,s.larder]}""")
        print(width, "reload", saved, new, flush=True)
        assert saved == new, (saved, new)
    assert not errors, errors
    print(width,"PASS",flush=True)
    p.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("base")
    cli.add_argument("--out", type=Path)
    cli.add_argument("--width", type=int, action="append")
    cli.add_argument("--before", action="store_true")
    cli.add_argument("--site", action="store_true")
    args = cli.parse_args()
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader",
                                     "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for width in args.width or [390, 1440]:
            check(br, args.base, width, args.out, args.before, args.site)
        br.close()
