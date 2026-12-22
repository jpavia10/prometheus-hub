"""Hermes's main task, walked by tools/review/place_probe.py (second room, 22 Dec 2026): from the gold button, log a PG&E bill of $100
(a chip for what it is, who, what, by when, how much), see it lit on the wall with Undo on the card, undo it, log it again and a second
bill of $120 (flagged 20% up), reload, tap its box, record it paid from the card, undo that, and pay it again."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__hermesRoom && window.HERMES && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent })"
    log["empty"] = pg.evaluate(card)
    pg.click(".place-go"); pg.wait_for_timeout(900)
    log["landed"] = pg.evaluate("(() => { const f = document.getElementById('h-log'), r = f && f.getBoundingClientRect(); return { top: r && Math.round(r.top), title: f && f.querySelector('h2').textContent, firstField: Math.round(document.querySelector('#m-form [name=from]').getBoundingClientRect().bottom) }; })()")
    log["shots"].append(shot(pg, out, f"{dev}-02-form"))

    def add(amt, due):
        f = pg.locator("#m-form")
        f.locator("input[name=kind][value=pay]").check(force=True)
        f.locator("[name=from]").fill("PG&E"); f.locator("[name=about]").fill("Electric bill " + due[5:7])
        f.locator("[name=due]").fill(due); f.locator("[name=amount]").fill(amt); f.locator("button[type=submit]").click(); pg.wait_for_timeout(1200)

    add("100", "2026-11-20")
    log["added"] = pg.evaluate("({ open: HERMES.open().length, y: Math.round(scrollY), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-03-added"))
    pg.click(".place-also"); pg.wait_for_timeout(700)
    log["undone_add"] = pg.evaluate("({ open: HERMES.open().length, card: " + card + " })")
    pg.evaluate("document.getElementById('t-add').click()"); pg.wait_for_timeout(400)
    add("100", "2026-11-20"); add("120", "2026-12-28")
    pg.reload(); pg.wait_for_function("!!(window.__hermesRoom && window.HERMES && document.querySelector('.place-go'))", timeout=20000, polling=400); pg.wait_for_timeout(1200)
    log["after_reload"] = pg.evaluate("({ open: HERMES.open().length, jump: HERMES.jumpOf(HERMES.open().find((m) => m.amount === 120)), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-boxes"))
    b = pg.evaluate("(() => { const R = window.__hermesRoom, m = HERMES.open().find((x) => x.amount === 120), [c, r] = R.places().get(m.id), q = R.cell(c, r), a = R.at(q[0][0], q[0][1]), z = R.at(q[2][0], q[2][1]); return { x: (a[0] + z[0]) / 2, y: (a[1] + z[1]) / 2 }; })()")
    pg.mouse.click(b["x"], b["y"]); pg.wait_for_timeout(900)
    log["chosen"] = pg.evaluate("({ sel: window.__hermesRoom.sel(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-bill"))
    log["still_open"] = pg.evaluate("HERMES.open().some((m) => m.amount === 120)")
    pg.click(".place-go"); pg.wait_for_timeout(900)
    log["paid"] = pg.evaluate("({ open: HERMES.open().map((m) => m.about), money: (window.PB ? PB.money.list().length : null), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-06-paid"))
    pg.click(".place-also"); pg.wait_for_timeout(700)
    log["undone_pay"] = pg.evaluate("({ open: HERMES.open().length, money: (window.PB ? PB.money.list().length : null), card: " + card + " })")
    pg.click(".place-go"); pg.wait_for_timeout(700)
    log["result"] = "logged with Undo, kept over a reload, paid from the card with Undo" if log["added"]["open"] == 1 and log["undone_add"]["open"] == 0 and log["after_reload"]["open"] == 2 and log["still_open"] and len(log["paid"]["open"]) == 1 and log["undone_pay"]["open"] == 2 else "check the log"
