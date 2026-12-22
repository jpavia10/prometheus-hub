"""Argus's main task, walked by tools/review/place_probe.py: add two photos through the page's own form (made in the page: a picture
and a near copy of it), see them lie on the light table and be caught as duplicates, then tap a print so it rises into the lens."""

MAKE = """async () => {
  const pic = async (shift) => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 900, 700); gr.addColorStop(0, '#1b6b7a'); gr.addColorStop(1, '#f2c26b'); g.fillStyle = gr; g.fillRect(0, 0, 900, 700);
    g.fillStyle = '#20303a'; g.beginPath(); g.arc(450 + shift, 350, 220, 0, 7); g.fill(); g.fillStyle = '#e9e2cf'; g.beginPath(); g.arc(450 + shift, 350, 170, 0, 7); g.fill();
    return new Promise((r) => c.toBlob((b) => r(new File([b], 'coin' + shift + '.png', { type: 'image/png' })), 'image/png')); };
  const dt = new DataTransfer(); dt.items.add(await pic(0)); dt.items.add(await pic(6));
  const f = document.getElementById('g-form'); f.files.files = dt.files; f.caption.value = 'Morgan dollar, test pair'; f.pillar.value = 'Other';
  return dt.files.length; }"""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__argusRoom && window.ARGUS && window.ARGUS.ready)", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })"
    log["empty"] = pg.evaluate(card)
    pg.evaluate("document.getElementById('t-add').click()"); pg.wait_for_timeout(300)
    log["files"] = pg.evaluate(MAKE)
    pg.click("#g-form button[type=submit]"); pg.wait_for_function("!!(ARGUS.photos().length >= 2)", timeout=20000, polling=400)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1500)
    log["added"] = pg.evaluate("({ photos: ARGUS.photos().length, dups: ARGUS.dups().size, card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-table"))
    p = pg.evaluate("(() => { const q = window.__argusRoom.at(...window.__argusRoom.slot(1)); return { x: q[0], y: q[1] }; })()")
    pg.mouse.click(p["x"], p["y"]); pg.wait_for_timeout(1300)
    log["lens"] = pg.evaluate("({ sel: window.__argusRoom.sel(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-lens"))
