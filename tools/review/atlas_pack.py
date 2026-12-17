"""Serve the Hub and only hashed art from a sibling Worlds checkout on loopback.
Use --verify to exercise both tiers, fault handling, offline reuse and real navigation.
"""
import argparse
import functools
import http.server
import json
from pathlib import Path
import re
import threading
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
ART = re.compile(r"/prometheus-media-worlds/(a/[0-9a-f]{64}\.(?:jpg|webp))")


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def translate_path(self, path):
        match = ART.fullmatch(urlsplit(path).path)
        if match:
            file = (self.server.pack / match[1]).resolve()
            if file.parent == self.server.pack / 'a':
                return str(file)
            raise ValueError('Unsafe media path')
        result = Path(super().translate_path(path)).resolve()
        if ROOT not in result.parents and result != ROOT or '.git' in result.parts:
            return str(ROOT / 'not-found')
        return str(result)


def server(pack, port=0):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Handler, directory=ROOT))
    srv.pack = Path(pack).resolve()
    return srv


def proof(url, pack):
    from playwright.sync_api import sync_playwright
    manifest = json.loads((ROOT / 'kit/media/manifest.json').read_text())
    assets = json.loads((pack / 'pack.json').read_text())['assets']
    indexed = {a['id']: a for a in manifest['assets']}
    assert all(indexed.get(a['id']) == a for a in assets)
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True,
                                  is_mobile=True, device_scale_factor=3, reduced_motion='reduce',
                                  service_workers='block')
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(url)
        pg.wait_for_selector('#atlas-shell:not([inert])')
        report = pg.evaluate("""async()=>{
          const m=await import('./city-atlas/restoration.mjs');
          const catalog=await (await fetch('./kit/media/manifest.json')).json();
          const rows=await m.indexRows(catalog);
          const list=[],signal=new AbortController().signal;
          for(const row of rows.values())for(const v of row.variants){
            const handle=await m.acquire(row,v,signal);
            list.push([row.id,v.quality,handle.image.naturalWidth,handle.source]);
            handle.release();handle.image.removeAttribute('src');
          }
          const cache=await caches.open('prometheus-atlas-preview-v1');
          return [list,(await cache.keys()).length];
        }""")
        assert len(report[0]) == 102 and report[1] <= 8
        assert all(w == (2048 if q == 'standard' else 4096) and kind == 'network'
                   for _, q, w, kind in report[0])
        print('PASS 102/102 verified network decodes. Retained', report[1], flush=True)
        def home():
            pg.wait_for_selector('#atlas-shell:not([inert])')
            pg.wait_for_function("['ready','failed'].includes(document.documentElement.dataset.hearthLight)")
            state = pg.evaluate("document.documentElement.dataset.hearthLight")
            assert state == 'ready', ('Hearth preview module failed', state)
            try:
                pg.locator('.hl-shortcut:visible, .hl-home:visible').first.click()
            except Exception as exc:
                diagnostic = pg.evaluate("""() => ({
                  state: document.documentElement.dataset.hearthLight,
                  place: history.state?.place,
                  controller: !!navigator.serviceWorker?.controller,
                  stripHidden: document.querySelector('.hl-strip')?.hidden,
                  shortcutHidden: document.querySelector('.hl-shortcut')?.hidden,
                  markerHidden: document.querySelector('.hl-home')?.hidden,
                  arrival: !!document.querySelector('#first-fire')
                })""")
                raise AssertionError(('Hearth controls unavailable', diagnostic, errors)) from exc
            pg.wait_for_selector('[data-entry=hearth]', state='attached')
        def restored(quality, source):
            pg.wait_for_function('v=>document.documentElement.dataset.restoration===v',
                                 arg='hearth/' + quality + '/' + source, timeout=8500)
            assert pg.evaluate("""()=>{const [base,art]=document.querySelectorAll('#plates img');
              return art.dataset.restored==='hearth' && base.style.transform===art.style.transform &&
                base.naturalWidth===1774 && art.src.startsWith('blob:')}""")
        home()
        restored('standard', 'network')
        pg.keyboard.press('ArrowRight')
        restored('standard', 'network')
        pg.keyboard.press('Escape')
        pg.wait_for_selector('[data-pick=hearth]')
        pg.wait_for_function("document.documentElement.dataset.restoration?.startsWith('hearth-district/standard/')")
        pg.locator('[data-pick=hearth]').click()
        restored('standard', 'cache')
        pg.set_viewport_size({'width': 844, 'height': 390})
        pg.wait_for_timeout(300)
        restored('standard', 'cache')
        pg.set_viewport_size({'width': 3440, 'height': 1440})
        pg.wait_for_timeout(300)
        pg.keyboard.press('Escape')
        pg.wait_for_selector('[data-pick=hearth]')
        pg.locator('[data-pick=hearth]').click()
        restored('high', 'network')
        assert await_offline(ctx, pg)
        assert not errors, errors
        print('PASS actual home, cache, offline, pan and rotation', flush=True)
        ctx.close()
        for fault in ('missing', 'tamper', 'quota', 'save-data'):
            ctx = browser.new_context(viewport={'width': 390, 'height': 844},
                                      reduced_motion='reduce', service_workers='block')
            if fault == 'quota':
                ctx.add_init_script("Cache.prototype.put=async()=>{throw new DOMException('quota','QuotaExceededError')}")
            if fault == 'save-data':
                ctx.add_init_script("Object.defineProperty(navigator.connection,'saveData',{value:true})")
            pg=ctx.new_page()
            hits=[]
            pg.on('pageerror', lambda e: errors.append(str(e)))
            def intercept(route):
                hits.append(route.request.url)
                if fault=='missing':
                    route.fulfill(status=404)
                elif fault=='tamper':
                    data=bytearray(route.fetch().body())
                    data[-1] ^= 1
                    route.fulfill(status=200,content_type='image/webp',body=bytes(data))
                else:
                    route.continue_()
            pg.route('**/prometheus-media-worlds/a/**', intercept)
            pg.goto(url)
            home()
            expected='constrained' if fault=='save-data' else 'fallback'
            pg.wait_for_function('v=>document.documentElement.dataset.restoration===v',arg=expected,timeout=8500)
            assert bool(hits)==(fault!='save-data'), (fault, hits)
            assert pg.evaluate("""()=>document.querySelector('#plates img').naturalWidth===1774&&
               !document.querySelector('[data-restored]')&&history.state.pillar==='hearth'""")
            pg.locator('#rail .portal').click()
            assert pg.locator('#info a.action').get_attribute('href').endswith('pillars/hearth/')
            assert not errors, errors
            print('PASS',fault,'retains the original and entrance',flush=True)
            ctx.close()
        # A second run uses the real worker. Re-enter via an offline document
        # reload to cover shell, original, manifest, module and image caches.
        ctx=browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
        pg=ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(url)
        pg.wait_for_function("navigator.serviceWorker.controller!==null", timeout=45000)
        home()
        restored('standard','network')
        pg.keyboard.press('Escape')
        pg.wait_for_function("document.documentElement.dataset.restoration==='hearth-district/standard/network'")
        pg.keyboard.press('Escape')
        pg.wait_for_selector('[data-district]', state='attached')
        assert pg.evaluate("""async()=>{
          const k=await caches.open('prometheus-media-v1');
          return !(await k.keys()).some(r=>r.url.includes('/prometheus-media-worlds/'));
        }""")
        ctx.set_offline(True)
        pg.reload()
        pg.wait_for_selector('[data-district]', state='attached', timeout=8000)
        home()
        restored('standard','cache')
        assert not errors,errors
        print('PASS worker-controlled offline reload and verified re-entry',flush=True)
        ctx.close()
        browser.close()


