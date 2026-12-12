"""From a repository checkout, run with the same environment as verify.py."""
import os
from playwright.sync_api import sync_playwright, expect
from verify import url, server, base

def exercise(b, start):
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if not r.url.startswith(base+'/') or r.post_data else None)
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(4500)
    p.goto(start)
    p.locator('#build summary').tap()
    expect(p.locator('#build')).to_contain_text('Example vault active')
    p.locator('#demo').tap()
    panel=p.locator('#journey')
    expect(panel).to_contain_text('How are energy, water and land use interconnected?')
    panel.locator('li summary').first.tap()
    expect(panel.locator('li details').first).to_contain_text('Source')
    panel.get_by_role('button',name='Path 2').press('Enter')
    expect(panel.locator('h2').first).to_contain_text('Nuclear-Powered Desalination')
    p.reload()
    expect(panel.locator('h2').first).to_contain_text('Nuclear-Powered Desalination')
    p.go_back()
    expect(panel.locator('h2').first).to_contain_text('How are energy')
    p.go_forward()
    expect(panel.locator('h2').first).to_contain_text('Nuclear-Powered Desalination')
    p.go_back()
    panel.get_by_role('button',name='Try without',exact=False).first.tap()
    expect(panel.locator('h2').first).to_contain_text('Nuclear-Powered Desalination')
    assert p.evaluate('document.documentElement.scrollWidth===390')
    panel.locator('#filter').tap()
    expect(panel).to_contain_text('No path found')
    panel.locator('#filter').tap()
    panel.locator('li button').first.tap()
    expect(p.locator('#title')).to_contain_text('What else could')
    p.go_back()
    expect(panel).to_be_visible()
    assert not errors,errors
    print('PASS path detail, alternatives, refresh, history, step exclusion, proposals, phone width and local requests')
    p.close()

if __name__=='__main__':
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--disable-gpu'])
        exercise(b,url)
        b.close()
    server.shutdown()
