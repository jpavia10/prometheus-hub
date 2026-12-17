"""Foundry requirement and decision history, synthetic project only."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip("/")+"/pillars/foundry/design/"
out=Path("foundry-design-proof");out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in [(390,844),(844,390),(1440,900),(3440,1440)]:
        c=b.new_context(viewport={"width":w,"height":h})
        pg=c.new_page();errors=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.goto(base,wait_until="load")
        pg.evaluate("""()=>localStorage.setItem('prometheus.foundry.projects',JSON.stringify([{id:'proof-project',title:'Synthetic prototype',stage:2,parts:[],log:[]},{id:'other',title:'Other project',stage:1}]))""")
        pg.goto(base+"?project=proof-project",wait_until="load")
        original=pg.evaluate("localStorage.getItem('prometheus.foundry.projects')")
        def revision(n):
            pg.wait_for_function("n=>JSON.parse(localStorage.getItem('prometheus.foundry.designs')||'[]')[0]?.rev===n",arg=n)
            pg.wait_for_function("n=>document.getElementById('project-info').textContent.includes('Design revision '+n)",arg=n)
        def requirement(title,detail,acceptance):
            pg.get_by_role("button",name="New requirement",exact=True).click()
            pg.locator("#title").fill(title);pg.locator("#requirement").fill(detail);pg.locator("#acceptance").fill(acceptance);pg.locator("#change-reason").fill("Synthetic initial requirement")
        requirement("Portable frame","Frame fits the recorded space","Check dimensions in prototype")
        pg.get_by_role("button",name="Append revision").click();revision(1)
        requirement("Rigid enclosure","Enclosure must retain shape","Check deflection in review")
        pg.locator("#dep-options input").first.check()
        pg.get_by_role("button",name="Append revision").click();revision(2)
        assert pg.locator("#dependencies").get_by_text("Requires → Portable frame").is_visible()
        pg.get_by_role("button",name="New conflict / decision").click()
        for checkbox in pg.locator("#ref-options input").all(): checkbox.check()
        for id,value in [("issue","Portability conflicts with rigidity"),("choice","Option A"),("alternative","Option B"),("reason","Compare test evidence"),("change-reason","Record open conflict")]:
            pg.locator("#"+id).fill(value)
        pg.get_by_role("button",name="Append revision").click();revision(3)
        old=pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.foundry.designs'))[0].events[2])")
        pg.get_by_role("button",name="Revise decision").click()
        pg.locator("#choice").fill("Revised Option A");pg.locator("#reason").fill("Owner selected a trade-off; physical test still pending")
        pg.locator("#decision-state").select_option("resolved");pg.locator("#change-reason").fill("Document resolution")
        pg.get_by_role("button",name="Append revision").click();revision(4)
        assert pg.locator("#decisions").get_by_text("Resolved decision").is_visible()
        assert pg.locator("#decisions").get_by_text("Alternative retained: Option B").is_visible()
        assert pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.foundry.designs'))[0].events[2])")==old
        assert pg.evaluate("localStorage.getItem('prometheus.foundry.projects')")==original
        pg.reload(wait_until="load")
        assert pg.locator("#requirements .row").count()==2
        assert pg.locator("#decisions").get_by_text("Resolved decision").is_visible()
        pg.locator("details summary").click()
        assert pg.locator("#history .history").count()==4
        assert pg.locator("#history").get_by_text("Design: Option A",exact=False).count()==1
        pg.screenshot(path=str(out/f"design-{w}x{h}.png"))
        pg.locator("#project").select_option("other")
        assert pg.locator("#requirements .row").count()==0
        assert pg.evaluate("JSON.parse(localStorage.getItem('prometheus.foundry.designs')).length")==1
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        assert not errors,errors
        print(f"PASS {w}x{h}: two requirements, dependency, conflict, retained revision, isolated projects, unchanged stage")
        c.close()
    b.close()
