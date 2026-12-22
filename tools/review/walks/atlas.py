"""Atlas's main task, walked by tools/review/place_probe.py: set a two-week schedule from a recent payday with its take-home, and
see the next pay on the sphere's ring and the card; add a work date inside a week and see its lantern lit and the card turn to it."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__atlasRoom && window.ATLAS && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent })"
    log["empty"] = pg.evaluate(card)
    f = pg.locator("#a-pay")
    f.locator("[name=every]").select_option("biweekly"); f.locator("[name=anchor]").fill("2026-12-11"); f.locator("[name=net]").fill("2140.55")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(600)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["schedule"] = pg.evaluate("({ next: ATLAS.data().next.slice(0, 3).map((p) => p.date + (p.moved ? ' moved from ' + p.scheduled : '')), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-next-pay"))
    d = pg.locator("#a-date")
    d.locator("[name=title]").fill("Open enrollment closes"); d.locator("[name=kind]").select_option("benefits")
    d.locator("[name=date]").fill(pg.evaluate("(() => { const x = new Date(); x.setDate(x.getDate() + 3); return x.toISOString().slice(0, 10); })()"))
    d.locator("button[type=submit]").click(); pg.wait_for_timeout(600)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["work_date"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-05-lantern"))
    log["result"] = "schedule and work date shown" if log["schedule"]["next"] and "enrollment" in log["work_date"]["title"].lower() else "check the log"
