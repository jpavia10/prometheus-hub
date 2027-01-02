"""Compare one published Fort release with its exact local checkout.

    python tools/fort/check_delivery.py https://jpavia10.github.io/prometheus-hub/

Run from a review checkout of the published commit. This checks served files
and embedded illustrations. The separate browser check exercises controls.
"""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import hashlib
from io import BytesIO
from pathlib import Path
import re
import time
from urllib.request import urlopen

from PIL import Image

FORT = Path("pillars/mythos/fort")


def verify(root, base):
    base = base.rstrip("/") + "/"
    files = [Path("DEPLOY_STAMP.txt"), Path("sw.js")]
    files += [FORT / f for f in ("index.html", "fort.css", "art/detail-art-manifest.json")]
    files += sorted(FORT / "js" / f.name for f in (root / FORT / "js").glob("*.js")
                    if f.stem in {"main", "army", "building-inventory", "raid-report", "defense-rating", "townnews", "production", "raid-trial", "court", "visit", "inspect", "haul", "detailpanel", "store", "stockyard",
                                  "stores", "menu", "realm", "warn", "anew", "bazaar", "trades",
                                  "crowd", "estate", "fellers", "glsl", "milldrive", "millhouse", "milliron",
                                  "scene", "sites", "woodlanding", "woodwatch", "woodyard", "works",
                                  "models", "wardrobe", "stonework", "quarrykit", "grades", "crafted", "foreman",
                                  "raising", "site", "storehouse", "cottages", "homes",
                                  "manor", "roundhouse", "army-gl", "blacksmith",
                                  "bloomery", "burner", "delve", "hearths", "ironwork",
                                  "minework", "smith", "winding", "townhall", "school", "granary", "provisions",
                                  "harvest", "fields", "farmhands", "crops",
                                  "grist", "bakehouse", "mills", "peek", "inside", "cellar", "big", "healer" , "minster" , "bookhouse" , "apothecary" , "scriptorium" , "bathhouse" , "firehouse" , "presshouse", "inventory" , "theater" , "extraction", "shopwork" })
    art = sorted(FORT / "art/detail" / f.name for f in (root / FORT / "art/detail").glob("*.svg"))
    if len(art) != 512:
        raise ValueError(f"Expected a checkout with 512 illustrations, found {len(art)}")

    def compare(path):
        local = (root / path).read_bytes()
        for attempt in range(3):
            try:
                with urlopen(base + path.as_posix(), timeout=25) as r:
                    data = r.read(len(local) + 1)
                break
            except OSError:
                if attempt == 2:
                    raise
                time.sleep(attempt + 1)
        if data != local:
            raise ValueError(f"{path} differs from the checkout")
        if path.suffix == ".svg":
            match = re.search(br'data:image/webp;base64,([A-Za-z0-9+/=]+)', data)
            if not match:
                raise ValueError(f"No embedded WebP in {path}")
            image = base64.b64decode(match[1], validate=True)
            with Image.open(BytesIO(image)) as im:
                if im.size != (640, 480) or im.format != "WEBP":
                    raise ValueError(f"Unexpected image format or size in {path}")
                im.load()
            return hashlib.sha256(image).hexdigest()

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(compare, files))
        digests = set(pool.map(compare, art))
    if len(digests) != len(art):
        raise ValueError(f"Only {len(digests)} distinct WebPs for {len(art)} files")
    print(f"Matched {len(files)} release files and {len(art)} illustrations, "
          f"{len(digests)} distinct 640×480 WebPs.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", help="Root URL of the deployed Prometheus Hub")
    parser.add_argument("--checkout", type=Path, default=Path(__file__).resolve().parents[2])
    args = parser.parse_args()
    verify(args.checkout, args.base)
