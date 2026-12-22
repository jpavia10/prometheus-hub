"""Aegis's main task, walked by tools/review/place_probe.py: add a home policy that renews within a month and see its lamp and arc
light on the bridge and the card turn to it; press Renewed, enter the new premium and next year's date, and see the card move on."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__aegisRoom && window.AEGIS && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent })"
    log["empty"] = pg.evaluate(card)
    soon = pg.evaluate("(() => { const x = new Date(); x.setDate(x.getDate() + 12); return x.toISOString().slice(0, 10); })()")
    pg.click(".place-go"); pg.wait_for_timeout(900)   # Add a policy, the empty bridge's gold button
    f = pg.locator("#g-pol")
    f.locator("[name=kind]").select_option("home"); f.locator("[name=carrier]").fill("Mercury"); f.locator("[name=covers]").fill("the house")
    f.locator("[name=premium]").fill("1840"); f.locator("[name=every]").select_option("year"); f.locator("[name=deductible]").fill("2500")
    f.locator("[name=renews]").fill(soon); f.locator("[name=contents]").fill("150000")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(600)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1400)
    log["soon"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-04-renewing"))
    pg.locator(".place-go").click(); pg.wait_for_timeout(500)
    dlg = pg.locator("dialog.g-dialog")
    dlg.locator("input[type=number]").first.fill("1990")
    log["shots"].append(shot(pg, out, f"{dev}-05-renewed-dialog"))
    dlg.locator("button[type=submit]").click(); pg.wait_for_timeout(800)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["after"] = pg.evaluate("({ card: " + card + ", next: AEGIS.data().R.next.r.date, year: AEGIS.data().R.year })")
    log["shots"].append(shot(pg, out, f"{dev}-06-after"))
    log["result"] = "renewed in place" if log["after"]["year"] == 1990 and log["after"]["next"] > soon else "check the log"
