#!/usr/bin/env bash
# Video -> numbered WebP frames.
# Usage: bash extract_frames.sh <video> <out_dir> [fps=24] [width=1600] [quality=82] [key=#rrggbb|auto]
#   key: makes that flat backdrop transparent, so the wordmark can sit behind the product
#        and the page colour can change on scroll. "auto" samples the top-left corner.
set -euo pipefail
[ "$#" -ge 2 ] || { sed -n '2,6p' "$0" >&2; exit 2; }
IN="$1"; OUT="$2"; FPS="${3:-24}"; WIDTH="${4:-1600}"; QUALITY="${5:-82}"; KEY="${6:-}"
[ -f "$IN" ] || { echo "error: input not found: $IN" >&2; exit 1; }
command -v ffmpeg >/dev/null || { echo "error: ffmpeg not installed" >&2; exit 1; }
mkdir -p "$OUT"; find "$OUT" -maxdepth 1 -name '[0-9]*.webp' -delete

VF="fps=${FPS},scale=${WIDTH}:-2:flags=lanczos"; PIX=()
if [ "$KEY" = auto ]; then
  KEY="#$(ffmpeg -v error -i "$IN" -frames:v 1 -vf "crop=24:24:8:8,scale=1:1:flags=area,format=rgb24" -f rawvideo - | od -An -tx1 | tr -d ' \n')"
  echo "backdrop: $KEY"
fi
if [ -n "$KEY" ]; then VF="${VF},format=rgba,colorkey=0x${KEY#\#}:0.10:0.06"; PIX=(-pix_fmt yuva420p); fi

ffmpeg -hide_banner -loglevel error -y -i "$IN" -vf "$VF" -c:v libwebp -quality "$QUALITY" -compression_level 6 "${PIX[@]}" "$OUT/%03d.webp"
N=$(find "$OUT" -maxdepth 1 -name '*.webp' | wc -l)
echo "frames: $N  total: $(du -sh "$OUT" | cut -f1)  dir: $OUT"
[ "$N" -le 180 ] || echo "note: $N frames is heavy. Run space_frames.py --count 120 next."
