#!/usr/bin/env bash
# Installs the immersive-web skill for OpenCode, Claude Code or Codex.
# Usage: bash install.sh opencode|claude|codex|all
# Run it again to update. The version it replaces is kept in a temporary folder.
set -euo pipefail
usage() { echo "usage: bash install.sh opencode|claude|codex|all" >&2; exit 2; }
[ "$#" -eq 1 ] || usage
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/plugins/immersive-web/skills/immersive-web"
[ -f "$SRC/SKILL.md" ] || { echo "error: skill files not found next to install.sh" >&2; exit 1; }

put() {
  local dest="$2/immersive-web"
  mkdir -p "$2"
  if [ -e "$dest" ] || [ -L "$dest" ]; then
    local old; old="$(mktemp -d)"; mv "$dest" "$old/"
    echo "$1: previous version moved to $old/immersive-web"
  fi
  cp -R "$SRC" "$dest"
  echo "$1: installed in $dest"
}
opencode() { put "OpenCode" "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills"; }
claude()   { put "Claude Code" "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills"; }
codex()    { put "Codex" "$HOME/.agents/skills"; }

case "$1" in
  opencode) opencode ;; claude) claude ;; codex) codex ;;
  all) opencode; claude; codex ;;
  *) usage ;;
esac
echo "Restart the app if it was open."
