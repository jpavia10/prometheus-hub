"""Aether's main task, walked by tools/review/place_probe.py: tap the Mil Potrero stretch of the road (the pass log under the gold card scrolls into view with it picked),
log it as chains (wind and a note under More), see the road and the card take it with Undo, then reload and check it stayed."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__aetherRoom && window.AETHER && window.AETHER.logged && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })"
    log["before"] = pg.evaluate("({ card: " + card + ", passes: AETHER.data().alerts.map((a) => a.status) })")
    pg.wait_for_timeout(1200)
    p = pg.evaluate("(() => { const R = window.__aetherRoom, c = R.chips().find((x) => x.id === 'pmc'); if (c) return { x: c.x + c.w / 2, y: c.y + c.h / 2, via: 'sign' }; const a = R.at(R.road[6][0], R.road[6][1]), b = R.at(R.road[7][0], R.road[7][1]); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, via: 'road' }; })()")
    log["tap_via"] = p["via"]
    pg.mouse.click(p["x"], p["y"]); pg.wait_for_timeout(1200)
    f = pg.locator("#ae-alert-form")
    log["form_on"] = pg.evaluate("document.getElementById('ae-alert-form').id.value")
    log["shots"].append(shot(pg, out, f"{dev}-03-log"))
    f.locator("label.ae-s-chains").click()
    f.locator("#ae-log-more > summary").click(); f.locator("[name=windMph]").fill("22"); f.locator("[name=note]").fill("Gusts on the grade, shaded ice")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(1600)
    log["after"] = pg.evaluate("({ card: " + card + ", also: (document.querySelector('.place-also') || {}).textContent, scrollY, passes: AETHER.data().alerts.map((a) => a.id + ':' + a.status) })")
    log["shots"].append(shot(pg, out, f"{dev}-04-logged"))
    pg.reload(); pg.wait_for_function("!!(window.AETHER && document.querySelector('.place-go'))", timeout=20000, polling=400); pg.wait_for_timeout(1000)
    log["after_reload"] = pg.evaluate("({ card: " + card + ", passes: AETHER.data().alerts.map((a) => a.id + ':' + a.status + ':' + (a.seenAt ? 'timed' : '-')) })")
