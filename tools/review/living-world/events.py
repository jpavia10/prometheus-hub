#!/usr/bin/env python3
"""Catch the living world's timed moments on camera (headless Chrome, SwiftShader, emulated).
Each moment waits until the scene clock (performance.now) sits inside its window, then shoots.
  python3 tools/review/living-world/events.py http://127.0.0.1:8765/ OUTDIR
"""
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright

# (name, query, period s, window start s, crop css box or None)
MOMENTS = [
    ("birds-day", "?arrival=skip&light=day", 43, 6.0, (0, 60, 384, 260)),
    ("shooting-star-night", "?arrival=skip&light=night", 23, 0.4, (0, 60, 384, 260)),
    ("foundry-furnace-surge", "?arrival=skip&light=dusk&place=foundry-quarter", 16, 13.0, None),
    ("acropolis-rainbow", "?arrival=skip&light=day&place=acropolis", 50, 45.0, None),
    ("harbour-lightning", "?arrival=skip&light=rain&place=harbor", 19, 11.6, None),
]

async def main(base, out):
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome",
                                    args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for name, q, period, start, crop in MOMENTS:
            ctx = await b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=3,
                                      is_mobile=True, has_touch=True, service_workers="block")
            pg = await ctx.new_page()
            await pg.goto(base + q, wait_until="load"); await pg.wait_for_timeout(5000)
            # wait for the window, then a little in so the moment is fully on screen
            await pg.wait_for_function(f"(() => {{ const t = performance.now() / 1000 % {period}; return t >= {start} && t < {start} + 0.25; }})()", polling=20, timeout=period * 1000 + 5000)
            kw = {"clip": {"x": crop[0], "y": crop[1], "width": crop[2] - crop[0], "height": crop[3] - crop[1]}} if crop else {}
            await pg.screenshot(path=str(out / f"{name}.jpg"), type="jpeg", quality=88, **kw)
            st = await pg.evaluate("() => ({atmo: document.querySelector('[data-shared-atmosphere]')?.dataset.sharedAtmosphere, motion: document.querySelector('[data-motion]')?.dataset.motion, variant: document.querySelector('[data-variant]')?.dataset.variant})")
            print(name, st)
            await ctx.close()
        await b.close()

if __name__ == "__main__":
    asyncio.run(main(sys.argv[1], sys.argv[2]))
