"""Aether UI smoke test, synthetic saved readings only."""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base=sys.argv[1].rstrip("/")+"/pillars/aether/"
out=Path("aether-world-proof");out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(390,844),(844,390),(1440,900),(3440,1440)]:
        context=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce")
        page=context.new_page()
        external=[]
        origin=base.split("/pillars/")[0]+"/"
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin) else (external.append(r.request.url),r.abort()))
        page.add_init_script("""(()=>{
          const now=Date.now()-60000, at=new Date(now).toISOString().slice(0,19);
          const fixture={at:now+1000,sampleTime:at,utcOffsetSeconds:0,lat:12,lon:34,now:{code:0,cloud:5,wind:10},alerts:[{headline:'SYNTHETIC PRIVATE ALERT'}]};
          if(!localStorage.getItem('prom.deck.wx'))localStorage.setItem('prom.deck.wx',JSON.stringify(fixture));
          if(!localStorage.getItem('prom.deck.profile'))localStorage.setItem('prom.deck.profile',JSON.stringify({data:{place:{lat:12,lon:34,label:'SYNTHETIC PRIVATE LOCATION'}}}));
        })()""")
        page.goto(base,wait_until="load")
        status=page.locator("#ae-world-status")
        try:
            page.wait_for_function("document.getElementById('ae-world-status')?.dataset.source==='actual'")
        except Exception:
            page.screenshot(path=str(out/f"failed-{w}x{h}.png"))
            print("Synthetic qualification diagnostic:",page.evaluate("""()=>({source:document.getElementById('ae-world-status')?.dataset.source,detail:document.getElementById('ae-world-detail')?.textContent,cachePresent:!!localStorage.getItem('prom.deck.wx'),placeConfigured:!!window.PK?.devicePlace?.()})"""))
            raise
        original=page.evaluate("localStorage.getItem('prom.deck.wx')")
        assert "Qualified cached clear" in status.inner_text()
        assert "SYNTHETIC PRIVATE" not in status.inner_text()
        status.get_by_role("button",name="Refresh saved observation").click()
        assert page.evaluate("localStorage.getItem('prom.deck.wx')")==original
        status.screenshot(path=str(out/f"qualified-{w}x{h}.png"))
        page.evaluate("""()=>{const k='prom.deck.wx',c=JSON.parse(localStorage.getItem(k));c.sampleTime=null;localStorage.setItem(k,JSON.stringify(c));}""")
        status.get_by_role("button",name="Refresh saved observation").click()
        assert status.get_attribute("data-source")=="fallback"
        assert "Neutral fallback" in status.inner_text()
        # No additional provider fetch occurs when refreshing the adapter.
        assert not any("api.open-meteo.com" in u for u in external),external
        print(f"PASS {w}x{h}: qualified clear, privacy-stripped UI, immutable refresh, legacy fallback")
        context.close()
    browser.close()
