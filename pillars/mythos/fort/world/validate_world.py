#!/usr/bin/env python3
"""Check world.json (or a full export) against the fort's rules. Usage: python3 validate_world.py [world.json]
Prints VALID, or every broken rule. The same rules run in tools/mythos/fort-lib.mjs before anything is packed for the game."""
import collections
import json
import os
import sys

TYPES = {"beacon", "kiln", "limekiln", "glassworks", "cooper", "joiner", "gaming", "firehouse", "graveyard", "falconry", "kennels", "dairy", "smokehouse", "saltworks", "goldsmith", "scriptorium", "masonry", "dyehouse", "apothecary", 
    "wall", "gate", "tower", "stairs", "barracks", "range", "archer", "moat", "bridge", "house", "cottage", "manor", "inn",
    "farm", "orchard", "pasture", "lumber", "mine", "quarry", "well", "market", "forge", "granary", "stable", "library",
    "townhall", "chapel", "workshop", "warehouse", "tavern", "road", "plaza", "garden", "pond", "fence", "torch",
    "fountain", "statue", "tree", "banner", "bakery", "brewery", "healer", "school", "bank", "embassy", "bathhouse",
    "theater", "observatory", "magetower", "shrine", "lighthouse", "windmill", "vineyard", "beehive", "dock", "ballista", "catapult",
    # added 21 Dec 2026 with the remodel
    "palisade", "keep", "watchfire", "townhouse", "roundhouse", "watermill", "greenhouse", "haystack", "clocktower",
    "street", "hedge", "arch", "lantern", "pine", "birch", "willow", "blossom", "boulder", "reeds", "meadow", "lavender",
    "stall", "cart", "campfire", "tent", "eldertree", "aqueduct", "orrery", "cascade", "hunter", "sawmill", "forester", "curing", "winery", "smithy", "charcoal", "serai", "sty", "coop", "tannery", "chandler", "ropewalk", "bowyer", "redlantern", "weaver", "tailor",
    # added 23 Dec 2026: what is only for show
    "brazier", "flowers", "planter", "rosearch", "pergola", "rosegarden", "rider", "bench", "sundial", "signpost", "barrels", "crates", "woodpile", "weapons", "target", "scarecrow",
}


# tiles across the front, then front to back (22 Dec 2026). The same list is FOOT in js/pieces.js; a test compares them
FOOT = {
    "keep": (7, 7), "barracks": (4, 3), "range": (4, 3), "manor": (3, 3), "inn": (2, 2), "lumber": (3, 2), "mine": (3, 3), "windmill": (2, 2),
    "watermill": (2, 2), "greenhouse": (3, 2), "market": (3, 3), "forge": (2, 2), "granary": (2, 2), "stable": (3, 2),
    "library": (3, 3), "townhall": (5, 4), "clocktower": (2, 2), "chapel": (3, 2), "workshop": (2, 2), "warehouse": (3, 2),
    "tavern": (2, 2), "brewery": (3, 2), "healer": (2, 2), "school": (3, 2), "bank": (3, 2), "embassy": (3, 3),
    "bathhouse": (3, 3), "beacon": (13, 13), "theater": (5, 5), "kiln": (3, 3), "limekiln": (3, 3), "glassworks": (3, 3), "cooper": (3, 3), "joiner": (3, 3), "gaming": (3, 3), "firehouse": (3, 3), "graveyard": (3, 3), "falconry": (3, 3), "kennels": (3, 3), "dairy": (3, 3), "smokehouse": (3, 3), "saltworks": (3, 3), "goldsmith": (3, 3), "scriptorium": (3, 3), "masonry": (3, 3), "dyehouse": (3, 3), "apothecary": (3, 3), "observatory": (3, 3), "magetower": (4, 4), "lighthouse": (3, 3), "shrine": (2, 2),
    "eldertree": (3, 3), "orrery": (3, 3), "fountain": (2, 2), "sawmill": (3, 2), "forester": (2, 2), "curing": (2, 2), "winery": (3, 2), "smithy": (3, 3), "charcoal": (2, 2), "serai": (4, 4), "sty": (2, 2), "coop": (2, 1), "tannery": (3, 2), "chandler": (2, 2), "ropewalk": (5, 2), "bowyer": (2, 2), "redlantern": (3, 2), "weaver": (3, 2), "tailor": (2, 2), "pergola": (2, 2), "rider": (2, 2), "rosegarden": (3, 3),
}
# soft ground and plants make way under a big building; everything else keeps its tile
# the pieces that can be made bigger, and how a plan is read: js/pieces.js and js/plan.js, kept in step by the unit test
SIZED = {"kiln", "limekiln", "glassworks", "cooper", "joiner", "gaming", "firehouse", "graveyard", "falconry", "kennels", "dairy", "smokehouse", "saltworks", "goldsmith", "scriptorium", "masonry", "dyehouse", "apothecary", "curing", "winery", "smithy", "charcoal", "serai", "sty", "coop", "tannery", "chandler", "ropewalk", "bowyer", "redlantern", "weaver", "tailor", "archer", "bakery", "ballista", "bank", "barracks", "bathhouse", "brewery", "catapult", "chapel", "clocktower", "cottage", "dock", "embassy", "forester", "forge", "fountain", "granary", "greenhouse", "healer", "house", "hunter", "inn", "keep", "library", "lighthouse", "lumber", "magetower", "manor", "market", "mine", "observatory", "orrery", "range", "roundhouse", "sawmill", "school", "shrine", "stable", "statue", "tavern", "theater", "tower", "townhall", "townhouse", "warehouse", "watchfire", "watermill", "well", "windmill", "workshop"}


