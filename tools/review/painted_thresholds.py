"""Run beside a Worlds checkout. CHROMIUM and WORLDS override the defaults in living_city.py."""
from living_city import Handler, ROOT, ThreadingHTTPServer, partial, threading, os, sync_playwright
from math import ceil
from statistics import median
import json


def check(browser, url, room, width, height, mode):
    district = "theatre" if room == "dionysia" else "acropolis"
    mobile = width < 500
    ctx = browser.new_context(viewport=dict(width=width, height=height), device_scale_factor=1,
                              is_mobile=mobile, has_touch=mobile, service_workers="block",
                              reduced_motion="reduce" if mode == "still" else "no-preference")
    if mode == "save":
        ctx.add_init_script("Object.defineProperty(navigator.connection,'saveData',{get:()=>true})")
    ctx.add_init_script("""window.frameTimes = [];
      requestAnimationFrame(function sample(t){frameTimes.push(t);requestAnimationFrame(sample)})""")
    p = ctx.new_page()
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto(url + f"?arrival=skip&light=day&place={district}&pillar={room}&entry=1&transitions=astra")
    p.wait_for_selector("[data-room]")
    p.wait_for_function("""()=>sessionStorage.getItem('prometheus.ptx.astra.out.'+new URLSearchParams(location.search).get('pillar'))""")
    if mode != "save":
        p.wait_for_function("()=>window.__ptxPaint.hasRoom(new URLSearchParams(location.search).get('pillar'))")
    for direction, selector in (("in","[data-room]"), ("out","#exit")):
        p.click(selector)
        p.wait_for_function("()=>window.__ptxAdapter?.journey")
        if mode == "skip":
            # Exercise the playing animation, not the earlier parser cover.
            # A skip during decode correctly reports zero playback time.
            p.wait_for_selector('.ptx-paint button[aria-label="Skip transition"]')
            if direction == "in":
                p.keyboard.press("Escape")
            else:
                p.touchscreen.tap(140, 330)
        p.wait_for_function("()=>window.__ptxAdapter?.journey?.result")
        data = p.evaluate("""()=>({ticks:frameTimes,events:__ptxAdapter.events,
          overlay:!!document.querySelector('.ptx-paint,.ptx-overlay')})""")
        start,end = data["events"][-2:]
        assert not data["overlay"] and end["type"] == "end" and end["id"] == room, data
        assert end["ended"] == (("key" if direction=="in" else "tap") if mode=="skip" else "complete"), end
        assert end["plan"] == ("crossfade" if mode in ("save","still") else "painted"), end
        ticks = [t for t in data["ticks"] if start["t"] <= t <= end["t"]]
        gaps = sorted(round(b-a,2) for a,b in zip(ticks,ticks[1:]))
        print(json.dumps(dict(room=room, width=width, height=height, direction=direction, mode=mode,
            result=end, intervals=gaps, median=median(gaps) if gaps else None,
            p95=gaps[ceil(.95*len(gaps))-1] if gaps else None)),flush=True)
        if direction == "in":
            p.wait_for_selector("#art[data-tier]")
            assert p.get_attribute("#art","data-tier")==("low" if mode=="save" else "ultra")
            assert p.get_attribute("#audio","aria-pressed")=="false"
            p.wait_for_timeout(500)
            if mode == "full":
                p.wait_for_selector("#plane [data-air]")
                assert p.locator("#plane [data-air]").count() == 1
                if mobile:
                    # Exercise the existing room control, including its teardown.
                    p.locator("#still").evaluate("(button)=>button.click()")
                    assert not p.query_selector("[data-air]")
                    p.locator("#still").evaluate("(button)=>button.click()")
                    p.wait_for_selector("#plane [data-air]")
            elif mode in ("save", "still"):
                assert not p.query_selector("[data-air]")
        else:
            p.wait_for_selector("[data-room]")
    if mode == "full":
        p.wait_for_selector("#plates [data-air]")
        assert p.locator("#plates [data-air]").count() == 1
    if mode in ("save", "still"):
        assert not p.query_selector("[data-air]")
    assert not errors,errors
    ctx.close()


if __name__ == "__main__":
    ThreadingHTTPServer.request_queue_size = 128
    with ThreadingHTTPServer(("127.0.0.1",0), partial(Handler,directory=str(ROOT))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--disable-gpu"])
            for w,h,mode in [(384,832,"full"),(1440,900,"full"),(384,832,"still"),(384,832,"save"),(384,832,"skip")]:
                for room in ("dionysia","athenaeum"):
                    check(browser,"http://127.0.0.1:%d/"%server.server_port,room,w,h,mode)
            browser.close()
        server.shutdown()
