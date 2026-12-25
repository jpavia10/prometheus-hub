"""Polis's main task, walked by tools/review/place_probe.py (22 Dec 2026, second room): the gold card is the property tax check that is
past due. Press "Mark it done": the watch moves to its next installment date (April 10) and the page under the card says so, with Undo.
Undo puts it back exactly; mark it done again; reload: it is still done. Then open "What to do" for it (steps and the county's pages, in
the room), close it, and add a watch with the two-field form."""


import json


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__polisRoom && window.POLIS && window.POLIS.save && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent })"
    tax = "(() => { const w = window.POLIS.data().watches.find((x) => /property tax/i.test(x.title)); return w ? JSON.stringify(w) : null; })()"
    case = "(() => { const c = document.querySelector('[data-po-case]'); return { hidden: c.hidden, said: (c.querySelector('.po-case-said span') || {}).textContent || '', steps: c.querySelectorAll('.po-steps li').length, links: [...c.querySelectorAll('.po-case-links a')].map((a) => a.href), top: Math.round(c.getBoundingClientRect().top) }; })()"
    log["start"] = pg.evaluate("({ card: " + card + ", tax: " + tax + " })")
    before = log["start"]["tax"]
    pg.click(".place-go"); pg.wait_for_timeout(900)                       # Mark it done
    log["done"] = pg.evaluate("({ card: " + card + ", tax: " + tax + ", case: " + case + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-done"))
    pg.click(".po-case-said button"); pg.wait_for_timeout(600)          # Undo
    log["undone"] = pg.evaluate("({ same: " + tax + " === " + json.dumps(before) + ", card: " + card + " })") if before else None
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(500)
    pg.click(".place-go"); pg.wait_for_timeout(700)                       # Mark it done again
    pg.reload(); pg.wait_for_function("!!(window.__polisRoom && document.querySelector('.place-go'))", timeout=20000); pg.wait_for_timeout(1200)
    log["after_reload"] = pg.evaluate("({ card: " + card + ", tax: " + tax + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-reloaded"))
    pg.evaluate("(() => { const id = window.POLIS.data().watches.find((x) => /property tax/i.test(x.title)).id; window.__polisRoom.openCase(id); })()"); pg.wait_for_timeout(900)
    log["what_to_do"] = pg.evaluate(case)
    log["shots"].append(shot(pg, out, f"{dev}-06-what-to-do"))
    pg.click(".po-case-close"); pg.wait_for_timeout(400)
    log["closed"] = pg.evaluate("document.querySelector('[data-po-case]').hidden")
    f = pg.locator("#po-wform")
    f.locator("[name=title]").fill("Walk check: fence permit")
    f.locator("[name=due]").fill("2027-01-15")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(600)
    log["added"] = pg.evaluate("window.POLIS.data().watches.some((w) => w.title === 'Walk check: fence permit' && w.due === '2027-01-15')")
    d, r = log["done"]["tax"], log["after_reload"]["tax"]
    ok = bool(d and '"2027-04-10"' in d and r and '"2027-04-10"' in r and log["undone"] and log["undone"]["same"] and log["what_to_do"]["steps"] >= 3 and log["closed"] and log["added"])
    log["result"] = "marked done, undone exactly, done again, kept after reload; what to do opens in the room" if ok else "check the log"
