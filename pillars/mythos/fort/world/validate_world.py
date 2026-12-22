#!/usr/bin/env python3
"""Check world.json (or a full export) against the fort's rules. Usage: python3 validate_world.py [world.json]
Prints VALID, or every broken rule. The same rules run in tools/mythos/fort-lib.mjs before anything is packed for the game."""
import collections
import json
import os
import sys

TYPES = {
    "wall", "gate", "tower", "stairs", "barracks", "archer", "moat", "bridge", "house", "cottage", "manor", "inn",
    "farm", "orchard", "pasture", "lumber", "mine", "quarry", "well", "market", "forge", "granary", "stable", "library",
    "townhall", "chapel", "workshop", "warehouse", "tavern", "road", "plaza", "garden", "pond", "fence", "torch",
    "fountain", "statue", "tree", "banner", "bakery", "brewery", "healer", "school", "bank", "embassy", "bathhouse",
    "theater", "observatory", "shrine", "lighthouse", "windmill", "vineyard", "beehive", "dock", "ballista", "catapult",
    # added 21 Dec 2026 with the remodel
    "palisade", "keep", "watchfire", "townhouse", "roundhouse", "watermill", "greenhouse", "haystack", "clocktower",
    "street", "hedge", "arch", "lantern", "pine", "birch", "willow", "blossom", "boulder", "reeds", "meadow", "lavender",
    "stall", "cart", "campfire", "tent", "eldertree", "aqueduct", "orrery", "cascade",
}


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
        if not 1 <= b.get("level", 1) <= 5:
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
