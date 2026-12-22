#!/bin/bash
# makes world/land.bin.gz, falls.json, surfaces.webp and relief.webp again from nothing but these two programs
set -e; cd "$(dirname "$0")"; T=$(mktemp -d); mkdir -p $T/hw $T/tx
gcc -O3 -march=native -ffast-math tex.c -lm -o $T/tex; gcc -O3 -march=native -ffast-math land.c -lm -o $T/land; $T/tex $T/tx; $T/land $T/hw; python3 pack.py $T/hw $T/tx ../../../pillars/mythos/highwater/world; rm -rf $T
