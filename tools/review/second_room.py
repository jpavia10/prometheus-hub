"""The second room: what opens behind a pillar's gold button, measured on Joseph's phone (Galaxy S24 Ultra, 384 x 832).

    python3 tools/review/second_room.py --root . --out OUT [--pillars odyssey,hearth] [--seed] [--desktop]

For each pillar: opens pillars/<id>/ (city intro skipped), photographs the first screen, presses the gold button (.place-go) and
photographs where it lands, then measures that landing:
  - land:   the route, the scroll, the element at the top of the view under the bars, whether a field is in view and not under a bar
  - spill:  form controls whose box runs past their form or over the next control (date boxes on a phone)
  - squeeze: text of 25+ characters set in a column narrower than 100 px
  - high:   the page height in phone screens, and each tab panel's height when its tab is open
  - words:  build notes ("Gemini", "GEM-", "scored by"), "the owner", "his/he" in visible text
  - order:  the shelves' titles in order (where "Worth knowing" sits)
  - small text (< 13 px) and small targets (< 44 px) in the landing screen
Writes OUT/report.json and OUT/<id>/*.png. Screenshots come only from the running code.
"""
import argparse, functools, http.server, json, os, socketserver, threading, time

LONG = "window.__long = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}"
WEIGHT = """() => { const r = performance.getEntriesByType('resource'), k = (f) => Math.round(r.filter(f).reduce((a, e) => a + (e.encodedBodySize || e.transferSize || 0), 0) / 1024);
  return { js_kb: k((e) => /\\.m?js(\\?|$)/.test(e.name)), img_kb: k((e) => /\\.(webp|png|jpe?g|avif|gif)(\\?|$)/.test(e.name)), all_kb: k(() => true), long_ms: (window.__long || []).reduce((a, b) => a + b, 0), longest_ms: Math.max(0, ...(window.__long || [])) }; }"""
SKIP_INTRO = "try { sessionStorage.setItem('prom.deck.boot','1'); sessionStorage.setItem('prometheus.splash.seen.v1','1'); sessionStorage.setItem('prom.deck.opened','1'); } catch (e) {}"
ORDER = "odyssey athenaeum hearth kairos games piano garage records hermes apollo selling polis argus bastion atlas aegis foundry observatory aether quartermaster icarus forge".split()

MEASURE = r"""() => {
  const H = innerHeight, vis = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[hidden]'); };
  const name = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  let cover = 0; for (const el of document.querySelectorAll('.bar, main > .tabs, .tabs')) { if (!vis(el)) continue; const s = getComputedStyle(el), r = el.getBoundingClientRect(); if ((s.position === 'fixed' || s.position === 'sticky') && r.top < 160) cover = Math.max(cover, r.bottom); }
  const out = { url: location.pathname + location.hash, y: Math.round(scrollY), pageScreens: +(document.documentElement.scrollHeight / H).toFixed(1), cover: Math.round(cover) };
  const top = document.elementFromPoint(innerWidth / 2, Math.min(H - 10, cover + 12)); out.topEl = top ? name(top) + ' "' + (top.textContent || '').trim().slice(0, 50) + '"' : null;
  const f = [...document.querySelectorAll('#app input:not([type=hidden]):not([type=search]), #app select, #app textarea')].filter(vis);
  const inView = f.filter((e) => { const r = e.getBoundingClientRect(); return r.top >= cover - 2 && r.bottom <= H; });
  out.fieldsInView = inView.length; const under = f.filter((e) => { const r = e.getBoundingClientRect(); return r.top < cover && r.bottom > 0; }); out.fieldsUnderBar = under.map(name).slice(0, 4);
  const spill = [];
  for (const e of f) { const r = e.getBoundingClientRect(), box = e.closest('form, fieldset, .glass, section, .card'); if (box) { const b = box.getBoundingClientRect(); if (r.right > b.right + 1 || r.left < b.left - 1) spill.push([name(e), e.type || '', Math.round(r.width), 'past ' + name(box)]); }
    const sib = e.closest('label') || e; let nx = sib.nextElementSibling; if (nx && vis(nx)) { const q = nx.getBoundingClientRect(); if (q.top < r.bottom - 2 && q.left < r.right - 2 && q.right > r.left + 2 && q.bottom > r.top + 2 && !nx.contains(e)) spill.push([name(e), e.type || '', Math.round(r.width), 'over ' + name(nx)]); } }
  if (document.documentElement.scrollWidth > innerWidth + 1) spill.push(['page', '', document.documentElement.scrollWidth, 'wider than the screen']);
  out.spill = spill.slice(0, 12);
  const sq = [], seen = new Set();
  for (const el of document.querySelectorAll('#app *')) { if (!vis(el)) continue; const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(); if (own.length < 25) continue; const r = el.getBoundingClientRect(); if (r.width < 100) { const k = name(el); if (!seen.has(k)) { seen.add(k); sq.push([k, Math.round(r.width), own.slice(0, 40)]); } } }
  out.squeeze = sq.slice(0, 12);
  const txt = document.body.innerText; const words = [];
  for (const [re, w] of [[/Gemini/g, 'Gemini'], [/[A-Z]{3}-(GEM|MUS|GPT|CAR)-\d+/g, 'task id'], [/scored by/gi, 'scored by'], [/the owner/gi, 'the owner'], [/\b(he|his|him)\b/g, 'he/his'], [/\.(json|csv|js)\b/g, 'file format'], [/Claude/g, 'Claude']]) { const m = txt.match(re); if (m) words.push([w, m.length]); }
  out.words = words;
  out.shelves = [...document.querySelectorAll('.place-shelf h2')].map((e) => e.textContent.trim());
  out.tabs = [...document.querySelectorAll('#app [role=tab], #app .tab')].filter(vis).map((e) => e.textContent.trim().slice(0, 24));
  const small = [], tiny = []; const s2 = new Set();
  for (const el of document.querySelectorAll('body *')) { if (!vis(el)) continue; const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1); if (own) { const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 12.9 && !el.closest('[aria-hidden=true]')) { const k = name(el); if (!s2.has(k)) { s2.add(k); small.push([k, fs]); } } }
    if (el.matches('button, a[href], input:not([type=hidden]), select, summary, [role=tab]') && (r.width < 43.5 || r.height < 43.5) && !el.closest('p')) { const k = 't' + name(el); if (!s2.has(k)) { s2.add(k); tiny.push([name(el), Math.round(r.width), Math.round(r.height), (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)]); } } }
  out.small = small.slice(0, 10); out.tiny = tiny.slice(0, 10);
  return out;
}"""


