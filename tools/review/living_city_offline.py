"""Real service worker, partial media cache, lighting changes and offline recovery."""
from living_city import Handler, ROOT, ThreadingHTTPServer, partial, threading, os, capture, sync_playwright

def check(browser,url):
    c=browser.new_context(viewport={'width':390,'height':844})
    q=c.new_page()
    errors=[]
    q.on('pageerror',lambda e:errors.append(str(e)))
    q.set_default_timeout(25000)
    q.goto(url+"?living=preview&arrival=skip&light=dusk")
    q.wait_for_selector('#world[data-shared-atmosphere="active"]')
    q.wait_for_function("!!navigator.serviceWorker.controller",timeout=120000)
    print("worker acquired",q.evaluate("navigator.serviceWorker.controller.scriptURL"))
    print("shell",q.evaluate("async()=>Promise.all((await caches.keys()).map(async k=>[k,(await(await caches.open(k)).keys()).length]))"))
    # Since the 8192 x 4096 Worlds artwork (16 Dec 2026) the city fetches exactly one media file: its own verified full frame
    # (the manifest's worlds/full-city@1), and nothing else from the media site
    import json as _json
    city=next(a for a in _json.loads((ROOT/'kit/media/manifest.json').read_text())['assets'] if a['id']=='worlds/full-city@1')['variants'][0]['sha256']
    # The frame is asked for once the city is drawn and is several megabytes: on a slow machine it was still on its way when this line looked
    # (the check read [] and failed on every branch). Wait for it, then require that it is the only one.
    q.wait_for_function("performance.getEntriesByType('resource').some(e=>e.name.includes('/prometheus-media-worlds/a/'))",timeout=90000)
    media=q.evaluate("performance.getEntriesByType('resource').filter(e=>e.name.includes('/prometheus-media-worlds/a/')).map(e=>e.name.split('/').pop())")
    assert media==[city+'.webp'],media
    q.goto(url+"?living=preview&arrival=skip&place=hearth-district&pillar=hearth&entry=1&light=dusk")
    q.wait_for_selector('[data-room="hearth"]')
    capture(q,'entry')
    q.locator('[data-room="hearth"]').click()
    q.wait_for_selector('#room[data-world="active"]')
    q.wait_for_function("async()=> (await (await caches.open('prometheus-interior-plates-v1')).keys()).length===1")
    assert q.evaluate("PrometheusRuntime.world.snapshot().muted")
    q.locator('#options').click()
    for mode in ['rain','snow','night','day','dawn','dusk']:
        q.locator('#variant').select_option(mode)
        q.wait_for_function("mode=>PrometheusRuntime.world.snapshot().variant===mode",arg=mode)
        q.locator('#options').click()
    q.locator('#audio').click()
    assert q.locator('#audio').get_attribute('aria-pressed')=='true'
    q.locator('#audio').click()
    assert q.evaluate('PrometheusRuntime.world.snapshot().muted')
    q.locator('#still').click()
    q.wait_for_function('!PrometheusRuntime.world.snapshot().motionAllowed')
    q.keyboard.press('Escape')
    q.locator('#plus').click()
    q.mouse.move(105,304);q.mouse.down();q.mouse.move(315,266,steps=5);q.mouse.up()
    q.set_viewport_size({'width':2020,'height':840})
    q.wait_for_function("""()=>{let a=document.querySelector('#art').getBoundingClientRect(),b=document.querySelector('#light').getBoundingClientRect();return a.width>=2020 && [a.x-b.x,a.y-b.y,a.width-b.width,a.height-b.height].every(n=>Math.abs(n)<0.5)}""")
    capture(q,'hearthPan')
    c.set_offline(True)
    q.reload()
    q.wait_for_selector('#room[data-world="active"]')
    assert q.evaluate('document.querySelector("#art").naturalWidth')==8192     # the full frame, from the cache, offline
    assert q.locator('#art').get_attribute('data-source')=='cache'
    q.locator('#exit').click()
    q.wait_for_selector('[data-room="hearth"]')
    q.wait_for_selector('#world[data-shared-atmosphere="active"]')
    print('offline return',q.url)
    q.goto(url+'city-atlas/interiors/?room=athenaeum')
    q.wait_for_selector('#open')
    q.wait_for_function('document.querySelector("#art").hidden')
    assert q.locator('#open').get_attribute('href')=='../../pillars/athenaeum/#new'
    print('offline uncached',q.locator('#notice').inner_text(),q.locator('#open').get_attribute('href'))
    assert not errors,errors
    c.close()
    print("PASS installed shell, sound, six lighting choices, pause, pan, zoom, cached and missing artwork")

if __name__=='__main__':
    ThreadingHTTPServer.request_queue_size=128
    srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=['--enable-unsafe-swiftshader'])
            check(b,'http://127.0.0.1:%d/'%srv.server_port)
            b.close()
    finally:
        srv.shutdown()
        srv.server_close()
