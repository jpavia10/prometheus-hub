"""Ludus's main task, walked by tools/review/place_probe.py: swipe along the cabinets, tap one (the monitor shows the game in your
words), tap again for its journal, write an entry, take it back with Undo, write it again, reload and find it still there and on the
room's gold card (22 Dec 2026, second room)."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__ludusRoom && window.LUDUS", timeout=20000)
    c = "(i) => { const R = window.__ludusRoom, q = R.cabs[i].screen.map((v) => R.at(v[0], v[1])); return { x: (q[0][0] + q[2][0]) / 2, y: (q[0][1] + q[2][1]) / 2 }; }"
    a = pg.evaluate(c, 1)
    log["row_before"] = pg.evaluate("[0, 1, 2].map((i) => window.__ludusRoom.onCab(i).title)")
    pg.mouse.move(a["x"] + 50, a["y"]); pg.mouse.down(); pg.mouse.move(a["x"] - 30, a["y"], steps=6); pg.mouse.move(a["x"] - 110, a["y"], steps=6); pg.mouse.up(); pg.wait_for_timeout(900)
    log["row_after"] = pg.evaluate("[0, 1, 2].map((i) => window.__ludusRoom.onCab(i).title)")
    pg.mouse.click(a["x"], a["y"]); pg.wait_for_timeout(1000)
    log["chosen"] = pg.evaluate("({ sel: window.__ludusRoom.sel(), kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-04-cabinet"))
    pg.mouse.click(a["x"], a["y"]); pg.wait_for_timeout(1000)
    J = "() => { const d = document.getElementById('gd-journal'); return d ? { open: !d.hidden, title: (document.getElementById('gd-title') || {}).textContent, entries: [...d.querySelectorAll('.gd-entry .gd-text')].map((e) => e.textContent), status: (document.getElementById('gd-status') || {}).textContent, field_top: Math.round(document.getElementById('gd-new').getBoundingClientRect().top), hash: location.hash, page_screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(1) } : null; }"
    log["journal"] = pg.evaluate(J)
    log["shots"].append(shot(pg, out, f"{dev}-05-journal"))
    if not (log["journal"] and log["journal"]["open"]):
        return
    pg.fill("#gd-new", "Probe: Albion harbour next, then the copper mine")
    pg.click("#gd-add button[type=submit]"); pg.wait_for_timeout(700)
    log["added"] = pg.evaluate(J)
    log["shots"].append(shot(pg, out, f"{dev}-06-added"))
    pg.click("#gd-status .gd-undo"); pg.wait_for_timeout(700)
    log["undone"] = pg.evaluate(J)
    log["undone_box"] = pg.evaluate("document.getElementById('gd-new').value")
    pg.click("#gd-add button[type=submit]"); pg.wait_for_timeout(700)
    pg.reload(); pg.wait_for_function("window.__ludusRoom && window.LUDUS", timeout=20000); pg.wait_for_timeout(1200)
    log["after_reload"] = pg.evaluate(J)
    pg.click("#gd-close"); pg.wait_for_timeout(800)
    log["back_in_room"] = pg.evaluate("({ hash: location.hash, journal_hidden: document.getElementById('gd-journal').hidden, card: document.querySelector('.place-sub') && document.querySelector('.place-sub').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-07-room"))
    log["marquee"] = pg.evaluate("({ title: document.querySelector('.cd-title').textContent, live_hidden: document.querySelector('.cd-live').hidden })")
