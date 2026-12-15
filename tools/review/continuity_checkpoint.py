"""Continuity threat checkpoint. Synthetic data only; baseline is expected to fail.

Run against an isolated local checkout. No screenshots, owner vaults, passwords,
external requests, or payload logging. This is a blocking diagnostic, not signoff.
"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE=sys.argv[1].rstrip("/")
assert BASE.startswith(("http://127.0.0.1:", "http://localhost:")), "Local fixture origin only"
URL=BASE+"/pillars/continuity/"
KEY="prometheus.continuity.vault"
MARK="SYNTHETIC_CONTINUITY_FIXTURE_8f61"
PASS="synthetic-fixture-only-2026"
RESULTS=[]
def check(label, condition):
    RESULTS.append({"check":label,"pass":bool(condition)})
    print(("PASS " if condition else "FAIL ")+label,flush=True)
def setup(browser):
    context=browser.new_context(viewport={"width":390,"height":844},accept_downloads=True,service_workers="block")
    page=context.new_page()
    seen={"network":False,"console":False,"error":False,"external":False}
    def route(r):
        u=r.request.url
        if MARK in u or MARK in (r.request.post_data or ""):seen["network"]=True
        if not u.startswith(BASE+"/"):
            seen["external"]=True;r.abort();return
        if u.endswith("/binder-seed.js"):
            r.fulfill(status=200,content_type="application/javascript",body="window.CONTINUITY_BINDER=[];");return
        r.continue_()
    page.route("**/*",route)
    page.on("console",lambda m:seen.update(console=seen["console"] or MARK in m.text))
    page.on("pageerror",lambda e:seen.update(error=True))
    page.on("dialog",lambda d:d.accept())
    page.add_init_script("""(()=>{if(localStorage.getItem('prometheus.continuity.binderSeedV1')===null){localStorage.setItem('prometheus.continuity.binderSeedV1','true');localStorage.setItem('prometheus.continuity.sections','[]');}})()""")
    page.goto(URL,wait_until="load")
    page.wait_for_function("!!window.CONTINUITY")
    env=page.evaluate("async ([text,pass])=>await CONTINUITY.encryptText(text,pass)",[MARK,PASS])
    page.evaluate("([k,v])=>localStorage.setItem(k,JSON.stringify(v))",[KEY,env])
    page.reload(wait_until="load")
    return context,page,seen,env
def raw(page):
    return page.evaluate("k=>localStorage.getItem(k)",KEY)
def upload(page,selector,doc):
    with page.expect_file_chooser() as c:
        page.locator(selector).click()
    c.value.set_files({"name":"synthetic.json","mimeType":"application/json","buffer":json.dumps(doc).encode()})
def unlock(page,phrase=PASS):
    page.locator("#co-pass").fill(phrase)
    page.locator("#co-btn-unlock").click()
def settle(page):
    # The configured KDF is asynchronous. Poll actual UI on positive paths;
    # allow a bounded grace period for negative-path operations to complete.
    page.wait_for_timeout(1500)
def storage_scan(page):
    return page.evaluate("""async mark=>{
      const out={local:false,session:false,dom:false,url:false,idb:false,cache:false,idbAvailable:false,cacheAvailable:false,idbStores:0,cacheEntries:0};
      for(const [name,store] of [['local',localStorage],['session',sessionStorage]])for(let i=0;i<store.length;i++){const k=store.key(i);if((k+' '+store.getItem(k)).includes(mark))out[name]=true;}
      out.dom=(document.documentElement.innerText||'').includes(mark)||[...document.querySelectorAll('input,textarea')].some(e=>String(e.value).includes(mark));
      out.url=location.href.includes(mark);
      if(indexedDB.databases){out.idbAvailable=true;for(const {name} of await indexedDB.databases()){if(!name)continue;const db=await new Promise((res,rej)=>{const r=indexedDB.open(name);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
        try{for(const store of db.objectStoreNames){out.idbStores++;const all=await new Promise((res,rej)=>{const tx=db.transaction(store,'readonly'),q=tx.objectStore(store).getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});if(JSON.stringify(all).includes(mark))out.idb=true;}}finally{db.close();}
      }}
      if(globalThis.caches){out.cacheAvailable=true;for(const name of await caches.keys()){const cache=await caches.open(name);for(const req of await cache.keys()){out.cacheEntries++;if(req.url.includes(mark))out.cache=true;const res=await cache.match(req);if(res&&/json|text|javascript|xml/i.test(res.headers.get('content-type')||'')){const txt=await res.text();if(txt.includes(mark))out.cache=true;}}}}
      return out;
    }""",MARK)
def locked_scan(page,seen,label):
    r=storage_scan(page)
    for k in ["local","session","dom","url","idb","cache"]:check(label+" / "+k,not r[k])
    check(label+" / console and request payloads",not seen["console"] and not seen["network"])
    check(label+" / IDB and Cache APIs inspected",r["idbAvailable"] and r["cacheAvailable"])
    print("Surface counts: IDB stores",r["idbStores"],"; Cache entries",r["cacheEntries"],flush=True)
def gate(page,method):
    page.evaluate("""method=>{
      const subtle=crypto.subtle,original=subtle[method].bind(subtle);
      window.__fixturePending=false;
      Object.defineProperty(subtle,method,{configurable:true,value:async (...args)=>{
        const result=await original(...args);
        window.__fixturePending=true;
        await new Promise(resolve=>{window.__fixtureRelease=resolve;});
        return result;
      }});
    }""",method)
def release(page):
    page.evaluate("()=>window.__fixtureRelease()")
def hide(page):
    page.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));}""")
def trial(browser,label,fn):
    context=None
    try:
        context,page,seen,env=setup(browser)
        fn(page,seen,env)
    except Exception as err:
        # Do not print exception payloads or page content.
        check(label+" / execution completed",False)
        print("Fixture error type:",type(err).__name__,flush=True)
    finally:
        if context:context.close()
def ordinary(page,seen,env):
    before=raw(page)
    unlock(page,"wrong-synthetic-key")
    settle(page)
    check("wrong key does not reveal plaintext",page.locator("#co-plain").input_value()=="")
    check("wrong key does not replace ciphertext",raw(page)==before)
    unlock(page)
    page.wait_for_function("mark=>document.getElementById('co-plain').value===mark",arg=MARK)
    page.locator("#co-btn-lock").click()
    check("explicit lock clears editor",page.locator("#co-plain").input_value()=="")
    locked_scan(page,seen,"ordinary lock")
    with page.expect_download() as d:page.locator("#co-btn-dl").click()
    data=Path(d.value.path()).read_bytes()
    check("encrypted download contains no synthetic plaintext",MARK.encode() not in data)
def tampered(page,seen,env):
    before=raw(page)
    bad=dict(env)
    bad["ct"]=page.evaluate("""ct=>{const b=atob(ct);return btoa(String.fromCharCode(b.charCodeAt(0)^1)+b.slice(1));}""",env["ct"])
    page.locator("#co-pass").fill(PASS)
    upload(page,"#co-btn-load",bad);settle(page)
    check("tampered ciphertext does not replace authenticated vault",raw(page)==before)
def extra(page,seen,env):
    before=raw(page)
    page.locator("#co-pass").fill(PASS)
    upload(page,"#co-btn-load",{**env,"unexpectedPlaintext":MARK});settle(page)
    check("envelope extra fields do not replace vault",raw(page)==before)
    locked_scan(page,seen,"extra-field import")
def generic(page,seen,env):
    before=raw(page)
    upload(page,"#import",{"pillar":"continuity","data":{"unexpectedPlaintext":MARK}})
    settle(page)
    check("generic import rejects unknown key",page.evaluate("localStorage.getItem('prometheus.continuity.unexpectedPlaintext')===null"))
    check("generic rejected import retains ciphertext",raw(page)==before)
    locked_scan(page,seen,"generic import")
def authenticated_replace(page,seen,env):
    before=raw(page)
    candidate=page.evaluate("async ([text,pass])=>await CONTINUITY.encryptText(text,pass)",[MARK+"-second",PASS+"-second"])
    page.locator("#co-pass").fill("wrong-synthetic-key")
    upload(page,"#co-btn-load",candidate);settle(page)
    check("wrong candidate passphrase leaves current vault exact",raw(page)==before)
    page.locator("#co-pass").fill(PASS+"-second")
    upload(page,"#co-btn-load",candidate)
    page.wait_for_function("([key,value])=>localStorage.getItem(key)===JSON.stringify(value)",arg=[KEY,candidate])
    check("authenticated replacement installs exact candidate",json.loads(raw(page))==candidate)
    previous=page.evaluate("JSON.parse(localStorage.getItem('prometheus.continuity.vaultPrev')||'null')")
    check("authenticated replacement preserves previous encrypted envelope",bool(previous) and previous.get("vault")==env)
    page.locator("#co-pass").fill(PASS)
    page.locator("#co-btn-prev").click()
    page.wait_for_function("([key,value])=>localStorage.getItem(key)===value",arg=[KEY,before])
    check("authenticated previous-vault recovery restores exact original",raw(page)==before)
    locked_scan(page,seen,"authenticated transfer")
def import_write_failure(page,seen,env):
    before=raw(page)
    page.evaluate("""()=>{localStorage.setItem('prometheus.continuity.sections','[]');const save=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){if(key==='prometheus.continuity.legacySetup')throw Error('synthetic quota');return save.call(this,key,value);};}""")
    upload(page,"#import",{"pillar":"continuity","data":{"sections":[{"id":"fixture","name":"Synthetic section","locator":"Synthetic locator","status":"missing"}],"legacySetup":{"fixture":"2026-12-15"}}})
    settle(page)
    check("multi-key import write failure preserves previous metadata bytes",page.evaluate("localStorage.getItem('prometheus.continuity.sections')==='[]'"))
    check("multi-key import write failure preserves vault",raw(page)==before)
    check("failed metadata key was not created",page.evaluate("localStorage.getItem('prometheus.continuity.legacySetup')===null"))
    locked_scan(page,seen,"failed metadata transaction")
def pending_unlock(page,seen,env):
    gate(page,"decrypt");unlock(page)
    page.wait_for_function("window.__fixturePending===true")
    hide(page);release(page);settle(page)
    check("visibility event invalidates pending unlock",page.locator("#co-plain").input_value()=="")
    locked_scan(page,seen,"cancelled unlock")
def navigation(page,seen,env):
    unlock(page)
    page.wait_for_function("mark=>document.getElementById('co-plain').value===mark",arg=MARK)
    page.evaluate("()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
    check("pagehide clears decrypted editor",page.locator("#co-plain").input_value()=="")
    locked_scan(page,seen,"pagehide")
def pending_seal(page,seen,env):
    before=raw(page)
    page.locator("#co-plain").fill(MARK+"-changed")
    page.locator("#co-pass").fill(PASS)
    gate(page,"encrypt");page.locator("#co-btn-seal").click()
    page.wait_for_function("window.__fixturePending===true")
    hide(page);release(page);settle(page)
    check("visibility cancellation prevents late seal replacement",raw(page)==before)
    locked_scan(page,seen,"cancelled seal")
with sync_playwright() as p:
    browser=p.chromium.launch()
    for label,fn in [("ordinary",ordinary),("tampered",tampered),("extra",extra),("generic",generic),("authenticated replace",authenticated_replace),("import write failure",import_write_failure),("pending unlock",pending_unlock),("navigation",navigation),("pending seal",pending_seal)]:trial(browser,label,fn)
    browser.close()
failed=[r for r in RESULTS if not r["pass"]]
Path("continuity-checkpoint-result.json").write_text(json.dumps({"synthetic":True,"checks":len(RESULTS),"failed":failed},indent=2)+"\n")
print("Checkpoint:",len(RESULTS)-len(failed),"/",len(RESULTS),"checks passed. Security signoff remains separate.")
sys.exit(1 if failed else 0)
