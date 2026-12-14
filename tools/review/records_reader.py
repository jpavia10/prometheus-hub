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
        page.get_by_role('tab',name='New Entry',exact=True).click()
        page.locator('#r-form [name=title]').fill('Exact synthetic receipt')
        page.locator('#r-source-file').set_input_files({'name':'synthetic.txt','mimeType':'text/plain','buffer':b'<script>window.__recordsExecuted=true</script>'})
        page.locator('#r-file-state').get_by_text('Fingerprint ready:',exact=False).wait_for()
        page.locator('#r-form button[type=submit]').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('prometheus.records.docs')).length===2")
        page.get_by_role('tab',name='Vault Index',exact=True).click()
        page.locator('#r-q').fill('Exact synthetic receipt')
        page.get_by_role('tab',name='Register',exact=True).click()
        first=page.locator('#r-list .led-row').first
        assert 'Exact synthetic receipt' in first.locator('.led-title').inner_text()
        first.get_by_role('button',name='Open document').click()
        assert 'window.__recordsExecuted' in page.locator('.r-reader-preview pre').inner_text()
        assert page.evaluate("!window.__recordsExecuted")
        page.get_by_role('button',name='Close',exact=True).click()
        page.reload()
        page.get_by_role('tab',name='Register',exact=True).click()
        row=page.locator('#r-list .led-row').filter(has=page.locator('.led-title',has_text='Exact synthetic receipt'))
        row.get_by_role('button',name='Open document').click()
        assert 'Attachment unavailable' in page.locator('.r-reader-status').inner_text()
        page.locator('.r-reader input[type=file]').set_input_files({'name':'synthetic.txt','mimeType':'text/plain','buffer':b'different'})
        page.locator('.r-reader-status').get_by_text('File does not match',exact=False).wait_for()
        # A matching fingerprint does not guarantee that the subsequent preview read succeeds.
        page.evaluate("() => { window.__originalFileText = File.prototype.text; File.prototype.text = function(){return Promise.reject(new Error('synthetic read failure'))}; }")
        page.locator('.r-reader input[type=file]').set_input_files({'name':'synthetic.txt','mimeType':'text/plain','buffer':b'<script>window.__recordsExecuted=true</script>'})
        page.locator('.r-reader-status').get_by_text('preview could not be read',exact=False).wait_for()
        assert page.locator('.r-reader-preview pre').count()==0
        page.evaluate("File.prototype.text = window.__originalFileText; delete window.__originalFileText")
        page.locator('.r-reader input[type=file]').set_input_files([])
        page.locator('.r-reader input[type=file]').set_input_files({'name':'synthetic.txt','mimeType':'text/plain','buffer':b'<script>window.__recordsExecuted=true</script>'})
        assert 'window.__recordsExecuted' in page.locator('.r-reader-preview pre').inner_text()
        assert page.evaluate("!window.__recordsExecuted")
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.records.docs')).length===2")
        print(f'PASS {w}x{h}: ranked catalogue, verified text shown inert, reload missing source, mismatched file rejected')
        c.close()
    b.close()
