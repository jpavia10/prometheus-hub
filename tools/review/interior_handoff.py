"""Exercise the real painted entrance and return, including the cold tap.

Run from the Hub checkout with Playwright and Chromium. An optional local
--media directory holds the verified files from prometheus-media-worlds/a.
python tools/review/interior_handoff.py --cold --rooms observatory piano
python tools/review/interior_handoff.py --desktop
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from interior_threshold_frames import serve, media, ANDROID

NEUTRAL = {"titan", "midas", "continuity"}
MONITOR = """()=>{
  if(!location.pathname.includes('/interiors/'))return;
  const trace=window.proof={frames:0,gaps:[],steps:[]};
  function watch(t){
    const view=document.querySelector('#view');
    const shows=i=>i && !i.hidden && i.naturalWidth && i.isConnected;
    const state=shows(document.querySelector('#art'))?'full':
      shows(document.querySelector('#preview'))?'preview':
      shows(window.__ptxPaint?.arrival?.cover)?'door':
      shows(document.querySelector('.ptx-paint img'))?'move':'empty';
    if(state!=='empty'||trace.frames){
      trace.frames++;
      if(view&&state==='empty')trace.gaps.push(t);
      if(trace.steps.at(-1)?.[0]!==state)trace.steps.push([state,Math.round(t)]);
    }
    if(t<12000&&state!=='full')requestAnimationFrame(watch);
  }
  requestAnimationFrame(watch);
}"""
END = "()=>window.__ptxAdapter?.events.find(e=>e.type==='end')"


def visit(browser, args, room, district):
    w, h, dpr = (1440, 900, 1) if args.desktop else (384, 832, 3)
    c = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr,
                            is_mobile=not args.desktop, has_touch=not args.desktop,
                            service_workers="block", **({} if args.desktop else {"user_agent": ANDROID}))
    errors = []
    try:
        c.add_init_script("("+MONITOR+")()")
        page = c.new_page()
        page.set_default_timeout(14000)
        page.on("pageerror", lambda e: errors.append(str(e)))

        def artwork(route):
            # Simulate navigation winning the race with the exterior's warm-up.
            if args.cold and "/interiors/" not in page.url:
                return route.abort()
            if args.media:
                return route.fulfill(path=args.media / route.request.url.split("/")[-1])
            return media(route)

        page.route("**/prometheus-media-worlds/a/*", artwork)
        page.goto(args.site + f"?arrival=skip&place={district}&pillar={room}&entry=1")
        link = f'[data-room="{room}"]'
        page.wait_for_selector(link)
        if not args.cold:
            page.wait_for_function("k=>window.__ptxPaint.hasRoom(k)", arg=room)
            if args.sharp:
                page.wait_for_function("k=>!!sessionStorage.getItem('prometheus.ptx.astra.near.'+k)", arg=room)
        page.click(link)
        page.wait_for_url("**/interiors/**")
        inbound = page.wait_for_function(END).json_value()
        page.wait_for_selector("#art[data-tier]", state="visible")
        page.wait_for_function("()=>window.proof.steps.at(-1)?.[0]==='full'")
        report = page.evaluate("window.proof")
        report.update(room=room, enter=inbound["plan"], ended=inbound["ended"],
                      tier=page.get_attribute("#art", "data-tier"))
        page.click("#exit")
        page.wait_for_url("**/?**")
        outbound = page.wait_for_function(END).json_value()
        page.wait_for_selector(link)
        report.update(back=outbound["plan"], returned=outbound["ended"], errors=errors)
        assert not errors and not report["gaps"], report
        assert any(s[0] == "preview" for s in report["steps"]), report
        assert inbound["kind"] == "arrival" and outbound["kind"] == "return", report
        assert inbound["ended"] == outbound["ended"] == "complete", report
        if not args.cold:
            assert inbound["plan"] == outbound["plan"] == "painted", report
        return report
    finally:
        c.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site")
    parser.add_argument("--media", type=Path)
    parser.add_argument("--chromium")
    parser.add_argument("--rooms", nargs="+")
    parser.add_argument("--desktop", action="store_true")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--cold", action="store_true")
    mode.add_argument("--sharp", action="store_true")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    atlas = json.loads((root/"city-atlas/atlas.json").read_text())
    rooms = args.rooms or [k for k in atlas["pillars"] if k not in NEUTRAL]
    server = None
    if not args.site:
        server, args.site = serve(root)
    failed = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        for room in rooms:
            try:
                print(json.dumps(visit(browser, args, room, atlas["pillars"][room]["district"])), flush=True)
            except Exception as e:
                print(json.dumps({"room": room, "failure": str(e)}), flush=True)
                failed.append(room)
        browser.close()
    if server:
        server.shutdown()
    if failed:
        raise SystemExit("Failed " + ", ".join(failed))


if __name__ == "__main__":
    main()
