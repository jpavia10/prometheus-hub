"""Touch-test the actual quarry card, construction crew and work camera.

Run against a served checkout with Playwright and Chromium. An isolated page
uses the manual clock. Only the starting plot and supplies are seeded.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

SETUP = """async () => {
  const F=window.__fort, {C,S}=F, R=C.R, {lotSize}=await import('./js/stonework.js');
  const b={type:'quarry',level:1,x:2492,y:2508,rotation:0,id:'work-quarry',
    owner:'joseph',placed_at:new Date().toISOString(),placed_by:'joseph'};
  R.instant=true; R.free=true;
  F.setMode('look'); F.lay([b]); C.count(); F.choose(null);
  R.free=false; R.instant=false;
  S.cam.yaw=-.24; F.goTo(b.x+.5,b.y+.18,96);
  Object.assign(R.res,{stone:100,logs:550,food:600,beams:100,planks:100});
  R.hungry=false; R.fellers.muster();
  const site=()=>R.quarries.get(b.id);
  const select=()=>F.choose({x:b.x,y:b.y});
  const pose=()=>{
    const q=site();
    R.gain(((.56-q.turn+1)%1)*lotSize(q.b)/q.rate);
    F.draw(24);
  };
  const bag=()=>[R.res.logs,R.res.beams,R.res.planks];
  const state=()=>JSON.stringify([R.res,R.works,site().turn,[...R.yards.values()].map(y=>y.goods),
    S.cam.x,S.cam.y,S.cam.z,S.cam.yaw]);
  window.testPit={F,R,S,b,site,select,pose,bag,state,toast:document.querySelector('#toast')};
  R.gain(.18/site().rate); F.draw(22); select();
}"""

BUILD = """() => {
  const {F,R,b,site,select}=testPit;
  let i=0;
  for(;i<7200 && R.layAt(b.x,b.y);i++){
    R.step(.1);
    for (const e of R.events.splice(0)) F.C.heard(e);
  }
  if(!i || R.layAt(b.x,b.y))throw Error("Construction was skipped or stalled");
  F.C.count(); F.draw(25); select();
  return [i,site().b.level,site().rate];
}"""

VIEW = """() => {
  const {F}=testPit;
  F.draw(26);
  const d=document.querySelector('#wood-watch[open]');
  for(const button of d.querySelectorAll('button')){
    const r=button.getBoundingClientRect();
    if(r.height<44 || r.width<44 || r.left<0 || r.right>innerWidth || r.bottom>innerHeight || r.top<0)
      throw Error('Unusable control '+button.textContent+' '+JSON.stringify(r));
  }
  if(d.scrollWidth>d.clientWidth)throw Error('View wider than screen');
  return [d.innerText,[...F.C.T.crews].filter(([k,v])=>/stone/i.test(k)&&v.n).map(([k])=>k)];
}"""


def exercise(page, shots, desktop):
    page.evaluate(SETUP)
    card = page.locator("#card")
    view = page.locator("#wood-watch")

    def shot(name):
        if shots:
            page.screenshot(path=shots / (name + ".jpg"), type="jpeg", quality=91)

    def back(escape=False):
        if escape:
            page.keyboard.press("Escape")
        else:
            view.get_by_role("button", name="Back to map").tap()
        view.wait_for(state="detached")
        card.locator(".watch-work").wait_for()
        assert page.evaluate("testPit.toast && testPit.toast===document.querySelector('#toast')")

    last_rate = 0
    for n, (title, tab, mesh) in enumerate([
        ("Splitting floor", "Skids", "~millSpinStoneRoller"),
        ("Travelling gantry", "Hoist", "~stoneTrolley"),
        ("Slewing crane", "Hoist", "~stoneJib"),
    ], 1):
        text = card.inner_text()
        assert title in text and "1 worker per 2 tiles" in text, text
        level, rate = page.evaluate("[testPit.site().b.level,testPit.site().rate]")
        assert level == n * 2 - 1 and rate > last_rate, (level, rate)
        last_rate = rate
        print(f"{title} · {rate:.2f} stone/min")
        shot(f"card-{n}")
        page.evaluate("testPit.pose()")
        before = page.evaluate("testPit.state()")
        card.locator(".watch-work").tap()
        view.get_by_role("button", name=tab, exact=True).tap()
        label, parts = page.evaluate(VIEW)
        assert title in label and mesh in parts and "~stoneLoad" in parts, (label, parts)
        if n > 1:
            assert "~stoneSling" in parts and "~stoneHook" in parts
        if n == 3:
            assert "~millSpinStoneWheel" in parts
        shot(f"stage-{n}")
        if n == 3:
            angle = page.evaluate("testPit.S.cam.yaw")
            view.get_by_role("button", name="Turn", exact=True).tap()
            assert page.evaluate("testPit.S.cam.yaw") != angle
        back(escape=n == 2)
        assert before == page.evaluate("testPit.state()"), "Camera altered inventory, work, pose or map view"
        if n == 3:
            assert card.locator(".next button.pay").count() == 0
            break
        before = page.evaluate("testPit.bag()")
        card.locator(".next button.pay").first.tap()
        bill = [a - b for a, b in zip(before, page.evaluate("testPit.bag()"))]
        print("Debited timber, beams, planks", bill)
        assert all(abs(x - n * y) < 1e-6 for x, y in zip(bill, [30, 18, 12])), bill
        progress = page.evaluate("""() => {
          const {F,R,b,select}=testPit, id=R.layAt(b.x,b.y), w=R.works[id];
          if(!w)throw Error('No paid job to inspect');
          for(let i=0;i<6400 && w.t<w.T*.54;i++){
            R.step(.1);
            for (const e of R.events.splice(0)) F.C.heard(e);
          }
          F.C.count(); select(); F.draw(24.3);
          return w.t/w.T;
        }""")
        assert .5 < progress < 1, progress
        card.get_by_role("button", name="Watch construction",exact=True).tap()
        view.wait_for(state="visible")
        page.evaluate("testPit.F.draw(24.4)")
        print("Building",n,round(progress,2),view.inner_text()[:130],flush=True)
        assert "Quarry" in view.inner_text()
        shot(f"building-{n}")
        back()
        steps, built, output = page.evaluate(BUILD)
        assert built == level + 2 and output > rate
        print("Crew finished in", steps, "further simulation steps")

    stock = "testPit.R.yards.get('quarry|623|627').goods.stone"
    waiting = page.evaluate(stock)
    card.locator('[title="Pause production"]').tap()
    assert page.evaluate("testPit.R.stopped[testPit.b.id]")
    frozen = page.evaluate("testPit.site().turn")
    page.evaluate("testPit.R.gain(.02)")
    assert page.evaluate("testPit.site().turn") == frozen
    assert page.evaluate(stock) == waiting
    card.locator(".watch-work").tap()
    assert "Production paused" in page.evaluate(VIEW)[0]
    back()
    card.locator('[title="Resume production"]').tap()
    page.evaluate("testPit.R.gain(.02)")
    assert page.evaluate("testPit.site().turn") != frozen
    print("Pause held and resume advanced the same machine")
    if desktop:
        page.set_viewport_size({"width": 1440, "height": 900})
        page.evaluate("testPit.pose()")
        card.locator(".watch-work").tap()
        view.get_by_role("button", name="Hoist", exact=True).tap()
        assert "~stoneJib" in page.evaluate(VIEW)[1]
        shot("desktop")
        back()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", help="Root URL of Prometheus Hub")
    parser.add_argument("--shots", type=Path)
    parser.add_argument("--desktop", action="store_true")
    args = parser.parse_args()
    if args.shots:
        args.shots.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader",
                                          "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                                is_mobile=True, service_workers="block")
        page.set_default_timeout(180000)
        errors = []
        page.on("pageerror", lambda e: (print(e,flush=True),errors.append(str(e))))
        page.goto(args.base.rstrip("/") + "/pillars/mythos/fort/?keep=1&crew=1&hour=14")
        page.wait_for_function("window.__fortReady===true")
        exercise(page, args.shots, args.desktop)
        assert not errors, errors
        browser.close()
        print("PASS · Two paid builds, all three working views, turn, return and production controls")
