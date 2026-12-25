"""Synthetic Marketplace order, cancellation and durable retry browser proof."""
import sys
from playwright.sync_api import sync_playwright
url=sys.argv[1].rstrip('/')+'/pillars/selling/?still=1'
with sync_playwright() as p:
    b=p.chromium.launch()
    for width,height in [(390,844),(3440,1440)]:
        c=b.new_context(viewport={'width':width,'height':height})
        page=c.new_page()
        page.add_init_script("""(() => {if(!sessionStorage.getItem('selling-proof')){sessionStorage.setItem('selling-proof','1');localStorage.setItem('prometheus.selling.pipelineSeedV1','1');localStorage.setItem('prometheus.selling.items',JSON.stringify([{id:'L1',title:'Synthetic order',stage:'listed',price:100,feePct:12,shipEst:8,packaging:0}]));localStorage.setItem('prometheus.midas.summary','PROTECTED-CANARY');}})()""")
        page.goto(url)
        page.wait_for_function("!!window.AGORA");page.evaluate("window.__agoraRoom=null;AGORA.paint();PK.reveal(document.getElementById('s-list'))")  # the old dialogs, not the room's one-tap steps (22 Dec 2026)
        card=page.locator('#s-list .item').filter(has_text='Synthetic order')
        card.get_by_text('It sold',exact=True).click()
        page.get_by_role('button',name='Cancel',exact=True).click()
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.selling.items'))[0].stage")=='listed'
        card.get_by_text('It sold',exact=True).click()
        page.get_by_role('dialog').get_by_role('button',name='Confirm',exact=True).click()
        card.get_by_text('Mark it shipped',exact=True).wait_for()
        card.get_by_text('Mark it shipped',exact=True).click()
        page.get_by_role('button',name='Cancel',exact=True).click()
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.selling.items'))[0].stage")=='sold'
        card.get_by_text('Mark it shipped',exact=True).click()
        d=page.get_by_role('dialog')
        d.locator('[name=fee]').fill('12')
        d.locator('[name=shipping]').fill('8')
        d.locator('[name=packaging]').fill('0')
        d.get_by_role('button',name='Confirm',exact=True).click()
        card.get_by_text('Confirm payout',exact=True).wait_for()
        card.get_by_text('Confirm payout',exact=True).click()
        page.get_by_role('dialog').get_by_role('button',name='Confirm',exact=True).click()
        card.get_by_text('Payout confirmed',exact=True).wait_for()
        check="""() => {const rows=JSON.parse(localStorage.getItem('prometheus.selling.items')),bus=JSON.parse(localStorage.getItem('prometheus.bus.money'));return rows[0].stage==='shipped'&&rows[0].orderHistory.filter(x=>x.to==='shipped').length===1&&bus.length===1&&bus[0].amount===80&&bus[0].ref==='order:L1'&&localStorage.getItem('prometheus.midas.summary')==='PROTECTED-CANARY'}"""
        assert page.evaluate(check)
        # Emulate receipt persisted but owner flag interrupted. Reopen and retry.
        page.evaluate("""() => {const a=JSON.parse(localStorage.getItem('prometheus.selling.items'));delete a[0].busRecorded;localStorage.setItem('prometheus.selling.items',JSON.stringify(a));}""")
        page.reload()
        page.wait_for_function("!!window.AGORA");page.evaluate("window.__agoraRoom=null;AGORA.paint();PK.reveal(document.getElementById('s-list'))")  # the old dialogs, not the room's one-tap steps (22 Dec 2026)
        card.get_by_text('Confirm payout',exact=True).click()
        page.get_by_role('dialog').get_by_role('button',name='Confirm',exact=True).click()
        card.get_by_text('Payout confirmed',exact=True).wait_for()
        assert page.evaluate(check)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        print(f'PASS {width}x{height}: cancel, confirmed sale/shipment, 8000c, interrupted payout retry exactly one event, protected canary unchanged')
        c.close()
    b.close()
