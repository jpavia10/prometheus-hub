#!/usr/bin/env python3
"""Emulated input-latency and behaviour checks for the Grok interaction-lab demos.

Everything here is EMULATED: headless Google Chrome driven by Playwright, viewport and touch emulation,
optional CDP CPU throttling (4x on the mobile profiles, as in V4.1 section 11.4). It is not a physical
Galaxy S24 Ultra or a physical 45-inch OLED. Latency is event timestamp -> next frame presented (rAF
then a message-channel tick) as recorded inside each demo, plus the browser Event Timing API.

Usage:
  python3 measure.py --base http://localhost:8765/docs/agents/grok/labs/interaction/ --out /path/to/out
Serve the repo root first, e.g.  python3 -m http.server 8765  (from the repository root).
Requires: pip install playwright, and Google Chrome (--chrome) or a Playwright-installed Chromium.
"""
import argparse, asyncio, json, math, os, time
from playwright.async_api import async_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--base', default='http://localhost:8765/docs/agents/grok/labs/interaction/')
ap.add_argument('--out', default='./out')
ap.add_argument('--chrome', default='/usr/bin/google-chrome')
ap.add_argument('--only', default='')
args = ap.parse_args()
os.makedirs(os.path.join(args.out, 'screens'), exist_ok=True)

PROFILES = [
    dict(id='portrait-390x844', w=390, h=844, touch=True, dpr=2, cpu=4),
    dict(id='landscape-844x390', w=844, h=390, touch=True, dpr=2, cpu=4),
    dict(id='ultrawide-3440x1440', w=3440, h=1440, touch=False, dpr=1, cpu=1),
]
DEMOS = ['artifact', 'door', 'passage', 'poi']
INIT = """
window.__et=[];
try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){window.__et.push({n:e.name,d:e.duration,s:e.processingStart-e.startTime});});}).observe({type:'event',durationThreshold:16,buffered:true});}catch(e){}
"""

def p95(a):
    if not a: return None
    s = sorted(a); k = math.ceil(0.95 * len(s)) - 1
    return round(s[k], 1)
def pct(a, q):
    if not a: return None
    s = sorted(a); k = max(0, math.ceil(q * len(s)) - 1)
    return round(s[k], 1)

class Rig:
    def __init__(self, page, ctx, prof):
        self.page, self.ctx, self.prof = page, ctx, prof
        self.cdp = None
    async def start(self):
        self.cdp = await self.ctx.new_cdp_session(self.page)
        if self.prof['cpu'] > 1:
            await self.cdp.send('Emulation.setCPUThrottlingRate', {'rate': self.prof['cpu']})
    async def drag(self, pts, gap=16):
        pg = self.page
        if self.prof['touch']:
            x, y = pts[0]
            await self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
            for x, y in pts[1:]:
                await pg.wait_for_timeout(gap)
                await self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
            await self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            await pg.mouse.move(*pts[0]); await pg.mouse.down()
            for x, y in pts[1:]:
                await pg.wait_for_timeout(gap); await pg.mouse.move(x, y)
            await pg.mouse.up()
    async def tap(self, selector):
        loc = self.page.locator(selector).first
        if self.prof['touch']: await loc.tap()
        else: await loc.click()
    async def key(self, k, n=1, gap=40):
        for _ in range(n):
            await self.page.keyboard.press(k); await self.page.wait_for_timeout(gap)

def arc(cx, cy, r, a0, a1, n):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

async def box(page, sel):
    b = await page.locator(sel).first.bounding_box()
    return b

async def run_artifact(rig, rec):
    pg = rig.page
    b = await box(pg, '#stage')
    cx, cy, R = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2, b['width'] / 2
    for rep in range(3):
        await rig.drag(arc(cx, cy, R * 0.55, 0, 300, 30))
        await rig.drag(arc(cx, cy, R * 0.8, 200, 20, 24))
    await pg.focus('#stage')
    await rig.key('ArrowDown', 8); await rig.key('ArrowRight', 8); await rig.key('BracketRight', 4); await rig.key('Equal', 4)
    await rig.key('ArrowDown', 6)
    await pg.wait_for_timeout(1200)
    rec['found_by_keyboard_or_drag'] = await pg.evaluate('window.__demo.state.found')
    await pg.screenshot(path=os.path.join(args.out, 'screens', 'artifact_' + rig.prof['id'] + '.png'))
    await rig.tap('#flat'); await rig.tap('#rake'); await rig.tap('#hint')
    await pg.wait_for_timeout(700)
    await pg.screenshot(path=os.path.join(args.out, 'screens', 'artifact-hint_' + rig.prof['id'] + '.png'))

