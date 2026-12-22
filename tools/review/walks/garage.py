"""Garage's main task, walked by tools/review/place_probe.py: tap the MT-07 in the painting (the page switches to it), log its oil
change from the gold button, and see the card turn to what is due next on it."""


def walk(pg, out, dev, log, shot):
    log["ready"] = pg.evaluate("({ room: !!window.__garageRoom, garage: !!window.GARAGE, of: typeof (window.GARAGE || {}).of })")
    pg.wait_for_function("!!(window.__garageRoom && window.GARAGE && typeof window.GARAGE.of === 'function')", timeout=20000, polling=400)
    c = "() => { const R = window.__garageRoom, q = [[0.66, 0.43], [0.8, 0.47]].map((v) => R.at(v[0], v[1])); return { x: (q[0][0] + q[1][0]) / 2, y: (q[0][1] + q[1][1]) / 2 }; }"
    log["before"] = pg.evaluate("({ active: GARAGE.active(), title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })")
    a = pg.evaluate(c)
    pg.mouse.click(a["x"], a["y"]); pg.wait_for_timeout(900)
    log["after_tap"] = pg.evaluate("({ active: GARAGE.active(), kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-04-the-bike"))
    pg.click(".place-go"); pg.wait_for_timeout(900)
    f = pg.locator("#g-log")
    f.locator("[name=odometer]").fill("6200")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(900)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(900)
    log["after_log"] = pg.evaluate("({ active: GARAGE.active(), logged: GARAGE.of('mt07').history, title: document.querySelector('.place-title').textContent, sub: document.querySelector('.place-sub') && document.querySelector('.place-sub').textContent, go: document.querySelector('.place-go').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-05-logged"))
