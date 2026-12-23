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
        # 22 Dec 2026 (second room): the journal opens inside the arcade room, not as a dialog; progress is "where you are" on an entry
        d=pg.locator("#gd-journal");d.wait_for(state="visible")
        assert d.locator("#gd-title").inner_text()=="Anno 117: Pax Romana"
        assert "start games" in d.locator("#gd-launch").text_content()
        assert d.locator("#gd-notes .gd-entry").count()==1
        original=pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.games.backlog'))[0])")
        e=d.locator("#gd-notes .gd-entry").first
        e.locator("details.gd-edit > summary").click()
        e.locator("form.gd-form textarea").fill("Build next harbor — manual note")
        e.locator("form.gd-form").get_by_role("button",name="Save",exact=True).click()
        pg.wait_for_function("JSON.parse(localStorage.getItem('prometheus.games.backlog'))[1].progress==='Build next harbor — manual note'")
        pg.reload(wait_until="load")
        d.wait_for(state="visible")
        assert d.locator("#gd-notes .gd-progress").first.inner_text()=="Build next harbor — manual note"
        rows=pg.evaluate("JSON.parse(localStorage.getItem('prometheus.games.backlog'))")
        assert len(rows)==2 and rows[1]["gameRef"]=="anno117" and rows[1]["note"]=="Original two"
        assert pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.games.backlog'))[0])")==original
        assert d.evaluate("e=>e.scrollWidth<=e.clientWidth+2")
        pg.screenshot(path=str(out/f"title-{w}x{h}.png"))
        d.get_by_role("button",name="Back to the arcade").click()
        d.wait_for(state="hidden")
        pg.evaluate("LudusTitleDesk.open('wow')")
        d.wait_for(state="visible")
        assert d.locator("#gd-title").inner_text()=="World of Warcraft"
        assert d.locator("#gd-notes").get_by_text("Original one").is_visible()
        assert d.locator("#gd-notes").get_by_text("Original two").count()==0
        # Switching a deep link while unsaved words are in the journal must switch the exact title,
        # or keep the words and restore the prior address on cancellation.
        d.locator("#gd-new").fill("Unsubmitted note")
        pg.once("dialog",lambda dialog:dialog.dismiss())
        pg.evaluate("location.hash='game=anno117'")
        pg.wait_for_function("location.hash==='#game=wow'")
        assert d.locator("#gd-title").inner_text()=="World of Warcraft"
        assert d.locator("#gd-new").input_value()=="Unsubmitted note"
        pg.once("dialog",lambda dialog:dialog.accept())
        pg.evaluate("location.hash='game=anno117'")
        pg.wait_for_function("document.querySelector('#gd-title').textContent==='Anno 117: Pax Romana'")
        assert d.is_visible()
        assert d.locator("#gd-notes .gd-progress").first.inner_text()=="Build next harbor — manual note"
        assert pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('prometheus.games.backlog'))[0])")==original
        assert not errors,errors
        print(f"PASS {w}x{h}: exact title deep link, two-note fixture, manual progress persisted, unrelated note unchanged, honest launch unavailable")
        c.close()
    b.close()
