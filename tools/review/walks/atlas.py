"""Atlas's main task, walked by tools/review/place_probe.py: the gold button opens the pay book under it; pick every two weeks, your last
payday and take-home; save. The page goes back up to the sphere, whose ring shows the paydays, and the gold card says the next pay with
Undo. Reload: the book lists the paydays ahead. Add a stub in two lines and see it checked against the usual take-home; Undo takes it
back. Then a work date inside a week lights its lantern and turns the card to it."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__atlasRoom && window.ATLAS && document.querySelector('.place-go') && document.querySelector('.a-book'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent })"
    log["empty"] = pg.evaluate(card)
    pg.click(".place-go"); pg.wait_for_timeout(1000)
    log["landed"] = pg.evaluate("() => { const b = document.querySelector('.a-book').getBoundingClientRect(), t = document.querySelector('.a-b-title').getBoundingClientRect(), f = document.querySelector('.a-book input[name=anchor]').getBoundingClientRect(); return { mode: window.__atlasRoom.mode(), bookTop: Math.round(b.top), titleTop: Math.round(t.top), firstFieldBottom: Math.round(f.bottom), vh: innerHeight }; }")
    log["shots"].append(shot(pg, out, f"{dev}-04-book"))
    pg.click(".a-chip:has(input[value=biweekly])")
    pg.fill(".a-book input[name=anchor]", "2026-12-11"); pg.fill(".a-book input[name=net]", "2140.55")
    pg.click(".a-book .a-b-save"); pg.wait_for_timeout(1600)
    log["schedule"] = pg.evaluate("({ y: Math.round(scrollY), next: ATLAS.data().next.slice(0, 3).map((p) => p.date + (p.moved ? ' moved from ' + p.scheduled : '')), card: " + card + ", mode: window.__atlasRoom.mode() })")
    log["shots"].append(shot(pg, out, f"{dev}-05-next-pay"))
    pg.reload(); pg.wait_for_function("!!(window.__atlasRoom && document.querySelector('.a-book'))", timeout=20000); pg.wait_for_timeout(1000)
    log["after_reload"] = pg.evaluate("({ mode: window.__atlasRoom.mode(), rows: [...document.querySelectorAll('.a-b-ledger li')].map((l) => l.textContent).slice(0, 3), pay: JSON.parse(localStorage.getItem('prometheus.atlas.pay')) })")
    pg.evaluate("document.querySelector('.a-book-slot').scrollIntoView({ block: 'start' })"); pg.wait_for_timeout(400)
    log["shots"].append(shot(pg, out, f"{dev}-06-ahead"))
    pg.click(".a-book .a-b-links .a-b-save"); pg.wait_for_timeout(600)
    pg.fill(".a-book input[name=net]", "2201.10"); pg.fill(".a-book input[name=gross]", "2890")
    pg.click(".a-book .a-b-save"); pg.wait_for_timeout(1400)
    log["stub"] = pg.evaluate("({ card: " + card + ", said: (document.querySelector('.a-b-said') || {}).textContent, stubs: JSON.parse(localStorage.getItem('prometheus.atlas.stubs') || '[]').length })")
    log["shots"].append(shot(pg, out, f"{dev}-07-stub"))
    pg.click(".place-also"); pg.wait_for_timeout(600)
    log["undo"] = pg.evaluate("({ stubs: JSON.parse(localStorage.getItem('prometheus.atlas.stubs') || '[]').length, mode: window.__atlasRoom.mode() })")
    pg.evaluate("PK.reveal(document.querySelector('#a-date'))"); pg.wait_for_timeout(500)   # on a phone the work dates sit behind their tab
    d = pg.locator("#a-date")
    d.locator("[name=title]").fill("Open enrollment closes"); d.locator("[name=kind]").select_option("benefits")
    d.locator("[name=date]").fill(pg.evaluate("(() => { const x = new Date(); x.setDate(x.getDate() + 3); return x.toISOString().slice(0, 10); })()"))
    d.locator("button[type=submit]").click(); pg.wait_for_timeout(600)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["work_date"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-08-lantern"))
    log["result"] = "pay book, stub with undo and work date shown" if log["schedule"]["next"] and log["undo"]["stubs"] == 0 and "enrollment" in log["work_date"]["title"].lower() else "check the log"
