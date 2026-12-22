"""Apollo's main task, walked by tools/review/place_probe.py: the gold button opens today's line (the marble tablet under it); type sleep,
steps and training; save. The page goes back up to the arches, which light, and the gold card says what was saved with Undo. Reload and it
is still there; +2 cups water then Undo puts the day back exactly; then tap an arch."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__apolloRoom && document.querySelector('.place-go') && document.querySelector('.a-tablet')", timeout=20000)
    log["before"] = pg.evaluate("({ title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })")
    pg.click(".place-go"); pg.wait_for_timeout(900)
    log["landed"] = pg.evaluate("() => { const t = document.querySelector('.a-tablet'), r = t.getBoundingClientRect(), f = document.querySelector('.a-tablet input[name=sleep]').getBoundingClientRect(); return { tabletTop: Math.round(r.top), firstFieldBottom: Math.round(f.bottom), focus: document.activeElement && document.activeElement.name, vh: innerHeight }; }")
    log["shots"].append(shot(pg, out, f"{dev}-04-tablet"))
    pg.fill(".a-tablet input[name=sleep]", "6.5"); pg.fill(".a-tablet input[name=steps]", "5200"); pg.fill(".a-tablet input[name=train]", "40")
    pg.click(".a-t-save"); pg.wait_for_timeout(1600)
    log["after_log"] = pg.evaluate("({ y: Math.round(scrollY), kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: document.querySelector('.place-sub').textContent, also: (document.querySelector('.place-also') || {}).textContent, said: document.querySelector('.a-t-said').textContent, day: JSON.parse(localStorage.getItem('prometheus.apollo.days') || '{}')[window.PK.day()] })")
    log["shots"].append(shot(pg, out, f"{dev}-05-saved"))
    pg.reload(); pg.wait_for_function("window.__apolloRoom && document.querySelector('.a-tablet')", timeout=20000); pg.wait_for_timeout(1200)
    log["after_reload"] = pg.evaluate("({ title: document.querySelector('.place-title').textContent, sleep: document.querySelector('.a-tablet input[name=sleep]').value, steps: document.querySelector('.a-tablet input[name=steps]').value })")
    pg.evaluate("document.querySelector('.a-tablet').scrollIntoView({ block: 'start' })"); pg.wait_for_timeout(400)
    pg.click(".a-t-water"); pg.wait_for_timeout(500)
    log["water"] = pg.evaluate("({ said: document.querySelector('.a-t-said').textContent, water: JSON.parse(localStorage.getItem('prometheus.apollo.days'))[window.PK.day()].water })")
    log["shots"].append(shot(pg, out, f"{dev}-06-water"))
    pg.click(".a-t-undo"); pg.wait_for_timeout(500)
    log["undo"] = pg.evaluate("({ said: document.querySelector('.a-t-said').textContent, day: JSON.parse(localStorage.getItem('prometheus.apollo.days'))[window.PK.day()] })")
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(900)
    a = pg.evaluate("() => { const R = window.__apolloRoom, A = R.arches[1], p = R.at((A.x0 + A.x1) / 2 / 1080, 800 / 1935); return { x: p[0], y: p[1] }; }")
    pg.mouse.click(a["x"], a["y"]); pg.wait_for_timeout(900)
    log["arch"] = pg.evaluate("({ sel: window.__apolloRoom.sel(), kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-07-arch"))
