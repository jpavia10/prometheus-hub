"""Synthetic protected-gateway journey, no requests reach either owner application."""
import sys
from playwright.sync_api import sync_playwright

BASE=sys.argv[1].rstrip("/")+"/"
assert BASE.startswith(("http://127.0.0.1:","http://localhost:"))
TITAN="https://jpavia10.github.io/titan-reliquary/"
MIDAS="https://jpavia10.github.io/midas-ledger/"
FIXTURE_KEYS=["prometheus.titan.fixture","prometheus.midas.fixture","prometheus-hub.titan.fixture","prom.deck.midas.fixture","tr.fixture","midas.fixture"]
MARK="SYNTHETIC_PROTECTED_GATEWAY_ONLY"
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(390,844),(844,390),(1440,900),(3440,1440)]:
        ctx=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce",service_workers="block")
        page=ctx.new_page();access=[];attempts=[];launches=[]
        page.expose_binding("protectedFixtureAccess",lambda source,op:access.append(op))
        page.add_init_script("""(()=>{if(!location.href.startsWith(%s))return;
          const keys=%s,marker=%s,native={get:Storage.prototype.getItem,set:Storage.prototype.setItem,remove:Storage.prototype.removeItem,clear:Storage.prototype.clear};
          for(const k of keys)if(native.get.call(localStorage,k)===null)native.set.call(localStorage,k,marker);
          for(const [name,fn] of [['getItem',native.get],['setItem',native.set],['removeItem',native.remove]])Storage.prototype[name]=function(k,...args){if(this===localStorage&&keys.includes(String(k)))void window.protectedFixtureAccess(name);return fn.call(this,k,...args)};
          Storage.prototype.clear=function(){if(this===localStorage)void window.protectedFixtureAccess('clear');return native.clear.call(this);};
          window.__fixtureVerify=()=>keys.every(k=>native.get.call(localStorage,k)===marker);
        })()""" % (__import__("json").dumps(BASE),__import__("json").dumps(FIXTURE_KEYS),__import__("json").dumps(MARK)))
        def route(r):
            u=r.request.url
            if "/titan-reliquary/" in u or "/midas-ledger/" in u:
                if r.request.is_navigation_request() and u.split("#")[0] in (TITAN,MIDAS):
                    launches.append(u.split("#")[0]);r.fulfill(status=200,content_type="text/html",body="<!doctype html><title>Synthetic protected destination</title><p>Navigation fixture, not the owner application.</p>");return
                attempts.append("unexpected protected request");r.abort();return
            if u.startswith(BASE):r.continue_()
            else:r.abort()
        ctx.route("**/*",route)
        start=BASE+"?arrival=skip&finder=preview"
        page.goto(start,wait_until="load")
        page.wait_for_function("document.getElementById('atlas-shell') && !document.getElementById('atlas-shell').inert")
        for name,expected in [("Titan",TITAN),("Midas",MIDAS)]:
            page.locator("#world").focus()
            page.keyboard.press("Control+k")
            page.wait_for_function("document.getElementById('drawer').open")
            page.locator("#query").fill(name)
            row=page.locator('[data-destination='+name.lower()+']')
            assert row.count()==1 and "Protected" in row.inner_text()
            assert MARK not in page.locator("#rows").inner_text()
            page.keyboard.press("ArrowDown")
            assert page.evaluate("document.activeElement.dataset.finderResult")==name.lower()
            page.keyboard.press("Enter")
            page.wait_for_url(expected)
            assert page.title()=="Synthetic protected destination"
            page.go_back(wait_until="load")
            page.wait_for_url(start)
            page.wait_for_function("document.getElementById('atlas-shell') && !document.getElementById('atlas-shell').inert")
            assert page.evaluate("window.__fixtureVerify()")
        page.goto(BASE+"pillars/money/",wait_until="load")
        page.wait_for_url(MIDAS+"#/debt")
        assert page.title()=="Synthetic protected destination"
        page.goto(start,wait_until="load")
        assert page.evaluate("window.__fixtureVerify()")
        assert launches==[TITAN,MIDAS,MIDAS],launches
        assert not attempts,attempts
        assert not access,access
        print(f"PASS {w}x{h}: exact protected Finder targets, return, legacy Money redirect, no protected fixture key reads/writes or subrequests")
        ctx.close()
    browser.close()
