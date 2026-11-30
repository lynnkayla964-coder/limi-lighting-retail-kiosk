#!/bin/sh
set -eu
# Isolated preview profile; microphone permission is still granted explicitly for localhost.
profile="${LIMI_KIOSK_PROFILE:-/private/tmp/limi-lighting-kiosk-browser}"
url="${LIMI_KIOSK_URL:-http://localhost:5173/}"
exec "${LIMI_CHROME_BINARY:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}" --user-data-dir="$profile" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --app="$url" --window-size=1440,900
