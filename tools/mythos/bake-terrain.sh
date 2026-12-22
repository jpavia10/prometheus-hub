#!/usr/bin/env bash
# Rebuild pillars/mythos/fort/world/terrain.bin.gz from terrain.c. Only needed when the land itself changes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
cc -O2 -o "$tmp/terrain" "$here/terrain.c" -lm
land="$here/../../pillars/mythos/fort/world/terrain.bin.gz"
[ -f "$land" ] && node "$here/unpack-terrain.mjs" "$land" "$tmp/now.raw"   # the ground under the towns is kept from here
"$tmp/terrain" "$tmp/terrain.raw" "$tmp/now.raw"
node "$here/pack-terrain.mjs" "$tmp/terrain.raw" "$here/../../pillars/mythos/fort/world/terrain.bin.gz"
