#!/usr/bin/env python3
"""Living-world evidence: the home city at 384x832 (Galaxy S24 Ultra CSS size, DPR 3), day and night.
Records 12 frames over 3 s, how much of the picture moves between frames, and the time spent in
requestAnimationFrame callbacks per frame. Headless Chrome with SwiftShader: numbers are emulated and
only meaningful as before/after on the same machine, never as phone proof.

  python3 tools/review/living-world/measure.py http://127.0.0.1:8765/ OUTDIR TAG
"""
import asyncio, json, sys, io, statistics
from pathlib import Path
from playwright.async_api import async_playwright
from PIL import Image, ImageChops

RAF_PROBE = """
(() => {
  const orig = window.requestAnimationFrame.bind(window);
  const log = window.__rafLog = { frames: [], cur: null };
  window.requestAnimationFrame = (cb) => orig((ts) => {
    if (!log.cur || log.cur.ts !== ts) { if (log.cur) log.frames.push(log.cur); log.cur = { ts, ms: 0, n: 0 }; }
    const t0 = performance.now(); try { cb(ts); } finally { log.cur.ms += performance.now() - t0; log.cur.n++; }
  });
})();
"""

async def run(base, out, tag):
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    report = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome",
                                    args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for light in ("day", "night"):
            ctx = await b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=3,
                                      is_mobile=True, has_touch=True, service_workers="block")
            await ctx.add_init_script(RAF_PROBE)
            pg = await ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            await pg.goto(f"{base}?arrival=skip&light={light}", wait_until="load")
            await pg.wait_for_timeout(7000)
            await pg.evaluate("() => { const l = window.__rafLog; l.frames = []; l.cur = null; }")
            await pg.wait_for_timeout(5000)
            frames = await pg.evaluate("() => window.__rafLog.frames.map(f => f.ms)")
            shots = []
            for i in range(12):
                shots.append(Image.open(io.BytesIO(await pg.screenshot())).convert("RGB"))
                await pg.wait_for_timeout(250)
            state = await pg.evaluate("() => ({ atmo: document.querySelector('[data-shared-atmosphere]')?.dataset.sharedAtmosphere, motion: document.querySelector('[data-motion]')?.dataset.motion })")
            await ctx.close()
            # how much of the picture changes from one frame to the next
            moved = []
            for a, c in zip(shots, shots[1:]):
                d = ImageChops.difference(a, c).convert("L")
                hist = d.histogram(); total = sum(hist)
                moved.append(sum(hist[12:]) / total * 100)
            w, h = shots[0].size
            sheet = Image.new("RGB", (w // 3 * 6, h // 3 * 2), "black")
            for i, s in enumerate(shots):
                sheet.paste(s.resize((w // 3, h // 3)), ((i % 6) * (w // 3), (i // 6) * (h // 3)))
            sheet.save(out / f"{tag}-{light}-sheet.jpg", quality=82)
            shots[0].save(out / f"{tag}-{light}-frame0.jpg", quality=88)
            shots[0].resize((w // 3, h // 3)).save(out / f"{tag}-{light}-frames.gif", save_all=True,
                append_images=[s.resize((w // 3, h // 3)) for s in shots[1:]], duration=250, loop=0)
            ms = sorted(frames) or [0]
            report[light] = {
                "frames_in_5s": len(frames),
                "raf_ms_mean": round(statistics.fmean(ms), 2),
                "raf_ms_p95": round(ms[int(len(ms) * .95) - 1 if len(ms) > 1 else 0], 2),
                "pixels_changed_pct_per_250ms": round(statistics.fmean(moved), 2),
                "state": state, "errors": errs[:5],
            }
        await b.close()
    (out / f"{tag}.json").write_text(json.dumps(report, indent=1))
    print(json.dumps(report, indent=1))

if __name__ == "__main__":
    asyncio.run(run(sys.argv[1], sys.argv[2], sys.argv[3]))
