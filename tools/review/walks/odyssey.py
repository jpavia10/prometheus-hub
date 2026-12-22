"""Odyssey's main task, walked by tools/review/place_probe.py: look out of the window at a trip, turn to another, open its file at that
photo, come back, then file a trip with its return before its departure (refused) and a real one (filed)."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__odyRoom && window.__odyRoom.photo()", timeout=20000)
    g = pg.evaluate("() => { const R = window.__odyRoom, q = R.glass.map((p) => R.at(p[0], p[1])); return { x: (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4 + 40, y: (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, trip: R.trip().name, photo: R.photo().cap }; }")
    log["window"] = g
    pg.mouse.move(g["x"] + 60, g["y"]); pg.mouse.down(); pg.mouse.move(g["x"] - 40, g["y"], steps=6); pg.mouse.move(g["x"] - 120, g["y"], steps=6); pg.mouse.up(); pg.wait_for_timeout(1500)
    log["swiped"] = pg.evaluate("({ trip: window.__odyRoom.trip().name, photo: window.__odyRoom.photo().cap, kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-04-window"))
    pg.mouse.click(g["x"], g["y"]); pg.wait_for_timeout(1600)
    log["opened"] = pg.evaluate("() => { const c = document.querySelector('.trip.open'); return c ? { trip: c.querySelector('h3').textContent, photo: (c.querySelector('.jr-title') || {}).textContent, top: Math.round(c.getBoundingClientRect().top) } : null; }")
    log["shots"].append(shot(pg, out, f"{dev}-05-trip"))
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(600)
    pg.click(".place-also"); pg.wait_for_timeout(900)   # "File a trip" beside the gold button: on a phone it opens the section that holds the form
    log["form_seen"] = pg.evaluate("() => { const r = document.querySelector('#o-form').getBoundingClientRect(); return r.height > 0 && r.top < innerHeight && r.bottom > 0; }")
    before = pg.evaluate("JSON.parse(localStorage.getItem('prometheus.odyssey.trips') || '[]').length")
    pg.fill("#o-form input[name=name]", "Probe: coast weekend"); pg.fill("#o-form input[name=dest]", "Monterey")
    pg.fill("#o-form input[name=start]", "2027-03-12"); pg.fill("#o-form input[name=end]", "2027-03-10"); pg.click("#o-form button[type=submit]"); pg.wait_for_timeout(600)
    log["backwards"] = pg.evaluate("(b) => JSON.parse(localStorage.getItem('prometheus.odyssey.trips') || '[]').length - b", before)
    pg.fill("#o-form input[name=end]", "2027-03-14"); pg.click("#o-form button[type=submit]"); pg.wait_for_timeout(800)
    log["filed"] = pg.evaluate("(b) => JSON.parse(localStorage.getItem('prometheus.odyssey.trips') || '[]').length - b", before)
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(900)
    log["now_after"] = pg.evaluate("({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-06-next-trip"))
