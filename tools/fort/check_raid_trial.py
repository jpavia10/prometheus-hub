"""Exercise the optional raid trial in a fresh, isolated Chromium profile."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

SETUP="""async trial=>{
  const F=__fort,{C,S}=F,R=C.R;
  const {footFor}=await import('./js/pieces.js');
  if(!!R.raidTrial!==trial)throw Error('wrong mode');
  const block=(type,x,y)=>({type,x,y,rotation:0,level:1,id:type+'-def',
    foot:footFor(type,0),owner:'joseph',placed_by:'joseph',placed_at:new Date().toISOString()});
  F.setMode("look");R.free=R.instant=true;
  if(!await F.lay([block('magetower',2492,2508),block('townhall',2499,2508),
       block('keep',2495,2499),block('barracks',2484,2502)]))throw Error("Placement failed");
  C.count();R.instant=R.free=R.peace=false;R.census();
  F.choose(null);F.goTo(2495,2507,innerWidth<500?49:78);F.draw(3);
  window.scene={R,F,C,S};
  return [R.guns.length,F.defenseRating().defenseScore];
}"""
BATTLE="""()=>{
  const {R,F,C,S}=scene;
  const m=R.man('hunter',1,2496,2507), guard=R.man('sword',0,2493,2506);
  m.raid=1;m.sorcerer=!!R.raidTrial;
  for(let i=0;i<3;i++)R.man('raider',1,2496+i*.4,2506+i*.16).raid=1;
  R.think(m,.12);R.battery(.12);
  for(const shot of R.shots) shot.t=.5;
  F.draw(4);C.keep();
  return R.shots.map(q=>q.spell||'arrow');
}"""
def check(br,base,width,out,before):
    p=br.new_page(viewport=dict(width=width,height=844 if width==390 else 900),
       is_mobile=width==390,has_touch=width==390,service_workers='block')
    errs=[]
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    p.set_default_timeout(90000)
    url=base.rstrip('/')+'/pillars/mythos/fort/?keep=1&hour=16'+('' if before else '&raidTrial=1')
    p.goto(url)
    p.wait_for_function("window.__fortReady===true")
    saved="()=>[localStorage.getItem('prometheus.mythos.fort.v1'),localStorage.getItem('prometheus.mythos.fort.realm.v1')]"
    initial=p.evaluate(saved)
    guns,rating=p.evaluate(SETUP,not before)
    shots=p.evaluate(BATTLE)
    print(width,"defense",rating,"guns",guns,shots,flush=True)
    if not before:
        assert guns==3 and 'ember' in shots and 'frost' in shots and shots.count('arrow')>=4
        assert p.evaluate(saved)==initial
    if out:p.screenshot(path=out/f"{width}-{'before' if before else 'trial'}.png")
    p.evaluate("()=>__fort.openDefenseRating()")
    p.locator("#sheet .dr-hero").wait_for()
    assert p.locator("#sheet .dr-hero").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    if out:p.screenshot(path=out/f"{width}-{'score-before' if before else 'score'}.png")
    if not before:
        assert "RAID TRIAL" in p.inner_text("#sheet .dr-hero")
        p.reload()
        p.wait_for_function("window.__fortReady===true")
        assert p.evaluate("()=>__fort.C.R.guns.length") == 3
        assert p.evaluate(saved)==initial
        p.goto(base.rstrip('/')+'/pillars/mythos/fort/?keep=1&hour=16')
        p.wait_for_function("window.__fortReady===true")
        assert p.evaluate("()=>!__fort.C.R.raidTrial && !__fort.C.R.guns.length")
    print(width,'errors',errs,flush=True)
    assert not errs,errs
    p.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base")
    parser.add_argument("--width",type=int,action="append")
    parser.add_argument("--out",type=Path)
    parser.add_argument("--before",action="store_true")
    args=parser.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for width in args.width or [390,1440]:check(br,args.base,width,args.out,args.before)
        br.close()
