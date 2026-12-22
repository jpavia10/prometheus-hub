"""Kairos's main task, walked by tools/review/place_probe.py: tap the hub (a focus block starts and the ring drains), stop it, add
"dentist tomorrow 2pm" by quick add, see it come up next, tap its month's lamp, then mark it done from the card."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__kairosRoom && window.KAIROS && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })"
    pt = "(p) => { const q = window.__kairosRoom.at(p[0], p[1]); return { x: q[0], y: q[1] }; }"
    hub = pg.evaluate(pt, pg.evaluate("window.__kairosRoom.hub"))
    pg.mouse.click(hub["x"], hub["y"]); pg.wait_for_timeout(1500)
    log["focus"] = pg.evaluate("({ left: KAIROS.focus().left, card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-focus"))
    pg.evaluate("KAIROS.stopFocus()"); pg.wait_for_timeout(600)
    pg.evaluate("document.getElementById('t-now').click()")
    pg.fill("#k-nl", "dentist tomorrow 2pm"); pg.click("#k-parse"); pg.wait_for_timeout(500)
    pg.click("#k-draft button[type=submit]"); pg.wait_for_timeout(800)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(900)
    log["added"] = pg.evaluate(card)
    m = pg.evaluate("(() => { const t = KAIROS.today(), d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + 1); return d.getMonth(); })()")
    lamp = pg.evaluate(pt, pg.evaluate(f"window.__kairosRoom.lamps[{m}]"))
    pg.mouse.click(lamp["x"], lamp["y"]); pg.wait_for_timeout(900)
    log["month"] = pg.evaluate("({ sel: window.__kairosRoom.sel(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-month"))
