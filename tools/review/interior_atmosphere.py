"""Real optional room modules consume live shared-world projection, not another engine.
Synthetic fixtures only. No owner records, external media or provider calls."""
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def main():
    srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{srv.server_port}"
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch()
            for w,h in [(390,844),(3440,1440)]:
                for id,path,fn in [("athenaeum","athenaeum/hall.mjs","offerHall"),("foundry","foundry/workshop.mjs","offerWorkshop"),("hearth","hearth/home.mjs","offerHome")]:
                    ctx=browser.new_context(viewport={"width":w,"height":h},reduced_motion="no-preference",service_workers="block")
                    pg=ctx.new_page();errors=[];external=[]
                    pg.on("pageerror",lambda e:errors.append(str(e)))
                    ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url+"/") else (external.append(r.request.url),r.abort()))
                    pg.route(url+"/fixture",lambda r:r.fulfill(status=200,content_type="text/html",body='<html><body><main id="app"><button>App</button></main></body></html>'))
                    pg.goto(url+"/fixture")
                    pg.evaluate("""async ({path,fn})=>{
                      const m=await import('/lab/transitions/'+path),{connectRuntime}=await import('/lab/transitions/adapter/runtime.mjs');
                      let s={version:1,phase:'day',variant:'day',weather:'clear',mode:'explore',tier:'high',muted:true,motionAllowed:true,intensity:1};
                      const listeners=new Set();window.__listeners=listeners;
                      window.PrometheusRuntime={world:{snapshot:()=>s,subscribe(f){listeners.add(f);f(s);return()=>listeners.delete(f);}}};
                      window.publish=patch=>{s={...s,...patch};for(const f of [...listeners])f(s);};
                      const rt=await connectRuntime({root:location.origin+'/',win:window,allowModules:false});
                      window.__draws=0;const orig=CanvasRenderingContext2D.prototype.clearRect;CanvasRenderingContext2D.prototype.clearRect=function(...a){if(this.canvas.closest('[data-ptx-hall]'))window.__draws++;return orig.apply(this,a);};
                      window.offer=()=>m[fn]({atmosphere:rt.atmosphere,subscribeAtmosphere:rt.subscribeAtmosphere});
                      window.room=offer();
                    }""",{"path":path,"fn":fn})
                    pg.locator(".ptx-pill").click()
                    root=pg.locator("[data-ptx-hall]")
                    pg.wait_for_function("document.querySelector('[data-ptx-hall]')?.dataset.ptxMotion==='animated'&&__draws>2")
                    assert pg.evaluate("__listeners.size===1")
                    pg.evaluate("publish({variant:'rain',weather:'rain',tier:'still',motionAllowed:false})")
                    pg.wait_for_function("document.querySelector('[data-ptx-hall]')?.dataset.ptxMotion==='still'")
                    assert root.get_attribute("data-ptx-variant")=="rain"
                    assert pg.locator(".h-tint").evaluate("e=>e.style.background.includes('rgba')")
                    pg.wait_for_timeout(120)
                    n=pg.evaluate("__draws");pg.wait_for_timeout(250);assert pg.evaluate("__draws")==n
                    pg.evaluate("publish({variant:'dusk',weather:'clear',tier:'high',motionAllowed:true})")
                    pg.wait_for_function("(n)=>__draws>n+2",arg=n)
                    pg.emulate_media(reduced_motion="reduce")
                    pg.wait_for_function("document.querySelector('[data-ptx-hall]')?.dataset.ptxMotion==='still'")
                    pg.wait_for_timeout(120);n=pg.evaluate("__draws");pg.wait_for_timeout(250);assert pg.evaluate("__draws")==n
                    pg.emulate_media(reduced_motion="no-preference")
                    pg.wait_for_function("(n)=>__draws>n+2",arg=n)
                    pg.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));}""")
                    n=pg.evaluate("__draws");pg.wait_for_timeout(200);assert pg.evaluate("__draws")==n
                    pg.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
                    pg.wait_for_function("(n)=>__draws>n+2",arg=n)
                    pg.locator("#ptx-hall-pref").uncheck()
                    assert root.is_visible()
                    pg.keyboard.press("Escape")
                    assert pg.evaluate("__listeners.size===0")
                    assert pg.locator("#app").get_attribute("inert") is None
                    pg.evaluate("room.dispose()")
                    assert pg.evaluate("offer()===null")
                    pg.evaluate("localStorage.clear();window.room=offer()")
                    pg.locator(".ptx-pill").click()
                    pg.evaluate("publish({mode:'scene-free',motionAllowed:false})")
                    assert pg.locator(".ptx-pill,[data-ptx-hall]").count()==0
                    assert pg.evaluate("__listeners.size===0 && offer()===null")
                    assert not errors and not external,(errors,external)
                    print(f"PASS {id} {w}x{h}: live tint, world governor, reduced motion, hidden pause, preference, unsubscribe, scene-free",flush=True)
                    ctx.close()
            browser.close()
    finally:srv.shutdown();srv.server_close()
if __name__=="__main__":main()
