"""Synthetic Apollo actual meal journal proof, no real health records."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip("/")+"/pillars/apollo/"
out=Path("apollo-meal-proof");out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in [(390,844),(844,390),(1440,900),(3440,1440)]:
        c=b.new_context(viewport={"width":w,"height":h},reduced_motion="reduce")
        pg=c.new_page();errors=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        origin=base.split("/pillars/")[0]+"/"
        pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin) else r.abort())
        pg.goto(base,wait_until="load")
        pg.evaluate("""()=>{localStorage.setItem('prometheus.apollo.meals',JSON.stringify([{id:'legacy',date:'2026-12-14',items:['Old synthetic meal'],totals:{kcal:120,p:10}},{id:'plan',date:'2026-12-14',kind:'planned',totals:{kcal:900}}]));localStorage.setItem('prometheus.apollo.days',JSON.stringify({'2026-12-14':{calories:120,sleep:8}}));}""")
        pg.reload(wait_until="load")
        pg.locator("#t-data").click();pg.evaluate("document.querySelector('#fd-date').closest('details').open=true")
        pg.locator("#fd-date").fill("2026-12-14")
        before=pg.evaluate("localStorage.getItem('prometheus.apollo.days')")
        original=pg.evaluate("localStorage.getItem('prometheus.apollo.meals')")
        def draft(name):
            for k,v in [("name",name),("amount","1.5"),("unit","serving"),("kcal","250"),("source","Synthetic label"),("ref","kitchen/recipe/fixture")]:pg.locator("#fd-manual-"+k).fill(v)
            pg.get_by_role("button",name="Add portion to draft").click()
        draft("Synthetic actual portion")
        assert pg.evaluate("localStorage.getItem('prometheus.apollo.meals')")==original
        pg.once("dialog",lambda d:d.accept())
        pg.get_by_role("button",name="Confirm actual meal").click()
        pg.wait_for_function("JSON.parse(localStorage.getItem('prometheus.apollo.meals')).length===3")
        pg.wait_for_function("document.getElementById('fd-saved').textContent.includes('1 confirmed meals')")
        row=pg.evaluate("JSON.parse(localStorage.getItem('prometheus.apollo.meals'))[2]")
        assert row["actualItems"][0]["amount"]==1.5 and row["totals"]["kcal"]==250 and row["totals"]["p"] is None
        assert row["actualItems"][0]["source"]["ref"]=="kitchen/recipe/fixture"
        assert pg.evaluate("localStorage.getItem('prometheus.apollo.days')")==before
        assert "900" not in pg.locator("#fd-saved").inner_text()
        assert "Synthetic actual portion" in pg.locator("#fd-history").inner_text()
        draft("Cancelled synthetic portion")
        pg.once("dialog",lambda d:d.dismiss())
        pg.get_by_role("button",name="Confirm actual meal").click()
        assert pg.evaluate("JSON.parse(localStorage.getItem('prometheus.apollo.meals')).length")==3
        pg.get_by_role("button",name="Clear",exact=True).click()
        pg.reload(wait_until="load");pg.locator("#t-data").click();pg.evaluate("document.querySelector('#fd-date').closest('details').open=true");pg.locator("#fd-date").fill("2026-12-14")
        assert "1 confirmed meals" in pg.locator("#fd-saved").inner_text()
        assert "Unknown" in pg.locator("#fd-history").inner_text()
        pg.locator("#fd-history").scroll_into_view_if_needed()
        pg.screenshot(path=str(out/f"journal-{w}x{h}.png"),timeout=60000)
        assert not errors,errors
        print(f"PASS {w}x{h}: one actual meal, planned and cancelled excluded, unchanged day summary, source and unknown preserved")
        c.close()
    b.close()
