"""Measure only, not to be merged: the boards carried off the long wagon, at the same moments on main and on the branch, at his phone's size."""
import base64, sys
from playwright.sync_api import sync_playwright
NAME, SITE = sys.argv[1:3]
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"]); c = b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300])); q.set_default_timeout(90000); q.on("dialog", lambda d: d.accept())
    def shot(name):
        try: t = base64.b64encode(q.screenshot(type="jpeg", quality=84, timeout=150000)).decode()
        except Exception as e: print("no picture", name, str(e)[:120], flush=True); return
        print(f"@@pl-{NAME}-{name} {len(t)}"); [print("@" + t[i:i + 4000]) for i in range(0, len(t), 4000)]; print("@@end", flush=True)
    say = lambda: q.evaluate("() => { const op = window.__fort.C.R.opening; return [op.phase, +(op.journey && op.journey.unloadTime || 0).toFixed(2)]; }")
    look = lambda x, y, z, low: q.evaluate("([x, y, z, low]) => { const F = window.__fort, k = F.C.R.opening.campCenter(); Object.assign(F.S.cam, { x: k[0] + x, y: k[1] + y, z, yaw: .1, low, lowK: 1 }); F.S.view(); F.S.dirty = true; }", [x, y, z, low])
    q.goto(SITE + "pillars/mythos/fort/", wait_until="load"); q.get_by_role("button", name="Start new fort").wait_for(timeout=150000); q.get_by_role("button", name="Start new fort").tap(); q.wait_for_timeout(1500)
    try: s = q.get_by_role("button", name="Skip").first; s.wait_for(timeout=15000); s.tap()
    except Exception as e: print("no film", str(e)[:100])
    q.locator("[data-op-act=confirm]").wait_for(timeout=150000); q.wait_for_timeout(1000); q.locator("[data-op-act=confirm]").tap(); q.wait_for_timeout(900); n = 0
    while say()[0] != "unloading_and_building" and n < 400: q.evaluate("() => { for (let i = 0; i < 5; i++) window.__fort.C.R.step(.1); }"); n += 1
    # from here on time stands still unless it is told to go on
    q.evaluate("() => { const R = window.__fort.C.R; window.__go = R.step.bind(R); R.step = () => {}; }")
    q.evaluate("() => { const h = document.querySelector('#fort-opening-host'); if (h) h.style.visibility = 'hidden'; }")
    for t in (103.95, 104.05, 104.16, 104.28, 104.4, 104.6, 104.75, 104.85, 106.78, 112.0, 120.86, 128.18):
        q.evaluate("(t) => { const op = window.__fort.C.R.opening; let n = 0; while (op.journey.unloadTime < t - 1e-4 && n++ < 9000) window.__go(Math.min(.1, Math.max(.001, t - op.journey.unloadTime))); }", t); look(1.75, 2.0, 190, .5); q.wait_for_timeout(1300); print(NAME, t, say(), flush=True); shot(f"{int(round(t * 100)):05d}")
    print("errors", er); b.close()
