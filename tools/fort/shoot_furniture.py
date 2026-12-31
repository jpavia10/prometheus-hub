"""Measure only, not to be merged: the furniture page at the size of his phone, in a real browser. The pictures come out in the log."""
import base64, io, sys
from playwright.sync_api import sync_playwright
SITE = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"]); c = b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300])); q.on("console", lambda m: er.append(m.text[:200]) if m.type == "error" else None)
    def shot(name, full=False): d = q.screenshot(type="jpeg", quality=72, full_page=full); t = base64.b64encode(d).decode(); print(f"@@{name} {len(t)}"); [print("@" + t[i:i + 4000]) for i in range(0, len(t), 4000)]; print("@@end", flush=True)
    q.goto(SITE + "tools/fort/furniture.html", wait_until="load"); q.wait_for_timeout(1500); print("title", q.title(), "say", q.locator("#say").inner_text() if q.locator("#say").count() else "", "width", q.evaluate("[document.documentElement.scrollWidth, innerWidth]"), "errors", er)
    shot("open"); q.evaluate("document.querySelector('#floors').scrollIntoView()"); q.wait_for_timeout(200); shot("floors")
    for i in (0, 5, 5, 6, 9, 9, 9): q.locator("#tiles button").nth(i).tap()
    q.wait_for_timeout(300); print("tapped", q.locator("#say").inner_text()); shot("tapped"); q.select_option("#what", "A tavern"); q.wait_for_timeout(300); q.evaluate("document.querySelector('#floors').scrollIntoView()"); q.wait_for_timeout(200); shot("tavern")
    v = q.locator("canvas").first; bx = v.bounding_box(); v.tap(position={"x": bx["width"] * .5, "y": bx["height"] * .3}); print("tap on the plan:", q.locator("#say").inner_text())
    t = q.evaluate("""async () => { const F = await import(new URL('../../pillars/mythos/fort/js/furnish.js', location.href)), P = await import(new URL('./trial-plan.mjs', location.href)), o = []; for (const s of ['321/110', '3232/1321/2222']) for (const r of F.roomsOf(P.fromTiles(s, { seed: 3 }))) { const g = F.furnishing(r); for (;;) { const t = performance.now(), d = g.next().done; o.push(performance.now() - t); if (d) break; } } o.sort((a, b) => b - a); return [o.length, o.reduce((a, b) => a + b, 0), o[Math.floor(o.length * .05)], o[0]]; }"""); print("steps %d, all %.0f ms, slowest 5%% %.1f ms, worst %.1f ms" % tuple(t)); print("errors", er); b.close()
