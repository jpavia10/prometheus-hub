"""Synthetic local-photo archive: no owner data or external request permitted."""
import sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip("/")+"/pillars/argus/gallery/"
out=Path("argus-gallery-proof");out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(390,844),(844,390),(1440,900),(3440,1440)]:
        ctx=browser.new_context(viewport={"width":w,"height":h},service_workers="block")
        pg=ctx.new_page();errors=[];external=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.route("**/*",lambda route:route.continue_() if route.request.url.startswith(base.split("/pillars/")[0]+"/") else (external.append(route.request.url),route.abort()))
        pg.goto(base,wait_until="load")
        pg.wait_for_function("document.querySelector('#gallery-status').textContent.includes('0 matching photos')")
        pg.evaluate("""async()=>{const canvas=document.createElement('canvas');canvas.width=80;canvas.height=60;const c=canvas.getContext('2d');c.fillStyle='#8c9171';c.fillRect(0,0,80,60);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));await new Promise((resolve,reject)=>{const q=indexedDB.open('prometheus-argus',1);q.onupgradeneeded=()=>q.result.createObjectStore('photos',{keyPath:'id'});q.onerror=reject;q.onsuccess=()=>{const db=q.result,t=db.transaction('photos','readwrite'),s=t.objectStore('photos');for(let i=0;i<1201;i++)s.put({id:'proof-'+String(i).padStart(4,'0'),caption:'Synthetic photo '+i,pillar:i%2?'Hearth':'Other',pairId:'album',tags:['proof'],at:'2026-12-14T10:00:00Z',width:80,height:60,blob});t.oncomplete=()=>{db.close();resolve()};t.onerror=reject;}})}""")
        pg.get_by_role("button",name="Refresh archive").click()
        pg.wait_for_function("window.__argusGalleryMetrics().metadataRows===1201")
        pg.wait_for_function("window.__argusGalleryMetrics().thumbUrls===24")
        for _ in range(4):
            pg.get_by_role("button",name="Next page").click()
        pg.wait_for_function("window.__argusGalleryMetrics().thumbUrls===24")
        m=pg.evaluate("window.__argusGalleryMetrics()")
        assert m["tiles"]==24 and m["thumbUrls"]==24
        pg.locator("#source").select_option("Hearth")
        pg.wait_for_function("document.querySelector('#gallery-status').textContent.includes('600 matching')")
        pg.locator("#source").select_option("")
        pg.locator("#search").fill("Synthetic photo 1200")
        pg.wait_for_function("window.__argusGalleryMetrics().tiles===1 && window.__argusGalleryMetrics().thumbUrls===1")
        pg.locator('[data-photo-id="proof-1200"]').click()
        d=pg.locator("#photo-dialog")
        d.wait_for(state="visible")
        pg.wait_for_function("document.querySelector('#photo-status').textContent.includes('exact stored')")
        assert d.locator("#photo-title").inner_text()=="Synthetic photo 1200"
        assert d.locator("#photo-meta").get_by_text("argus/photo/proof-1200",exact=True).is_visible()
        pg.screenshot(path=str(out/f"photo-{w}x{h}.png"))
        pg.reload(wait_until="load")
        d.wait_for(state="visible")
        pg.wait_for_function("document.querySelector('#photo-status').textContent.includes('exact stored')")
        assert d.locator("#photo-title").inner_text()=="Synthetic photo 1200"
        d.get_by_role("button",name="Close",exact=True).click()
        d.wait_for(state="hidden")
        assert pg.evaluate("window.__argusGalleryMetrics().viewerUrls===0")
        pg.goto(base+"#rec=argus%2Fphoto%2Fproof-1200")
        pg.wait_for_function("document.querySelector('#photo-status').textContent.includes('exact stored')")
        pg.keyboard.press("Escape")
        assert pg.evaluate("window.__argusGalleryMetrics().viewerUrls===0 && !document.querySelector('#photo-dialog').open")
        pg.get_by_role("button",name="List view").click()
        assert pg.locator("#gallery").evaluate("e=>e.classList.contains('list')")
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        pg.screenshot(path=str(out/f"gallery-{w}x{h}.png"))
        pg.goto(base+"#rec=argus%2Fphoto%2Fmissing")
        pg.wait_for_function("document.querySelector('#photo-status').textContent.includes('not available')")
        assert pg.evaluate("window.__argusGalleryMetrics().viewerUrls===0")
        d.get_by_role("button",name="Close",exact=True).click()
        d.wait_for(state="hidden")
        # A malformed import may have two distinct IndexedDB keys with the
        # same canonical textual identity; never display either as exact.
        # The synthetic SVG is deliberately not a supported raster format.
        pg.evaluate("""async()=>{await new Promise((resolve,reject)=>{const q=indexedDB.open('prometheus-argus',1);q.onerror=reject;q.onsuccess=()=>{const db=q.result,t=db.transaction('photos','readwrite'),s=t.objectStore('photos'),blob=new Blob(['unsupported'],{type:'image/svg+xml'});s.put({id:42,caption:'Numeric collision',width:80,height:60,blob});s.put({id:'42',caption:'String collision',width:80,height:60,blob});s.put({id:'unsupported',caption:'Unsupported preview',width:80,height:60,blob});t.oncomplete=()=>{db.close();resolve()};t.onerror=reject;}})}""")
        pg.get_by_role("button",name="Refresh archive").click()
        pg.wait_for_function("window.__argusGalleryMetrics().metadataRows===1202 && document.querySelector('#gallery-status').textContent.includes('2 invalid/conflicting')")
        pg.goto(base+"#rec=argus%2Fphoto%2F42")
        pg.wait_for_function("document.querySelector('#photo-status').textContent.includes('Conflicting stored photo identities')")
        assert pg.evaluate("window.__argusGalleryMetrics().viewerUrls===0")
        pg.goto(base+"#rec=argus%2Fphoto%2Funsupported")
        pg.wait_for_function("document.querySelector('#photo-status').textContent.includes('not supported for local raster')")
        assert d.locator("#photo-title").inner_text()=="Unsupported preview"
        assert pg.evaluate("window.__argusGalleryMetrics().viewerUrls===0")
        d.get_by_role("button",name="Close",exact=True).click()
        pg.evaluate("""async()=>{await new Promise((resolve,reject)=>{const q=indexedDB.open('prometheus-argus',1);q.onerror=reject;q.onsuccess=()=>{const db=q.result,t=db.transaction('photos','readwrite'),s=t.objectStore('photos');s.put({id:'protected-proof',pillar:'Titan',caption:'SYNTHETIC PROTECTED PHOTO',width:80,height:60,blob:new Blob(['fixture'],{type:'image/png'})});t.oncomplete=()=>{db.close();resolve()};t.onerror=reject;}})}""")
        pg.get_by_role("button",name="Refresh archive").click()
        pg.wait_for_function("window.__argusGalleryMetrics().metadataRows===1202")
        assert "SYNTHETIC PROTECTED PHOTO" not in pg.locator("body").inner_text()
        pg.goto(base+"#rec=argus%2Fphoto%2Fprotected-proof")
        pg.wait_for_function("document.querySelector('#photo-status').textContent.includes('not available')")
        assert pg.evaluate("window.__argusGalleryMetrics().viewerUrls===0")
        assert pg.evaluate("localStorage.length===0 && sessionStorage.length===0")
        assert not errors and not external,(errors,external)
        print(f"PASS {w}x{h}: 1201 rows, bounded URL pool, filtering, deep link, missing and conflicting identities, raster boundary, list and no external/storage writes")
        ctx.close()
    # The existing album and rotating stage must never probe a protected app,
    # even if the obsolete Titan query override is supplied.
    ctx=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce",service_workers="block")
    pg=ctx.new_page()
    attempts=[]
    origin=base.split("/pillars/")[0]+"/"
    def route_legacy(r):
        u=r.request.url
        # Inspect the requested destination, not an inert query-string canary.
        target=urlsplit(u)
        if "titan-reliquary" in target.path or "midas-ledger" in target.path or target.hostname=="protected-fixture.invalid":
            attempts.append(u);r.abort();return
        if u.endswith("/corpus-data.js"):
            r.fulfill(status=200,content_type="application/javascript",body="window.ARGUS_CORPUS=null;");return
        if not u.startswith(origin) and not u.startswith("blob:"):
            r.abort();return
        r.continue_()
    pg.route("**/*",route_legacy)
    pg.goto(base,wait_until="load")
    pg.evaluate("""async()=>{await new Promise((resolve,reject)=>{const q=indexedDB.open('prometheus-argus',1);q.onupgradeneeded=()=>q.result.createObjectStore('photos',{keyPath:'id'});q.onerror=reject;q.onsuccess=()=>{const db=q.result,t=db.transaction('photos','readwrite'),s=t.objectStore('photos');s.put({id:'protected-proof',pillar:'Titan',caption:'SYNTHETIC PROTECTED PHOTO',blob:new Blob(['fixture'],{type:'image/png'})});t.oncomplete=()=>{db.close();resolve()};t.onerror=reject;}})}""")
    pg.goto(base.replace("gallery/","")+"?titan=https%3A%2F%2Fprotected-fixture.invalid%2F",wait_until="load")
    pg.wait_for_function("document.getElementById('g-n')?.textContent==='0'")
    pg.wait_for_timeout(1200)
    assert not attempts,"Unexpected protected application request"
    assert "SYNTHETIC PROTECTED PHOTO" not in pg.locator("body").inner_text()
    assert pg.locator("#g-src a").get_attribute("href")=="https://jpavia10.github.io/titan-reliquary/"
    assert pg.evaluate("""async()=>await new Promise((resolve,reject)=>{const q=indexedDB.open('prometheus-argus');q.onerror=reject;q.onsuccess=()=>{const db=q.result,t=db.transaction('photos','readonly'),r=t.objectStore('photos').get('protected-proof');t.oncomplete=()=>{db.close();resolve(r.result?.caption==='SYNTHETIC PROTECTED PHOTO')};t.onerror=reject;}})""")
    assert pg.evaluate("localStorage.getItem('prometheus.argus.idbMeta')===null && localStorage.getItem('prometheus.argus.idbSnapshot')===null")
    print("PASS legacy album and stage: no protected requests, neutral link, protected-labelled local row preserved")
    # The real stage must redraw even in still mode as bounded thumbnails decode.
    pg.evaluate("""async()=>{const canvas=document.createElement('canvas');canvas.width=80;canvas.height=60;canvas.getContext('2d').fillRect(0,0,80,60);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));await new Promise((resolve,reject)=>{const q=indexedDB.open('prometheus-argus');q.onerror=reject;q.onsuccess=()=>{const db=q.result,t=db.transaction('photos','readwrite'),s=t.objectStore('photos');for(let i=0;i<30;i++)s.put({id:'stage-'+i,pillar:'Hearth',caption:'Synthetic stage '+i,width:80,height:60,blob});t.oncomplete=()=>{db.close();resolve()};t.onerror=reject;}});window.dispatchEvent(new Event('argus:changed'));}""")
    pg.wait_for_function("""()=>JSON.stringify([...document.querySelectorAll('.pk-stage .pk-read b, .pk-inset-reads .pk-read b')].map(e=>e.textContent))===JSON.stringify(['30','24','14'])""")
    assert not attempts
    pg.evaluate("""()=>{const lock=document.createElement('div');lock.id='pk-lock';document.body.append(lock);window.dispatchEvent(new Event('pk:lock'));}""")
    pg.wait_for_function("""()=>JSON.stringify([...document.querySelectorAll('.pk-stage .pk-read b, .pk-inset-reads .pk-read b')].map(e=>e.textContent))===JSON.stringify(['—','0','0'])""")
    pg.evaluate("""()=>{document.querySelector('#pk-lock').remove();window.dispatchEvent(new Event('pk:lock'));}""")
    pg.wait_for_function("""()=>JSON.stringify([...document.querySelectorAll('.pk-stage .pk-read b, .pk-inset-reads .pk-read b')].map(e=>e.textContent))===JSON.stringify(['30','24','14'])""")
    assert not attempts
    print("PASS stage: bounded 24 decoded thumbnails / 14 ring slots, still redraw and lock cleanup")
    import hashlib
    digest=hashlib.sha256(b"prometheus:fixture-only").hexdigest()
    pg.evaluate("(hash)=>{localStorage.setItem('prometheus.lock.hash',hash);sessionStorage.removeItem('prometheus.lock.open')}",digest)
    pg.add_init_script("""(()=>{window.__galleryOpenCount=0;const original=indexedDB.open.bind(indexedDB);indexedDB.open=(...args)=>{window.__galleryOpenCount++;return original(...args);};})()""")
    pg.goto(base+"#rec=argus%2Fphoto%2Fstage-0",wait_until="load")
    pg.locator("#pk-lock").wait_for()
    assert pg.evaluate("window.__galleryOpenCount===0 && window.__argusGalleryMetrics().metadataRows===0 && window.__argusGalleryMetrics().viewerUrls===0")
    pg.locator("#pk-lock-in").fill("fixture-only");pg.locator("#pk-lock-go").click()
    pg.wait_for_function("window.__argusGalleryMetrics().metadataRows===30")
    pg.wait_for_function("window.__argusGalleryMetrics().viewerUrls===1")
    pg.evaluate("PromLock.lock()")
    pg.wait_for_function("window.__argusGalleryMetrics().metadataRows===0 && window.__argusGalleryMetrics().viewerUrls===0 && window.__argusGalleryMetrics().thumbUrls===0")
    assert not pg.locator("#photo-dialog").is_visible()
    assert "Synthetic stage 0" not in pg.locator("body").inner_text()
    print("PASS direct gallery lock: no archive open before unlock, exact reference after unlock, viewer release on re-lock")
    ctx.close()
    browser.close()
