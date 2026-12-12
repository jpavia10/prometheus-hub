"""Run from the checkout with Python Playwright and Chromium. Loopback only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import unquote, urlsplit
import os

from playwright.sync_api import sync_playwright, expect


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


ROOT = Path(__file__).resolve().parents[4]
LAB = '/pillars/odyssey/lab/trip-prep/'
TRIPS = [
    dict(id='t/1@?', name='Coast <test>', start='2099-02-05', end='2099-02-08', cold=True, car=True),
    dict(id='train', name='Train', start='2099-05-02', end='2099-05-04'),
    dict(id='old', name='Past', start='2001-01-01', end='2001-01-02'),
    dict(id='bad', name='Invalid', start='2099-02-30', end='2099-03-03'),
]
STORE = {
    'odyssey.trips': TRIPS,
    'odyssey.away': dict(active=True, tripId='t/1@?', until='2099-02-08'),
    'kairos.events': [dict(id='event', title='Review', date='2099-02-05')],
    'garage.services': [dict(id='s', name='Inspection')],
    'bus.deadlines': [
        dict(source='garage', kind='service', ref='garage/schedule/s', date='2099-02-04'),
        dict(source='kairos', ref='event', date='2099-02-05'),
    ],
    'bastion.items': [dict(id='g', name='Cold kit', location='bag', category='warmth', expiry='2099-02-06')],
    'quartermaster.stock': [dict(id='q', name='Batteries', onHand=1, par=3)],
}


def verify(browser, origin):
    page = browser.new_page(viewport=dict(width=390, height=844), is_mobile=True,
                            has_touch=True, reduced_motion='reduce', service_workers='block',
                            timezone_id='America/Los_Angeles')
    page.set_default_timeout(5000)
    requests, errors = [], []
    page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
    page.on('request', lambda req: requests.append((req.method, req.url, req.resource_type)))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(origin+LAB)
    summary = page.locator('#summary')
    picker = page.locator('#trip')
    links = page.locator('section a')
    expect(summary).to_contain_text('Nothing to prepare')
    expect(picker).to_be_disabled()
    assert page.evaluate('localStorage.length===0')
    page.evaluate("""rows=>{for(const [k,v] of Object.entries(rows))
      localStorage.setItem('prometheus.'+k,JSON.stringify(v))}""", STORE)
    before = page.evaluate('JSON.stringify(localStorage)')
    page.add_init_script("""if(location.pathname.endsWith('/lab/trip-prep/')){
      window.attempts=0;
      for(const name of ['setItem','clear','removeItem'])
        Storage.prototype[name]=()=>{window.attempts++;throw Error('storage write')};
    }""")
    page.reload()
    expect(summary).to_contain_text('Feb 5, 2099 – Feb 8, 2099 · 5 records')
    expect(links).to_have_count(5)
    assert page.locator('h2').all_inner_texts()==[
        'DURING YOUR TRIP','VEHICLE SERVICE','GEAR EXPIRY','SUPPLIES','AWAY MODE']
    expect(links.last).to_contain_text('Away mode armed')
    assert page.evaluate('innerWidth===390 && innerHeight===844 && document.documentElement.scrollWidth===390 && !document.getAnimations().length')
    if os.getenv('PHONE_PROOF'):
        page.screenshot(path=os.environ['PHONE_PROOF'], full_page=True)
    destinations = links.evaluate_all('els=>els.map(e=>e.href)')
    for address, ref in zip(destinations, ['kairos/event/event','garage/schedule/s','bastion/item/g',
                                           'quartermaster/stock/q','odyssey/trip/t%2F1%40%3F']):
        parts = urlsplit(address)
        assert unquote(parts.fragment)=='rec='+ref, address
        assert parts.path=='/pillars/'+ref.split('/')[0]+'/'
        assert page.evaluate('ref=>PRec.resolve(ref).found',ref)
        assert (ROOT / parts.path.strip('/') / 'index.html').exists()
    picker.select_option(value='odyssey/trip/train')
    expect(links).to_have_count(2)
    expect(links.last).to_contain_text('not armed')
    page.reload()
    expect(picker).to_have_value('odyssey/trip/train')
    picker.select_option(value='odyssey/trip/old')
    expect(summary).to_contain_text('Nothing to prepare')
    page.go_back()
    expect(links).to_have_count(2)
    page.go_forward()
    expect(links).to_have_count(0)
    picker.select_option(value='odyssey/trip/bad')
    expect(summary).to_contain_text('unavailable')
    picker.select_option(index=0)
    expect(links).to_have_count(5)
    picker.focus()
    page.keyboard.press('Tab')
    expect(links.first).to_be_focused()
    assert page.evaluate('JSON.stringify(localStorage)')==before
    assert page.evaluate("window.attempts") == 0
    assert not errors, errors
    assert all(method=='GET' and address.startswith(origin+'/') and not urlsplit(address).query
               and kind in ['document','stylesheet','script','font'] for method,address,kind in requests),requests
    # Each destination runs its own app. Use a fresh sandbox per link to isolate any destination writes.
    for i,address in enumerate(destinations):
        tab=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,service_workers='block')
        tab.set_default_timeout(10000)
        tab.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
        tab.goto(origin+LAB)
        tab.evaluate("""rows=>{for(const [k,v] of Object.entries(rows))
          localStorage.setItem('prometheus.'+k,JSON.stringify(v))}""",STORE)
        tab.reload()
        tab.locator('section a').nth(i).tap()
        tab.wait_for_url(address,wait_until='domcontentloaded')
        tab.wait_for_load_state('load')
        marked=tab.locator('.pk-hit').count()
        print('Opened',urlsplit(address).path,tab.title(),'highlighted:',marked)
        if i==1:
            expect(tab.locator('[data-rec="garage/schedule/s"].pk-hit')).to_be_visible()
        tab.go_back(wait_until='domcontentloaded')
        expect(tab.locator('#trip')).to_have_value('odyssey/trip/t%2F1%40%3F')
        tab.close()
    print('PASS five groups, references, touch, keyboard, history, read-only and network checks')


if __name__ == '__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--disable-gpu'])
            verify(browser,'http://127.0.0.1:'+str(server.server_port))
            browser.close()
    finally:
        server.shutdown()
