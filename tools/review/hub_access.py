"""Check a disposable password in an isolated copy of the published URL layout.
Run from the repo root. No owner's password, session or guest link is needed.
"""
import contextlib, json, os, re, secrets, subprocess, tempfile, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
FORT = "pillars/mythos/fort/"
KIN = "pillars/kin/"
WEEK = 7*24*60*60*1000


@contextlib.contextmanager
def site():
    password = secrets.token_urlsafe(20)
    fixture = subprocess.check_output(["node","--input-type=module","-e",
        """import {enroll} from './tools/access/enroll.mjs';
        import {readFileSync} from 'node:fs';
        console.log(JSON.stringify(await enroll(readFileSync(0,'utf8'))));"""],
        input=password,text=True,cwd=ROOT).strip()
    js = re.sub(r"^  const identity = .*;$","  const identity = "+fixture+";",
                (ROOT/"deck/access.js").read_text(),flags=re.M).encode()
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):
            pass
        def do_GET(self):
            if self.path.split('?')[0] == "/prometheus-hub/deck/access.js":
                self.send_response(200)
                self.send_header("Content-Type","text/javascript")
                self.send_header("Content-Length",str(len(js)))
                self.end_headers()
                self.wfile.write(js)
                return
            return super().do_GET()
    class Server(ThreadingHTTPServer):
        request_queue_size=128
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp)/"prometheus-hub").symlink_to(ROOT,target_is_directory=True)
        with Server(("127.0.0.1",0),lambda *a: Handler(*a,directory=tmp)) as server:
            thread=threading.Thread(target=server.serve_forever,daemon=True)
            thread.start()
            try:
                yield f"http://127.0.0.1:{server.server_port}/prometheus-hub/",password
            finally:
                server.shutdown()


