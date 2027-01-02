"""Measure only, not to be merged: the arrival at the same moments, today's game and the branch, at his phone's size."""
import base64, sys
from playwright.sync_api import sync_playwright
NAME, SITE = sys.argv[1:3]; MOMENTS = [7, 18, 30, 44, 60, 76, 92, 112, 132]
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"]); c = b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300])); q.set_default_timeout(90000); q.on("dialog", lambda d: d.accept())
    def shot(name):
        try: t = base64.b64encode(q.screenshot(type="jpeg", quality=82, timeout=150000)).decode()
        except Exception as e: print("no picture", name, str(e)[:120], flush=True); return
        print(f"@@arr-{NAME}-{name} {len(t)}"); [print("@" + t[i:i + 4000]) for i in range(0, len(t), 4000)]; print("@@end", flush=True)
    say = lambda: q.evaluate("(() => { const R = window.__fort.C.R, op = R.opening; return [op.phase, +(op.elapsedSec - (op.pathStart || 0)).toFixed(1)]; })()")
    q.goto(SITE + "pillars/mythos/fort/", wait_until="load"); q.get_by_role("button", name="Start new fort").wait_for(timeout=150000); q.get_by_role("button", name="Start new fort").tap(); q.wait_for_timeout(1500)
    try: s = q.get_by_role("button", name="Skip").first; s.wait_for(timeout=15000); s.tap()
    except Exception as e: print("no film", str(e)[:100])
    q.locator("[data-op-act=confirm]").wait_for(timeout=150000); q.wait_for_timeout(1000); q.locator("[data-op-act=confirm]").tap(); q.wait_for_timeout(900)
    for m in MOMENTS:
        n = 0
        while say()[1] < m and say()[0] not in ("camp_complete",) and n < 900: q.evaluate("() => { window.__fort.C.R.step(.1); window.__fort.S.dirty = true; }"); n += 1
        q.wait_for_timeout(1300); print(NAME, m, say(), flush=True); shot(f"{m:03d}")
    n = 0
    while say()[0] != "camp_complete" and n < 1500: q.evaluate("() => window.__fort.C.R.step(.1)"); n += 1
    q.wait_for_timeout(6000); print(NAME, "done", say()); shot("999-done"); print("errors", er); b.close()