def good_plan(f, kind):
    rows = f[5].split("/")
    if any(len(r) != f[2] or set(r) - set("0123gcdef") for r in rows) or len(rows) != f[3] or not (0 <= f[0] < f[2] and 0 <= f[1] < f[3] and 0 <= f[4] < 4) or rows[f[1]][f[0]] == "0":
        return False
    core = [(i, j, c) for j, r in enumerate(rows) for i, c in enumerate(r) if c in "cdef"]
    if kind in ("house", "cottage", "townhouse"):
        return not core
    if not core or len({c for _, _, c in core}) != 1:
        return False
    w, d = max(i for i, _, _ in core) - min(i for i, _, _ in core) + 1, max(j for _, j, _ in core) - min(j for _, j, _ in core) + 1
    size = FOOT.get(kind, (1, 1))
    return len(core) == w * d and (w, d) in (tuple(size), tuple(size)[::-1])


GIVES = {"farm", "orchard", "pasture", "vineyard", "garden", "plaza", "meadow", "lavender",
         "tree", "pine", "birch", "willow", "blossom", "hedge", "reeds", "boulder"}


def check(world):
    plots = {p["owner"]: p for p in world["plots"]}
    errors, seen = [], {}

    def inside(p, x, y):
        (cx, cy), r = p["center"], p["radius"]
        return cx - r <= x < cx + r and cy - r <= y < cy + r

    for b in world["blocks"]:
        if b["type"] not in TYPES:
            errors.append(f"{b['id']}: unknown type {b['type']}")
        p = plots.get(b["owner"])
        if not p:
            errors.append(f"{b['id']}: unknown owner {b['owner']}")
            continue
        if not inside(p, b["x"], b["y"]):
            errors.append(f"{b['id']}: outside {b['owner']} plot at {b['x']},{b['y']}")
        if not 1 <= b.get("level", 1) <= (10 if b.get("type") == "beacon" else 5):
            errors.append(f"{b['id']}: level out of 1-5")
        if not b.get("placed_by") or not b.get("placed_at"):
            errors.append(f"{b['id']}: missing placed_by/placed_at")
        k = (b["x"], b["y"])
        # one piece to a tile, except that walls stack, and one stair may stand on a wall (21 Dec 2026)
        here = seen.setdefault(k, [])
        if here and not (b["type"] in ("wall", "stairs") and all(t in ("wall", "stairs") for t in here)
                         and (b["type"] == "wall" or "stairs" not in here)):
            errors.append(f"{b['id']}: overlaps {here[-1]} at {k}")
        here.append(b["type"])
    # a big building: foot = [tiles left of x, tiles above y, width, depth, facing 0-3]
    under = {}
    for b in world["blocks"]:
        f = b.get("foot")
        if not f:
            if b["type"] in FOOT and b["owner"] != "joseph":
                errors.append(f"{b['id']}: a {b['type']} needs its true ground, {FOOT[b['type']][0]} by {FOOT[b['type']][1]} tiles, not one")
            continue
        if len(f) == 6:  # one Joseph has sized himself (23 Dec 2026)
            if b["type"] not in SIZED or not good_plan(f, b["type"]):
                errors.append(f"{b['id']}: its plan {f} can't be a {b['type']}")
                continue
            rows = f[5].split("/")
            ground = [(b["x"] - f[0] + i, b["y"] - f[1] + j) for j, r in enumerate(rows) for i, c in enumerate(r) if c != "0"]
        else:
            ground = None
        size = FOOT.get(b["type"])
        if ground is None and (not size or len(f) != 5 or (f[2], f[3]) != (size if f[4] % 2 == 0 else size[::-1]) or not (0 <= f[0] < f[2] and 0 <= f[1] < f[3] and 0 <= f[4] < 4)):
            errors.append(f"{b['id']}: its foot {f} is not the size of a {b['type']}")
            continue
        for k in ground or [(b["x"] - f[0] + i, b["y"] - f[1] + j) for j in range(f[3]) for i in range(f[2])]:
            others = list(seen.get(k, []))
            if k == (b["x"], b["y"]):
                others.remove(b["type"])
            bad = [t for t in others if t not in GIVES]
            p = plots.get(b["owner"])
            if p and not inside(p, *k):
                errors.append(f"{b['id']}: reaches outside its plot at {k}")
            elif k in under:
                errors.append(f"{b['id']}: stands on {under[k]} at {k}")
            elif bad:
                errors.append(f"{b['id']}: stands on a {bad[0]} at {k}")
            else:
                under[k] = b["id"]
                continue
            break
    # new with the remodel: an AI may shape the ground of its own plot, never Joseph's and never a neighbour's
    for f in world.get("landforms", []):
        p, rx, ry = plots.get(f["owner"]), f.get("rx", f.get("r", 0)), f.get("ry", f.get("r", 0))
        if f["owner"] == "joseph":
            errors.append("a landform changes Joseph's land")
        elif not p or not inside(p, f["x"] - rx, f["y"] - ry) or not inside(p, f["x"] + rx, f["y"] + ry):
            errors.append(f"a landform of {f['owner']} leaves its plot")
    return errors


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "world.json")
    with open(path, encoding="utf-8") as fh:
        world = json.load(fh)
    errors = check(world)
    print("blocks:", len(world["blocks"]), "by owner:", dict(collections.Counter(b["owner"] for b in world["blocks"])))
    if errors:
        print("INVALID:")
        for e in errors[:30]:
            print(" -", e)
        sys.exit(1)
    print("VALID")


if __name__ == "__main__":
    main()
