#!/usr/bin/env bash
# EXIT DOOR — reproducible screenshots from the local dashboard.
#   CHROME=/path/to/chrome bash src/screenshots.sh [token-id]
# Serves the dashboard, shoots the hero, the map and one audited token through
# deep links, then stops the server. No account, no key, no network beyond the
# token icons CoinGecko already gave us URLs for.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-$(command -v chromium || command -v chromium-browser || command -v google-chrome || true)}"
[ -n "$CHROME" ] || { echo "Set CHROME=/path/to/chrome"; exit 1; }
TOKEN="${1:-}"
PORT="${PORT:-4179}"
mkdir -p screenshots

node src/serve.mjs "$PORT" >/tmp/exit-door-serve.log 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null || true' EXIT
sleep 1

shoot() { # name url width height
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --force-device-scale-factor=1.4 --window-size="$3,$4" \
    --virtual-time-budget=6000 --screenshot="screenshots/$1" "$2" >/dev/null 2>&1
  echo "screenshots/$1"
}

shoot 1-hero.png  "http://localhost:$PORT/" 1280 980
shoot 2-map.png   "http://localhost:$PORT/?embed=map" 1280 900
if [ -n "$TOKEN" ]; then
  shoot 3-token.png "http://localhost:$PORT/?token=$TOKEN&embed=board" 1280 980
else
  shoot 3-token.png "http://localhost:$PORT/?embed=board&sort=paperUsd" 1280 980
fi
shoot 4-findings.png "http://localhost:$PORT/?embed=findings" 1280 980
ls -la screenshots
