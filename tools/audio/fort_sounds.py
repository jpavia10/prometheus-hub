#!/usr/bin/env python3
"""The Fort's sounds of work and battle: recordings from 0 A.D. (Wildfire Games, CC BY-SA 3.0; audio/fort/CREDITS.md), a few takes of each, packed one after
another in one small file a kind. Writes audio/fort/sounds/*.webm and pillars/mythos/fort/js/takes.js, which says where each take is.

    python3 tools/audio/fort_sounds.py        (fetches what it needs into /tmp/zs once)
"""
import json, re, subprocess, urllib.request
from pathlib import Path
import numpy as np
SR, ROOT, CACHE = 48000, Path(__file__).resolve().parents[2], Path("/tmp/zs"); BASE = "https://raw.githubusercontent.com/0ad/0ad/master/binaries/data/mods/public/audio/"
r = lambda pre, *n, w=2: [f"{pre}{i:0{w}d}" for i in n]
# kind: (files, loudest peak wanted, longest take in seconds)
KINDS = {
    "wood": (r("resource/construction/con_wood_", 1, 3, 5, 7, 9, 11, 13, 15), .60, .9), "stone": (r("resource/construction/con_stone_", 1, 2, 3, 4) + r("resource/mining/mine_stone_", 4, 8, 12), .55, .9),
    "axe": (r("resource/lumbering/lumber_tree_", 1, 3, 5, 7, 9, 11, 13), .60, .9), "pick": (r("resource/mining/mine_stone_", 2, 5, 7, 10, 14, 17), .50, .9), "iron": (r("resource/mining/mine_metal_", 2, 5, 8, 11, 14, 17), .50, .9),
    "dig": (r("resource/farming/hoe_", 10, 12, 14, 16, 18), .50, 1.0), "leaf": (r("resource/foraging/leaves_", 1, 3, 5, 7, 9), .45, 1.1),
    "bow": (r("attack/weapon/bow_attack_", 1, 3, 5, 7, 9, 11), .50, 1.0), "arrow": (r("attack/impact/arrow_dirt_", 1, 4, 7, 10, 13), .45, .7), "sword": (r("attack/weapon/sword_attack_", 1, 2, 4, 5, 7, 9, 11, 13, 15), .60, 1.0), "spear": (r("attack/weapon/spear_attack_", 1, 4, 7, 10, 13), .55, 1.0),
    "hoof": ([f"actor/mounted/movement/mstep{i}" for i in range(110, 116)], .45, 1.2), "done": (["interface/complete/building/complete_universal"], .45, 4.0), "sheep": (r("actor/fauna/animal/sheep_", 10, 11), .35, 2.0), "fall": (r("actor/human/death/male_death_", 2, 5, 8, 11), .35, 1.5),
}


def take(name, longest):
    f = CACHE / (name.replace("/", "_") + ".ogg")
    if not f.exists():
        CACHE.mkdir(parents=True, exist_ok=True); urllib.request.urlretrieve(BASE + name + ".ogg", f)
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
    top = np.abs(a).max() or 1; on = max(0, int(np.argmax(np.abs(a) > top * .02)) - 120); a = a[on:]; end = len(a) - int(np.argmax(np.abs(a[::-1]) > top * .01)); a = a[:min(end + 400, int(longest * SR))]; k = min(len(a), 1400); a[-k:] *= np.linspace(1, 0, k)
    return a / top


out = ROOT / "audio/fort/sounds"; out.mkdir(parents=True, exist_ok=True); table = {}
for kind, (files, peak, longest) in KINDS.items():
    parts, marks, at = [], [], .05; parts.append(np.zeros(int(.05 * SR)))
    for n in files:
        a = take(n, longest) * peak; marks.append([round(at, 3), round(len(a) / SR, 3)]); parts += [a, np.zeros(int(.12 * SR))]; at += len(a) / SR + .12
    x = np.concatenate(parts); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libopus", "-b:a", "56k", str(out / f"{kind}.webm")], input=x.astype(np.float32).tobytes(), check=True)
    table[kind] = marks; print(kind, len(files), "takes", f"{len(x) / SR:.1f} s", (out / f"{kind}.webm").stat().st_size // 1024, "KB", "longest", max(m[1] for m in marks))
(ROOT / "pillars/mythos/fort/js/takes.js").write_text("/* Written by tools/audio/fort_sounds.py: where each take starts in its file, and how long it is, in seconds. */\nexport const TAKES = " + re.sub(r"\]\],", "]],\n ", json.dumps(table)) + ";\n")
