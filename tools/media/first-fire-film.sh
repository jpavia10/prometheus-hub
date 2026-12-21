#!/usr/bin/env bash
# The First Fire film: stitch generated clips into the Hub's opening film and
# encode it for the phone. Joseph, 20 Dec 2026: "something I could either sit
# through ... say 15 to 20 seconds ... really, really high quality".
#
#   tools/media/first-fire-film.sh [--wide] [--xfade 0.6] OUT_DIR clip1.mp4 clip2.mp4 [clip3.mp4 ...]
#
# Clips are joined in order with a dissolve (picture) and an equal-power
# crossfade (sound), scaled and centre-cropped to 1080x1920 (or 1920x1080 with
# --wide), loudness-normalised to -16 LUFS, and written as:
#   first-fire-film-9x16.av1.webm  AV1 + Opus, what Android Chrome plays (S24 decodes AV1 in hardware)
#   first-fire-film-9x16.mp4       H.264 + AAC at 720x1280, faststart, for browsers without AV1
#   first-fire-film-9x16.jpg       the first frame, shown before the film starts
#   first-fire-film-9x16.master.mp4 near-lossless H.264 master (keep it out of the repo)
# A clip without sound gets silence. Copy the first three files to art/intro/
# and set duration/version in the film block of city-atlas/first-fire/arrival.js.
set -euo pipefail
wide=0; xf=0.6
while [[ $# -gt 0 && $1 == --* ]]; do
  case $1 in
    --wide) wide=1; shift;;
    --xfade) xf=$2; shift 2;;
    *) echo "unknown option $1" >&2; exit 2;;
  esac
done
[[ $# -ge 2 ]] || { sed -n 2,20p "$0"; exit 2; }
out=$1; shift
mkdir -p "$out"
if [[ $wide == 1 ]]; then W=1920 H=1080 tag=16x9; else W=1080 H=1920 tag=9x16; fi
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT

# 1. Normalise every clip: size, 30 fps, 4:2:0, 48 kHz stereo.
i=0; durs=()
for clip in "$@"; do
  has_audio=$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$clip" | head -1)
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$clip")
  vf="scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},fps=30,format=yuv420p,setsar=1"
  if [[ -n $has_audio ]]; then
    ffmpeg -v error -y -i "$clip" -vf "$vf" -af "aresample=48000,aformat=channel_layouts=stereo" \
      -c:v libx264 -crf 10 -preset medium -c:a pcm_s16le -t "$d" "$work/n$i.mkv"
  else
    ffmpeg -v error -y -i "$clip" -f lavfi -i "anullsrc=r=48000:cl=stereo" -vf "$vf" \
      -c:v libx264 -crf 10 -preset medium -c:a pcm_s16le -t "$d" -shortest "$work/n$i.mkv"
  fi
  durs+=("$d"); i=$((i+1))
done
n=$i

# 2. Chain dissolves. Each xfade starts xf seconds before the running end.
inputs=(); for ((k=0;k<n;k++)); do inputs+=(-i "$work/n$k.mkv"); done
if [[ $n -eq 1 ]]; then
  fc="[0:v]null[v];[0:a]anull[a]"
else
  fc=""; acc=$(awk -v d="${durs[0]}" 'BEGIN{print d}')
  vprev="[0:v]"; aprev="[0:a]"
  for ((k=1;k<n;k++)); do
    off=$(awk -v a="$acc" -v x="$xf" 'BEGIN{printf "%.3f", a-x}')
    fc+="${vprev}[$k:v]xfade=transition=fade:duration=${xf}:offset=${off}[v$k];"
    fc+="${aprev}[$k:a]acrossfade=d=${xf}:c1=qsin:c2=qsin[a$k];"
    vprev="[v$k]"; aprev="[a$k]"
    acc=$(awk -v a="$acc" -v d="${durs[$k]}" -v x="$xf" 'BEGIN{printf "%.3f", a+d-x}')
  done
  fc+="${vprev}null[v];${aprev}anull[a]"
fi
ffmpeg -v error -y "${inputs[@]}" -filter_complex "$fc" -map "[v]" -map "[a]" \
  -c:v libx264 -crf 10 -preset medium -c:a pcm_s16le "$work/joined.mkv"

# 3. Loudness: two-pass EBU R128 to -16 LUFS, true peak -1.5 dB.
stats=$(ffmpeg -hide_banner -i "$work/joined.mkv" -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get(){ echo "$stats" | sed -n "s/.*\"$1\" : \"\(.*\)\".*/\1/p"; }
ln="loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=48000"

base="$out/first-fire-film-$tag"
# 4. Master, web encodes, poster.
ffmpeg -v error -y -i "$work/joined.mkv" -af "$ln" -c:v libx264 -crf 12 -preset slow -c:a aac -b:a 256k -movflags +faststart "$base.master.mp4"
# Capped quality: as good as CRF 30 allows, never above 2.8 Mb/s, so a
# 20 s film stays under about 8 MB however busy the picture is.
ffmpeg -v error -y -i "$work/joined.mkv" -af "$ln" -c:v libsvtav1 -crf 30 -preset 6 -g 60 -pix_fmt yuv420p \
  -svtav1-params tune=0:mbr=2800 -c:a libopus -b:a 128k "$base.av1.webm"
# H.264 is the fallback for browsers without AV1: 720p wide, same cap.
ffmpeg -v error -y -i "$work/joined.mkv" -af "$ln" -vf "scale=$((W*2/3)):$((H*2/3)):flags=lanczos" -c:v libx264 -profile:v high -level 4.1 -crf 21 -preset slow \
  -maxrate 2800k -bufsize 5600k -g 60 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$base.mp4"
# Poster: the first frame, as small as a decent JPEG allows (under ~200 KB).
for q in 4 6 9 13; do
  ffmpeg -v error -y -i "$work/joined.mkv" -frames:v 1 -q:v $q "$base.jpg"
  [[ $(stat -c %s "$base.jpg") -lt 204800 ]] && break
done

total=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$base.mp4")
echo "film: $n clips, dissolve ${xf}s, ${total}s at ${W}x${H}"
for f in "$base.av1.webm" "$base.mp4" "$base.jpg" "$base.master.mp4"; do
  printf '%8.2f MB  %s  %s\n' "$(awk -v b="$(stat -c %s "$f")" 'BEGIN{print b/1048576}')" "$(sha256sum "$f" | cut -c1-12)" "$(basename "$f")"
done
