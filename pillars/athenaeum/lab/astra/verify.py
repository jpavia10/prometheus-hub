"""Run with Python 3.10+, Playwright and Chromium. No hosted server required."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
import os
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

root = Path(__file__).resolve().parents[4]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
url = base + '/pillars/athenaeum/lab/astra/'

# Test-only data, supplied in memory through the real API in an intercepted browser response.
fixture = """
import {openKnowledge} from "../../js/knowledge-api.mjs";
const example=openExampleKnowledge();
const fixtureRoute=example.questions().find(q=>q.title.includes('What else could existing infrastructure')).routes[0];
const decision={...example.review(fixtureRoute.relation,'rejected','Test only'),id:'fixture'};
const vault=structuredClone(window.ATHENAEUM_IDEAS);
const row=vault.find(r=>r.id===example.get(fixtureRoute.id).sourceId);
row.chain.push(example.refine(fixtureRoute.id,'Explicit reversal',{by:'owner',kind:'position-change',supersedes:'origin'}).entry);
row.chain.push({text:'Assistant suggestion',kind:'position-change',by:'ai:astra'});
vault.push({...example.capture({title:'Zebrafixture',body:'Fixture'},{by:'ai:astra'}),id:'zebra'});
const K=openKnowledge({vault,curated:window.ATHENAEUM_CURATED,reviews:[decision]});
"""

def verify(browser):
    p = browser.new_page(viewport={'width':390,'height':844},has_touch=True,
                         is_mobile=True,reduced_motion='reduce',service_workers='block')
    p.set_default_timeout(5000)
    errors, requests = [], []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.on('request', lambda req: requests.append(req.url))
    p.on('response',lambda r: errors.append(r.status) if r.status>=400 else None)
    p.on('websocket', lambda ws: errors.append(ws.url))
    def tap(name):
        p.locator('#'+name).tap()
    def read(name):
        return p.locator('#'+name).text_content()
    def find(term):
        tap('find')
        p.locator('#query').fill(term)
        p.keyboard.press('Enter')
        assert read('title') == term
    def fits():
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    def ready():
        assert not errors, errors
        expect(p.locator("#choice")).not_to_have_text("")
        fits()
    p.goto(url)
    ready()
    assert p.evaluate("innerWidth===390 && innerHeight===844 && matchMedia('(prefers-reduced-motion: reduce)').matches && document.getAnimations().length===0")
    assert 'proposed' in read('status') and 'ChatGPT' in read('status')
    slider=p.get_by_role('slider',name='Choose a thread')
    slider.press('ArrowRight')
    assert 'Nuclear Heat' in read('choice')
    slider.press('ArrowLeft')
    tap('follow')
    assert 'Author unrecorded' in read('status')
    tap('next')
    second=read('reason')
    tap('follow')
    link=p.url
    assert '#moment=' in link and second==read('body')
    p.reload()
    ready()
    assert second==read('body')
    p.go_back()
    p.wait_for_function("document.querySelector('#choice').textContent==='Refinement 2'")
    assert second==read('reason')
    p.go_forward()
    p.wait_for_function("document.querySelector('#choice').textContent==='Original thought'")
    assert p.url==link and read('body')==second
    p.goto(url+'#moment=missing')
    p.wait_for_function("document.querySelector('#body').textContent.includes('unavailable')")
    p.goto(link)
    ready()
    assert read('body')==second
    find('the')
    expected=p.evaluate("""async()=> (await import('../../js/knowledge-api.mjs')).openExampleKnowledge().search('the',
        {include:['vault','curated','research','inquiry','history'],limit:5000}).map(x=>x.id)""")
    assert len(expected)>80
    seen=[]
    while True:
        assert str(len(expected)) in read('body')
        seen.extend(p.evaluate("""()=>{const pick=document.querySelector('#pick'), ids=[];
        const n=pick.disabled?1:Number(pick.max)+1;
        for(let i=0;i<n;i++){pick.value=i;pick.dispatchEvent(new Event('input'));ids.push(history.state.selected)}
        return ids}"""))
        if p.locator('#later').is_disabled():
            break
        tap('later')
        assert len(seen)<len(expected)
    assert seen==expected and len(set(seen))==len(seen) and 'That is all' in read('body')
    print('Ordered unique hits',len(seen))
    tap('earlier')
    prior=read('choice')
    find('irrigation')
    assert '1–2 of 2' in read('body') and 'That is all' in read('body')
    tap('back')
    p.wait_for_function("document.querySelector('#title').textContent==='the'")
    assert read('choice')==prior
    find('zzzzzzzz0000')
    assert read('choice')=='Nothing found' and '0 results' in read('body') and p.locator('#follow').is_hidden()
    tap('home')
    assert p.evaluate("""()=>{const b=document.querySelector('#next');let one=false;
        do {const text=document.querySelector('#reason').textContent;
        if(text.startsWith('1 routes'))return false;if(text.startsWith('1 route '))one=true;
        if(b.disabled)break;b.click()}while(true);return one}""")
    find('Suez')
    tap('follow')
    assert 'Context only' in read('status') and 'participation is not established' in read('reason')
    fits()
    p.set_viewport_size({'width':1440,'height':900})
    fits()
    p.set_viewport_size({'width':390,'height':844})
    def inject(route):
        response=route.fetch()
        source=response.text()
        assert 'const K = openExampleKnowledge();' in source
        route.fulfill(response=response,body=source.replace('const K = openExampleKnowledge();',fixture))
    p.route('**/room.mjs',inject)
    p.goto(url+'index.html')
    ready()
    assert 'of 4' in read('count')
    tap('aside')
    assert 'of 5' in read('count')
    slider.press('Home')
    assert 'Set aside' in read('status')
    tap('follow')
    assert 'Author unrecorded' in read('status')
    tap('next')
    tap('next')
    assert 'change of position' in read('choice') and 'Owner' in read('status')
    tap('next')
    assert 'Refinement' in read('choice') and 'ai:astra' in read('status')
    find('Zebrafixture')
    tap('follow')
    assert 'ai:astra' in read('kind') and 'Owner' not in read('kind')
    assert not errors, errors
    assert all(u.startswith(base+'/') and not urlsplit(u).query for u in requests), requests
    assert all(urlsplit(u).path.endswith(('/','index.html','.css','.js','.mjs')) for u in requests)
    print('PASS phone, navigation, pagination, attribution, review states and local assets only')

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--disable-gpu'])
        verify(browser)
        browser.close()
    server.shutdown()
