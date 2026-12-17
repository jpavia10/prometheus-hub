"""Ludus R1 title detail; synthetic notes, no credentials, launcher or telemetry."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip("/")+"/pillars/games/"
out=Path("games-title-proof");out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in [(390,844),(844,390),(1440,900),(3440,1440)]:
        c=b.new_context(viewport={"width":w,"height":h})
        pg=c.new_page();errors=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.goto(base,wait_until="load")
        pg.evaluate("""()=>localStorage.setItem('prometheus.games.backlog',JSON.stringify([
          {id:'n1',title:'Synthetic WoW note',note:'Original one',gameRef:'wow'},
          {id:'n2',title:'Synthetic Anno note',note:'Original two',gameRef:'anno117'}
        ]))""")
        pg.goto(base+"#game=anno117",wait_until="load");pg.reload(wait_until="load")
        d=pg.locator("#gd-title-dialog");d.wait_for(state="visible")
        assert d.locator("#gd-title").inner_text()=="Anno 117: Pax Romana"
        assert "Unavailable" in d.locator("#gd-launch").inner_text()
        assert d.locator("#gd-notes .gd-card").count()==1
        original=pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.games.backlog'))[0])")
        d.locator("#gd-notes textarea").fill("Build next harbor — manual note")
        d.get_by_role("button",name="Save progress").click()
        pg.wait_for_function("JSON.parse(localStorage.getItem('prometheus.games.backlog'))[1].progress==='Build next harbor — manual note'")
        pg.reload(wait_until="load")
        d.wait_for(state="visible")
        assert d.locator("#gd-notes textarea").input_value()=="Build next harbor — manual note"
        rows=pg.evaluate("JSON.parse(localStorage.getItem('prometheus.games.backlog'))")
        assert len(rows)==2 and rows[1]["gameRef"]=="anno117" and rows[1]["note"]=="Original two"
        assert pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.games.backlog'))[0])")==original
        assert d.evaluate("e=>e.scrollWidth<=e.clientWidth+2")
        pg.screenshot(path=str(out/f"title-{w}x{h}.png"))
        d.get_by_role("button",name="Return to library").click()
        d.wait_for(state="hidden")
        pg.locator(".g-tile").filter(has=pg.get_by_role("heading",name="World of Warcraft",exact=True)).get_by_role("button",name="Title journal").click()
        d.wait_for(state="visible")
        assert d.locator("#gd-title").inner_text()=="World of Warcraft"
        assert d.locator("#gd-notes").get_by_text("Original one").is_visible()
        assert d.locator("#gd-notes").get_by_text("Original two").count()==0
        # Switching a deep link while a modal is open must switch the exact title,
        # or preserve unsaved text and restore the prior URL on cancellation.
        d.locator("#gd-notes textarea").fill("Unsubmitted note")
        pg.once("dialog",lambda dialog:dialog.dismiss())
        pg.evaluate("location.hash='game=anno117'")
        pg.wait_for_function("location.hash==='#game=wow'")
        assert d.locator("#gd-title").inner_text()=="World of Warcraft"
        assert d.locator("#gd-notes textarea").input_value()=="Unsubmitted note"
        pg.once("dialog",lambda dialog:dialog.accept())
        pg.evaluate("location.hash='game=anno117'")
        pg.wait_for_function("document.querySelector('#gd-title').textContent==='Anno 117: Pax Romana'")
        assert d.is_visible()
        assert d.locator("#gd-notes textarea").input_value()=="Build next harbor — manual note"
        assert pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.games.backlog'))[0])")==original
        assert not errors,errors
        print(f"PASS {w}x{h}: exact title deep link, two-note fixture, manual progress persisted, unrelated note unchanged, honest launch unavailable")
        c.close()
    b.close()
