"""Quartermaster workshop browser proof; no personal data."""
import sys
from playwright.sync_api import sync_playwright
url=sys.argv[1].rstrip("/")+"/pillars/quartermaster/workshop/"
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(390,844),(3440,1440)]:
        c=browser.new_context(viewport={"width":w,"height":h})
        page=c.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(url)
        page.wait_for_function("document.querySelector('#onhand').textContent==='8'")
        def movement(kind,qty,confirm=True):
            page.locator("#kind").select_option(kind)
            if kind!="cancel": page.locator("#qty").fill(str(qty))
            page.get_by_role("button",name="Preview movement").click()
            assert page.locator("#proposal").is_visible()
            if confirm:
                page.locator("#confirm").click()
                page.wait_for_function("document.querySelector('#proposal').hidden")
        movement("plan",5,False)
        assert page.locator("#onhand").inner_text()=="8"
        assert page.locator("#revision").inner_text()=="0"
        page.locator("#discard").click()
        movement("plan",5)
        movement("purchase",5)
        assert page.locator("#onhand").inner_text()=="8"
        assert page.locator("#incoming").inner_text()=="5"
        movement("receive",3)
        assert page.locator("#onhand").inner_text()=="11"
        assert page.locator("#incoming").inner_text()=="2"
        page.locator("#retry").click()
        page.wait_for_function("document.querySelector('#status').textContent.includes('No duplicate stock movement')")
        assert page.locator("#onhand").inner_text()=="11"
        assert page.locator("#revision").inner_text()=="3"
        movement("return",1)
        assert page.locator("#onhand").inner_text()=="10"
        movement("cancel",0)
        assert page.locator("#incoming").inner_text()=="0"
        assert page.locator("#revision").inner_text()=="5"
        page.locator("#stock").select_option("demo-tape")
        assert page.locator("#onhand").inner_text()=="4"
        assert page.locator("#revision").inner_text()=="0"
        page.locator("#stock").select_option("demo-mailers")
        assert page.locator("#onhand").inner_text()=="10"
        movement("reserve",4)
        assert page.locator("#reserved").inner_text()=="4"
        assert page.locator("#available").inner_text()=="6"
        movement("consume",2)
        assert page.locator("#onhand").inner_text()=="8"
        assert page.locator("#available").inner_text()=="4"
        page.locator("#retry").click()
        page.wait_for_function("document.querySelector('#status').textContent.includes('No duplicate stock movement')")
        assert page.locator("#onhand").inner_text()=="8"
        assert page.locator("#available").inner_text()=="4"
        movement("consume-reserved",2)
        assert page.locator("#onhand").inner_text()=="6"
        assert page.locator("#reserved").inner_text()=="2"
        movement("release",2)
        assert page.locator("#available").inner_text()=="6"
        assert page.evaluate("localStorage.length===0 && sessionStorage.length===0")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        page.reload()
        page.wait_for_function("document.querySelector('#onhand').textContent==='8'")
        print(f"PASS {w}x{h}: preview/discard, purchase, partial receipt, replay, return, cancel, item isolation, reset and no storage writes")
        c.close()
    browser.close()
