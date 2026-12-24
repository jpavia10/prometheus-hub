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


# The second set, found by Muse on freesound.org (FM-3, 24 Dec 2026; who recorded each is in audio/fort/CREDITS.md). They need a login there, so the originals are kept in Drive
# (Fort homework / From Muse) and a copy is expected in MUSE. Without it these kinds are left as they are. kind: (files, loudest peak wanted, longest take in seconds)
MUSE = Path("/home/claude/work/sounds")
FOUND = {
    "pig": (["pig-1", "pig-2", "pig-3"], .40, 2.2), "hens": (["hens-1", "hens-2", "hens-3"], .34, 3.0), "goat": (["goat-1", "goat-2", "goat-3"], .34, 2.6), "cow": (["cow-1", "cow-2", "cow-3"], .40, 3.0),
    "donkey": (["donkey-1", "donkey-2", "donkey-3"], .34, 3.4), "dog": (["dog-1", "dog-2", "dog-3"], .32, 2.4), "camel": (["camel-1", "camel-2", "camel-3"], .40, 3.4), "ox": (["ox-team-1", "ox-team-2", "ox-team-3"], .40, 3.4),
    "anvil": (["anvil-1", "anvil-2", "anvil-3"], .46, 3.2), "bellows": (["bellows-1", "bellows-2", "bellows-3"], .34, 3.4), "quench": (["quench-1", "quench-2", "quench-3"], .32, 3.0), "chisel": (["chisel-1", "chisel-2", "chisel-3"], .40, 3.2), "loom": (["loom-1", "loom-2", "loom-3"], .34, 3.4),
}
# and what goes on and on: (file, from, seconds, loudness wanted), its end faded into its beginning so that it can go round
LOOPS = {"mill": ("water-mill", 4, 20, .10), "tavern": ("tavern-crowd", 3, 26, .10), "market": ("market-crowd", 8, 28, .10), "fire": ("kiln-fire", 5, 18, .10), "cart": ("cart", 2, 16, .10)}


def raw(f):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).astype(float)


def found(name, longest):
    a = raw(MUSE / (name + ".wav")); a -= a.mean(); top = np.abs(a).max() or 1; on = max(0, int(np.argmax(np.abs(a) > top * .05)) - 480); a = a[on:]; end = len(a) - int(np.argmax(np.abs(a[::-1]) > top * .02)); a = a[:min(end + 400, int(longest * SR))].copy(); k = min(len(a) // 4, 7200); a[-k:] *= np.linspace(1, 0, k); j = min(len(a), 240); a[:j] *= np.linspace(0, 1, j)
    return a / top


out = ROOT / "audio/fort/sounds"; out.mkdir(parents=True, exist_ok=True); table = {}
for kind, (files, peak, longest) in [*KINDS.items(), *(FOUND.items() if MUSE.exists() else [])]:
    get = found if kind in FOUND else take
    parts, marks, at = [], [], .05; parts.append(np.zeros(int(.05 * SR)))
    for n in files:
        a = get(n, longest) * peak; marks.append([round(at, 3), round(len(a) / SR, 3)]); parts += [a, np.zeros(int(.12 * SR))]; at += len(a) / SR + .12
    x = np.concatenate(parts); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libopus", "-b:a", "56k", str(out / f"{kind}.webm")], input=x.astype(np.float32).tobytes(), check=True)
    table[kind] = marks; print(kind, len(files), "takes", f"{len(x) / SR:.1f} s", (out / f"{kind}.webm").stat().st_size // 1024, "KB", "longest", max(m[1] for m in marks))
old = ROOT / "pillars/mythos/fort/js/takes.js"
if not MUSE.exists():
    for kind, marks in json.loads(re.search(r"TAKES = (\{.*?\});", old.read_text(), re.S).group(1)).items(): table.setdefault(kind, marks)
for name, (f, at, secs, want) in (LOOPS.items() if MUSE.exists() else []):
    a = raw(MUSE / (f + ".mp3")); a -= a.mean(); x, n = 2.0, int(secs * SR); f0 = int(at * SR); k = int(x * SR); a = a[f0:f0 + n + k]; n = len(a) - k; w = np.linspace(0, 1, k); y = a[:n].copy(); y[:k] = a[:k] * np.sqrt(w) + a[n:n + k] * np.sqrt(1 - w); y *= want / (np.sqrt((y ** 2).mean()) or 1); y = np.tanh(y * 1.1) / 1.1
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libopus", "-b:a", "40k", str(out / f"loop-{name}.webm")], input=y.astype(np.float32).tobytes(), check=True); print("loop", name, f"{n / SR:.1f} s", (out / f"loop-{name}.webm").stat().st_size // 1024, "KB")
(ROOT / "pillars/mythos/fort/js/takes.js").write_text("/* Written by tools/audio/fort_sounds.py: where each take starts in its file, and how long it is, in seconds. */\nexport const TAKES = " + re.sub(r"\]\],", "]],\n ", json.dumps(table)) + ";\n")
