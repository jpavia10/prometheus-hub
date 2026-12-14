"""Kin workspace adapter proof with two synthetic household and three lineage people.
No actual Kin data scripts, source images, personal records or genealogy models are loaded.
The test uses the existing tab contract; full app/locked-route acceptance is separate.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip("/")+"/"
out=Path("kin-workspace-proof");out.mkdir(exist_ok=True)
fixture=base+"kin-workspace-fixture.html"
html="""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Synthetic Kin</title><link rel="stylesheet" href="pillars/kin/workspaces.css"><style>body{font:16px system-ui;background:#111b1b;color:#eee;margin:16px}button{font:inherit;padding:10px;margin:4px;min-height:44px}.pk-tabs{display:flex;flex-wrap:wrap}.panel{padding:24px;border:1px solid #55635a} [hidden]{display:none!important}</style></head>
<body data-pillar="kin"><h1>Kin workspaces</h1><nav id="kin-workspaces"><div class="kin-switch"><button data-mode="household">Household</button><button data-mode="lineage">Lineage research</button><button data-mode="other" hidden>Other tools</button></div><p data-mode-description></p></nav><div class="pk-stage">Mixed stage must not be shown</div><div class="kin-wall">Lineage photo wall fixture</div>
<main id="app"><div class="kin-obs">Lineage observatory fixture</div><div class="pk-tabs"><button role="tab" aria-controls="ln-tree">Tree</button><button role="tab" aria-controls="ln-sources">Sources</button><button role="tab" aria-controls="kin-household">Fortnight</button><button role="tab" aria-controls="kin-circle">Circle</button></div>
<div id="ln-tree" class="panel">Synthetic Ancestor One; Synthetic Ancestor Two; Synthetic Ancestor Three</div><div id="ln-sources" class="panel">Disputed relationship fixture</div><div id="kin-household" class="panel">Synthetic Household One; Synthetic Household Two</div><div id="kin-circle" class="panel">Synthetic household circle</div></main>
<script>
const tabs=[...document.querySelectorAll('[role=tab]')];const KEY='synthetic.kin.selected';
const select=(i,push)=>{tabs.forEach((t,j)=>{t.setAttribute('aria-selected',String(i===j));t.tabIndex=i===j?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=i!==j;});sessionStorage.setItem(KEY,String(i));if(push)history.pushState({pkSec:i},'');};
tabs.forEach((t,i)=>t.addEventListener('click',()=>select(i,true)));window.addEventListener('popstate',e=>select(e.state?.pkSec??0,false));
if(!localStorage.getItem('synthetic.kin.household'))localStorage.setItem('synthetic.kin.household',JSON.stringify([{id:'h1'},{id:'h2'}]));
if(!localStorage.getItem('synthetic.kin.lineage'))localStorage.setItem('synthetic.kin.lineage',JSON.stringify([{id:'l1'},{id:'l2'},{id:'l3'}]));
select(Number(sessionStorage.getItem(KEY)||0),false);
</script><script src="pillars/kin/workspaces.js"></script></body></html>"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in [(390,844),(844,390),(1440,900),(3440,1440)]:
        c=b.new_context(viewport={"width":w,"height":h},reduced_motion="reduce")
        pg=c.new_page();errors=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.route(fixture,lambda r:r.fulfill(status=200,content_type="text/html",body=html))
        pg.goto(fixture,wait_until="load")
        pg.wait_for_function("document.body.dataset.kinMode==='lineage'")
        initial=pg.evaluate("JSON.stringify([localStorage.getItem('synthetic.kin.household'),localStorage.getItem('synthetic.kin.lineage')])")
        assert pg.locator("#ln-tree").is_visible() and not pg.locator("#kin-household").is_visible()
        assert pg.locator(".kin-wall").is_visible()
        pg.locator("[data-mode=household]").click()
        pg.wait_for_function("document.body.dataset.kinMode==='household'")
        assert pg.locator("#kin-household").is_visible()
        assert not pg.locator("#ln-tree").is_visible() and not pg.locator(".kin-wall").is_visible() and not pg.locator(".kin-obs").is_visible()
        assert not pg.locator("[aria-controls=ln-tree]").is_visible()
        assert not pg.locator(".pk-stage").is_visible()
        pg.locator("[aria-controls=kin-household]").focus()
        pg.keyboard.press("ArrowRight")
        assert pg.locator("#kin-circle").is_visible()
        pg.screenshot(path=str(out/f"household-{w}x{h}.png"))
        pg.locator("[data-mode=lineage]").click()
        pg.wait_for_function("document.body.dataset.kinMode==='lineage'")
        assert pg.locator("#ln-tree").is_visible() and not pg.locator("[aria-controls=kin-household]").is_visible()
        pg.locator("[aria-controls=ln-tree]").focus()
        pg.keyboard.press("ArrowRight")
        assert pg.locator("#ln-sources").is_visible()
        pg.reload(wait_until="load")
        assert pg.locator("#ln-sources").is_visible()
        assert pg.locator("[data-mode=lineage]").get_attribute("aria-pressed")=="true"
        pg.screenshot(path=str(out/f"lineage-{w}x{h}.png"))
        pg.locator("[data-mode=household]").click()
        pg.go_back()
        pg.wait_for_function("document.body.dataset.kinMode==='lineage'")
        assert pg.locator("#ln-sources").is_visible()
        assert pg.evaluate("JSON.stringify([localStorage.getItem('synthetic.kin.household'),localStorage.getItem('synthetic.kin.lineage')])")==initial
        assert not errors,errors
        print(f"PASS {w}x{h}: two household/three lineage fixtures, distinct views, keyboard, refresh/back, unchanged source bytes")
        c.close()
    b.close()
