"""Apollo's main task, walked by tools/review/place_probe.py: log today (the arches fill), tap an arch, then the quick water button."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__apolloRoom && document.querySelector('.place-go')", timeout=20000)
    log["before"] = pg.evaluate("({ title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })")
    pg.click(".place-go"); pg.wait_for_timeout(900)
    pg.fill("#a-form input[name=sleep]", "6.5"); pg.fill("#a-form input[name=train]", "40"); pg.fill("#a-form input[name=steps]", "5200")
    pg.click("#a-form button[type=submit]"); pg.wait_for_timeout(600)
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["after_log"] = pg.evaluate("({ title: document.querySelector('.place-title').textContent, sub: document.querySelector('.place-sub').textContent, go: document.querySelector('.place-go').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-04-logged"))
    a = pg.evaluate("() => { const R = window.__apolloRoom, A = R.arches[1], p = R.at((A.x0 + A.x1) / 2 / 1080, 800 / 1935); return { x: p[0], y: p[1] }; }")
    pg.mouse.click(a["x"], a["y"]); pg.wait_for_timeout(900)
    log["arch"] = pg.evaluate("({ sel: window.__apolloRoom.sel(), kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-05-arch"))