async def run_door(rig, rec):
    pg = rig.page
    geo = await pg.evaluate("""()=>{const s=document.getElementById('svg');const m=s.getScreenCTM();return {a:m.a,e:m.e,f:m.f,d:m.d}}""")
    def P(x, y): return (geo['a'] * x + geo['e'], geo['d'] * y + geo['f'])
    cx, cy = P(500, 700)
    for r_units in (380, 250, 125):
        await rig.drag(arc(cx, cy, r_units * geo['a'], 0, 80, 20))
        await rig.drag(arc(cx, cy, r_units * geo['a'], 80, -30, 16))
    # touch target: width in CSS px of the narrowest ring band
    rec['ring_band_min_px'] = round(min(124, 122, 120) * geo['a'], 1)
    await pg.screenshot(path=os.path.join(args.out, 'screens', 'door-locked_' + rig.prof['id'] + '.png'))
    for sel in ('[aria-label^="Outer ring"]', '[aria-label^="Middle ring"]', '[aria-label^="Inner ring"]'):
        await pg.focus(sel); await rig.key('ArrowRight', 6); await rig.key('ArrowLeft', 3)
    for sel in ('[aria-label^="Outer ring"]', '[aria-label^="Middle ring"]', '[aria-label^="Inner ring"]'):
        await pg.focus(sel); await pg.keyboard.press('Home'); await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(3600)
    rec['opened_by_keyboard'] = await pg.evaluate('window.__demo.opened')
    await pg.screenshot(path=os.path.join(args.out, 'screens', 'door-open_' + rig.prof['id'] + '.png'))
    await rig.tap('#reset'); await pg.wait_for_timeout(200)
    await rig.tap('#skip'); await pg.wait_for_timeout(2800)
    rec['opened_by_skip'] = await pg.evaluate('window.__demo.opened')

