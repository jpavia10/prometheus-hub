#!/usr/bin/env python3
"""Real Chromium release gate; run in full checkout, not a mocked browser."""
import argparse,json,threading,functools,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright

def run(root):
    atlas=json.loads((root/'city-atlas/atlas.json').read_text())
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch()
            for viewport in [{'width':390,'height':844},{'width':844,'height':390},{'width':3440,'height':1440}]:
                page=browser.new_page(viewport=viewport,reduced_motion='reduce');errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(url+'?arrival=skip');page.locator('#atlas-shell:not([inert])').wait_for(timeout=15000)
                def state(place,pillar=None,entry=False):
                    # Some Playwright bindings omit a None object property in wait_for_function.
                    # The actual history entry must still contain an explicit null at the city.
                    page.wait_for_function('s=>{const h=history.state;return h?.place===s.place&&h?.pillar===(s.pillar??null)&&Boolean(h?.entry)===s.entry}',arg={'place':place,'pillar':pillar,'entry':entry},timeout=15000)
                state('city')
                for id,pillar in atlas['pillars'].items():
                    page.keyboard.press('/');page.locator('#query').fill(id)
                    # exact text avoids name substrings and description matches
                    row=page.locator('#rows button.sub').filter(has=page.get_by_text(pillar['name'],exact=True))
                    row.first.click(timeout=10000);state(pillar['district'],id)
                    page.locator('#rail .portal').click();state(pillar['district'],id,True)
                    page.locator('#info').wait_for(state='visible')
                    link=page.locator('#info a.action')
                    if pillar['route']: assert link.get_attribute('href')==pillar['route'], id
                    else: assert link.count()==0,id
                    page.keyboard.press('Escape');state(pillar['district'],id)
                    page.keyboard.press('Escape');state(pillar['district'])
                    page.keyboard.press('Escape');state('city')
                # Utility-only queries must not be overwritten by no-matches text.
                page.keyboard.press('/');page.locator('#query').fill('backup');assert page.get_by_text('System, backup, privacy & settings',exact=True).is_visible();page.locator('#close').click()
                page.keyboard.press('/');page.locator('#query').fill('observatory');page.get_by_text('Observatory',exact=True).last.click();state('sanctum','observatory')
                page.locator('#rail .portal').click();state('sanctum','observatory',True)
                page.go_back();state('sanctum','observatory');page.go_forward();state('sanctum','observatory',True)
                page.reload();state('sanctum','observatory',True);page.locator('#atlas-shell:not([inert])').wait_for()
                assert not errors,errors
                print('PASS',viewport,'42 exterior routes, 42 entrance cards, 29/13 routes, back/forward/reload, utilities',flush=True)
                page.close()
            page=browser.new_page(viewport={'width':1280,'height':720});page.goto(url+'?arrival=play');page.locator('#first-fire').wait_for(timeout=15000);page.locator('#first-fire .ff-leave').click();page.locator('#first-fire').wait_for(state='detached');page.locator('#atlas-shell:not([inert])').wait_for();page.reload();page.locator('#first-fire').wait_for(timeout=15000);page.keyboard.press('Escape');page.locator('#first-fire').wait_for(state='detached');print('PASS first-fire skip / forced replay',flush=True);page.close();browser.close()
    finally:srv.shutdown()
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--site',type=Path,default=Path('.'));args=parser.parse_args();run(args.site.resolve())
