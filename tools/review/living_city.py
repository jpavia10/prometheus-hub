"""Local Chromium, empty profiles, no injected application modules. Optional capture directory."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json, os, threading, re
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ATLAS = json.loads((ROOT / "city-atlas/atlas.json").read_text())
ROOMS = sorted(ATLAS["pillars"])
WORLDS = Path(os.environ.get("WORLDS",ROOT.parent / "worlds")).resolve()
SIZES = [(390,844),(844,390),(1440,900),(3440,1440)]
NEUTRAL = {"continuity","titan","midas"}

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        # Optional sibling checkout. No external redirects or arbitrary file proxy.
        if re.fullmatch(r"/prometheus-media-worlds/a/[0-9a-f]{64}\.(?:webp|jpg|json)",path):
            p=WORLDS/"a"/path.split("/")[-1]
            if p.resolve().parent==WORLDS/"a":return str(p)
        return super().translate_path(path)
    def log_message(self,*a):
        pass

def capture(page, name):
    if os.environ.get("CAPTURE"):
        dst = Path(os.environ["CAPTURE"])
        dst.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=dst/(name+".jpg"),quality=85)

def run(browser, root):
    errors = []
    ctx=browser.new_context(service_workers="block",reduced_motion="reduce")
    ctx.route("**/*",lambda route: route.continue_() if route.request.url.startswith(root) else route.abort())
    page=ctx.new_page()
    page.set_default_timeout(8000)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append((r.url,r.status)) if r.url.startswith(root) and r.status>=400 else None)
    page.goto(root+"?arrival=skip")
    page.wait_for_selector('#world[data-shared-atmosphere="active"]')
    assert page.evaluate("PrometheusRuntime.world.snapshot().muted")
    page.goto(root+"?arrival=skip&living=off")
    page.wait_for_selector("#atlas-shell:not([inert])")
    assert page.evaluate("!window.PrometheusRuntime")
    assert not page.evaluate("performance.getEntriesByType('resource').some(e=>e.name.includes('/prometheus-media-worlds/a/')&&e.name.endsWith('.webp'))")
    def scene(query, identity):
        page.goto(root+"?arrival=skip&living=preview&"+query)
        page.wait_for_function("id=>window.__ptxAtlasView?.readView().id===id",arg=identity)
        expected="neutral" if identity in NEUTRAL else "active"
        page.wait_for_selector('#world[data-shared-atmosphere="'+expected+'"]')
        fields=page.locator("#world > [data-shared-atmosphere]")
        assert fields.count()==(0 if expected=="neutral" else 1),identity
        if expected=="active":
            assert fields.first.get_attribute("data-shared-atmosphere")==identity
            page.wait_for_function("()=>document.querySelector('#world > [data-shared-atmosphere] canvas').width>300")
        assert not page.evaluate("window.PrometheusRuntime.world.snapshot().motionAllowed")
    scene("place=city","city")
    for d in ATLAS["districts"]:
        scene("place="+d["id"],d["id"])
        for k in d["pillars"]:
            scene("place="+d["id"]+"&pillar="+k,k)
        print("atlas",d["id"],len(d["pillars"])+1,flush=True)
    print("city + 51 atlas plates, including neutral thresholds",flush=True)
    for id in ROOMS:
        for w,h in SIZES:
            page.set_viewport_size(dict(width=w,height=h))
            page.goto(root+"city-atlas/interiors/?room="+id+"&light=rain")
            page.wait_for_function("w=>document.querySelector('#art').naturalWidth===w",arg=1280 if w<1000 else 1774)
            if id not in NEUTRAL:
                page.wait_for_selector('#room[data-world="active"]')
                if id=="mythos":
                    assert page.evaluate("()=>{const s=PrometheusRuntime.world.snapshot();return [s.timeMode,s.source,s.weather]}")==["fictional","fictional","clear"]
                else:assert page.evaluate('window.PrometheusRuntime.world.snapshot().variant')=="rain"
            else:
                assert page.evaluate('!window.PrometheusRuntime')
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            page.wait_for_function("!!document.querySelector('#art').dataset.source")
            source=page.locator("#art").get_attribute("data-source")
            assert source in ("network","cache")
            transfers=page.evaluate("performance.getEntriesByType('resource').filter(e=>e.name.includes('/prometheus-media-worlds/a/')&&e.name.endsWith('.webp')).length")
            assert transfers==int(source=="network"),(id,w,source,transfers)
            assert page.evaluate("![...document.querySelectorAll('#objects button,header a,header button')].some(b=>b.offsetHeight<48||b.offsetWidth<48)")
            for i in range(page.locator("#objects button").count()):
                button=page.locator("#objects button").nth(i)
                button.click()
                assert button.get_attribute("aria-pressed")=="true"
                if id=="mythos":
                    assert page.evaluate("PrometheusRuntime.world.snapshot().weather")==["clear","rain","snow"][i]
            page.locator("#reset").click()
            page.locator("#objects button").first.click()
            if w in (390,1440,3440):capture(page,id+str(w))
            if w==390:
                page.locator("#options").click()
                page.locator("#pair").click()
                page.wait_for_function("()=>document.querySelector('#outside').naturalWidth>0")
                page.keyboard.press("ArrowRight")
                assert page.locator("#split").input_value()=="51"
                page.keyboard.press("Escape")
                assert not page.locator("#compare").is_visible()
                assert page.locator("#open").is_visible()==bool(ATLAS['pillars'][id].get("route") and id not in ("titan","midas"))
        print("room",id,"x",len(SIZES),flush=True)
    for id,idx,check in [("athenaeum",0,"#new"),("athenaeum",1,"#library"),("observatory",0,"#o-chart"),("aether",1,"#pass"),("hearth",1,"#t-phases"),("hermes",1,"#t-search"),("kairos",0,"#t-week"),("argus",1,"#t-add"),("apollo",1,"#t-trend"),("quartermaster",1,"#t-calc"),("icarus",2,"#t-rules")]:
        district=ATLAS["pillars"][id]["district"]
        for w,h in [SIZES[0],SIZES[-1]]:
            page.set_viewport_size(dict(width=w,height=h))
            scene("place="+district+"&pillar="+id+"&entry=1&light=dawn",id)
            page.locator('[data-room="'+id+'"]').click()
            page.wait_for_selector('#room[data-world="active"]')
            assert page.evaluate("window.PrometheusRuntime.world.snapshot().variant")=="dawn"
            page.locator("#objects button").nth(idx).click()
            page.locator("#open").click()
            page.wait_for_url("**/pillars/"+id+"/"+check)
            if check=="#pass":page.wait_for_selector('[data-tab="pass"][aria-selected="true"]')
            elif check.startswith("#t-"):page.wait_for_selector(check+'[aria-selected="true"]')
            elif check=="#o-chart":page.wait_for_selector("#o-chart")
            elif check=="#new":page.wait_for_selector("input:visible")
            else:page.wait_for_selector("body")
            page.go_back()
            page.wait_for_selector('#room[data-world="active"]')
            page.go_back()
            page.wait_for_selector('[data-room="'+id+'"]')
            print("app-return",id,check,w,flush=True)
    assert not errors,errors
    ctx.close()

def main():
    ThreadingHTTPServer.request_queue_size=128
    srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--enable-unsafe-swiftshader"])
            try:run(browser,"http://127.0.0.1:%d/" % srv.server_port)
            finally:browser.close()
    finally:
        srv.shutdown()
        srv.server_close()
if __name__=="__main__":main()
