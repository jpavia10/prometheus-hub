"""Measure only, not to be merged: where the sun and moon switch is, before and after, and a tap and a pull on it, in a real browser."""
import base64, sys
from playwright.sync_api import sync_playwright
NAME, SITE, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); TAG = f"{NAME}{W}"
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"]); phone = W < 760; c = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2 if phone else 1, has_touch=phone, is_mobile=phone, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300])); q.set_default_timeout(60000)
    def shot(name): t = base64.b64encode(q.screenshot(type="jpeg", quality=82, timeout=120000)).decode(); print(f"@@switch-{TAG}-{name} {len(t)}"); [print("@" + t[i:i + 4000]) for i in range(0, len(t), 4000)]; print("@@end", flush=True)
    fresh = lambda: (q.evaluate("() => { const F = window.__fort; for (let i = 0; i < 3; i++) { F.S.dirty = true; F.draw(F.S.time + .1); } }"), q.wait_for_timeout(400))
    tap = lambda s: q.locator(s).tap() if phone else q.locator(s).click()
    q.goto(SITE + "pillars/mythos/fort/?keep=1&hour=15", wait_until="load"); q.wait_for_function("window.__fortReady === true", timeout=150000); q.wait_for_timeout(800)
    q.evaluate("() => { const F = window.__fort, R = F.C.R, op = R.opening; op.survey(); const a = op.previewSite; op.confirmCampSite(a.x, a.y); let n = 0; while (op.phase !== 'camp_complete' && n++ < 4000) R.step(.1); F.S.dirty = true; F.draw(F.S.time + .1); }"); q.wait_for_selector("#when", state="visible"); q.wait_for_timeout(2500)
    print(TAG, "side", q.evaluate("(() => { const r = document.querySelector('#side').getBoundingClientRect(), d = document.querySelector('#daynight'), e = d && d.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), e && [e.left, e.top, e.width, e.height].map(Math.round)]; })()"), flush=True); shot("town")
    tap("#when"); q.wait_for_timeout(600); print("sheet", q.evaluate("[document.querySelector('#sheet').open, document.querySelector('#sheet-t').textContent, document.querySelector('#sheet').scrollWidth - document.querySelector('#sheet').clientWidth]")); shot("settings")
    if NAME == "after":
        say = lambda: q.evaluate("(() => { const s = document.querySelector('#sheet'), d = document.querySelector('#daynight'), e = document.querySelector('#eclipse'); return { open: s.open, hour: +window.__fort.S.hour.toFixed(2), sky: !!e, top: e ? e.matches(':popover-open') : null, now: d ? d.dataset.now : null }; })()")
        tap("#daynight"); q.wait_for_timeout(250); print("tapped", say()); shot("rising"); 
        for i in range(60):
            s = say()
            if s["hour"] > 21 or not s["sky"]: break
            q.wait_for_timeout(120)
        print("turned", s); shot("sky"); q.wait_for_function("!document.querySelector('#eclipse')", timeout=120000); q.wait_for_timeout(800); print("night", say()); fresh(); shot("night")
        tap("#when"); q.wait_for_timeout(500); bx = q.locator("#daynight").bounding_box(); print("box", bx); shot("settings-night")
        # a pull on the Moon, the whole way back to the day
        x, y = bx["x"] + bx["width"] * .68, bx["y"] + bx["height"] / 2; t = c.new_cdp_session(q); m = "touch" if phone else "mouse"
        ev = (lambda k, X: t.send("Input.dispatchTouchEvent", {"type": k, "touchPoints": [] if k == "touchEnd" else [{"x": X, "y": y}]})) if phone else (lambda k, X: {"touchStart": lambda: (q.mouse.move(X, y), q.mouse.down()), "touchMove": lambda: q.mouse.move(X, y), "touchEnd": lambda: q.mouse.up()}[k]())
        ev("touchStart", x)
        for i in range(1, 13): ev("touchMove", x - i * 3); q.wait_for_timeout(80)
        print("pulled", say()); shot("pulled")
        for i in range(13, 26): ev("touchMove", x - i * 3); q.wait_for_timeout(60)
        ev("touchEnd", x - 78); q.wait_for_function("!document.querySelector('#eclipse')", timeout=120000); q.wait_for_timeout(500); print("day", say()); fresh(); shot("day")
    print("errors", er); b.close()
