"""Route-only Finder proof; synthetic private canary, no protected navigation."""
import sys
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/')+'/'
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in [(390,844),(3440,1440)]:
        c=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce')
        page=c.new_page()
        page.add_init_script("""(() => {localStorage.setItem('prometheus.kairos.events',JSON.stringify([{id:'secret',title:'SECRET-CANARY'}]));})()""")
        page.goto(base+'?arrival=skip&finder=preview')
        page.wait_for_function("!document.getElementById('atlas-shell').inert")
        page.locator('#world').focus()
        before=page.locator('#plates .plane').first.evaluate('(el)=>el.style.transform')
        page.keyboard.press('Control+k')
        assert page.locator('#drawer').is_visible()
        assert page.locator('#rows .finder-row').count()==42
        assert not page.locator('#rows').get_by_text('SECRET-CANARY').count()
        page.locator('#query').fill('calendar')
        assert page.locator('[data-destination=kairos]').count()==1
        page.locator('[data-destination=kairos] .finder-pin').click()
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.city.finder.v1')).pins.includes('kairos')")
        page.keyboard.press('Escape')
        assert not page.locator('#drawer').is_visible()
        assert page.evaluate("document.activeElement.id==='world'")
        assert page.locator('#plates .plane').first.evaluate('(el)=>el.style.transform')==before
        page.keyboard.press('/')
        page.wait_for_function("document.getElementById('drawer').open",timeout=3000)
        page.locator('#query').fill('SECRET-CANARY')
        assert page.locator('#rows .finder-row').count()==0
        # 17 Dec 2026: all 13 placeholders were promoted (Calliope to Chronicle); Academia now opens as an application and no
        # destination may still be labelled a placeholder
        page.locator('#query').fill('Learning')
        assert 'Open application' in page.locator('[data-destination=academia]').inner_text()
        page.locator('#query').fill('')
        assert not page.locator('#rows .finder-row', has_text='Placeholder').count()
        page.locator('#query').fill('Titan')
        assert 'Protected' in page.locator('[data-destination=titan]').inner_text()
        page.locator('#query').fill('Kairos')
        page.keyboard.press('ArrowDown')
        assert page.evaluate("document.activeElement.dataset.finderResult==='kairos'")
        page.keyboard.press('Enter')
        page.wait_for_url('**/pillars/kairos/')
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.city.finder.v1')).recents[0].destinationId==='kairos'")
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.kairos.events'))[0].title==='SECRET-CANARY'")
        print(f'PASS {w}x{h}: 42 routes, keyboard, focus/camera, pin, protected and application labels (no placeholder left), exact launch, no private search')
        c.close()
    b.close()
