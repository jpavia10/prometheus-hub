"""Records's main task, walked by tools/review/place_probe.py: file a vehicle registration that was due last June (it is overdue and
the page carries it), press I renewed it on the card, keep the suggested date a year on, and see it leave the overdue drawer."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__recordsRoom && window.RECORDS_APP && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent })"
    log["empty"] = pg.evaluate(card)
    pg.click(".place-go"); pg.wait_for_timeout(900)   # the gold button is how the form is reached, on a phone too
    f = pg.locator("#r-form")
    log["form_shown"] = f.locator("[name=title]").is_visible()
    f.locator("[name=title]").fill("Walk check: car registration")
    f.locator("[name=category]").select_option("vehicle")
    f.locator("[name=issuer]").fill("DMV")
    f.locator("[name=due]").fill("2026-06-30")
    f.locator("[name=where]").fill("Glovebox")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(700)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["filed"] = pg.evaluate("({ card: " + card + ", shown: window.__recordsRoom.shown() })")
    log["shots"].append(shot(pg, out, f"{dev}-04-overdue"))
    d = pg.evaluate("(() => { const R = window.__recordsRoom, q = R.drawers.find((x) => x.cat === 'vehicle').q, a = R.at((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2); return a ? { x: a[0], y: a[1] } : null; })()")
    if d and 0 < d["x"] < pg.viewport_size["width"] and 0 < d["y"] < pg.viewport_size["height"]:
        pg.mouse.click(d["x"], d["y"]); pg.wait_for_timeout(800)
    log["drawer"] = pg.evaluate("({ sel: window.__recordsRoom.sel(), card: " + card + " })")
    pg.click(".place-go"); pg.wait_for_timeout(700)
    log["dialog"] = pg.evaluate("(() => { const d = document.querySelector('dialog.r-reader[open]'); return d ? { title: d.querySelector('h2').textContent, date: d.querySelector('input[type=date]').value } : null; })()")
    log["shots"].append(shot(pg, out, f"{dev}-05-renew"))
    pg.click("dialog.r-reader[open] button[type=submit]"); pg.wait_for_timeout(800)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1000)
    log["renewed"] = pg.evaluate("({ card: " + card + ", doc: RECORDS_APP.data().docs.find((x) => /Walk check/.test(x.title)) })")
    log["shots"].append(shot(pg, out, f"{dev}-06-renewed"))
    doc = log["renewed"]["doc"] or {}
    log["result"] = "renewed: due moved a year on and kept the old date" if doc.get("due") == "2027-06-30" and doc.get("renewals") else "check the log"
