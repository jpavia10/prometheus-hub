"""Quartermaster's main task, walked by tools/review/place_probe.py (second room, 22 Dec 2026): the gold button opens one short step in
the room (what you need, where in town); queue a stop, see the card say so with Undo, undo it, cancel a step, queue two Bakersfield
stops, reload (they're still there), plan a run for today in the room, then press Done the run on the card: the stops are picked up and
the run comes off the calendar; Undo puts them back."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__qmRoom && window.__qmRoom.openQueue && window.QUARTERMASTER && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-now .place-kicker') && document.querySelector('.place-now .place-kicker').textContent, title: document.querySelector('.place-now .place-title') && document.querySelector('.place-now .place-title').textContent, go: document.querySelector('.place-now .place-go') && document.querySelector('.place-now .place-go').textContent, also: document.querySelector('.place-now .place-also') && document.querySelector('.place-now .place-also').textContent, step: window.__qmRoom.step() })"
    log["start"] = pg.evaluate(card)

    def queue(item):
        pg.evaluate("window.__qmRoom.openQueue('bakersfield')"); pg.wait_for_timeout(500)
        pg.fill(".qm-step [name=item]", item); pg.click(".qm-step .place-go"); pg.wait_for_timeout(900)

    pg.evaluate("window.__qmRoom.openQueue()"); pg.wait_for_timeout(700)
    log["step"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-01-step"))
    pg.click(".qm-step .place-also"); pg.wait_for_timeout(500)
    log["cancelled"] = pg.evaluate("({ step: window.__qmRoom.step(), stops: QUARTERMASTER.stops().length })")

    queue("Deck screws, 5 lb box")
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["queued"] = pg.evaluate("({ stops: QUARTERMASTER.stops().length, card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-02-queued"))
    pg.click(".place-now .place-also"); pg.wait_for_timeout(700)
    log["undone"] = pg.evaluate("({ stops: QUARTERMASTER.stops().length, card: " + card + " })")

    queue("Deck screws, 5 lb box"); queue("Water filter cartridges")
    pg.reload(); pg.wait_for_function("!!(window.__qmRoom && window.QUARTERMASTER && document.querySelector('.place-go'))", timeout=20000, polling=400)
    log["reloaded"] = pg.evaluate("({ stops: QUARTERMASTER.stops().map((s) => s.item), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-03-routes"))

    pg.evaluate("window.__qmRoom.openPlan('bakersfield')"); pg.wait_for_timeout(600)
    log["shots"].append(shot(pg, out, f"{dev}-04-plan"))
    pg.click(".qm-step .place-go"); pg.wait_for_timeout(900)
    log["planned"] = pg.evaluate(card)
    pg.reload(); pg.wait_for_function("!!(window.__qmRoom && window.QUARTERMASTER && document.querySelector('.place-go'))", timeout=20000, polling=400)
    pg.wait_for_timeout(800)
    log["due"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-05-run-today"))
    pg.click(".place-now .place-go"); pg.wait_for_timeout(900)
    log["ran"] = pg.evaluate("({ stops: QUARTERMASTER.stops().length, run: QUARTERMASTER.runs()[0], cal: (window.PB ? PB.deadlines.list() : []).filter((d) => d.source === 'quartermaster').map((d) => d.done), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-06-ran"))
    pg.click(".place-now .place-also"); pg.wait_for_timeout(700)
    log["ranUndone"] = pg.evaluate("({ stops: QUARTERMASTER.stops().length, ran: QUARTERMASTER.runs()[0] && QUARTERMASTER.runs()[0].ranAt })")
    ok = log["cancelled"]["step"] is None and log["queued"]["stops"] == 1 and log["undone"]["stops"] == 0 and len(log["reloaded"]["stops"]) == 2 and log["ran"]["stops"] == 0 and all(log["ran"]["cal"]) and log["ranUndone"]["stops"] == 2
    log["result"] = "queued, undone, reloaded, planned, ran and undone in the room" if ok else "check the log"
