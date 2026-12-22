"""Records's main task, walked by tools/review/place_probe.py (second room, 22 Dec 2026): the gold button opens the short form; file a
vehicle registration that was due last June with three things (what it is, its drawer, the date) plus where the original is under More;
the room shows it filed in the vehicle drawer with Undo; Undo takes it out; file it again and reload; the card now says it is overdue,
one tap on I renewed it moves the date a year on with Undo; reload and it is still renewed."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__recordsRoom && window.RECORDS_APP && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent })"
    mine = "RECORDS_APP.data().docs.filter((x) => /Walk check/.test(x.title))"
    log["empty"] = pg.evaluate(card)

    def file_it():
        pg.click(".place-go"); pg.wait_for_timeout(900)   # the gold button is how the form is reached, on a phone too
        f = pg.locator("#r-form")
        log["form_shown"] = f.locator("[name=title]").is_visible()
        log["form_fields_open"] = pg.evaluate("[...document.querySelectorAll('#r-form input:not([type=radio]), #r-form select')].filter((e) => e.offsetParent).length")
        f.locator("[name=title]").fill("Walk check: car registration")
        f.locator("label.r-kind:has(input[value=vehicle])").click()
        f.locator("[name=due]").fill("2026-06-30")
        f.locator("#r-more > summary").click()
        f.locator("[name=where]").fill("Glovebox")
        log["shots"].append(shot(pg, out, f"{dev}-02-form"))
        f.locator("button[type=submit]").click(); pg.wait_for_timeout(1400)

    file_it()
    log["filed"] = pg.evaluate("({ card: " + card + ", sel: window.__recordsRoom.sel(), shown: window.__recordsRoom.shown(), n: " + mine + ".length })")
    log["shots"].append(shot(pg, out, f"{dev}-03-filed"))
    pg.click(".place-also"); pg.wait_for_timeout(800)   # Undo
    log["undone"] = pg.evaluate("({ n: " + mine + ".length, card: " + card + " })")

    file_it()
    pg.reload(wait_until="load")
    pg.wait_for_function("!!(window.__recordsRoom && document.querySelector('.place-go'))", timeout=20000, polling=400); pg.wait_for_timeout(1200)
    log["reloaded"] = pg.evaluate("({ card: " + card + ", n: " + mine + ".length })")
    log["shots"].append(shot(pg, out, f"{dev}-04-overdue"))
    pg.click(".place-go"); pg.wait_for_timeout(1000)   # I renewed it: one tap
    log["renewed"] = pg.evaluate("({ card: " + card + ", doc: " + mine + "[0] })")
    log["shots"].append(shot(pg, out, f"{dev}-05-renewed"))
    pg.reload(wait_until="load"); pg.wait_for_timeout(1500)
    doc = pg.evaluate(mine + "[0] || null") or {}
    log["after_reload"] = doc
    ok = (log["filed"]["n"] == 1 and "vehicle drawer" in log["filed"]["card"]["kicker"] and log["undone"]["n"] == 0
          and log["reloaded"]["n"] == 1 and doc.get("due") == "2027-06-30" and doc.get("renewals") and doc.get("where") == "Glovebox")
    log["result"] = "filed with Undo, renewed in one tap, kept after reload" if ok else "check the log"
