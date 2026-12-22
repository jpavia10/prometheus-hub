"""Agora's main task, walked by tools/review/place_probe.py: tap a box (its label lights and the card gives its next step), stage a
new item from the desk, then mark it listed from the card and see its label change."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__agoraRoom && window.AGORA", timeout=20000)
    c = "(i) => { const R = window.__agoraRoom, f = R.boxes[i].face, a = R.at(f[0][0], f[0][1]), b = R.at(f[2][0], f[2][1]); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; }"
    card = "({ sel: window.__agoraRoom.sel(), kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent })"
    log["floor"] = pg.evaluate("window.__agoraRoom.floor().length")
    a = pg.evaluate(c, 1)
    pg.mouse.click(a["x"], a["y"]); pg.wait_for_timeout(900)
    log["chosen"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-04-box"))
    f = pg.locator("#s-form")
    pg.evaluate("PK.reveal ? PK.reveal(document.querySelector('#s-form')) : document.querySelector('#s-form').scrollIntoView()"); pg.wait_for_timeout(600)
    f.locator("[name=title]").fill("Garmin Forerunner watch"); f.locator("[name=price]").fill("120"); f.locator("[name=feePct]").fill("10"); f.locator("[name=feeFixed]").fill("2")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(700)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(900)
    log["staged"] = pg.evaluate(card)
    log["totals_match"] = pg.evaluate("(() => { const it = AGORA.items().find((x) => x.title.startsWith('Garmin')); return { predicted: SELLING.predicted(it) }; })()")
    pg.click(".place-also"); pg.wait_for_timeout(600)
    pg.click("dialog.selling-order-dialog button[type=submit]"); pg.wait_for_timeout(900)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(900)
    log["listed"] = pg.evaluate("(() => { const it = AGORA.items().find((x) => x.title.startsWith('Garmin')); return { stage: it.stage, listedFor: AGORA.listedFor(it) }; })()")
    log["after"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-05-listed"))
