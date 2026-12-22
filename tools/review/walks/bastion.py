"""Bastion's main task, walked by tools/review/place_probe.py: add a water jug that expired last month (the cans light red and the
card asks for it), press Restocked, give it a date next year, and see it leave the past-date list."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__bastionRoom && window.BASTION_APP && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent })"
    log["empty"] = pg.evaluate(card)
    f = pg.locator("#b-form")
    f.locator("[name=name]").fill("Water jug, 5 gal"); f.locator("[name=category]").select_option("water"); f.locator("[name=location]").select_option("house")
    f.locator("[name=weightOz]").fill("680"); f.locator("[name=expiry]").fill("2026-11-15")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(500)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["expired"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-04-expired"))
    pg.click(".place-go"); pg.wait_for_timeout(600)
    d = pg.locator("dialog.b-dialog[open]")
    log["dialog"] = d.count()
    d.locator("[name=expiry]").fill("2027-11-15"); d.locator("button[type=submit]").click(); pg.wait_for_timeout(700)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1000)
    log["restocked"] = pg.evaluate("({ items: BASTION_APP.items().map((i) => i.name + ' ' + i.expiry), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-restocked"))
    log["result"] = "restocked in place" if any("2027-11-15" in x for x in log["restocked"]["items"]) else "check the log"
