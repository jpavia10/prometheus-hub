"""Read-only live startup diagnosis. Fresh browser profiles only, no owner data.
Separate from the local release gate; it reports actual deployed behavior, not
the candidate checkout's behavior. No status commits, credentials or mutations."""
import hashlib
import json
from pathlib import Path
import time
from urllib.parse import urlsplit
import urllib.request
from playwright.sync_api import sync_playwright

BASE="https://jpavia10.github.io/prometheus-hub/"
NOW="2026-11-20T09:00"
FILES=("DEPLOY_STAMP.txt","index.html","city-atlas/route.js","legacy.html","deck/app.js","sw.js")
OUT=Path("live-classic-startup-diagnostic.json")
def safe_path(url):
    p=urlsplit(url)
    return p.path if p.scheme in ("http","https") else p.scheme
def hash_live(path):
    url=BASE+path
    try:
        req=urllib.request.Request(url,headers={"Cache-Control":"no-cache","User-Agent":"Prometheus-startup-diagnostic/1"})
        with urllib.request.urlopen(req,timeout=25) as r:
            assert r.status==200 and r.geturl()==url
            data=r.read(4_000_001)
            assert len(data)<=4_000_000
        local=Path(path).read_bytes()
        return {"status":200,"sha256":hashlib.sha256(data).hexdigest(),"checkoutEqual":data==local,"bytes":len(data)}
    except Exception as e:return {"error":type(e).__name__}
def run_case(browser,label,direct,worker):
    c=browser.new_context(viewport={"width":384,"height":832},timezone_id="America/Los_Angeles",locale="en-US",service_workers=worker)
    pg=c.new_page();bad=[];errors=[];documents=[];blocked=[];start=time.monotonic()
    def route(r):
        u=r.request.url
        if u.startswith(BASE):r.continue_()
        else:blocked.append(urlsplit(u).hostname or "other");r.abort()
    # Block external providers and protected external applications. Fresh local
    # browser storage; no owner credentials or actual vault access.
    c.route("**/*",route)
    pg.on("pageerror",lambda e:errors.append(str(e).split("\n")[0][:160]))
    pg.on("requestfailed",lambda req:bad.append({"path":safe_path(req.url),"failure":req.failure}) if req.url.startswith(BASE) else None)
    pg.on("response",lambda resp:bad.append({"path":safe_path(resp.url),"status":resp.status}) if resp.status>=400 and resp.url.startswith(BASE) else None)
    pg.on("framenavigated",lambda frame:documents.append(safe_path(frame.url)) if frame==pg.main_frame else None)
    result={"label":label,"worker":worker}
    try:
        target=BASE+("legacy.html" if direct else "")+"?now="+NOW+"&home=orbit#/"
        pg.goto(target,wait_until="domcontentloaded",timeout=30000)
        result["domMs"]=round((time.monotonic()-start)*1000)
        pg.wait_for_load_state("load",timeout=20000)
        result["loadMs"]=round((time.monotonic()-start)*1000)
        pg.wait_for_selector(".realm .rl-pl",timeout=20000)
        pg.wait_for_selector(".wx-chip",timeout=20000)
        result["shellMs"]=round((time.monotonic()-start)*1000)
        result["pass"]=True
    except Exception as e:
        result["pass"]=False;result["failureType"]=type(e).__name__
    finally:
        try:result["state"]=pg.evaluate("""()=>({path:location.pathname,ready:document.documentElement.classList.contains('ready'),deck:!!window.__deck,boot:!!document.querySelector('#boot'),city:!!document.querySelector('#atlas-shell'),lock:!!document.querySelector('#pk-lock'),routeFlag:window.__prometheusLegacyRoute??null,places:document.querySelectorAll('.realm .rl-pl').length,weather:!!document.querySelector('.wx-chip'),worker:!!navigator.serviceWorker?.controller,build:window.__deck?.BUILD??null})""")
        except Exception:result["state"]={"unavailable":True}
        result["documents"]=documents[-8:];result["failedRequests"]=bad[-30:];result["scriptErrors"]=errors[:10];result["blockedExternalHosts"]=sorted(set(blocked))
        c.close()
    result["pass"]=bool(result.get("pass") and result.get("state",{}).get("path","").endswith("/legacy.html") and not errors)
    print(json.dumps(result,sort_keys=True),flush=True)
    return result

def main():
    report={"liveOrigin":BASE,"source":{path:hash_live(path) for path in FILES},"cases":[]}
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for label,direct,worker in [("root-cold-no-worker",False,"block"),("legacy-direct-no-worker",True,"block"),("root-cold-native-worker",False,"allow")]:
            report["cases"].append(run_case(b,label,direct,worker))
        b.close()
    OUT.write_text(json.dumps(report,indent=2)+"\n")
    passed=sum(c["pass"] for c in report["cases"])
    print(f"Live diagnostic: {passed}/{len(report['cases'])} startup cases passed; current deployed behavior only.",flush=True)
    # This is an independent diagnostic workflow; failed cases must remain visible.
    raise SystemExit(0 if passed==len(report["cases"]) else 1)
if __name__=="__main__":main()
