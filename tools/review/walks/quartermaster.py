"""Quartermaster's main task, walked by tools/review/place_probe.py: queue two Bakersfield stops (the map lights that route), plan
a run for today, then press Ran it on the card: the stops are picked up and the run comes off the calendar."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__qmRoom && window.QUARTERMASTER && window.QUARTERMASTER.runs && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent })"
    log["start"] = pg.evaluate(card)
    f = pg.locator("#qm-stop-form")
    for item in ("Deck screws, 5 lb box", "Water filter cartridges"):
        f.locator("[name=item]").fill(item); f.locator("[name=corridor]").select_option("bakersfield"); f.locator("button[type=submit]").click(); pg.wait_for_timeout(400)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["queued"] = pg.evaluate("({ stops: QUARTERMASTER.stops().length, card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-routes"))
    p = pg.evaluate("(() => { const R = window.__qmRoom, e = R.ends.bakersfield, a = R.at(e[0] / R.W, e[1] / R.HT); return a ? { x: a[0], y: a[1] } : null; })()")
    if p and 0 < p["x"] < pg.viewport_size["width"] and 0 < p["y"] < pg.viewport_size["height"]:
        pg.mouse.click(p["x"], p["y"] + 10); pg.wait_for_timeout(900)
    log["route"] = pg.evaluate("({ filter: QUARTERMASTER.data().filter, card: " + card + " })")
    pf = pg.locator("#qm-plan-form")
    pf.locator("[name=corridor]").select_option("bakersfield"); pf.locator("button[type=submit]").click(); pg.wait_for_timeout(500)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1000)
    log["planned"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-05-run-today"))
    pg.click(".place-go"); pg.wait_for_timeout(800)
    log["ran"] = pg.evaluate("({ stops: QUARTERMASTER.stops().length, run: QUARTERMASTER.runs()[0], cal: (window.PB ? PB.deadlines.list() : []).filter((d) => d.source === 'quartermaster').map((d) => d.done), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-06-ran"))
    log["result"] = "ran: stops picked up, run off the calendar" if log["ran"]["stops"] == 0 and all(log["ran"]["cal"]) else "check the log"
