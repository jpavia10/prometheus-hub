"""Hermes's main task, walked by tools/review/place_probe.py: log two PG&E bills, $100 then $120 (the second lights a box and is
flagged 20% up), tap its box for the card, then record it paid from the card."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__hermesRoom && window.HERMES && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent })"
    log["empty"] = pg.evaluate(card)
    pg.evaluate("document.getElementById('t-add').click()"); pg.wait_for_timeout(400)
    for amt, due in (("100", "2026-11-20"), ("120", "2026-12-28")):
        f = pg.locator("#m-form")
        f.locator("[name=from]").fill("PG&E"); f.locator("[name=about]").fill("Electric bill " + due[5:7]); f.locator("[name=kind]").select_option("pay")
        f.locator("[name=due]").fill(due); f.locator("[name=amount]").fill(amt); f.locator("button[type=submit]").click(); pg.wait_for_timeout(500)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["logged"] = pg.evaluate("({ open: HERMES.open().length, jump: HERMES.jumpOf(HERMES.open().find((m) => m.amount === 120)), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-boxes"))
    b = pg.evaluate("(() => { const R = window.__hermesRoom, m = HERMES.open().find((x) => x.amount === 120), [c, r] = R.places().get(m.id), q = R.cell(c, r), a = R.at(q[0][0], q[0][1]), z = R.at(q[2][0], q[2][1]); return { x: (a[0] + z[0]) / 2, y: (a[1] + z[1]) / 2 }; })()")
    pg.mouse.click(b["x"], b["y"]); pg.wait_for_timeout(900)
    log["chosen"] = pg.evaluate("({ sel: window.__hermesRoom.sel(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-bill"))
    log["still_open"] = pg.evaluate("HERMES.open().some((m) => m.amount === 120)")
    pg.click(".place-go"); pg.wait_for_timeout(900)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(900)
    log["paid"] = pg.evaluate("({ open: HERMES.open().map((m) => m.about), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-06-paid"))
    log["result"] = "a tap picks the box, the gold button pays it" if log["still_open"] and len(log["paid"]["open"]) == 1 else "check the log"
