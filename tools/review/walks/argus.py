"""Argus's main task, walked by tools/review/place_probe.py: the gold button opens the light table under it (and the phone's picker);
choose two photos (made in the page: a picture and a near copy of it), see them laid out as prints, Cancel, choose again, add a caption
and Add. The page goes back up to the painted table, where they lie as prints, the first rises into the lens, and the gold card says
what was added with Undo. Reload: still there. Add one more and Undo it: the album is back to two. Then tap a print."""

MAKE = """async (n) => {
  const pic = async (shift) => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 900, 700); gr.addColorStop(0, '#1b6b7a'); gr.addColorStop(1, '#f2c26b'); g.fillStyle = gr; g.fillRect(0, 0, 900, 700);
    g.fillStyle = '#20303a'; g.beginPath(); g.arc(450 + shift, 350, 220, 0, 7); g.fill(); g.fillStyle = '#e9e2cf'; g.beginPath(); g.arc(450 + shift, 350, 170, 0, 7); g.fill();
    return new Promise((r) => c.toBlob((b) => r(new File([b], 'coin' + shift + '.png', { type: 'image/png' })), 'image/png')); };
  const dt = new DataTransfer(); for (let k = 0; k < n; k++) dt.items.add(await pic(k * 6));
  const f = document.querySelector('.a-light input.a-l-file'); f.files = dt.files; f.dispatchEvent(new Event('change', { bubbles: true }));
  return dt.files.length; }"""

CARD = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent })"


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__argusRoom && window.ARGUS && window.ARGUS.ready && document.querySelector('.a-light'))", timeout=20000, polling=400)
    log["empty"] = pg.evaluate(CARD)
    pg.click(".place-go"); pg.wait_for_timeout(900)
    log["landed"] = pg.evaluate("() => { const t = document.querySelector('.a-light').getBoundingClientRect(), c = document.querySelector('.a-l-choose').getBoundingClientRect(); return { y: Math.round(scrollY), trayTop: Math.round(t.top), chooseBottom: Math.round(c.bottom), vh: innerHeight }; }")
    log["shots"].append(shot(pg, out, f"{dev}-04-tray"))
    log["files"] = pg.evaluate(MAKE, 2); pg.wait_for_timeout(600)
    log["chosen"] = pg.evaluate("({ prints: document.querySelectorAll('.a-l-prints li').length, add: document.querySelector('.a-l-add').textContent })")
    pg.click(".a-l-cancel"); pg.wait_for_timeout(300)
    log["cancel"] = pg.evaluate("({ readyHidden: document.querySelector('.a-l-ready').hidden, photos: ARGUS.photos().length })")
    pg.evaluate(MAKE, 2); pg.wait_for_timeout(600)
    pg.fill(".a-light input[type=text]", "Morgan dollar, test pair")
    log["shots"].append(shot(pg, out, f"{dev}-05-chosen"))
    pg.click(".a-l-add"); pg.wait_for_function("!!(ARGUS.photos().length >= 2)", timeout=20000, polling=400); pg.wait_for_timeout(1800)
    log["added"] = pg.evaluate("({ y: Math.round(scrollY), photos: ARGUS.photos().length, dups: ARGUS.dups().size, sel: window.__argusRoom.sel(), said: window.__argusRoom.said(), card: " + CARD + " })")
    log["shots"].append(shot(pg, out, f"{dev}-06-table"))
    pg.reload(); pg.wait_for_function("!!(window.__argusRoom && window.ARGUS && window.ARGUS.ready)", timeout=20000, polling=400); pg.wait_for_timeout(1200)
    log["after_reload"] = pg.evaluate("({ photos: ARGUS.photos().length, card: " + CARD + " })")
    pg.evaluate("document.querySelector('.a-light').scrollIntoView({ block: 'start' })"); pg.evaluate(MAKE, 1); pg.wait_for_timeout(500)
    pg.click(".a-l-add"); pg.wait_for_function("!!(ARGUS.photos().length >= 3)", timeout=20000, polling=400); pg.wait_for_timeout(1200)
    log["third"] = pg.evaluate("({ photos: ARGUS.photos().length, card: " + CARD + " })")
    pg.click(".place-also"); pg.wait_for_function("!!(ARGUS.photos().length === 2)", timeout=20000, polling=400); pg.wait_for_timeout(600)
    log["undo"] = pg.evaluate("({ photos: ARGUS.photos().length, said: window.__argusRoom.said(), card: " + CARD + " })")
    log["shots"].append(shot(pg, out, f"{dev}-07-undo"))
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(900)
    p = pg.evaluate("(() => { const q = window.__argusRoom.at(...window.__argusRoom.slot(1)); return { x: q[0], y: q[1] }; })()")
    pg.mouse.click(p["x"], p["y"]); pg.wait_for_timeout(1300)
    log["lens"] = pg.evaluate("({ sel: window.__argusRoom.sel(), card: " + CARD + " })")
    log["shots"].append(shot(pg, out, f"{dev}-08-lens"))
