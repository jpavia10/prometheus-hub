"""Observatory's main task, walked by tools/review/place_probe.py (second room, 22 Dec 2026): tap a star (the beam swings onto it and
the log narrows to it), scan the sky, see the headlines land in the room's log, keep the one the gold card offers (Undo, then keep it
again), let one go, add a subject in one field, log a forecast with only what and by when, then reload and check it all stayed."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__observatoryRoom && window.OBSERVATORY && window.OBSERVATORY.keep && document.getElementById('ob-log'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })"
    rows = "document.querySelectorAll('#ob-log .ob-row').length"
    notes = "OBSERVATORY.data().notes.length"
    p = pg.evaluate("(() => { const R = window.__observatoryRoom, s = R.stars()[2]; const q = R.at(s[0], s[1]); return { x: q[0], y: q[1] }; })()")
    pg.mouse.click(p["x"], p["y"]); pg.wait_for_timeout(1200)
    log["star"] = pg.evaluate("({ sel: window.__observatoryRoom.sel(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-star"))
    pg.evaluate("window.__observatoryRoom.choose(null)")
    pg.click(".place-go"); pg.wait_for_timeout(500)
    log["scanning"] = pg.evaluate("({ card: " + card + ", line: document.querySelector('#ob-log .ob-line').textContent })")
    pg.wait_for_function("!!(OBSERVATORY.data().state !== 'scanning')", timeout=90000, polling=400); pg.wait_for_timeout(900)
    log["scanned"] = pg.evaluate("({ state: OBSERVATORY.data().state, error: OBSERVATORY.data().error, signals: OBSERVATORY.data().signals.length, rows: " + rows + ", card: " + card + " })")
    pg.evaluate("document.getElementById('ob-log').scrollIntoView({ block: 'start' }); scrollBy(0, -70)"); pg.wait_for_timeout(500)
    log["shots"].append(shot(pg, out, f"{dev}-05-log"))
    if log["scanned"]["signals"]:
        pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(400)
        before = pg.evaluate(notes)
        pg.click(".place-go"); pg.wait_for_timeout(700)
        log["kept"] = pg.evaluate("({ notes: " + notes + ", said: (document.querySelector('#ob-log .ob-said') || {}).textContent, card: " + card + " })")
        log["kept"]["added"] = log["kept"]["notes"] - before
        log["shots"].append(shot(pg, out, f"{dev}-06-kept"))
        pg.click("#ob-log .ob-said button"); pg.wait_for_timeout(500)
        log["undone"] = pg.evaluate(notes) == before
        pg.click(".place-go"); pg.wait_for_timeout(500)
        pg.click("#ob-log .ob-row .ob-row-acts .ob-btn:not(.keep)"); pg.wait_for_timeout(500)
        log["letgo"] = pg.evaluate("({ dismissed: JSON.parse(localStorage.getItem('prometheus.observatory.dismissed') || '[]').length, rows: " + rows + " })")
    pg.fill("#ob-log-add input", "desalination"); pg.click("#ob-log-add button[type=submit]"); pg.wait_for_timeout(600)
    log["subject"] = pg.evaluate("OBSERVATORY.data().subjects.some((s) => s.name === 'desalination')")
    pg.evaluate("document.getElementById('ob-brier-v2').scrollIntoView({ block: 'start' }); scrollBy(0, -70)"); pg.wait_for_timeout(400)
    pg.fill("#ob-pred-form input[name=claim]", "Walk check forecast"); pg.click("#ob-pred-form button[type=submit]"); pg.wait_for_timeout(500)
    log["forecast"] = pg.evaluate("JSON.parse(localStorage.getItem('prometheus.observatory.predictionsV1') || '[]')[0]")
    log["shots"].append(shot(pg, out, f"{dev}-07-forecast"))
    pg.reload(); pg.wait_for_function("!!(window.OBSERVATORY && document.getElementById('ob-log'))", timeout=20000, polling=400); pg.wait_for_timeout(1200)
    log["after_reload"] = pg.evaluate("({ notes: " + notes + ", subject: OBSERVATORY.data().subjects.some((s) => s.name === 'desalination'), forecast: (JSON.parse(localStorage.getItem('prometheus.observatory.predictionsV1') || '[]')[0] || {}).claim, rows: " + rows + ", card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-08-reloaded"))
