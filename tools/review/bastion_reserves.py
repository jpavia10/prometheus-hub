"""Bastion reserve plan browser proof. Synthetic local data only."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip("/")+"/pillars/bastion/reserves/"
out=Path("bastion-reserve-proof");out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in [(390,844),(844,390),(1440,900),(3440,1440)]:
        c=b.new_context(viewport={"width":w,"height":h})
        pg=c.new_page();errors=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.goto(base,wait_until="load")
        pg.evaluate("""()=>{localStorage.setItem('prometheus.bastion.items',JSON.stringify([{id:'i1',name:'Synthetic reserve',category:'water',qty:100},{id:'i2',name:'Synthetic car reserve',category:'water',qty:1}]));localStorage.setItem('prometheus.quartermaster.stock',JSON.stringify([{id:'s1',name:'Synthetic water',unit:'gallon',onHand:8,source:'owner-observation',observedAt:new Date(Date.now()-1000).toISOString()}]));}""")
        pg.get_by_role("button",name="Refresh sources").click()
        pg.locator("#item").select_option("i1");pg.locator("#stock").select_option("s1");pg.locator("#target").fill("3")
        assert pg.locator("#unit").input_value()=="gallon"
        before=pg.evaluate("localStorage.getItem('prometheus.quartermaster.stock')")
        items=pg.evaluate("localStorage.getItem('prometheus.bastion.items')")
        pg.get_by_role("button",name="Save planning requirement").click()
        pg.wait_for_function("JSON.parse(localStorage.getItem('prometheus.bastion.reservePlans')||'[]').length===1")
        pg.wait_for_function("document.querySelector('[data-stock=s1] .metrics')?.innerText.includes('5')")
        assert pg.locator("[data-stock=s1] .metrics b").all_inner_texts()==["8","3","5"]
        assert pg.evaluate("localStorage.getItem('prometheus.quartermaster.stock')")==before
        assert pg.evaluate("localStorage.getItem('prometheus.bastion.items')")==items
        pg.reload(wait_until="load")
        assert pg.locator("[data-stock=s1] .metrics b").all_inner_texts()==["8","3","5"]
        pg.screenshot(path=str(out/f"reserve-{w}x{h}.png"))
        pg.evaluate("""()=>{const k='prometheus.quartermaster.stock',r=JSON.parse(localStorage.getItem(k));r[0].onHand=6;localStorage.setItem(k,JSON.stringify(r));}""")
        pg.get_by_role("button",name="Refresh sources").click()
        assert pg.locator("[data-stock=s1] .metrics b").all_inner_texts()==["6","3","3"]
        pg.locator("#item").select_option("i2");pg.locator("#stock").select_option("s1");pg.locator("#target").fill("4")
        pg.get_by_role("button",name="Save planning requirement").click()
        pg.wait_for_function("JSON.parse(localStorage.getItem('prometheus.bastion.reservePlans')).length===2")
        assert pg.locator("[data-stock=s1] .metrics b").all_inner_texts()==["6","7","0"]
        assert pg.locator("[data-stock=s1]").get_by_text("Planning gap: 1 gallon").is_visible()
        pg.evaluate("""()=>{const k='prometheus.quartermaster.stock',r=JSON.parse(localStorage.getItem(k));r[0].unit='liter';localStorage.setItem(k,JSON.stringify(r));}""")
        pg.get_by_role("button",name="Refresh sources").click()
        assert pg.locator("[data-stock=s1] .metrics").count()==0
        assert pg.locator("#unresolved").get_by_text("Units differ or are unknown").count()==2
        pg.locator("#plans .row").first.get_by_role("button",name="Archive",exact=True).click()
        pg.wait_for_function("JSON.parse(localStorage.getItem('prometheus.bastion.reservePlans'))[0].archived")
        pg.locator("#plans .row").first.get_by_role("button",name="Restore",exact=True).click()
        pg.wait_for_function("!JSON.parse(localStorage.getItem('prometheus.bastion.reservePlans'))[0].archived")
        assert pg.evaluate("localStorage.getItem('prometheus.bastion.items')")==items
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        assert not errors,errors
        print(f"PASS {w}x{h}: 8-3=5, live stock refresh, no duplicated balance, incompatible units unknown, archive and reload")
        c.close()
    b.close()
