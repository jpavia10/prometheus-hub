"""Verify the actual room and gallery against a sibling Worlds checkout."""
from living_city import (ROOT, WORLDS, ROOMS, Handler, NEUTRAL, ThreadingHTTPServer,
                         capture, json, os, partial, sync_playwright, threading)
from urllib.parse import urlparse

def check(browser,url):
    pack=json.loads((WORLDS/'pack.json').read_text())
    manifest=json.loads((ROOT/'kit/media/manifest.json').read_text())
    rows={a['id']:a for a in manifest['assets']}
    assert all(rows.get(a['id'])==a for a in pack['assets'])
    print("Pack agrees with Hub",len(pack['assets']))
    def new(width=390):
        c=browser.new_context(viewport=dict(width=width,height=844),service_workers="block",reduced_motion="reduce")
        c.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
        q=c.new_page()
        q.set_default_timeout(13000)
        q.on("pageerror",lambda e:errors.append(str(e)))
        return c,q
    errors=[]
    c,q=new()
    visits=[]
    q.on('request',lambda r:visits.append(r.url) if '/prometheus-media-worlds/a/' in r.url else None)
    q.goto(url+'review/interiors/?room=archimedes')
    # Since 16 Dec 2026 every room opens on its verified 8192 x 4096 frame (worlds/full-inside-*), on phones and desktops alike
    q.wait_for_function("document.querySelector('#art').naturalWidth===8192")
    q.wait_for_selector("#effects:not([hidden])")
    q.locator("#lighting").select_option("rain")
    q.locator("#pair").click()
    q.wait_for_function("document.querySelector('#outside').naturalWidth>0")
    q.locator("#split").focus()
    q.keyboard.press("ArrowRight")
    assert q.locator("#split").input_value()=="51"
    capture(q,'compare-phone')
    q.locator("#pair").click()
    q.set_viewport_size({'width':1720,'height':720})
    for k in ROOMS:
        q.locator("#choice").select_option(k)
        q.wait_for_function("document.querySelector('#art').naturalWidth===8192")
        if k in NEUTRAL:
            assert q.locator("#effects").is_hidden() and q.locator("#lighting").is_disabled()
        else:
            q.wait_for_selector("#effects:not([hidden])")
        if k in ('mythos','hearth','elysium','argus','archimedes'):capture(q,'exhibit-'+k)
    q.evaluate("""()=>{const c=document.querySelector('#choice');for(const id of ['mythos','forge','aether','titan','observatory']){
        c.value=id;c.dispatchEvent(new Event('change'));}}""")
    q.wait_for_function("document.querySelector('#art').naturalWidth===8192")
    q.wait_for_selector("#effects:not([hidden])")
    assert q.locator("#choice").input_value()=="observatory"
    sizes=q.evaluate("""async()=>Promise.all(['prometheus-interior-plates-v1','prometheus-interior-cues-v1','prometheus-8k-v1'].map(async name=>
      (await (await caches.open(name)).keys()).length))""")
    assert sizes==[0,1,8],sizes                       # full frames live in their own cache, capped at eight
    assert all(v.startswith(url+'prometheus-media-worlds/a/') for v in visits)
    print("Gallery",len(ROOMS),"rooms, resize, compare, rapid switching, cache",sizes)
    c.close()
    location=url+"city-atlas/interiors/?room=athenaeum"
    for case in ['save','bad-plate','wrong-type','bad-cue','bad-manifest','cached-corrupt','quota','redirect']:
        c,q=new(1440)
        seen=[]
        q.on('request',lambda r:seen.append(r.url) if '/prometheus-media-worlds/a/' in r.url else None)
        if case=='save':q.add_init_script("Object.defineProperty(navigator.connection,'saveData',{value:true})")
        if case=='quota':q.add_init_script("Cache.prototype.put=async()=>{throw new DOMException('quota','QuotaExceededError')}")
        if case=='bad-manifest':
            bad=json.loads(json.dumps(manifest))
            next(a for a in bad['assets'] if a['id']=='worlds/interior-cues@2')['variants'][0]['bytes']+=1
            q.route('**/kit/media/manifest.json',lambda r:r.fulfill(json=bad))
        def intercept(route):
            path=urlparse(route.request.url).path
            isJson=path.endswith('.json')
            if case=='redirect':route.fulfill(status=302,headers={'Location':url+'no-follow'});return
            if case=='wrong-type':route.fulfill(content_type='text/html',body='invalid');return
            if (case=='bad-cue' and isJson) or (case=='bad-plate' and not isJson):
                b=bytearray((WORLDS/'a'/path.split('/')[-1]).read_bytes())
                b[len(b)//2]^=1
                route.fulfill(content_type="application/json" if isJson else "image/webp",body=bytes(b))
            else:route.continue_()
        q.route('**/prometheus-media-worlds/a/*',intercept)
        q.goto(location)
        q.wait_for_selector("#open")
        if case in ['bad-plate','bad-manifest','wrong-type','redirect']:
            q.wait_for_function("document.querySelector('#art').hidden")
            # a refused full frame falls back to the room's own sizes, each refused in turn: 8K, then high, then low
            # #art starts hidden, so the wait above is true before the first attempt: give the three attempts time to happen, then count
            want=0 if case=='bad-manifest' else 3
            for _ in range(60):
                if len(seen)>=want:break
                q.wait_for_timeout(100)
            q.wait_for_timeout(500)
            assert len(seen)==want,seen
            assert not q.evaluate("!!window.PrometheusRuntime")
        elif case=='bad-cue':
            q.wait_for_function("document.querySelector('#art').naturalWidth===8192")
            q.wait_for_selector("#notice:not(:empty)")
            assert not q.evaluate("!!window.PrometheusRuntime")
        else:
            q.wait_for_selector('#room[data-world="active"]')
            if case=='cached-corrupt':
                q.evaluate("""async()=>{const cache=await caches.open('prometheus-8k-v1'),
                    [key]=await cache.keys(),r=await cache.match(key),data=new Uint8Array(await r.arrayBuffer());
                    data[300]^=1;await cache.put(key,new Response(data,{headers:{'content-type':'image/webp'}}))}""")
                q.reload()
                q.wait_for_selector('#room[data-world="active"]')
                # a corrupted cached full frame is deleted, never shown; the room falls back to its verified high size
                assert q.locator('#art').get_attribute('data-tier')=='high' and q.locator('#art').get_attribute('data-source')=='network'
            if case=='save':
                assert q.locator("#art").get_attribute('data-tier')=="low"
                assert len(seen)==2
                assert not q.evaluate("PrometheusRuntime.world.snapshot().motionAllowed")
        assert q.locator("#open").get_attribute("href")=="../../pillars/athenaeum/#new"
        print("PASS",case,"media requests",len(seen))
        c.close()
    assert not errors,errors

if __name__=="__main__":
    ThreadingHTTPServer.request_queue_size=128
    srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--enable-unsafe-swiftshader"])
            try:check(browser,"http://127.0.0.1:%d/"%srv.server_port)
            finally:browser.close()
    finally:
        srv.shutdown()
        srv.server_close()
