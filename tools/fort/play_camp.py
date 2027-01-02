"""Measure only, not to be merged: the arrival and the camp played by taps, as on his phone, in a real browser, from the front door on."""
import base64, sys
from playwright.sync_api import sync_playwright
NAME, SITE = sys.argv[1:3]
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"]); c = b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300])); q.set_default_timeout(90000); q.on("dialog", lambda d: d.accept())
    def shot(name):
        try: t = base64.b64encode(q.screenshot(type="jpeg", quality=82, timeout=150000)).decode()
        except Exception as e: print("no picture", name, str(e)[:120], flush=True); return
        print(f"@@camp-{NAME}-{name} {len(t)}"); [print("@" + t[i:i + 4000]) for i in range(0, len(t), 4000)]; print("@@end", flush=True)
    SAY = "(() => { const F = window.__fort, R = F && F.C && F.C.R, op = R && R.opening, h = document.querySelector('#fort-opening-host'); return { phase: op && op.phase, t: op && op.journey ? +(op.journey.unloadTime || 0).toFixed(1) : null, el: op && +(op.elapsedSec - (op.pathStart || 0)).toFixed(1), words: h && !h.hidden ? h.innerText.replace(/\\s+/g, ' ').slice(0, 220) : null, hands: F && F.S.handsOn }; })()"
    say = lambda: q.evaluate(SAY); step = lambda what: print(what, say(), flush=True)
    on = lambda n: q.evaluate("(n) => { const F = window.__fort, R = F.C.R; for (let i = 0; i < n; i++) R.step(.1); F.S.dirty = true; }", n)
    q.goto(SITE + "pillars/mythos/fort/", wait_until="load"); q.get_by_role("button", name="Start new fort").wait_for(timeout=150000); q.wait_for_timeout(600); shot("door"); q.get_by_role("button", name="Start new fort").tap(); q.wait_for_timeout(1500)
    skip = q.get_by_role("button", name="Skip")
    try: skip.first.wait_for(timeout=15000); shot("film"); skip.first.tap(); print("the film is skipped", flush=True)
    except Exception as e: print("no film", str(e)[:160], flush=True)
    q.locator("[data-op-act=confirm]").wait_for(timeout=150000); q.wait_for_timeout(1500); step("choosing"); shot("1-choose")
    q.locator("[data-op-act=confirm]").tap(); q.wait_for_timeout(1500); step("make camp"); on(40); q.wait_for_timeout(1200); step("walking"); shot("2-walk"); on(70); q.wait_for_timeout(1200); step("walking on"); shot("3-walk")
    # he takes hold of the map, and lets it take him along again
    t = c.new_cdp_session(q); t.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 190, "y": 420}]}); [t.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 190 - i * 9, "y": 420 + i * 6}]}) for i in range(1, 9)]; t.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); q.wait_for_timeout(900); step("took the map"); shot("4-hands")
    f = q.locator("[data-op-act=follow]")
    if f.count(): f.tap(); q.wait_for_timeout(2500); step("follow along")
    else: print("NO follow button")
    if "pathing" in say()["phase"]: q.locator("[data-op-act=skip]").tap(); q.wait_for_timeout(2500); step("skip the way")
    shot("5-unload")
    for k, upto in (("6-poles", 30), ("7-tents", 48), ("8-canvas", 62), ("9-stock", 85), ("10-shed", 100)):
        n = 0
        while say()["t"] < upto and say()["phase"] != "camp_complete" and n < 400: on(5); n += 1
        q.wait_for_timeout(1200); step(k); shot(k)
    if q.locator("[data-op-act=skip]").count(): q.locator("[data-op-act=skip]").tap(); q.wait_for_timeout(3000); step("skip ahead")
    for _ in range(60):
        if say()["phase"] == "camp_complete": break
        q.wait_for_timeout(500)
    q.wait_for_timeout(3500); step("camp"); print("camera", q.evaluate("(({ x, y, z, yaw, low }) => ({ x, y, z, yaw, low }))(window.__fort.S.cam)"), q.evaluate("window.__fort.C.R.opening.campCenter()")); shot("11-camp")
    bt = q.locator(".wagon-offer button"); print("offer", [b.bounding_box() for b in bt.all()], q.locator(".wagon-offer").bounding_box()); q.locator("[data-op-keep]").tap(); q.wait_for_timeout(800); print("put away", q.evaluate("document.querySelector('#fort-opening-host').hidden")); shot("12-clear")
    at = q.evaluate("async () => { const F = window.__fort, op = F.C.R.opening, c = op.campCenter(), P = (await import('./js/camp-raising.js')).PARK[1], x = c[0] + P.x, y = c[1] + P.y; return F.S.project(x, F.C.R.w.h ? F.C.L?.heightAt?.(x, y) ?? 0 : 0, y); }"); print("wagon at", at); q.touchscreen.tap(at[0], at[1]); q.wait_for_timeout(900); print("back by a tap on it", q.evaluate("!document.querySelector('#fort-opening-host').hidden"))
    d = q.locator("[data-op-dismantle]"); print("dismantle buttons", d.count(), flush=True)
    if d.count():
        before = q.evaluate("['logs','planks','iron'].map((g) => window.__fort.C.R.res[g])"); d.first.tap(); q.wait_for_timeout(1500); print("toast", q.locator("#toast").inner_text()); on(200); q.wait_for_timeout(1500); step("taking apart"); shot("13-apart"); on(700); q.wait_for_timeout(1500); print("timber", before, q.evaluate("['logs','planks','iron'].map((g) => window.__fort.C.R.res[g])")); shot("14-apart-done")
    # close it and open it again: everything is where it was
    st = "(() => { const op = window.__fort.C.R.opening; return [op.phase, op.wagons.map((w) => w.state), (op.journey.breaking || []).length, window.__fort.C.R.res.logs]; })()"; was = q.evaluate(st); q.evaluate("window.__fort.C.keep && window.__fort.C.keep()"); q.wait_for_timeout(500); q.reload(wait_until="load"); q.get_by_role("button", name="Load existing fort").wait_for(timeout=150000); q.get_by_role("button", name="Load existing fort").tap(); q.wait_for_function("window.__fort && window.__fort.C && window.__fort.C.R.opening && !document.body.dataset.door", timeout=150000); q.wait_for_timeout(4000); print("reopened", was, q.evaluate(st)); shot("15-reopened")
    print("errors", er); b.close()
