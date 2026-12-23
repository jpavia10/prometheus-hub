"""Synthetic Records fingerprint and reader workflow. No actual personal documents."""
import sys
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/')+'/pillars/records/?still=1'
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in [(390,844),(3440,1440)]:
        c=b.new_context(viewport={'width':w,'height':h})
        page=c.new_page()
        page.add_init_script("""(() => {if(!sessionStorage.getItem('records-fixture')){sessionStorage.setItem('records-fixture','1');localStorage.setItem('prometheus.records.docs',JSON.stringify([{id:'other',title:'Other',issuer:'Exact synthetic receipt',category:'other'}]));}})()""")
        page.goto(base)
        page.get_by_role('tab',name='File a paper',exact=True).click();page.evaluate("document.querySelector('#r-source-file').closest('details').open=true")  # tab and fold renamed 22 Dec 2026 (second room)
        page.locator('#r-form [name=title]').fill('Exact synthetic receipt')
        page.locator('#r-source-file').set_input_files({'name':'synthetic.txt','mimeType':'text/plain','buffer':b'<script>window.__recordsExecuted=true</script>'})
        page.locator('#r-file-state').get_by_text('Ready:',exact=False).wait_for()
        page.locator('#r-form button[type=submit]').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('prometheus.records.docs')).length===2")
        page.get_by_role('tab',name='Every paper',exact=True).click()
        page.locator('#r-q').fill('Exact synthetic receipt')
        page.get_by_role('tab',name='Every paper',exact=True).click()
        first=page.locator('#r-list .led-row').first
        assert 'Exact synthetic receipt' in first.locator('.led-title').inner_text()
        first.get_by_role('button',name='Open',exact=True).click()
        assert 'window.__recordsExecuted' in page.locator('.r-reader-preview pre').inner_text()
        assert page.evaluate("!window.__recordsExecuted")
        page.get_by_role('button',name='Close',exact=True).click()
        page.reload()
        page.get_by_role('tab',name='Every paper',exact=True).click()
        row=page.locator('#r-list .led-row').filter(has=page.locator('.led-title',has_text='Exact synthetic receipt'))
        row.get_by_role('button',name='Open',exact=True).click()
        assert 'choose its file again below' in page.locator('.r-reader-status').inner_text()
        page.locator('.r-reader input[type=file]').set_input_files({'name':'synthetic.txt','mimeType':'text/plain','buffer':b'different'})
        page.locator('.r-reader-status').get_by_text("isn't the same file",exact=False).wait_for()
        # A matching fingerprint does not guarantee that the subsequent preview read succeeds.
        page.evaluate("() => { window.__originalFileText = File.prototype.text; File.prototype.text = function(){return Promise.reject(new Error('synthetic read failure'))}; }")
        page.locator('.r-reader input[type=file]').set_input_files({'name':'synthetic.txt','mimeType':'text/plain','buffer':b'<script>window.__recordsExecuted=true</script>'})
        page.locator('.r-reader-status').get_by_text("couldn't be shown",exact=False).wait_for()
        assert page.locator('.r-reader-preview pre').count()==0
        page.evaluate("File.prototype.text = window.__originalFileText; delete window.__originalFileText")
        page.locator('.r-reader input[type=file]').set_input_files([])
        page.locator('.r-reader input[type=file]').set_input_files({'name':'synthetic.txt','mimeType':'text/plain','buffer':b'<script>window.__recordsExecuted=true</script>'})
        assert 'window.__recordsExecuted' in page.locator('.r-reader-preview pre').inner_text()
        assert page.evaluate("!window.__recordsExecuted")
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.records.docs')).length===2")
        print(f'PASS {w}x{h}: ranked catalogue, verified text shown inert, reload missing source, mismatched file rejected')
        c.close()
    # The broad browser gate uses http://prometheus.test rather than loopback:
    # randomUUID and SubtleCrypto are not exposed there. Metadata-only handoffs
    # must still work; emulate that capability boundary on the local test host.
    c=b.new_context(viewport={"width":390,"height":844})
    page=c.new_page()
    page.add_init_script("Object.defineProperty(crypto,'randomUUID',{value:undefined}); Object.defineProperty(crypto,'subtle',{value:undefined});")
    page.goto(base)
    page.get_by_role('tab',name='File a paper',exact=True).click();page.evaluate("document.querySelector('#r-source-file').closest('details').open=true")  # tab and fold renamed 22 Dec 2026 (second room)
    page.locator('#r-form [name=title]').fill('Synthetic metadata-only vehicle receipt')
    page.locator('#r-form [name=category][value=vehicle]').check(force=True)
    page.locator('#r-form button[type=submit]').click()
    page.wait_for_function("JSON.parse(localStorage.getItem('prometheus.records.docs')||'[]').some(r=>r.title==='Synthetic metadata-only vehicle receipt')")
    assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.records.docs')).find(r=>r.title==='Synthetic metadata-only vehicle receipt').id.length===32")
    page.evaluate("document.querySelector('#r-source-file').closest('details').open=true")  # filing closes the More fold again
    page.locator('#r-source-file').set_input_files({'name':'synthetic.txt','mimeType':'text/plain','buffer':b'test'})
    page.locator('#r-file-state').get_by_text('secure browser origin',exact=False).wait_for()
    assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.records.docs')).length===1")
    print('PASS metadata-only registration without secure-origin APIs; fingerprinting refuses honestly')
    c.close()
    b.close()
