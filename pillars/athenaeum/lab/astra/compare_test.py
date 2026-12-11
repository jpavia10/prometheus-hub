"""Run alongside verify.py after applying the supplemental packet."""
import os
from playwright.sync_api import sync_playwright, expect
from verify import url, server

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--disable-gpu'])
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    p.set_default_timeout(4500)
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.goto(url)
    def tap(key):
        p.locator('#'+key).tap()
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    tap('next')
    tap('hold')
    p.locator('#pick').press('End')
    tap('hold')
    panel=p.locator('#pair')
    expect(panel).to_contain_text('Nuclear Heat for Industry')
    expect(panel).to_contain_text('Urban-Industry Hybrid Planning')
    expect(panel).to_contain_text('proposed')
    expect(panel).to_contain_text('recorded')
    fits()
    panel.locator('.finding').tap()
    expect(panel.get_by_text('Where they meet')).to_be_focused()
    panel.get_by_role('button',name='Standardized Modular Micro-Factories →',exact=True).tap()
    expect(p.locator('#title')).to_have_text('Standardized Modular Micro-Factories')
    p.go_back()
    expect(panel).to_be_visible()
    p.get_by_text('Return to weave').tap()
    expect(p.locator('#choice')).to_have_text('Urban-Industry Hybrid Planning')
    tap('clear')
    p.locator('#pick').press('Home')
    tap('follow')
    tap('hold')
    tap('next')
    tap('hold')
    expect(panel).to_contain_text('One idea, two readings')
    p.get_by_label('Version 1').select_option(label='Origin')
    p.reload()
    expect(p.get_by_label('Version 1')).to_have_value('athenaeum/idea/imp20261113-63#origin')
    fits()
    p.set_viewport_size({'width':1440,'height':900})
    fits()
    assert not errors,errors
    print('PASS shared evidence paths, bridge, return, same idea, version selection and refresh')
    b.close()
server.shutdown()
