"""Polis synthetic source chronology: no current legal assertions or external fetch."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip("/")+"/pillars/polis/chronology/"
out=Path("polis-chronology-proof");out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in [(390,844),(844,390),(1440,900),(3440,1440)]:
        c=b.new_context(viewport={"width":w,"height":h})
        pg=c.new_page();errors=[];external=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        origin=base.split("/pillars/")[0]+"/"
        pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin) else (external.append(r.request.url),r.abort()))
        pg.goto(base,wait_until="load")
        pg.evaluate("""()=>localStorage.setItem('prometheus.polis.watches',JSON.stringify([{id:'w1',title:'Synthetic proposal',status:'watching',jurisdiction:'State'},{id:'w2',title:'Synthetic law',status:'action-needed',jurisdiction:'State'},{id:'w3',title:'Inactive watch',status:'resolved',jurisdiction:'Local'}]))""")
        pg.goto(base+"?watch=w1",wait_until="load")
        assert pg.locator("#watch option").count()==3
        assert "2 active watches" in pg.locator("#watch-info").inner_text()
        raw=pg.evaluate("localStorage.getItem('prometheus.polis.watches')")
        def append(event,value,precision=None,fill_scope=True):
            if fill_scope:
                pg.locator("#jurisdiction").fill("Synthetic state A")
                pg.locator("#measure").fill("AB-1 fixture")
                pg.locator("#event").select_option(event)
            if event=="status":pg.locator("#value-status").select_option(value)
            else:
                pg.locator("#precision").select_option(precision)
                if precision!="unknown":pg.locator("#value-date").fill(value)
            pg.locator("#source-title").fill("Synthetic source")
            pg.locator("#source-url").fill("https://example.invalid/fixture")
            pg.locator("#evidence").fill("Synthetic observation, not a statement of actual law.")
            pg.locator("#reason").fill("Document fixture source")
            count=pg.evaluate("JSON.parse(localStorage.getItem('prometheus.polis.chronology')||'[]').length")
            pg.get_by_role("button",name="Append observation").click()
            pg.wait_for_function("n=>JSON.parse(localStorage.getItem('prometheus.polis.chronology')||'[]').length===n",arg=count+1)
            pg.wait_for_function("document.getElementById('status').textContent.includes('appended and verified')")
        append("status","proposed")
        assert pg.locator(".status-label").inner_text()=="Proposed"
        assert "Unknown" in pg.locator("[data-event=effective]").inner_text()
        pg.locator("#watch").select_option("w2")
        append("status","enacted")
        append("enacted","2026-11-02","day")
        assert pg.locator(".status-label").inner_text()=="Enacted"
        assert "Unknown" in pg.locator("[data-event=effective]").inner_text()
        append("effective","2027-01-01","day")
        append("effective","2027-02-01","day")
        assert "unresolved" in pg.locator("[data-event=effective]").inner_text()
        old=pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.polis.chronology'))[4])")
        pg.locator(".source").filter(has_text="Effective date: 2027-02-01").get_by_role("button",name="Correct this observation").click()
        append("effective","2027-01-01","day",False)
        assert "2027-01-01" in pg.locator("[data-event=effective]").inner_text()
        assert "unresolved" not in pg.locator("[data-event=effective]").inner_text()
        assert pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.polis.chronology'))[4])")==old
        pg.locator("details summary").click()
        assert pg.locator("details").get_by_text("Effective date: 2027-02-01").is_visible()
        pg.screenshot(path=str(out/f"chronology-{w}x{h}.png"))
        pg.reload(wait_until="load")
        assert pg.locator(".status-label").inner_text()=="Enacted"
        assert "2027-01-01" in pg.locator("[data-event=effective]").inner_text()
        pg.locator("#inactive").check();assert pg.locator("#watch option").count()==4
        pg.locator("#watch").select_option("w3")
        assert "unknown" in pg.locator("#dossier").inner_text().lower()
        assert pg.evaluate("localStorage.getItem('prometheus.polis.watches')")==raw
        # Simulate a legacy client deleting a watch, without deleting its history.
        pg.evaluate("""()=>{const k='prometheus.polis.watches';localStorage.setItem(k,JSON.stringify(JSON.parse(localStorage.getItem(k)).filter(w=>w.id!=='w2')))}""")
        pg.goto(base+"?watch=w2",wait_until="load")
        assert pg.locator("#watch").input_value()=="w2"
        assert pg.locator(".status-label").inner_text()=="Enacted"
        assert pg.locator("#save").is_disabled()
        assert "read-only" in pg.locator("#watch-info").inner_text()
        assert pg.get_by_role("button",name="Correct this observation").count()==0
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        assert not errors and not external,(errors,external)
        print(f"PASS {w}x{h}: two active watches, explicit status, unknown effective date, conflict, retained correction, no external requests")
        c.close()
    b.close()
