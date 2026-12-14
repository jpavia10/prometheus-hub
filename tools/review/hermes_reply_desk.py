"""Hermes R1 local reply desk: source unchanged, no send or draft persistence."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1].rstrip("/")+"/pillars/hermes/"
shots=Path("hermes-reply-proof");shots.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(390,844),(3440,1440)]:
        ctx=browser.new_context(viewport={"width":w,"height":h},permissions=["clipboard-read","clipboard-write"])
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("dialog",lambda d:d.accept())
        page.goto(url,wait_until="load")
        page.evaluate("""() => localStorage.setItem('prometheus.hermes.mail',JSON.stringify([
          {id:'proof-a',from:'Proof sender',about:'Synthetic subject',kind:'reply',box:'Other',threadId:'t1'},
          {id:'proof-b',from:'Proof sender',about:'Synthetic subject',kind:'reply',box:'Other',threadId:'t2'},
          {id:'proof-c',from:'Prior sender',about:'Prior message',kind:'read',box:'Other',threadId:'t1'}
        ]))""")
        page.reload(wait_until="load")
        page.locator("#t-board").click()
        raw=page.evaluate("localStorage.getItem('prometheus.hermes.mail')")
        page.evaluate("""() => {
          window.__replyNetwork=[];
          const f=window.fetch;window.fetch=(...a)=>{window.__replyNetwork.push('fetch');return f(...a)};
          const send=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(...a){window.__replyNetwork.push('xhr');return send.apply(this,a)};
          const beacon=navigator.sendBeacon?.bind(navigator);
          if(beacon)navigator.sendBeacon=(...a)=>{window.__replyNetwork.push('beacon');return beacon(...a)};
        }""")
        page.locator("#l-reply li").first.get_by_role("button",name="Prepare reply").click()
        d=page.locator("#hermes-reply-desk")
        d.wait_for(state="visible")
        assert d.locator("#hrd-origin").get_by_text("Synthetic subject").is_visible()
        assert d.locator("#hrd-relations").get_by_text("Prior message").is_visible()
        assert d.locator("#hrd-relations").get_by_text("Synthetic subject").count()==0
        d.locator("#hrd-select").select_option("proof-b")
        d.get_by_role("button",name="Add to context").click()
        assert d.locator("#hrd-relations").get_by_text("Synthetic subject").is_visible()
        d.get_by_role("button",name="Ask for clarification").click()
        assert "clarify" in d.locator("#hrd-draft").input_value()
        d.locator("#hrd-draft").fill("SYNTHETIC DRAFT — no send")
        d.locator("#hrd-notes").fill("PRIVATE NOTE CANARY")
        d.locator("#hrd-checklist input").first.check()
        d.get_by_role("button",name="Copy draft only").click()
        page.wait_for_function("document.querySelector('#hrd-status').textContent.includes('No message sent')")
        assert page.evaluate("navigator.clipboard.readText()")=="SYNTHETIC DRAFT — no send"
        assert page.evaluate("localStorage.getItem('prometheus.hermes.mail')")==raw
        assert page.evaluate("!JSON.stringify(localStorage).includes('PRIVATE NOTE CANARY') && !JSON.stringify(sessionStorage).includes('PRIVATE NOTE CANARY')")
        assert page.evaluate("window.__replyNetwork.length===0")
        assert d.evaluate("el=>el.scrollWidth<=el.clientWidth+2")
        page.screenshot(path=str(shots/f"reply-{w}.png"))
        d.get_by_role("button",name="Discard draft").click()
        assert d.locator("#hrd-draft").input_value()==""
        assert d.locator("#hrd-notes").input_value()==""
        d.get_by_role("button",name="Close & discard").click()
        d.wait_for(state="hidden")
        assert page.evaluate("localStorage.getItem('prometheus.hermes.mail')")==raw
        page.locator("#l-reply li").first.get_by_role("button",name="Prepare reply").click()
        d.locator("#hrd-draft").fill("Stale synthetic draft")
        page.evaluate("""() => {const rows=JSON.parse(localStorage.getItem('prometheus.hermes.mail'));rows[0].about='Updated subject';localStorage.setItem('prometheus.hermes.mail',JSON.stringify(rows));}""")
        d.get_by_role("button",name="Copy draft only").click()
        page.wait_for_function("document.querySelector('#hrd-status').textContent.includes('Copy disabled')")
        assert page.evaluate("navigator.clipboard.readText()")=="SYNTHETIC DRAFT — no send"
        assert not errors,errors
        print(f"PASS {w}x{h}: explicit thread links, manual draft, copy only, discard, stale refusal, no draft persistence or send")
        ctx.close()
    browser.close()
