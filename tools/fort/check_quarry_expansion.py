"""Pay for a four-tile quarry, expand to twelve, upgrade twice and reopen it.

Serve the checkout, then pass its root URL. Seed only materials and map positions
in an isolated context. Drive the normal dispatcher with the Fort manual clock.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

SETUP = """() => {
  const F=__fort,{S,C}=F,R=C.R;
  F.setMode('look'); F.choose(null);
  R.free=R.instant=R.hungry=false; R.peace=true;
  const supply=(logs,beams,planks)=>Object.assign(R.res,{logs,beams,planks});
  supply(1400,820,620); R.res.food=600; R.res.stone=100; R.census(); R.fellers.muster();
  const tiles=Array.from({length:12},(_,i)=>({type:'quarry',x:2490+i%4,y:2508+Math.floor(i/4),
    id:'paid'+i,rotation:0,owner:'joseph',level:1,placed_at:new Date().toISOString(),placed_by:'joseph'}));
  const tick=()=>{R.step(.1);S.time+=.1;for(const ev of R.events.splice(0))C.heard(ev);};
  const draw=()=>F.draw(S.time+.3);
  const pick=b=>{C.count();F.choose(null);F.choose({x:b.x,y:b.y});draw();};
  const bag=()=>[R.res.logs,R.res.beams,R.res.planks];
  const lay=ids=>F.lay(ids.map(i=>tiles[i]));
  const start=i=>{
    const b=tiles[i],w=R.works[R.layAt(b.x,b.y)];
    if(!w)throw Error("No construction job after payment");
    for(let i=0;i<9000 && w.t<w.T*.35;i++)tick();
    pick(b);return w.t/w.T;
  };
  const finish=()=>{
    let n=0;
    while(n++<12000 && Object.values(R.works).some(w=>w.tiles))tick();
    R.census();pick(tiles[0]);
    return [n,Object.keys(R.works),R.pitPlan.sites.map(s=>s.cells.length),
            [...R.quarries.values()].map(q=>q.b.level)];
  };
  S.cam.yaw=-.38;F.goTo(2492,2509.5,76);draw();
  window.paid={R,F,C,tiles,pick,supply,bag,lay,start,finish,draw};
}"""


def exercise(page, shots):
    page.evaluate(SETUP)
    card = page.locator("#card")
    button = card.locator(".pit-upgrade")
    view = page.locator("#wood-watch")

    def close():
        view.get_by_role("button", name="Back to map", exact=True).tap()
        view.wait_for(state="detached")

    def shot(stem):
        if shots:
            page.screenshot(path=shots / f"{stem}.png")

    for index, (batch, count, level, price) in enumerate([
        ([0, 1, 4, 5], 4, 1, [48, 28, 20]),
        ([2, 3, 6, 7, 8, 9, 10, 11], 12, 1, [96, 56, 40]),
        ([], 12, 3, [360, 216, 144]),
        ([], 12, 5, [720, 432, 288]),
    ]):
        before = page.evaluate("paid.bag()")
        if batch:
            assert page.evaluate("ids=>paid.lay(ids)", batch)
        else:
            assert "12 tiles" in button.inner_text()
            assert "This tile" in card.locator(".next button.pay").inner_text()
            if level == 3:
                # Enough for one bench, too little for the whole order.
                page.evaluate("()=>{paid.supply(30,18,12);paid.pick(paid.tiles[0])}")
                button.tap()
                assert page.evaluate("[paid.bag(),Object.keys(paid.R.works)]") == [[30, 18, 12], []]
                page.evaluate("q=>{paid.supply(...q);paid.pick(paid.tiles[0])}", before)
            button.scroll_into_view_if_needed()
            box = button.bounding_box()
            assert box["height"] >= 44 and box["x"] >= 0 and box["x"]+box["width"] <= 390, box
            assert box["width"] >= 320 and card.evaluate("c=>c.scrollWidth<=c.clientWidth")
            shot(f"quote-{level}")
            button.tap()
        debit = [a-b for a, b in zip(before, page.evaluate("paid.bag()"))]
        assert all(abs(a-b) < 1e-6 for a, b in zip(debit, price)), debit
        progress = page.evaluate("i=>paid.start(i)", batch[0] if batch else 0)
        assert .34 < progress < .5, progress
        card.get_by_role("button", name="Watch construction", exact=True).tap()
        view.wait_for(state="visible")
        page.evaluate("paid.draw()")
        assert "Quarry" in view.inner_text()
        shot(f"work-{index}")
        close()
        ticks, remaining, sizes, levels = page.evaluate("paid.finish()")
        print("Tiles", count, "grade", level, "debit", debit, "remaining steps", ticks, flush=True)
        assert not remaining and sizes == [count] and levels == [level]*count, (remaining, sizes, levels)
        card.locator(".watch-work").tap()
        view.wait_for(state="visible")
        page.evaluate("paid.draw()")
        assert f"{count} tiles" in view.inner_text()
        shot(f"built-{index}")
        close()
    assert button.count() == 0 and card.locator(".next button.pay").count() == 0
    assert page.evaluate("()=>{paid.C.keep();return !paid.C.bad && !('pitPlan' in paid.R.save())}")
    page.reload()
    page.wait_for_function("window.__fortReady===true")
    assert page.evaluate("""()=>{const R=__fort.C.R;R.census();return [
      R.pitPlan.sites.map(s=>s.cells.length),[...R.quarries.values()].map(q=>q.b.level),
      Object.keys(R.works)]}""") == [[12], [5]*12, []]
    print("Reopened one 12-tile crane works with no unfinished jobs")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base")
    parser.add_argument("--shots", type=Path)
    args = parser.parse_args()
    if args.shots:
        args.shots.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader",
                                            "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 390, "height": 844},
                                has_touch=True, is_mobile=True, service_workers="block")
        errors = []
        page.set_default_timeout(120000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.goto(args.base.rstrip("/") + "/pillars/mythos/fort/?keep=1&crew=1&hour=14")
        page.wait_for_function("window.__fortReady===true")
        exercise(page, args.shots)
        assert not errors, errors
        browser.close()
