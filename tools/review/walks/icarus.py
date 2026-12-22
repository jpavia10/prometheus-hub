"""Icarus's main task, walked by tools/review/place_probe.py: the gold button opens the logbook under the card; with no bankroll it asks
for that one number. Save it, then log a closed trade that kept the rules and a losing one that broke them in the five boxes (what, side,
size, in, out). Each save goes back up to the painting, the trade lights on the line across the clouds and the gold card names it with
Undo. Undo takes the last one off; reload and the first is still there. Never trades."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__icarusRoom && window.ICARUS && document.querySelector('.place-go') && document.querySelector('.ic-book'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent })"
    log["start"] = pg.evaluate("({ bank: ICARUS.getBankroll(), rules: JSON.parse(localStorage.getItem('prometheus.icarus.rules') || 'null'), card: " + card + " })")
    pg.click(".place-go"); pg.wait_for_timeout(900)
    log["landed"] = pg.evaluate("() => { const b = document.querySelector('.ic-book').getBoundingClientRect(), f = document.querySelector('.ic-bank:not([hidden]) input, .ic-trade:not([hidden]) input'); const r = f && f.getBoundingClientRect(); return { bookTop: Math.round(b.top), field: f && f.name, fieldBottom: r && Math.round(r.bottom), mode: window.__icarusRoom.mode(), vh: innerHeight }; }")
    log["shots"].append(shot(pg, out, f"{dev}-04-logbook"))
    if pg.evaluate("window.__icarusRoom.mode()") == "bank":
        pg.fill(".ic-bank input[name=b]", "5000"); pg.click(".ic-bank .ic-save"); pg.wait_for_timeout(600)
        log["bank"] = pg.evaluate("({ bank: ICARUS.getBankroll(), said: window.__icarusRoom.said(), mode: window.__icarusRoom.mode() })")
    b = ".ic-trade "
    pg.fill(b + "input[name=sym]", "SPY"); pg.fill(b + "input[name=qty]", "5"); pg.fill(b + "input[name=entry]", "100"); pg.fill(b + "input[name=exit]", "103")
    pg.click(b + ".ic-more > summary"); pg.fill(b + "input[name=stop]", "99"); pg.wait_for_timeout(300)
    log["read"] = pg.evaluate("document.querySelector('.ic-read').textContent")
    pg.click(b + ".ic-wide-save"); pg.wait_for_timeout(1400)
    log["saved1"] = pg.evaluate("({ y: Math.round(scrollY), geo: window.__icarusRoom.geo(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-saved"))
    pg.evaluate("window.__icarusRoom.openLog('trade')"); pg.wait_for_timeout(700)
    pg.fill(b + "input[name=sym]", "QQQ"); pg.fill(b + "input[name=qty]", "10"); pg.fill(b + "input[name=entry]", "50"); pg.fill(b + "input[name=exit]", "47")
    pg.click(b + ".ic-seg label:has(input[value=no])"); pg.click(b + ".ic-wide-save"); pg.wait_for_timeout(1400)
    log["saved2"] = pg.evaluate("({ geo: window.__icarusRoom.geo(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-06-broke"))
    pg.click(".place-also"); pg.wait_for_timeout(700)
    log["undo"] = pg.evaluate("({ n: ICARUS.getTrades().length, said: window.__icarusRoom.said(), card: " + card + " })")
    pg.reload(); pg.wait_for_function("!!(window.__icarusRoom && document.querySelector('.ic-book'))", timeout=20000); pg.wait_for_timeout(1200)
    log["reload"] = pg.evaluate("({ n: ICARUS.getTrades().length, bank: ICARUS.getBankroll(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-07-reload"))
    ok = log["reload"]["n"] == 1 and len(log["saved2"]["geo"]) == 2 and log["undo"]["n"] == 1
    log["result"] = "bankroll, two trades on the line, Undo took the second off, the first survived a reload" if ok else "check the log"
