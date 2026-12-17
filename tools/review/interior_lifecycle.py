"""Synthetic browser fixture for the actual three optional room modules.
No private application records, no live network, no production page modifications."""
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_port}"
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch()
            for w,h in [(390,844),(3440,1440)]:
                for id,path,fn,secret in [
                    ("athenaeum","athenaeum/hall.mjs","offerHall","desk"),
                    ("foundry","foundry/workshop.mjs","offerWorkshop","chest"),
                    ("hearth","hearth/home.mjs","offerHome","key")]:
                    ctx=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce",service_workers="block")
                    pg=ctx.new_page()
                    errors=[]
                    pg.on("pageerror",lambda e: errors.append(str(e)))
                    pg.route(url+"/fixture",lambda route: route.fulfill(status=200,content_type="text/html",body='<html><head></head><body><main id="app"><button id="t-house">House</button><button id="t-phases">Phases</button><button id="pk-tab-1">Bench</button></main><aside id="pre-inert" inert></aside></body></html>'))
                    pg.goto(url+"/fixture")
                    pg.evaluate("""async ({path,fn})=>{
                        const m=await import('/lab/transitions/'+path);
                        window.clicked=[]; document.querySelector('#t-house').onclick=()=>clicked.push('t-house');
                        window.offer=()=>m[fn]({atmosphere:()=>({variant:'dusk',weather:'rain',motionAllowed:false,tier:'still'})});
                        window.room=offer();
                    }""",{"path":path,"fn":fn})
                    pg.locator(".ptx-pill").click()
                    pg.locator("[data-ptx-hall]").wait_for()
                    assert pg.locator("[data-ptx-hall]").get_attribute("aria-modal")=="true"
                    assert pg.locator("#app").get_attribute("inert") is not None
                    pg.locator(".h-mote").focus()
                    pg.keyboard.press("Enter")
                    assert pg.locator(".h-room a").get_attribute("data-room")==secret
                    if id=="hearth":
                        pg.locator(".h-room a").click()
                        assert pg.evaluate("clicked") == ["t-house"]
                        assert pg.locator("[data-ptx-hall]").count()==0
                        pg.locator(".ptx-pill").click()
                    else:
                        pg.keyboard.press("Escape")
                    pg.keyboard.press("Escape")
                    assert pg.locator("[data-ptx-hall]").count()==0
                    assert pg.locator("#app").get_attribute("inert") is None
                    assert pg.locator("#pre-inert").get_attribute("inert") is not None
                    assert pg.evaluate("document.activeElement.classList.contains('ptx-pill')")
                    pg.locator(".ptx-pill").click()
                    pg.evaluate("""()=>{const lock=document.createElement('div');lock.id='pk-lock';document.body.append(lock);window.dispatchEvent(new Event('pk:lock'));}""")
                    assert pg.locator(".ptx-pill,[data-ptx-hall]").count()==0
                    assert pg.locator("#pk-lock").get_attribute("inert") is None
                    assert pg.locator("#app").get_attribute("inert") is None
                    assert pg.evaluate("offer()===null")
                    pg.evaluate("document.querySelector('#pk-lock').remove()")
                    assert pg.locator(".ptx-pill").count()==0
                    assert not errors,errors
                    ctx.close()
                    print(f"PASS {id} {w}x{h}: real room, secret identity, keyboard exit, inert restoration, lock disposal",flush=True)
            browser.close()
    finally:
        srv.shutdown();srv.server_close()
if __name__=="__main__":
    main()
