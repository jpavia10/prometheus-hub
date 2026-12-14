"""V4.1 Kairos existing-route daybook proof with synthetic data only."""
import json, sys
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/')+'/pillars/kairos/?still=1&daybook=preview'
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(390,844),(3440,1440)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},timezone_id='America/Los_Angeles',reduced_motion='reduce')
        page=ctx.new_page()
        page.add_init_script("""(() => {if(!sessionStorage.getItem('kairos-proof')){sessionStorage.setItem('kairos-proof','1');localStorage.setItem('prometheus.kairos.events',JSON.stringify([{id:'existing',title:'Synthetic existing',date:new Date().toLocaleDateString('en-CA'),time:'09:00'}]));}})()""")
        page.goto(base)
        page.wait_for_selector('#k-daybook')
        page.locator('#k-nl').fill('Synthetic appointment tomorrow 2pm')
        page.locator('#k-parse').click()
        assert page.locator('#k-draft').is_visible()
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.kairos.events')).length")==1
        page.locator('#k-draft-cancel').click()
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.kairos.events')).length")==1
        page.locator('#k-parse').click()
        page.locator('#k-draft button[type=submit]').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('prometheus.kairos.events')).length===2")
        assert page.locator('#k-daybook').get_by_text('Synthetic appointment',exact=True).is_visible()
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.bus.deadlines')).filter(x=>x.source==='kairos'&&x.title==='Synthetic appointment').length")==0
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        page.reload()
        page.wait_for_selector('#k-daybook')
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.kairos.events')).length")==2
        print(f'PASS {w}x{h}: existing data, draft cancel, confirm, neutral publication, daybook, reload, no horizontal scroll')
        ctx.close()
    browser.close()
