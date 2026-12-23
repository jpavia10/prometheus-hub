"""Bastion's main task, walked by tools/review/place_probe.py (second room, 22 Dec 2026): the gold button brings up the tag on the bench
with its first box ready; type what it is, how many and a date that passed last month; Pack it. The gold card says what was packed with
Undo, and Undo takes it out again exactly. Pack it again, reload: it is still there and the card asks for it as past its date. Tap
Replaced, give the new date, and see it leave the past-date list with Undo on the card."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__bastionRoom && window.BASTION_APP && document.querySelector('.place-go') && document.querySelector('#b-form'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent })"
    log["empty"] = pg.evaluate(card)
    pg.click(".place-go"); pg.wait_for_timeout(900)
    log["landed"] = pg.evaluate("() => { const f = document.querySelector('#b-form'), r = f.getBoundingClientRect(), n = f.querySelector('input[name=name]').getBoundingClientRect(), d = f.querySelector('input[name=expiry]').getBoundingClientRect(); return { tagTop: Math.round(r.top), nameBottom: Math.round(n.bottom), dateBottom: Math.round(d.bottom), focus: document.activeElement && document.activeElement.name, vh: innerHeight }; }")
    log["shots"].append(shot(pg, out, f"{dev}-04-tag"))
    def pack():
        pg.fill("#b-form input[name=name]", "Water jug, 5 gal"); pg.fill("#b-form input[name=qty]", "2"); pg.fill("#b-form input[name=expiry]", "2026-11-15")
        pg.click("#b-form .b-tag-save"); pg.wait_for_timeout(1400)
    pack()
    log["packed"] = pg.evaluate("({ card: " + card + ", items: BASTION_APP.items().map((i) => [i.name, i.qty, i.category, i.location, i.expiry]) })")
    log["shots"].append(shot(pg, out, f"{dev}-05-packed"))
    pg.click(".place-also"); pg.wait_for_timeout(700)
    log["undone"] = pg.evaluate("({ card: " + card + ", n: BASTION_APP.items().length })")
    pg.evaluate("document.querySelector('#b-form').scrollIntoView({ block: 'start' })"); pg.wait_for_timeout(300)
    pack()
    pg.reload(); pg.wait_for_function("!!(window.__bastionRoom && document.querySelector('.place-go'))", timeout=20000); pg.wait_for_timeout(1400)
    log["after_reload"] = pg.evaluate("({ card: " + card + ", n: BASTION_APP.items().length })")
    log["shots"].append(shot(pg, out, f"{dev}-06-expired"))
    pg.click(".place-go"); pg.wait_for_timeout(600)
    d = pg.locator("dialog.b-dialog[open]")
    log["dialog"] = d.count()
    d.locator("[name=expiry]").fill("2027-11-15"); d.locator("button[type=submit]").click(); pg.wait_for_timeout(1200)
    log["restocked"] = pg.evaluate("({ items: BASTION_APP.items().map((i) => i.name + ' ' + i.expiry), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-07-replaced"))
    log["result"] = "packed, undone, kept on reload, replaced in place" if (log["undone"]["n"] == 0 and log["after_reload"]["n"] == 1 and any("2027-11-15" in x for x in log["restocked"]["items"])) else "check the log"
