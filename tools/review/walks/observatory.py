"""Observatory's main task, walked by tools/review/place_probe.py: tap a star (the beam swings onto it), scan the sky, then note the
headline the card offers and keep it as an observation."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__observatoryRoom && window.OBSERVATORY && window.OBSERVATORY.noteFrom)", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })"
    p = pg.evaluate("(() => { const R = window.__observatoryRoom, s = R.stars()[2]; const q = R.at(s[0], s[1]); return { x: q[0], y: q[1] }; })()")
    pg.mouse.click(p["x"], p["y"]); pg.wait_for_timeout(1200)
    log["star"] = pg.evaluate("({ sel: window.__observatoryRoom.sel(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-star"))
    pg.evaluate("OBSERVATORY.scan({ timeoutMs: 8000 })"); pg.wait_for_timeout(500)
    log["scanning"] = pg.evaluate(card)
    pg.wait_for_function("!!(OBSERVATORY.data().state !== 'scanning')", timeout=90000, polling=400); pg.wait_for_timeout(900)
    log["scanned"] = pg.evaluate("({ state: OBSERVATORY.data().state, error: OBSERVATORY.data().error, signals: OBSERVATORY.data().signals.length, card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-scanned"))
    if log["scanned"]["signals"]:
        pg.click(".place-go"); pg.wait_for_timeout(900)
        log["form"] = pg.evaluate("(() => { const f = document.getElementById('o-note'); return { text: f.text.value, url: f.url.value, kind: f.kind.value }; })()")
        pg.click("#o-note button[type=submit]"); pg.wait_for_timeout(600)
        log["notes"] = pg.evaluate("OBSERVATORY.data().notes.length")
        log["shots"].append(shot(pg, out, f"{dev}-06-noted"))
