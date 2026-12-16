"""Classic deck boots while optional reference requests are stalled.
Synthetic browser context only; no private reads or external providers."""
import sys
from playwright.sync_api import sync_playwright

base=sys.argv[1].rstrip("/")+"/"
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    c=b.new_context(viewport={"width":390,"height":844},reduced_motion="reduce",service_workers="block")
    page=c.new_page();held=[];errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    def route(r):
        u=r.request.url
        if not u.startswith(base):r.abort();return
        if u.endswith("/pillar.json") or u.endswith("/fixed-dates.json") or u.endswith("/fixed-dates.js"):
            held.append(r);return
        r.continue_()
    c.route("**/*",route)
    page.goto(base+"?now=2026-11-20T09:00&home=orbit&nosweep=1#/",wait_until="domcontentloaded")
    page.wait_for_function("document.documentElement.classList.contains('ready') && document.querySelector('.realm .rl-pl')",timeout=15000)
    assert "/legacy.html" in page.url,page.url
    assert len(held)>=29,len(held)
    assert page.locator(".realm .rl-pl").count()>0
    assert page.locator(".wx-chip").count()>0
    assert not errors,errors
    print(f"PASS classic startup with {len(held)} intentionally stalled public resources; route and shell rendered",flush=True)
    c.close();b.close()
