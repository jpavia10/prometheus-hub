"""Aegis's main task, walked by tools/review/place_probe.py (second room, 22 Dec 2026): the gold button opens the plaque under it; pick
Home, type the insurer, a renewal within a month and the premium; open More for the deductible and the personal-property limit; put it
on the bridge. The page goes back up to the bridge, the lamp lights and the gold card says what was saved with Undo. Undo takes it off
exactly; save again, reload and it is still there. Change it (the same plaque, filled in), cancel; log a claim in three fields; then the
card turns to the renewal and Renewed moves it on a year."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__aegisRoom && window.AEGIS && document.querySelector('.place-go') && document.querySelector('.g-plaque'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent, y: Math.round(scrollY) })"
    pols = "JSON.parse(localStorage.getItem('prometheus.aegis.policies') || '[]')"
    log["empty"] = pg.evaluate(card)
    soon = pg.evaluate("(() => { const x = new Date(); x.setDate(x.getDate() + 12); return x.toISOString().slice(0, 10); })()")
    pg.click(".place-go"); pg.wait_for_timeout(900)   # Add a policy, the empty bridge's gold button
    log["landed"] = pg.evaluate("() => { const p = document.querySelector('.g-plaque').getBoundingClientRect(), s = document.querySelector('.g-form [type=submit]').getBoundingClientRect(); return { plaqueTop: Math.round(p.top), saveBottom: Math.round(s.bottom), vh: innerHeight, fields: [...document.querySelectorAll('.g-form:not([hidden]) > * input, .g-form:not([hidden]) > * select, .g-form:not([hidden]) > input')].filter((x) => x.offsetParent && !x.closest('details')).length }; }")
    log["shots"].append(shot(pg, out, f"{dev}-04-plaque"))
    f = pg.locator(".g-form[data-form=policy]")
    f.locator("label.g-chip:has(input[value=home])").click()
    f.locator("[name=carrier]").fill("Mercury"); f.locator("[name=renews]").fill(soon)
    f.locator("[name=premium]").fill("1840"); f.locator("[name=every]").select_option("year")
    f.locator(".g-more > summary").click(); pg.wait_for_timeout(200)
    f.locator("[name=deductible]").fill("2500"); f.locator("[name=contents]").fill("150000"); f.locator("[name=covers]").fill("the house")
    log["shots"].append(shot(pg, out, f"{dev}-05-filled"))
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(1500)
    log["saved"] = pg.evaluate("({ card: " + card + ", said: (document.querySelector('.g-said') || {}).textContent, sel: window.__aegisRoom.sel(), n: " + pols + ".length })")
    log["shots"].append(shot(pg, out, f"{dev}-06-on-the-bridge"))
    pg.click(".place-also"); pg.wait_for_timeout(600)   # Undo
    log["undo"] = pg.evaluate("({ n: " + pols + ".length, card: " + card + " })")
    pg.click(".place-go"); pg.wait_for_timeout(700)
    f.locator("label.g-chip:has(input[value=home])").click(); f.locator("[name=carrier]").fill("Mercury"); f.locator("[name=renews]").fill(soon)
    f.locator("[name=premium]").fill("1840"); f.locator("[name=every]").select_option("year"); f.locator("button[type=submit]").click(); pg.wait_for_timeout(900)
    pg.reload(); pg.wait_for_function("!!(window.__aegisRoom && document.querySelector('.g-plaque'))", timeout=20000); pg.wait_for_timeout(1200)
    log["after_reload"] = pg.evaluate("({ n: " + pols + ".length, card: " + card + ", shut: document.querySelector('.g-plaque').classList.contains('g-shut') })")
    log["shots"].append(shot(pg, out, f"{dev}-07-reloaded"))
    # change it, then cancel: nothing moves
    pid = pg.evaluate(pols + "[0].id")
    pg.evaluate(f"window.__aegisRoom.openDesk('policy', '{pid}')"); pg.wait_for_timeout(500)
    f.locator("[name=premium]").fill("9999"); pg.click(".g-form[data-form=policy] .g-cancel"); pg.wait_for_timeout(600)
    log["cancel"] = pg.evaluate("({ premium: " + pols + "[0].premium, said: (document.querySelector('.g-said') || {}).textContent })")
    # a claim in three fields
    pg.evaluate("window.__aegisRoom.openDesk('claim')"); pg.wait_for_timeout(500)
    c = pg.locator(".g-form[data-form=claim]")
    c.locator("[name=what]").fill("Hail on the roof"); c.locator("button[type=submit]").click(); pg.wait_for_timeout(1200)
    log["claim"] = pg.evaluate("({ card: " + card + ", claims: JSON.parse(localStorage.getItem('prometheus.aegis.claims') || '[]').map((x) => [x.what, x.status, x.policy ? 'linked' : 'none']) })")
    log["shots"].append(shot(pg, out, f"{dev}-08-claim"))
    log["result"] = "added, undone, re-added, kept after reload, cancel left it alone, claim logged" if (log["saved"]["n"] == 1 and log["undo"]["n"] == 0 and log["after_reload"]["n"] == 1 and log["cancel"]["premium"] == 1840 and log["claim"]["claims"]) else "check the log"
