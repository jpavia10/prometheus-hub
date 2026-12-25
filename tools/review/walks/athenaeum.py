"""Athenaeum's main task, walked by tools/review/place_probe.py."""


def walk(pg, out, dev, log, shot):
    """The main task: bring an idea down from its constellation, open it, go back to the room, walk among the stars, keep a new idea."""
    pg.wait_for_function("window.__athRoom && window.__athRoom.map().length > 0", timeout=20000)
    m = pg.evaluate("""() => { const R = window.__athRoom, vh = innerHeight; for (const [k, f] of R.map().entries()) for (const s of f.fig.stars) { const p = R.at(s[0], s[1]); if (p && p[1] > 90 && p[1] < vh * 0.5 && p[0] > 20 && p[0] < innerWidth - 20) return { k, x: p[0], y: p[1], name: f.group.name, n: R.map().length }; } return null; }""")
    log["figure"] = m
    if not m: log["fail"] = "no constellation within reach on the first screen"; return
    pg.mouse.click(m["x"], m["y"]); pg.wait_for_timeout(1400)
    log["after_tap"] = pg.evaluate("({ kicker: (document.querySelector('.place-kicker') || {}).textContent, title: (document.querySelector('.place-title') || {}).textContent, book: (window.__athRoom.current() || {}).title })")
    log["shots"].append(shot(pg, out, f"{dev}-04-constellation"))
    pg.click(".place-go"); pg.wait_for_timeout(1500)
    log["opened"] = pg.evaluate("({ hash: location.hash, h2: (document.querySelector('.ath-sheet:not([hidden]) h2') || {}).textContent, room: document.body.classList.contains('ath-room'), tool: document.body.classList.contains('ath'), snap: (document.querySelector('.ath-sheet') || {}).dataset.snap, h2y: Math.round(((document.querySelector('.ath-sheet:not([hidden]) h2') || { getBoundingClientRect: () => ({ top: -1 }) }).getBoundingClientRect()).top), stand: [...document.querySelectorAll('.ath-stand button')].map((b) => b.textContent + (b.classList.contains('on') ? '*' : '')), write: !!document.querySelector('.ath-spine li.next textarea') })")
    pg.evaluate("document.querySelector('.ath-sheet .ath-body').scrollTo(0, 900)"); pg.wait_for_timeout(300)
    log["shots"].append(shot(pg, out, f"{dev}-05b-idea-lower"))
    log["shots"].append(shot(pg, out, f"{dev}-05-idea"))
    pg.go_back(); pg.wait_for_timeout(900)
    log["back"] = pg.evaluate("({ hash: location.hash, room: document.body.classList.contains('ath-room'), kicker: (document.querySelector('.place-kicker') || {}).textContent })")
    pg.click('.ath-door[data-door="sky"]'); pg.wait_for_timeout(2200)
    log["sky"] = pg.evaluate("({ hash: location.hash, mode: document.body.dataset.mode, tool: document.body.classList.contains('ath'), tab: (document.querySelector('.ath-modes [aria-selected=true]') || {}).textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-06-sky"))
    pg.click("#ath-room"); pg.wait_for_timeout(900)
    log["room_again"] = pg.evaluate("({ hash: location.hash, room: document.body.classList.contains('ath-room') })")
    before = pg.evaluate("JSON.parse(localStorage.getItem('prometheus.athenaeum.ideas') || '[]').length")
    pg.click('.ath-door[data-door="new"]'); pg.wait_for_selector(".ath-form input[name=title]", timeout=8000)
    pg.fill(".ath-form input[name=title]", "Probe: a lamp that follows the reader"); pg.fill(".ath-form textarea[name=body]", "A reading lamp that turns its light to the page being read.")
    log["shots"].append(shot(pg, out, f"{dev}-07-capture"))
    pg.click(".ath-form button[type=submit]"); pg.wait_for_timeout(1200)
    log["captured"] = pg.evaluate("(b) => { const l = JSON.parse(localStorage.getItem('prometheus.athenaeum.ideas') || '[]'); return { added: l.length - b, last: (l[l.length - 1] || {}).title, hash: location.hash, toast: (document.querySelector('.toast') || {}).textContent || '', undo: !!document.querySelector('.toast button') }; }", before)
    log["shots"].append(shot(pg, out, f"{dev}-07b-kept"))
    log["kept_group"] = pg.evaluate("() => { const e = document.querySelector('.ath-sheet:not([hidden]) .ath-eyebrow'); const s = e && e.querySelector('select'); return { text: e ? e.textContent.slice(0, 80) : null, guess: !!s, options: s ? s.options.length : 0, meta: !!document.querySelector('.ath-sheet:not([hidden]) .ath-meta'), kw: [...document.querySelectorAll('.ath-sheet:not([hidden]) .ath-kw')].filter((x) => x.offsetParent).length }; }")
    pg.reload(wait_until="load"); pg.wait_for_function("window.__ath && window.__ath.ready", timeout=20000); pg.wait_for_timeout(900)
    log["after_reload"] = pg.evaluate("({ hash: location.hash, h2: (document.querySelector('.ath-sheet:not([hidden]) h2') || {}).textContent, kept: JSON.parse(localStorage.getItem('prometheus.athenaeum.ideas') || '[]').some((i) => i.title === 'Probe: a lamp that follows the reader') })")
    pg.go_back(); pg.wait_for_timeout(900)
    log["room_last"] = pg.evaluate("({ room: document.body.classList.contains('ath-room'), kicker: (document.querySelector('.place-kicker') || {}).textContent, title: (document.querySelector('.place-title') || {}).textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-08-room-after"))