def await_offline(ctx, pg):
    pg.evaluate("""async()=>{window.trial=await import('./city-atlas/restoration.mjs');
      window.rows=await trial.indexRows(await (await fetch('kit/media/manifest.json')).json())}""")
    ctx.set_offline(True)
    try:
        return pg.evaluate("""async()=>{
          const signal=new AbortController().signal;
          const row=rows.get('hearth');
          const h=await trial.acquire(row,row.variants[1],signal);
          const ok=h.source==='cache'&&h.image.naturalWidth===4096;h.release();
          const cold=rows.get('academia');
          try{await trial.acquire(cold,cold.variants[0],signal);return false}
          catch(e){return ok&&e.message==='Offline or constrained'}
        }""")
    finally:
        ctx.set_offline(False)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pack', type=Path, default=ROOT.parent/'prometheus-media-worlds')
    parser.add_argument('--port', type=int, default=8077)
    parser.add_argument('--verify', action='store_true')
    args=parser.parse_args()
    if not (args.pack/'pack.json').exists():
        parser.error('Use --pack with the Worlds branch checkout, containing pack.json')
    with server(args.pack,0 if args.verify else args.port) as srv:
        url=f'http://127.0.0.1:{srv.server_port}/?worlds=preview&hearth-light=dusk&arrival='
        print(url+('skip' if args.verify else 'play'),flush=True)
        if args.verify:
            threading.Thread(target=srv.serve_forever,daemon=True).start()
            try:
                proof(url+'skip',args.pack)
            finally:
                srv.shutdown()
        else:
            srv.serve_forever()
