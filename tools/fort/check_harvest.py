"""Play a real field through all four phases, then follow collection and delivery.
The test uses isolated towns and the ordinary fields clock to reach each stage.
Only placement and starting supplies use fixtures.
"""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright

INIT="""async crop=>{
    const F=__fort,{S,C}=F,R=C.R,x=2470,y=2534,L=[];
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)L.push({type:"farm",level:1,id:"plot"+i+j,x:x+i,y:y+j,owner:"joseph",placed_by:"joseph",placed_at:new Date().toISOString(),rotation:0});
    const {footFor}=await import('./js/pieces.js');
    const {fieldCarrier}=await import('./js/harvest.js');
    const store=['flax','hemp'].includes(crop)?'warehouse':'granary';
    L.push({id:'destination',type:store,x:x+10,y:y-3,rotation:0,foot:footFor(store,0),level:1,
      owner:'joseph',placed_by:'joseph',placed_at:new Date().toISOString()});
    R.peace=R.instant=R.free=true;F.setMode('look');
    if(!await F.lay(L))throw Error("Field refused");
    R.instant=R.free=false;R.res.food=100;R.larder={bread:100};R.census();R.places();
    const W=R.fields, f=W.at(x,y); W.choose(f,crop,true);
    const yard=()=>R.yards.get("field|"+f.id),draw=()=>F.draw(S.time+.3);
    const progress=()=>f.ph==='grow'?W.stage(f):f.ph==='rest'?0:f.t/W.plan(f).W;
    const advance=(phase,at)=>{for(let i=0;i<30000;i++){
        if(f.ph===phase&&progress()>=at){draw();return [f.ph,f.crop,f.t,yard().goods]};
        const n=f.ph==='grow'?.5:.05;W.step(n);S.time+=n;
    }throw Error("Failed to reach "+phase+" at "+at)};
    const select=()=>F.choose({x:x+1,y:y+1}), state=()=>JSON.stringify([W.save(),yard().goods,R.res,S.cam.x,S.cam.y,S.cam.z,S.cam.yaw]);
    F.goTo(x+2.5,y+1.5,Math.min(140,innerWidth/6));draw();draw();
    window.H={R,S,W,f,draw,advance,select,state,F,C,yard,fieldCarrier};
    return [f.ph,f.crop,f.tiles.length];
}"""

def run(br,width,crop,base,out):
    phone=width<500
    p=br.new_page(viewport=dict(width=width,height=844 if phone else 900),is_mobile=phone,has_touch=phone,service_workers="block")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(150000)
    p.goto(base.rstrip("/")+"/pillars/mythos/fort/?keep=1&hour=14&crew=1"+("&worker=1" if phone else ""))
    p.wait_for_function("window.__fortReady===true")
    mixed=crop=="mixed"
    print(width,crop,p.evaluate(INIT,"wheat" if mixed else crop),flush=True)
    def press(name):
        k=p.get_by_role('button',name=name,exact=True)
        k.tap() if phone else k.click()
    def shot(name):
        p.evaluate("H.draw()")
        assert p.evaluate("""()=>[...document.querySelectorAll('#wood-watch button')].every(b=>{
            const r=b.getBoundingClientRect();
            return r.left>=0&&r.right<=innerWidth+.1&&r.top>=0&&r.bottom<=innerHeight+.1&&r.height>=44&&r.width>=44;
        })""")
        if out:
            p.screenshot(path=out/f"{width}-{crop}-{name}.png")
    if mixed:
        # One cart's worth carried over from successive plantings.
        p.evaluate("""()=>{
          const {W,f,select,draw}=H;
          for(const [crop,n] of [["rye",11],["oats",10],["wheat",19]]){
            W.choose(f,crop,true);W.pile(f,n);
          }
          draw();select();
        }""")
        press("Watch work")
        press("Harvest")
        shot("harvest")
    else:
        print(p.evaluate("H.advance('plough',.20)"))
        p.evaluate("H.select()")
        origin=p.evaluate('H.state()')
        press("Watch work")
        press("Rows")
        shot("plough")
        press("Turn")
        press("Back to map")
        p.locator("#wood-watch").wait_for(state="detached")
        assert origin==p.evaluate("H.state()")
        press("Watch work")
        press("Rows")
        print(p.evaluate("H.advance('sow',.32)"))
        shot("sow")
        print(p.evaluate("H.advance('grow',4)"))
        press("Field")
        shot("ripe")
        print(p.evaluate("H.advance('reap',.51)"))
        press("Rows")
        shot("rows")
        press("Harvest")
        shot("harvest")
        print(p.locator("#wood-watch").inner_text())
    press("Follow")
    assert "Waiting for pickup" in p.locator("#wood-watch").inner_text()
    load=p.evaluate("""()=>{
      const {R,f,draw,S,C}=H;
      const carrier=()=>H.fieldCarrier(R,f);
      for(let i=0;i<6000;i++){
        R.step(.05);S.time+=.05;
        for(const e of R.events.splice(0))C.heard(e);
        const hand=carrier();
        if(hand?.st==="back" && hand.s>2){H.h=hand;draw();return [hand.load,hand.cropLoad,hand.x,hand.y,hand.cart]}
      }
      throw Error("No pickup "+JSON.stringify([R.res.food,R.cap.food,H.yard()?.goods]));
    }""")
    print("Load",load,p.locator(".wt-readout").inner_text(),flush=True)
    assert p.evaluate("Math.hypot(H.S.cam.x-H.h.x,H.S.cam.y-H.h.y)<2")
    if mixed:
        assert load[4] and load[1]=={"rye":11,"oats":10,"wheat":19}, load
        assert p.evaluate("""()=>{
          const hands=H.R.haul.hands.filter(h=>h.harvestFrom&&h.st==="back");
          return hands.length===1 && H.yard().goods.food==null;
        }""")
    shot("follow")
    assert " to " in p.locator(".wt-readout").inner_text()
    print("Delivery",p.evaluate("""()=>{
      const {R,h,S,C,draw}=H;
      for(let i=0;i<8000;i++){
        R.step(.05);S.time+=.05;
        for(const e of R.events.splice(0))C.heard(e);
        if(!h.harvestFrom){draw();return [R.res.food,R.larder]}
      }
      throw Error("Delivery stalled");
    }"""),flush=True)
    if mixed:
        assert p.evaluate("H.R.larder.wheat===19 && H.R.larder.rye===11 && H.R.larder.oats===10")
    press("Back to map")
    print("errors",errors,flush=True)
    assert not errors
    p.close()

if __name__ == "__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("base",help="Served Hub root")
    cli.add_argument("--out",type=Path)
    cli.add_argument("--width",action="append",type=int)
    cli.add_argument("--crop",action="append")
    args=cli.parse_args()
    if args.out:
        args.out.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pl:
        br=pl.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for width in args.width or [390,1440]:
            for crop in args.crop or ["wheat","mixed"]:
                run(br,width,crop,args.base,args.out)
        br.close()
