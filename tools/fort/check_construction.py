"""Exercise paid construction with a disposable browser profile.

Serve the checkout, then run
python tools/fort/check_construction.py http://127.0.0.1:8377/ --shots /tmp/yards

The test seeds the starting supplies. Fort pays, schedules, moves each
load and builds the site. No test sets the work clock or delivery count.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

SETUP = """async type=>{
  const F=window.__fort,{C,S}=F,R=C.R,{footFor}=await import('./js/pieces.js');
  R.instant=false;R.free=false;R.peace=true;
  Object.assign(R.res,{logs:1200,beams:1000,planks:800,stone:1900,food:500,iron:800});
  const b={type,level:1,x:2492,y:2508,rotation:0,id:'proof-'+type,owner:'joseph',
    placed_at:new Date().toISOString(),placed_by:'joseph',foot:footFor(type,0)};
  const job=()=>S.sites.jobs.get(b.id)?.job;
  const work=()=>R.works[b.id];
  const draw=()=>F.draw(S.time);
  const tick=()=>{
    R.step(.05);S.time+=.05;
    for(const e of R.events.splice(0))C.heard(e);
  };
  const until=test=>{
    for(let n=0;n<12000;n++){if(test())return n;tick()}
    throw Error('Construction stalled');
  };
  const build=level=>{
    const before={...R.res};
    if(!F.lay([{...b,level}]))throw Error('Payment refused');
    C.count();F.choose(null);
    const w=work();
    if(!w?.bond || w.k!==(level===1?'up':'grow'))throw Error('No paid job');
    for(const [g,n] of Object.entries(w.need))
      if(Math.abs(before[g]-R.res[g]-n)>.01)throw Error('Payment mismatch '+g);
    S.cam.yaw=-.24;F.goTo(2492.5,2508.77,116);draw();
    return w.need;
  };
  const cam=()=>[S.cam.x,S.cam.y,S.cam.z,S.cam.yaw];
  const check=()=>JSON.stringify([work(),R.res]);
  window.proof={F,R,S,b,work,job,tick,until,draw,build,cam,check};
  F.setMode('look');
  return build(1);
}"""

LIFT = """()=> {
  const {b,work,job,until,tick,draw,F,S}=proof;
  const w=work(), j=job(), l=j.lifts[0];
  if(!l)throw Error('Missing lift');
  if(b.type==='warehouse'){
    until(()=>w.wait && w.t>l.a*w.T);
    if(w.got.beams!==20 || w.need.beams!==120)throw Error(JSON.stringify(w.got));
    const t=w.t;
    for(let n=0;n<20;n++)tick();
    if(w.t!==t)throw Error('Unfunded lift advanced');
  }else until(()=>w.t/w.T>=l.a+.4*(l.b-l.a));
  if(!(l.a<w.t/w.T && w.t/w.T<l.b))throw Error('Missed lift');
  draw();F.choose({x:b.x,y:b.y});
  return {worker:!!S.sites.far,clock:w.t/w.T,received:w.got,lift:l,retained:j.stays};
}"""

FINISH = """()=>{
  const {work,until,draw}=proof,w=work();
  until(()=>!work());draw();
  for(const [g,n] of Object.entries(w.need))
    if(Math.abs(n-(w.got[g]||0))>.01)throw Error('Missing '+g);
  return w.got;
}"""


def exercise(browser, base, name, worker, phone, folder):
    errors = []
    width, height = (390, 844) if phone else (1000, 660)
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=phone, is_mobile=phone, service_workers="block")
    page.set_default_timeout(120000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.goto(base.rstrip("/") + "/pillars/mythos/fort/?keep=1&crew=1&hour=14" +
              ("&worker=1" if worker else ""))
    page.wait_for_function("window.__fortReady===true")
    print(name, "paid", page.evaluate(SETUP, name), flush=True)

    def press(text, root="#wood-watch"):
        item = page.locator(root).get_by_role("button", name=text, exact=True)
        item.tap() if phone else item.click()

    def capture(tag):
        if folder:
            page.screenshot(path=folder / (name + "-" + tag + ".jpg"), quality=92)

    def inspect(tag):
        page.wait_for_function("proof.job()?.lifts?.length>0")
        info = page.evaluate(LIFT)
        print(name, tag, info, flush=True)
        assert info["worker"] == worker
        if tag == "upgrade":
            assert 0 < info["retained"] < 1 and info["lift"]["y"] > 1
        before, camera = page.evaluate("[proof.check(),proof.cam()]")
        press("Watch construction", "#card")
        press("Hoist")
        readout = page.locator("#wood-watch").inner_text()
        if name == "warehouse":
            assert "Waits for beams" in readout and "20 of 120" in readout, readout
        else:
            assert "Hoisting" in readout, readout
        capture(tag)
        press("Turn")
        assert page.evaluate("proof.cam()[3]") != camera[3]
        press("Delivery")
        if name == "warehouse":
            page.evaluate("""()=>{
              const {R,b,work,until,draw}=proof,t=work().t;
              until(()=>R.haul.hands.some(h=>h.w===b.id && h.st==='carry' && h.cart));
              if(work().t!==t)throw Error('Moved while waiting');
              draw();
            }""")
            assert "Cart on the way" in page.locator("#wood-watch").inner_text()
            capture("delivery")
            before = page.evaluate("proof.check()")
        assert page.evaluate("""()=>{
          const d=document.querySelector('#wood-watch');
          return d.scrollWidth<=d.clientWidth && [...d.querySelectorAll('button:not([hidden])')].every(el=>{
            const r=el.getBoundingClientRect();
            return r.height>=44 && r.width>=44 && r.left>=0 && r.right<=innerWidth &&
              r.top>=0 && r.bottom<=innerHeight;
          })
        }""")
        if phone:
            press("Back to map")
        else:
            page.keyboard.press("Escape")
        page.wait_for_function("!document.getElementById('wood-watch')")
        assert page.evaluate("proof.cam()") == camera
        assert page.evaluate("proof.check()") == before
        press("Set aside", "#card")
        assert page.evaluate("""()=>{
          const {work,tick,draw}=proof,w=work(),t=w.t;
          for(let n=0;n<40;n++)tick();
          draw();return w.held && !w.hands && w.t===t;
        }""")
        press("Go on", "#card")
        print(name, tag, "delivered", page.evaluate(FINISH), flush=True)

    inspect("hoist")
    if name == "sawmill":
        print("upgrade paid", page.evaluate("proof.build(3)"), flush=True)
        inspect("upgrade")
    assert not errors, errors
    page.close()


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("root")
    args.add_argument("--chromium")
    args.add_argument("--shots", type=Path)
    options = args.parse_args()
    if options.shots:
        options.shots.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=options.chromium,
                                    args=["--use-gl=angle", "--use-angle=swiftshader",
                                          "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        exercise(browser, options.root, "warehouse", True, True, options.shots)
        exercise(browser, options.root, "sawmill", False, False, options.shots)
        exercise(browser, options.root, "lumber", False, True, options.shots)
        browser.close()


if __name__ == "__main__":
    main()
