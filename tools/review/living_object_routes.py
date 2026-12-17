"""Open each unprotected local room action with a fresh profile per application."""
from living_city import (ATLAS, Handler, NEUTRAL, ROOT, ThreadingHTTPServer, capture,
                         json, os, partial, sync_playwright, threading)
import subprocess

def run(browser, url, width, height):
    rooms=json.loads(subprocess.check_output(["node","--input-type=module","-e",
        'import {ROOMS} from "./city-atlas/interiors/registry.mjs";console.log(JSON.stringify(ROOMS))'],cwd=ROOT))
    errors=[]
    for key,room in rooms.items():
        place=ATLAS["pillars"][key]
        if not place["route"] or key in NEUTRAL:continue
        if os.getenv("ONLY") and key not in os.environ["ONLY"].split(","):continue
        assert place["route"].startswith("pillars/")
        ctx=browser.new_context(viewport=dict(width=width,height=height),service_workers="block",reduced_motion="reduce")
        ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
        page=ctx.new_page()
        page.set_default_timeout(12000)
        js=[]
        page.on("pageerror",lambda e:js.append(str(e)))
        page.on("response",lambda r:js.append((r.status,r.url)) if r.status>=400 and r.url.startswith(url) else None)
        for i,obj in enumerate(room["objects"]):
            if len(obj)<5:continue
            frag=obj[4]
            try:
                page.goto(url+"city-atlas/interiors/?room="+key,wait_until="domcontentloaded")
                page.wait_for_selector('#room[data-world="active"]')
                page.locator("#objects button").nth(i).click()
                page.locator("#open").click(timeout=45000)
                page.wait_for_url(url+place["route"]+frag,timeout=35000)
                if frag.startswith("#t-"):
                    page.wait_for_selector(frag+'[aria-selected="true"]')
                elif frag in ("#solar","#pass"):
                    page.wait_for_selector('[data-tab="'+frag[1:]+'"][aria-selected="true"]')
                elif key=="athenaeum" and frag:
                    if frag=="#new":page.wait_for_selector("input:visible")
                    elif frag=="#questions":page.wait_for_selector("#questions .qd-route")
                    else:page.locator('.ath-modes [aria-selected="true"]').filter(has_text=frag[1:].title()).wait_for()
                elif key=="mythos" and frag=="#table":page.wait_for_selector("#my-pane-table .lt")
                elif frag:page.wait_for_selector(frag)
                else:page.wait_for_function("document.body.innerText.length>40")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"horizontal overflow"
                if js:raise AssertionError(js[:3])
                if i==0:capture(page,"route-"+key+"-"+str(width))
                page.go_back(wait_until="domcontentloaded")
                page.wait_for_selector('#room[data-world="active"]')
                assert "?room="+key in page.url
                assert page.locator("#objects button").nth(i).get_attribute("aria-pressed")=="true"
                print("PASS",key,i,frag or "home",width,flush=True)
            except Exception as e:
                errors.append([key,i,frag,width,str(e)[:230],page.url])
                print("FAIL",errors[-1],flush=True)
            finally:js.clear()
        ctx.close()
    return errors

if __name__=="__main__":
    ThreadingHTTPServer.request_queue_size=128
    srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    errors=[]
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--enable-unsafe-swiftshader"])
            for size in [(390,844),(1440,900)]:
                errors.extend(run(browser,"http://127.0.0.1:%d/"%srv.server_port,*size))
            browser.close()
    finally:
        srv.shutdown()
        srv.server_close()
    assert not errors,errors
