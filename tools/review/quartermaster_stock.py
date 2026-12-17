"""Quartermaster stock register browser proof, isolated synthetic device."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1].rstrip("/")+"/pillars/quartermaster/"
shots=Path("quartermaster-proof");shots.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(390,844),(3440,1440)]:
        ctx=browser.new_context(viewport={"width":w,"height":h})
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("dialog",lambda d:d.accept())
        page.goto(url,wait_until="load")
        page.locator("#t-stock").click()
        page.wait_for_function("!document.querySelector('#qm-stock-form button[type=submit]').disabled")
        assert page.evaluate("localStorage.getItem('prometheus.quartermaster.stock')===null")
        def add(name,count,unit):
            f=page.locator("#qm-stock-form")
            f.locator('[name="name"]').fill(name)
            f.locator('[name="location"]').fill("Proof shelf")
            f.locator('[name="onHand"]').fill(count)
            f.locator('[name="unit"]').fill(unit)
            f.locator('[name="par"]').fill("10")
            f.get_by_role("button",name="Save Stock Item").click()
        def wait_rows(n):
            page.wait_for_function("n=>JSON.parse(localStorage.getItem('prometheus.quartermaster.stock')||'[]').length===n",arg=n)
        add("Proof container","","each")
        wait_rows(1)
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.quartermaster.stock'))[0].onHand===null")
        add("Proof container","0","box")
        wait_rows(2)
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.quartermaster.stock'))[1].onHand===0")
        rows=page.locator("#qm-stock-list .kv")
        assert rows.count()==2
        rows.first.get_by_role("button",name="Adjust count").click()
        edit=page.locator("#qm-stock-edit")
        edit.locator('[name="count"]').fill("8")
        edit.locator('[name="reason"]').fill("Physical count")
        edit.get_by_role("button",name="Confirm observation").click()
        edit.wait_for(state="hidden")
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.quartermaster.stock'))[0].onHand===8")
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.quartermaster.stock'))[0].stockAudit[0].reason==='Physical count'")
        # Open one stale adjustment; a second actual page edits the other stock.
        rows.first.get_by_role("button",name="Adjust count").click()
        edit.locator('[name="count"]').fill("9")
        edit.locator('[name="reason"]').fill("Stale observation")
        other=ctx.new_page()
        other.on("pageerror",lambda e:errors.append(str(e)))
        other.goto(url,wait_until="load")
        other.locator("#t-stock").click()
        other.locator("#qm-stock-list .kv").last.get_by_role("button",name="Adjust count").click()
        second=other.locator("#qm-stock-edit")
        second.locator('[name="count"]').fill("2")
        second.locator('[name="reason"]').fill("Other tab observation")
        second.get_by_role("button",name="Confirm observation").click()
        second.wait_for(state="hidden")
        edit.get_by_role("button",name="Confirm observation").click()
        page.wait_for_function("!document.querySelector('#qm-stock-edit button[type=submit]').disabled")
        assert edit.is_visible()
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.quartermaster.stock'))[0].onHand===8")
        assert page.evaluate("JSON.parse(localStorage.getItem('prometheus.quartermaster.stock'))[1].onHand===2")
        edit.get_by_role("button",name="Cancel").click()
        rows.first.get_by_role("button",name="Archive",exact=True).click()
        page.wait_for_function("JSON.parse(localStorage.getItem('prometheus.quartermaster.stock'))[0].archived===true")
        assert rows.count()==1
        page.locator("#qm-show-archived").check()
        rows.first.get_by_role("button",name="Restore",exact=True).click()
        page.wait_for_function("JSON.parse(localStorage.getItem('prometheus.quartermaster.stock'))[0].archived===false")
        assert rows.count()==2
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.screenshot(path=str(shots/f"stock-{w}.png"),full_page=True)
        assert not errors,errors
        print(f"PASS {w}x{h}: empty fresh ledger, distinct units, unknown count, explicit observation, two-tab stale refusal, archive/restore")
        ctx.close()
    browser.close()