async def run_passage(rig, rec):
    pg = rig.page
    for _ in range(3):
        await rig.tap('#hCandle'); await rig.tap('#hWindow'); await rig.tap('#hGlobe')
        await rig.tap('#hEast'); await pg.wait_for_timeout(900)
        books = pg.locator('#hBooks rect:not([data-latch="1"])')
        n = await books.count()
        for i in range(min(3, n)):
            if rig.prof['touch']: await books.nth(i).tap(force=True)
            else: await books.nth(i).click(force=True)
        if _ == 0:
            await pg.screenshot(path=os.path.join(args.out, 'screens', 'passage-zoom_' + rig.prof['id'] + '.png'))
        await rig.tap('[data-latch="1"]'); await pg.wait_for_timeout(2800)
        if _ == 0:
            await pg.screenshot(path=os.path.join(args.out, 'screens', 'passage-open_' + rig.prof['id'] + '.png'))
        rec.setdefault('opened_by_pointer', []).append(await pg.evaluate('window.__demo.opened'))
        await rig.tap('#reset'); await pg.wait_for_timeout(300)
    # keyboard-only path
    await pg.focus('#hEast'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
    await pg.focus('[data-latch="1"]'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(2800)
    rec['opened_by_keyboard'] = await pg.evaluate('window.__demo.opened')
    await rig.tap('#reset'); await pg.wait_for_timeout(300)
    # text-equivalent path
    await pg.locator('#list summary').click()
    await pg.locator('#roomList button').nth(5).click(); await pg.wait_for_timeout(2800)
    rec['opened_by_text_list'] = await pg.evaluate('window.__demo.opened')

async def run_poi(rig, rec):
    pg = rig.page
    b = await box(pg, '#stage')
    y = b['y'] + b['height'] * 0.5
    for rep in range(3):
        await rig.drag([(b['x'] + b['width'] * 0.8 - i * b['width'] * 0.03, y) for i in range(16)])
        await rig.drag([(b['x'] + b['width'] * 0.2 + i * b['width'] * 0.03, y) for i in range(16)])
    await pg.locator('details summary').click()
    for i in range(1, 8):
        await rig.tap('#places li:nth-child(' + str(i) + ') button'); await pg.wait_for_timeout(500)
        await rig.tap('#story'); await pg.wait_for_timeout(250)
    rec['threads_drawn'] = await pg.evaluate('window.__demo.threads')
    await pg.screenshot(path=os.path.join(args.out, 'screens', 'poi_' + rig.prof['id'] + '.png'))
    await pg.focus('#stage'); await rig.key('ArrowRight', 4); await rig.key('ArrowLeft', 4)
    await rig.tap('#pr'); await rig.tap('#pl'); await rig.tap('#close')
    # direct POI tap on the stage
    await pg.locator('.poi').nth(2).focus(); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
    rec['keyboard_select'] = await pg.evaluate('window.__demo.selected')

RUN = dict(artifact=run_artifact, door=run_door, passage=run_passage, poi=run_poi)

AUDIT = """()=>{
 const out={tooSmall:[],overflowX:document.scrollingElement.scrollWidth>innerWidth+1};
 const q='button,input,summary,[role=button],[role=slider],a[href]';
 document.querySelectorAll(q).forEach(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);
  if(r.width===0||r.height===0||cs.display==='none'||cs.visibility==='hidden'||e.hidden)return;
  if(e.closest('svg')&&e.getAttribute('tabindex')==='-1')return;
  if(r.width<44||r.height<44)out.tooSmall.push((e.id||e.getAttribute('aria-label')||e.tagName)+' '+Math.round(r.width)+'x'+Math.round(r.height));});
 return out;}"""

async def one(pw, demo, prof, reduced=False, offline=False):
    browser = await pw.chromium.launch(executable_path=args.chrome, args=['--no-sandbox'])
    ctx = await browser.new_context(viewport={'width': prof['w'], 'height': prof['h']}, has_touch=prof['touch'],
                                    is_mobile=prof['touch'], device_scale_factor=prof['dpr'],
                                    reduced_motion='reduce' if reduced else 'no-preference')
    await ctx.add_init_script(INIT)
    page = await ctx.new_page()
    errs, failed = [], []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('requestfailed', lambda r: failed.append(r.url))
    await page.goto(args.base + demo + '.html'); await page.wait_for_timeout(1500)
    rig = Rig(page, ctx, prof); await rig.start()
    rec = dict(demo=demo, profile=prof['id'], cpu_throttle=prof['cpu'], reduced_motion=reduced, offline=offline)
    if offline: await ctx.set_offline(True)
    rec['audit_load'] = await page.evaluate(AUDIT)
    t0 = time.time()
    await RUN[demo](rig, rec)
    rec['wall_s'] = round(time.time() - t0, 1)
    lat = await page.evaluate('window.__lat')
    et = await page.evaluate('window.__et')
    ms = [x['ms'] for x in lat]
    rec['events'] = len(ms)
    rec['latency_ms'] = dict(p50=pct(ms, .5), p95=p95(ms), p99=pct(ms, .99), max=round(max(ms), 1) if ms else None)
    by = {}
    for x in lat: by.setdefault(x['type'], []).append(x['ms'])
    rec['latency_by_type'] = {k: dict(n=len(v), p95=p95(v)) for k, v in by.items()}
    ed = [x['d'] for x in et]
    rec['event_timing'] = dict(n=len(ed), p95=p95(ed), max=round(max(ed), 1) if ed else None, note='slow interactions only (>=16 ms), 8 ms granularity')
    rec['pass_250ms_p95'] = (rec['latency_ms']['p95'] is not None and rec['latency_ms']['p95'] <= 250)
    rec['audit_end'] = await page.evaluate(AUDIT)
    if reduced:
        rec['running_animations'] = await page.evaluate('document.getAnimations().filter(a=>a.playState==="running").length')
    rec['console_errors'] = errs; rec['failed_requests'] = failed
    await browser.close()
    return rec

async def main():
    results = []
    async with async_playwright() as pw:
        for demo in DEMOS:
            if args.only and demo != args.only: continue
            for prof in PROFILES:
                r = await one(pw, demo, prof); results.append(r)
                print(demo, prof['id'], 'events', r['events'], 'p50', r['latency_ms']['p50'], 'p95', r['latency_ms']['p95'], 'max', r['latency_ms']['max'], 'ET p95', r['event_timing']['p95'], 'errs', len(r['console_errors']))
            r = await one(pw, demo, PROFILES[0], reduced=True); results.append(r)
            print(demo, 'reduced-motion portrait: running animations', r.get('running_animations'), 'p95', r['latency_ms']['p95'])
            r = await one(pw, demo, PROFILES[2], offline=True); results.append(r)
            print(demo, 'offline ultrawide: failed requests', len(r['failed_requests']), 'p95', r['latency_ms']['p95'])
    json.dump(dict(generated=time.strftime('%Y-%m-%d %H:%M %Z'), method='emulated (headless Chrome via Playwright; CDP CPU throttle on mobile profiles); not physical-device evidence', budget_ms=250, results=results),
              open(os.path.join(args.out, 'results.json'), 'w'), indent=2)
asyncio.run(main())