def serve(root):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); h.log_message = lambda *a: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_address[1]


def visit(b, port, pid, out, view):
    ctx = b.new_context(viewport=view, has_touch=view["width"] < 600, is_mobile=view["width"] < 600, device_scale_factor=1, timezone_id="America/Los_Angeles", locale="en-US")
    ctx.add_init_script(SKIP_INTRO); ctx.add_init_script(LONG); pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    t0 = time.time(); pg.goto(f"http://127.0.0.1:{port}/pillars/{pid}/", wait_until="load", timeout=60000); r = {"load_s": round(time.time() - t0, 2)}
    pg.wait_for_timeout(3000); pg.screenshot(path=os.path.join(out, "1-first.png"))
    r["first"] = pg.evaluate(MEASURE); r["weight"] = pg.evaluate(WEIGHT)
    go = pg.query_selector(".place-go")
    if go:
        r["gold"] = go.inner_text().strip()
        try: r["goldTitle"] = pg.inner_text(".place-title").strip()
        except Exception: pass
        go.click(); pg.wait_for_timeout(2600); pg.screenshot(path=os.path.join(out, "2-gold.png"))
        r["land"] = pg.evaluate(MEASURE)
        pg.evaluate("scrollBy(0, innerHeight * .85)"); pg.wait_for_timeout(500); pg.screenshot(path=os.path.join(out, "3-below.png"))
    else: r["gold"] = None
    r["errors"] = errs; ctx.close(); return r


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--root", default="."); ap.add_argument("--out", required=True); ap.add_argument("--pillars", default=",".join(ORDER)); ap.add_argument("--desktop", action="store_true"); ap.add_argument("--home", action="store_true", help="also weigh the home page")
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    from playwright.sync_api import sync_playwright
    rep = {"taken": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "pillars": {}}
    view = {"width": 1440, "height": 900} if a.desktop else {"width": 384, "height": 832}
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"]); port = serve(os.path.abspath(a.root))
        if a.home:
            ctx = b.new_context(viewport=view, has_touch=view["width"] < 600, is_mobile=view["width"] < 600, timezone_id="America/Los_Angeles"); ctx.add_init_script(SKIP_INTRO); ctx.add_init_script(LONG); pg = ctx.new_page()
            t0 = time.time(); pg.goto(f"http://127.0.0.1:{port}/", wait_until="load", timeout=60000); lt = round(time.time() - t0, 2); pg.wait_for_timeout(6000)
            os.makedirs(os.path.join(a.out, "home"), exist_ok=True); pg.screenshot(path=os.path.join(a.out, "home", "1-first.png"))
            rep["home"] = {"load_s": lt, "weight": pg.evaluate(WEIGHT), "pictures": pg.evaluate("() => performance.getEntriesByType('resource').filter((e) => /\\.(webp|png|jpe?g|avif)(\\?|$)/.test(e.name)).map((e) => [e.name.replace(location.origin, ''), Math.round((e.encodedBodySize || e.transferSize || 0) / 1024), Math.round(e.startTime)]).sort((a, b) => b[1] - a[1]).slice(0, 40)")}; print("home", rep["home"], flush=True); ctx.close()
        for pid in [x for x in a.pillars.split(",") if x]:
            od = os.path.join(a.out, pid); os.makedirs(od, exist_ok=True)
            try: rep["pillars"][pid] = visit(b, port, pid, od, view)
            except Exception as e: rep["pillars"][pid] = {"fail": str(e)[:300]}
            print(pid, json.dumps(rep["pillars"][pid].get("land") or rep["pillars"][pid])[:900], flush=True)
        b.close()
    json.dump(rep, open(os.path.join(a.out, "report.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