def run(b,url,password):
    errors=[]
    def device(worker=False):
        ctx=b.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,
            reduced_motion="reduce",service_workers="allow" if worker else "block")
        ctx.set_default_timeout(12500)
        ctx.on('page',lambda page:page.on('pageerror',lambda e:errors.append(str(e)[:140])))
        return ctx
    def locked(p):
        p.wait_for_selector("#pk-lock-in")
        assert not p.locator("#world,#app,#view,#atlas-shell,#room").count()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    def login(p):
        p.fill("#pk-lock-in",password)
        p.click("#pk-lock-go")
        p.wait_for_function("window.HubAccess?.role==='owner' && !document.querySelector('#hub-curtain')")
    def guest(p,link,role):
        p.goto(link,wait_until="commit")
        p.wait_for_function("r=>window.HubAccess?.role===r && !document.querySelector('#hub-curtain')",arg=role)
        assert "#" not in p.url
    owner=device()
    page=owner.new_page()
    page.emulate_media(reduced_motion='no-preference')
    page.goto(url+'?arrival=play')
    page.wait_for_selector('#first-fire[open]')
    assert not page.is_visible('#pk-lock-in')
    page.click('.ff-leave')
    locked(page)
    page.fill('#pk-lock-in','incorrect test entry')
    page.press('#pk-lock-in','Enter')
    page.wait_for_selector('#pk-lock-err:not(:empty)')
    locked(page)
    page.emulate_media(reduced_motion='reduce')
    login(page)
    page.wait_for_selector('#atlas-shell:not([inert])',timeout=35000)
    assert not page.locator('#first-fire').count()
    page.click('#catalog')
    for label in ['Share Kin','Share the Fort','Lock now']:
        assert page.get_by_role("button", name=re.compile(label)).is_visible(),label
    kin,fort=page.evaluate("['kin','fort'].map(k=>HubAccess.share(k))")
    assert password not in kin+fort+page.evaluate("JSON.stringify(localStorage)+JSON.stringify(sessionStorage)")
    print("PASS  splash, skip, password rejection, login and directory sharing")
    page.close()
    page=owner.new_page()
    page.goto(url+KIN)
    page.wait_for_selector("#kin-workspaces")
    age=page.evaluate("""()=>JSON.parse(localStorage.getItem('ph.entry.v1./prometheus-hub/.owner')).issued""")
    page.clock.set_fixed_time((age+WEEK-1500)/1000)
    page.reload()
    page.wait_for_selector("#kin-workspaces")
    page.clock.set_fixed_time((age+WEEK)/1000)
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    locked(page)
    page.clock.set_fixed_time((age+WEEK+500)/1000)
    login(page)
    other=owner.new_page()
    other.goto(url+'legacy.html#/system')
    other.wait_for_selector('#lock-panel',timeout=25000)
    page.evaluate("HubAccess.lock()")
    locked(page)
    locked(other)
    owner.close()
    print("PASS  new tab, fixed week, cross-tab lock")
    c=device()
    p=c.new_page()
    for path in ['?arrival=skip','?home=orbit#/money','legacy.html#/system',
                 'city-atlas/interiors/?room=apollo','pillars/argus/gallery/',KIN+'tree/',FORT]:
        p.goto(url+path)
        locked(p)
    p.goto(kin.replace(KIN,FORT))
    locked(p)
    p.wait_for_selector('#pk-lock-err:not(:empty)')
    assert '#invite' not in p.url
    p.evaluate("""()=>{localStorage.setItem('prometheus.kin.people','[{"name":"only-in-owner-store"}]');
        localStorage.setItem('fort-sync-key','owner-sentinel');}""")
    guest(p,kin,'kin')
    p.wait_for_selector('#kin-workspaces')
    assert 'only-in-owner-store' not in p.evaluate("localStorage.getItem('prometheus.kin.people')||''")
    assert p.locator('nav.compass,.pk-dock,header.bar a.back').count()==0
    for what in ['household','lineage','other']:
        p.click(f'#kin-workspaces button[data-mode="{what}"]')
    for sub in ['tree/','album/']:
        p.goto(url+KIN+sub)
        p.wait_for_function("window.HubAccess?.role==='kin' && !document.querySelector('#hub-curtain')")
    for path in ['pillars/records/',FORT,'?arrival=skip']:
        p.goto(url+path)
        locked(p)
    c.close()
    print("PASS  direct routes, wrong scope, all Kin workspaces, tree and album")
    c=device(True)
    p=c.new_page()
    p.goto(url+FORT)
    locked(p)
    p.evaluate("""()=>{localStorage.setItem('fort-sync-key','owner-sentinel');
       localStorage.setItem('prometheus.mythos.fort.v1','owner-save-sentinel');}""")
    guest(p,fort.replace('/#','/?keep=1#'),'fort')
    p.wait_for_function("window.__fortReady===true",timeout=100000)
    assert not p.locator('a[href="../"]').count()
    assert not p.evaluate("localStorage.getItem('fort-sync-key')")
    assert p.evaluate("localStorage.getItem('prometheus.mythos.fort.v1')")!='owner-save-sentinel'
    p.click('#saved')
    assert 'Set up sync' not in p.inner_text('#sheet-b')
    assert 'Save a backup' in p.inner_text('#sheet-b')
    p.click('#sheet-x')
    p.evaluate("""()=>{const f=window.__fort; f.goTo(2500,2500,15);f.pick('wall');f.draw(9);}""")
    p.click('#dock [data-m=build]')
    x,y=p.evaluate("""()=>{const f=window.__fort;f.draw(9);return f.tileScreen(Math.floor(f.S.cam.x)-3,Math.floor(f.S.cam.y)-3)}""")
    p.touchscreen.tap(x,y)
    p.wait_for_function("window.__fort.W.towns.joseph.some(b=>b.type==='wall')")
    assert p.evaluate("localStorage.getItem('prometheus.mythos.fort.v1')") is not None
    p.wait_for_function("navigator.serviceWorker.controller!==null",timeout=40000)
    resources=p.evaluate("""async()=>{let a=[];for(const key of await caches.keys()){
       for(const r of await (await caches.open(key)).keys())a.push(new URL(r.url).pathname);
    }return a}""")
    assert not any('pillars/kin/' in r for r in resources)
    c.set_offline(True)
    p.reload()
    p.wait_for_function("window.__fortReady===true",timeout=90000)
    assert p.evaluate("window.__fort.W.towns.joseph.some(b=>b.type==='wall')")
    c.set_offline(False)
    p.goto(url+KIN)
    locked(p)
    assert p.evaluate("localStorage.getItem('prometheus.mythos.fort.v1')")== 'owner-save-sentinel'
    assert p.evaluate("localStorage.getItem('fort-sync-key')")=='owner-sentinel'
    c.close()
    print("PASS  Fort guest, isolated save, wall placement, offline reload, no owner sync")
    assert not errors,errors[:4]


if __name__=="__main__":
    with site() as (url,password),sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("HUB_CHROMIUM"),args=["--enable-unsafe-swiftshader","--use-angle=swiftshader","--ignore-gpu-blocklist"])
        run(browser,url,password)
        browser.close()
