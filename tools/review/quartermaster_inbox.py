"""Browser proof against the real Quartermaster app, with synthetic owner source records."""
import sys
from playwright.sync_api import sync_playwright
url=sys.argv[1].rstrip("/")+"/pillars/quartermaster/"
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(390,844),(3440,1440)]:
        ctx=browser.new_context(viewport={"width":w,"height":h})
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(url,wait_until="load")
        page.evaluate("""() => {
          const m=[{id:'proof-a',name:'Identical fastener',phase:99,qty:2,unit:'each',category:'hardware',status:'needed'},
                   {id:'proof-b',name:'Identical fastener',phase:99,qty:2,unit:'each',category:'hardware',status:'needed'},
                   {id:'proof-c',name:'Unknown stock need',phase:99,qty:null,unit:null,category:'hardware',status:'needed'}];
          localStorage.setItem('prometheus.hearth.materials',JSON.stringify(m));
          localStorage.setItem('prometheus.hearth.phases',JSON.stringify([{id:99,status:'in-progress'}]));
          localStorage.setItem('prometheus.quartermaster.stops','[]');
          localStorage.setItem('prometheus.quartermaster.stock',JSON.stringify([{id:'proof-stock',name:'Proof supply',onHand:8,par:10}]));
          localStorage.removeItem('prometheus.bus.links');
        }""")
        page.reload(wait_until="load")
        page.locator("#t-sync").click()
        source=page.evaluate("localStorage.getItem('prometheus.hearth.materials')")
        stock=page.evaluate("localStorage.getItem('prometheus.quartermaster.stock')")
        def queue(id):
            b=page.locator(f'#qm-hearth-mats [data-mat="{id}"] button')
            b.click()
            page.wait_for_function("""id => JSON.parse(localStorage.getItem('prometheus.quartermaster.stops')).some(s=>s.sourceRef==='hearth/material/'+id)""",arg=id)
            page.wait_for_function("""id => document.querySelector('#qm-hearth-mats [data-mat="'+id+'"] button').disabled""",arg=id)
        queue("proof-a")
        queue("proof-b")
        queue("proof-c")
        rows=page.evaluate("JSON.parse(localStorage.getItem('prometheus.quartermaster.stops'))")
        assert len(rows)==3,rows
        assert rows[0]["item"]==rows[1]["item"],rows
        assert len({r["requestKey"] for r in rows})==3
        assert rows[2]["qty"] is None and rows[2]["unit"] is None
        page.reload(wait_until="load")
        page.locator("#t-sync").click()
        assert page.locator('#qm-hearth-mats [data-mat="proof-a"] button').is_disabled()
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.quartermaster.stops')).length")==3
        assert page.evaluate("localStorage.getItem('prometheus.hearth.materials')")==source
        assert page.evaluate("localStorage.getItem('prometheus.quartermaster.stock')")==stock
        links=page.evaluate("JSON.parse(localStorage.getItem('prometheus.bus.links'))")
        assert all(any(l.get("toId")==r and l.get("kind")=="supplies-for" for l in links) for r in ["proof-a","proof-b","proof-c"])
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print(f"PASS {w}x{h}: distinct same-name Hearth requests, unknown quantity, reload idempotence, typed links, stock and owner source unchanged")
        ctx.close()
    browser.close()
