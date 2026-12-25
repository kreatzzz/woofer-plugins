#!/usr/bin/env bash
# prints the link previews with headless Chrome: scripts/og.sh [chrome]
set -euo pipefail
cd "$(dirname "$0")/.."
chrome="${1:-chromium}"
for card in home catalog guide; do
  "$chrome" --headless --no-sandbox --hide-scrollbars --allow-file-access-from-files \
    --window-size=1200,630 --virtual-time-budget=4000 \
    --screenshot="$PWD/assets/og/$card.png" "file://$PWD/scripts/og.html?card=$card"
done
