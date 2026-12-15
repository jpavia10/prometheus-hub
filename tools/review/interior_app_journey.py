"""Real app review journey on the isolated integration candidate.
Browser-only module injection in a fresh synthetic context; no production includes,
owner data, protected navigation, or external media. Reduced-motion path.
A test-only late cutoff accommodates CI; does not prove performance acceptance."""
import functools
import http.server
from pathlib import Path
import re
import threading
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

def main():
    srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{srv.server_port}/"
    cases=[("athenaeum","Athenaeum","acropolis","library",None,"#library"),
           ("foundry","Foundry","foundry-quarter","bench","pk-tab-1",None),
           ("hearth","Hearth","hearth-district","phases","t-phases",None)]
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            for w,h in [(390,844),(3440,1440)]:
                for id,name,district,station,tab,hash_ in cases:
                    ctx=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce",service_workers="block")
                    page=ctx.new_page()
                    protected=[];errors=[]
                    page.on("pageerror",lambda e:errors.append(str(e)))
                    def route(r):
                        url=r.request.url
                        if re.search(r"titan-reliquary|midas-ledger|/pillars/continuity/",url):
                            protected.append(url);r.abort()
                        elif url.startswith(base):r.continue_()
                        else:r.abort()
                    ctx.route("**/*",route)
                    ctx.add_init_script("""()=>{
                      if(location.origin!=='null'){
                        try{localStorage.setItem('prometheus.ptx.lateMs','15000');}catch{}
                      }
                      if(!/^\\/pillars\\/(athenaeum|foundry|hearth)\\/(index\\.html)?$/.test(location.pathname))return;
                      addEventListener('DOMContentLoaded',()=>{
                        document.documentElement.setAttribute('data-ptx-app-preview','');
                        const sc=document.createElement('script');sc.type='module';sc.src='/lab/integration/app-bootstrap.mjs';document.head.append(sc);
                      },{once:true});
                    }""")
                    page.goto(base+"lab/integration/?arrival=skip",wait_until="load")
                    page.wait_for_function("window.__ptxAdapter && window.PrometheusRuntime && !document.getElementById('atlas-shell').inert",timeout=30000)
                    page.keyboard.press("/")
                    page.locator("#drawer[open]").wait_for()
                    page.locator("#query").fill(name)
                    page.locator("#rows button").filter(has_text=re.compile(r"^\s*"+name+r"\s*›?\s*$",re.I)).first.click()
                    page.locator("button.portal:visible").wait_for(timeout=20000)
                    assert page.evaluate("history.state.pillar") == id
                    assert page.evaluate("history.state.place") == district
                    page.locator("button.portal:visible").click()
                    page.locator("a.action:visible").wait_for()
                    assert page.evaluate("history.state.entry") is True
                    page.locator("a.action:visible").click()
                    page.wait_for_url("**/pillars/"+id+"/**",timeout=30000)
                    page.wait_for_function("window.__ptxAdapter?.journey?.result",timeout=30000)
                    j=page.evaluate("""()=>({id:__ptxAdapter.journey.id,kind:__ptxAdapter.journey.kind,world:__ptxAdapter.runtime.source.world,audio:__ptxAdapter.runtime.source.audio})""")
                    assert j=={"id":id,"kind":"arrival","world":"host","audio":"host"},j
                    page.locator(".ptx-pill").wait_for(timeout=8000)
                    page.locator(".ptx-pill").click()
                    page.locator("[data-ptx-hall]").wait_for()
                    page.locator("nav a[data-room="+station+"]").click()
                    assert page.locator("[data-ptx-hall]").count()==0
                    assert page.locator(".shell").get_attribute("inert") is None
                    if tab:page.wait_for_function("(id)=>document.getElementById(id)?.getAttribute('aria-selected')==='true'",arg=tab)
                    if hash_:page.wait_for_function("(hash)=>location.hash===hash",arg=hash_)
                    for _ in range(6):
                        if "/lab/integration/" in page.url:break
                        page.go_back(wait_until="domcontentloaded")
                    page.wait_for_url("**/lab/integration/**")
                    page.wait_for_function("window.__ptxAdapter && !document.getElementById('atlas-shell').inert",timeout=30000)
                    page.wait_for_function("window.__ptxAdapter?.journey?.kind==='return' && window.__ptxAdapter.journey.result",timeout=15000)
                    assert page.evaluate("history.state.pillar") == id
                    assert page.evaluate("history.state.place") == district
                    assert page.locator(".ptx-overlay,.ptx-veil").count()==0
                    assert not protected,protected
                    assert not errors,errors
                    print(f"PASS {id} {w}x{h}: city/exterior/threshold, host arrival, room station, actual app, restored city return",flush=True)
                    ctx.close()
            browser.close()
    finally:
        srv.shutdown();srv.server_close()
if __name__=="__main__":
    main()
