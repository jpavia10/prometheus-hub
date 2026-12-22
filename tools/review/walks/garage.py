"""Garage's main task, walked by tools/review/place_probe.py: tap the MT-07 in the painting (the page switches to it), log its oil
change from the gold button (which one, what, date and miles; cost, shop and notes wait under More), see the room say it is in the
logbook with what is next, Undo it from the card, log it again, then reload and find it still there."""


def walk(pg, out, dev, log, shot):
    log["ready"] = pg.evaluate("({ room: !!window.__garageRoom, garage: !!window.GARAGE, of: typeof (window.GARAGE || {}).of })")
    pg.wait_for_function("!!(window.__garageRoom && window.GARAGE && typeof window.GARAGE.of === 'function')", timeout=20000, polling=400)
    card = "() => ({ active: GARAGE.active(), logged: GARAGE.of(GARAGE.active()).history, kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: document.querySelector('.place-sub') && document.querySelector('.place-sub').textContent, go: document.querySelector('.place-go').textContent, also: document.querySelector('.place-also') && document.querySelector('.place-also').textContent })"
    c = "() => { const R = window.__garageRoom, q = [[0.66, 0.43], [0.8, 0.47]].map((v) => R.at(v[0], v[1])); return { x: (q[0][0] + q[1][0]) / 2, y: (q[0][1] + q[1][1]) / 2 }; }"
    log["before"] = pg.evaluate(card)
    a = pg.evaluate(c)
    pg.mouse.click(a["x"], a["y"]); pg.wait_for_timeout(900)
    log["after_tap"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-04-the-bike"))
    pg.click(".place-go"); pg.wait_for_timeout(1200)
    f = pg.locator("#g-log")
    log["form"] = pg.evaluate("() => { const f = document.getElementById('g-log'), r = f.getBoundingClientRect(), s = f.service; return { top: Math.round(r.top), picked: s.value && s.options[s.selectedIndex].text, which: [...f.querySelectorAll('[data-pick]')].map((b) => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')), more_open: f.querySelector('details.g-more').open }; }")
    log["shots"].append(shot(pg, out, f"{dev}-05-the-form"))
    f.locator("[name=odometer]").fill("6200")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(1800)
    log["after_log"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-06-in-the-room"))
    pg.click(".place-also"); pg.wait_for_timeout(900)
    log["after_undo"] = pg.evaluate(card)
    pg.click(".place-go"); pg.wait_for_timeout(1200)
    f.locator("[name=odometer]").fill("6200")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(1500)
    pg.reload(wait_until="load"); pg.wait_for_timeout(1500)
    pg.wait_for_function("!!(window.GARAGE && typeof window.GARAGE.of === 'function')", timeout=20000, polling=400)
    log["after_reload"] = pg.evaluate(card)
    pg.evaluate("() => { const f = document.getElementById('g-log'); if (window.PK && PK.reveal) PK.reveal(document.getElementById('g-history')); }"); pg.wait_for_timeout(1200)
    log["shots"].append(shot(pg, out, f"{dev}-07-logbook-after-reload"))
