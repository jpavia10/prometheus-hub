"""Ludus's main task, walked by tools/review/place_probe.py: swipe along the cabinets, tap one (the monitor shows the game in his
words), tap again for its title journal."""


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
    log["journal"] = pg.evaluate("() => { const d = document.getElementById('gd-title-dialog'); return d ? { open: d.open, title: (document.getElementById('gd-title') || {}).textContent } : null; }")
    log["shots"].append(shot(pg, out, f"{dev}-05-journal"))
    log["marquee"] = pg.evaluate("({ title: document.querySelector('.cd-title').textContent, live_hidden: document.querySelector('.cd-live').hidden })")
