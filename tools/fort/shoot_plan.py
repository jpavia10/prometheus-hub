"""Measure only, not to be merged: the furniture page at the size of his phone, in a real browser. The pictures come out in the log."""
import base64, sys
from playwright.sync_api import sync_playwright
NAME, SITE = sys.argv[1:3]
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"]); c = b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300])); q.on("console", lambda m: er.append(m.text[:200]) if m.type == "error" else None)
    def shot(name, full=False): d = q.screenshot(type="jpeg", quality=80, full_page=full); t = base64.b64encode(d).decode(); print(f"@@{NAME}-{name} {len(t)}"); [print("@" + t[i:i + 4000]) for i in range(0, len(t), 4000)]; print("@@end", flush=True)
    for n, tiles in (("l", "321/100"), ("two", "12/20")):
        q.goto(SITE + "tools/fort/furniture.html?tiles=" + tiles, wait_until="load"); q.wait_for_timeout(1500); print(NAME, tiles, q.locator("#say").inner_text(), "width", q.evaluate("[document.documentElement.scrollWidth, innerWidth]"), "errors", er); shot(n + "-open"); shot(n + "-full", True)
    if NAME == "after":
        q.locator("#door").tap(); print("door", q.locator("#door").inner_text()); q.locator("#any").tap(); q.wait_for_timeout(200); print("any", q.locator("#say").inner_text()); q.select_option("#what", "A townhouse"); q.wait_for_timeout(200); v = q.locator("canvas").first; bx = v.bounding_box(); v.tap(position={"x": bx["width"] * .5, "y": bx["height"] * .3}); print("tap", q.locator("#say").inner_text()); print("small", q.evaluate("[...document.querySelectorAll('button,select,input')].map((e) => e.getBoundingClientRect()).filter((r) => r.height < 44 || r.right > innerWidth).length")); print("times", q.evaluate("(() => { const b = document.querySelector('#any'), o = []; for (let i = 0; i < 40; i++) { const t = performance.now(); b.click(); o.push(performance.now() - t); } o.sort((a, b) => a - b); return [o[20], o[39]].map(Math.round); })()"))
    print("errors", er); b.close()
