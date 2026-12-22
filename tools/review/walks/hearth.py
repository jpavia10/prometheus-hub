"""Hearth's main task, walked by tools/review/place_probe.py: look into a lit window (the great room), swipe to the next room, tap the
window again to open that room, then mark a project under way with no steps (it must not claim a percentage), and come back."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__hearthRoom && window.HEARTH && window.HEARTH.photos().length", timeout=20000)
    centre = "(id) => { const R = window.__hearthRoom, p = R.places.find((x) => x.room === id), q = p.q.map((v) => R.at(v[0], v[1])); return { x: (q[0][0] + q[2][0]) / 2, y: (q[0][1] + q[2][1]) / 2 }; }"
    g = pg.evaluate(centre, "living")
    pg.mouse.click(g["x"], g["y"]); pg.wait_for_timeout(1500)
    log["chosen"] = pg.evaluate("({ sel: window.__hearthRoom.sel(), kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: document.querySelector('.place-sub').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-04-window"))
    pg.mouse.move(g["x"] + 60, g["y"]); pg.mouse.down(); pg.mouse.move(g["x"] - 40, g["y"], steps=6); pg.mouse.move(g["x"] - 120, g["y"], steps=6); pg.mouse.up(); pg.wait_for_timeout(1400)
    log["swiped"] = pg.evaluate("({ sel: window.__hearthRoom.sel(), title: document.querySelector('.place-title').textContent })")
    k = pg.evaluate(centre, log["swiped"]["sel"])
    log["shots"].append(shot(pg, out, f"{dev}-05-next-room"))
    pg.mouse.click(k["x"], k["y"]); pg.wait_for_timeout(1500)
    log["opened"] = pg.evaluate("() => { const v = document.querySelector('#h-room-view'); return v && !v.hidden ? { room: v.querySelector('h2').textContent, top: Math.round(v.getBoundingClientRect().top) } : null; }")
    log["shots"].append(shot(pg, out, f"{dev}-06-room-open"))
    pg.evaluate("window.HEARTH.show('phases')"); pg.wait_for_timeout(500)
    pg.once("dialog", lambda d: d.accept())
    pg.evaluate("() => { const sel = document.querySelector('[data-phase-id=\"2\"] select'); if (sel) { sel.value = 'in-progress'; sel.dispatchEvent(new Event('change', { bubbles: true })); } }"); pg.wait_for_timeout(600)
    log["under_way"] = pg.evaluate("() => { const c = document.querySelector('[data-phase-id=\"2\"] .h-pct'); return c ? c.textContent : null; }")
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(900)
    log["now_after"] = pg.evaluate("({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })")
