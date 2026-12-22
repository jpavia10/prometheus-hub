"""Kairos's main task, walked by tools/review/place_probe.py (second room, 22 Dec 2026): tap the gold card's list button and land on the
next deadline (not months ahead); add "dentist tomorrow 2pm" by quick add and see it named in the room, undo it, add it again, reload and
find it still there; mark it done from the gold card and undo that; tap the hub for a focus block and stop it."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__kairosRoom && window.KAIROS && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent || '' })"
    near = """() => { const rows = [...document.querySelectorAll('#k-all .trail-row')].filter((n) => !n.hidden), hit = document.querySelector('#k-all .pk-hit') || null;
        const r = hit && hit.getBoundingClientRect(), first = rows[0];
        return { landed: hit ? hit.querySelector('.trail-title').textContent : null, top: r ? Math.round(r.top) : null, inView: !!(r && r.top >= 0 && r.bottom <= innerHeight),
                 next: first ? first.querySelector('.trail-title').textContent : null, shown: rows.length, y: Math.round(scrollY) }; }"""
    pt = "(p) => { const q = window.__kairosRoom.at(p[0], p[1]); return { x: q[0], y: q[1] }; }"
    log["card"] = pg.evaluate(card)
    # the list button on the gold card lands on the row it names
    btn = ".place-go" if "See" in log["card"]["go"] else ".place-also"
    pg.click(btn); pg.wait_for_timeout(1400)
    log["landed"] = pg.evaluate(near)
    log["shots"].append(shot(pg, out, f"{dev}-02-landed"))
    # add by quick add: the room names it, Undo takes it out
    pg.evaluate("document.getElementById('t-now').click()"); pg.wait_for_timeout(300)
    pg.fill("#k-nl", "dentist tomorrow 2pm"); pg.click("#k-parse"); pg.wait_for_timeout(500)
    pg.click("#k-draft button[type=submit]"); pg.wait_for_timeout(1400)
    log["added"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-03-added"))
    pg.click(".place-also"); pg.wait_for_timeout(800)       # Undo
    log["undone"] = pg.evaluate("({ card: " + card + ", events: JSON.parse(localStorage.getItem('prometheus.kairos.events') || '[]').filter((e) => e.title === 'dentist').length })")
    pg.evaluate("document.getElementById('t-now').click()"); pg.wait_for_timeout(300)
    pg.fill("#k-nl", "dentist tomorrow 2pm"); pg.click("#k-parse"); pg.wait_for_timeout(500)
    pg.click("#k-draft button[type=submit]"); pg.wait_for_timeout(1000)
    pg.reload(wait_until="load"); pg.wait_for_function("!!(window.KAIROS && document.querySelector('.place-go'))", timeout=20000, polling=400); pg.wait_for_timeout(800)
    log["after_reload"] = pg.evaluate(card)
    # mark it done from the gold card, then Undo from the toast
    if log["after_reload"]["go"] == "Mark it done":
        pg.click(".place-go"); pg.wait_for_timeout(900)
        log["done"] = pg.evaluate(card)
        pg.click(".toast button"); pg.wait_for_timeout(900)
        log["undo_done"] = pg.evaluate(card)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(700)
    hub = pg.evaluate(pt, pg.evaluate("window.__kairosRoom.hub"))
    pg.mouse.click(hub["x"], hub["y"]); pg.wait_for_timeout(1500)
    log["focus"] = pg.evaluate("({ left: KAIROS.focus().left, card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-focus"))
    pg.evaluate("KAIROS.stopFocus()"); pg.wait_for_timeout(600)
    m = pg.evaluate("(() => { const t = KAIROS.today(), d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + 1); return d.getMonth(); })()")
    lamp = pg.evaluate(pt, pg.evaluate(f"window.__kairosRoom.lamps[{m}]"))
    pg.mouse.click(lamp["x"], lamp["y"]); pg.wait_for_timeout(900)
    log["month"] = pg.evaluate("({ sel: window.__kairosRoom.sel(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-month"))
