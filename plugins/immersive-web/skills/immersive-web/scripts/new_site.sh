#!/usr/bin/env bash
# Usage: bash new_site.sh <directory>   Copies the starter and installs it. Refuses to touch a non-empty directory.
set -euo pipefail
[ "$#" -eq 1 ] || { sed -n '2p' "$0" >&2; exit 2; }
HERE="$(cd "$(dirname "$0")/.." && pwd)"
if [ -d "$1" ] && [ -n "$(ls -A "$1" 2>/dev/null)" ]; then echo "error: $1 is not empty" >&2; exit 1; fi
mkdir -p "$1"; cp -r "$HERE/starter/." "$1/"; cp "$HERE/templates/BRIEF.md" "$1/BRIEF.md"
cd "$1"; npm install --no-fund --no-audit --loglevel=error; npm run build >/dev/null
echo "ready: $(pwd)"
echo "edit in this order: BRIEF.md, src/story.js, src/product.js, index.html, src/style.css"
