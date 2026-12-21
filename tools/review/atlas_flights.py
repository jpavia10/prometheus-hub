"""Drive both directions of every public in-atlas move on a phone-size browser.

Run e.g. python tools/review/atlas_flights.py --rooms presence foundry
Use --history with a local --media directory (the Worlds repo's a/ directory)
to also exercise a real Step inside and browser Back at each doorway.
"""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright
from interior_threshold_frames import ANDROID, serve, media

NEUTRAL = {"titan", "midas", "continuity"}
# Sample in the second half of each flight, while the overlay is still present.
# The live plate must already be at its final camera, including reverse zooms.
PROBE = """() => {
  const root = document.querySelector('[data-flight]');
  if(!root)return false;
  const clock = root.getAnimations({subtree:true}).find(a=>a.effect.getTiming().fill==='both');
  const t = clock && clock.currentTime/clock.effect.getTiming().duration;
  if(!(t>.45 && t<1))return false;
  const im = document.querySelector('#plates img:not([data-underpaint])');
  const c = root.querySelector('canvas');
  const b = im.getBoundingClientRect();
  return {id:root.dataset.flight, texture:c?.width,
    bounds:[b.left,b.top,b.width], ready:im.complete && !!im.naturalWidth};
}"""
PLATE = """() => {
  const im=document.querySelector('#plates img:not([data-underpaint])');
  const b=im.getBoundingClientRect(), base=im.motionPlate;
  return {bounds:[b.left,b.top,b.width],
    aligned:!base || (base.isConnected && base.style.transform===im.style.transform &&
                      base.parentNode===im.parentNode && base.nextElementSibling===im)};
}"""
# A history navigation may restore the live document or reconstruct it.
MONITOR = """(()=>{
  if(performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return;
  const restored=window.restoreCheck={boot:0, door:false, widths:[]};
  function check() {
    const cover=document.querySelector('.ptx-door-restore');
    const boot=document.getElementById('atlas-boot');
    if(cover||boot)restored.widths.push(innerWidth);
    if(cover?.naturalWidth)restored.door=true;
    if(boot&&!boot.hidden&&getComputedStyle(boot).visibility==='visible')restored.boot++;
    if(!boot?.hidden)requestAnimationFrame(check);
  }
  requestAnimationFrame(check);
})()"""


def close(a, b):
    return max(abs(x-y) for x, y in zip(a, b)) < 1


def move(p, trigger, arrived, key):
    trigger.click()
    try:
        mid = p.wait_for_function(PROBE, timeout=5500).json_value()
    except Exception as e:
        raise AssertionError((key, arrived, p.url, str(e))) from e
    assert mid["id"] == key and mid["ready"] and 0 < mid.get("texture", 0) <= 2896, mid
    p.wait_for_selector("[data-flight]", state="detached")
    p.wait_for_selector(arrived)
    end = p.evaluate(PLATE)
    assert end["aligned"] and close(mid["bounds"], end["bounds"]), (key, mid, end)


def history(p, link):
    p.wait_for_selector("#plates img[data-tier=ultra]")
    start = p.evaluate(PLATE)
    assert start["aligned"], start
    p.locator(link).click()
    p.wait_for_url("**/interiors/**")
    p.wait_for_selector("#art[data-tier]")
    p.wait_for_selector(".ptx-paint", state="detached")
    p.go_back()
    p.wait_for_selector(link)
    p.wait_for_selector(".ptx-door-restore", state="detached")
    outcome = p.evaluate("window.restoreCheck")
    if outcome:
        assert not outcome["boot"] and all(w == p.viewport_size["width"] for w in outcome["widths"]), outcome
    end = p.evaluate(PLATE)
    assert close(start["bounds"], end["bounds"]), (start, end, outcome, p.url)


def district(browser, args, d, rooms):
    ctx = browser.new_context(
        viewport={"width": 1440, "height": 900} if args.desktop else {"width": 384, "height": 832},
        device_scale_factor=1 if args.desktop else 3, has_touch=not args.desktop,
        is_mobile=not args.desktop, service_workers="block",
        **({} if args.desktop else {"user_agent": ANDROID}))
    try:
        ctx.add_init_script(MONITOR)
        p = ctx.new_page()
        p.set_default_timeout(15000)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        if args.media:
            p.route("**/prometheus-media-worlds/a/*", lambda r:
                    r.fulfill(path=args.media / r.request.url.split("/")[-1]))
        elif not args.site.startswith("https://") and args.history:
            p.route("**/prometheus-media-worlds/a/*", media)
        elif not args.site.startswith("https://"):
            p.route("**/prometheus-media-worlds/a/*", lambda r: r.abort())
        p.goto(args.site + "?arrival=skip")
        p.click("#catalog")
        row = p.locator("#drawer button.section").filter(has_text=d["name"]).first
        move(p, row, "[data-pick]", d["id"])
        for k in rooms:
            pick, link = f'[data-pick="{k}"]', f'[data-room="{k}"]'
            move(p, p.locator(pick), "#rail .portal", k)
            move(p, p.locator("#rail .portal"), link, k)
            if args.history:
                history(p, link)
            move(p, p.locator("#out"), "#rail .portal", k)
            move(p, p.locator("#back"), pick, k)
            print(k, "passed", flush=True)
        move(p, p.locator("#back"), "[data-district]:visible", d["id"])
        assert not errors, errors
        print(d["id"], "passed", flush=True)
    finally:
        ctx.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site")
    parser.add_argument("--media", type=Path)
    parser.add_argument("--chromium")
    parser.add_argument("--rooms", nargs="+")
    parser.add_argument("--desktop", action="store_true")
    parser.add_argument("--history", action="store_true")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    atlas = json.loads((root/"city-atlas/atlas.json").read_text())
    public = set(atlas["pillars"]) - NEUTRAL
    wanted = set(args.rooms) if args.rooms else public
    if not wanted <= public:
        parser.error("Unknown or neutral room")
    server = None
    if not args.site:
        server, args.site = serve(root)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        failed = []
        for d in atlas["districts"]:
            rooms = [k for k in d["pillars"] if k in wanted]
            if not rooms:
                continue
            try:
                district(browser, args, d, rooms)
            except Exception as e:
                print(d["id"], "failed", str(e)[:450], flush=True)
                failed.append(d["id"])
        browser.close()
    if server:
        server.shutdown()
    if failed:
        raise SystemExit("Failed " + ", ".join(failed))
