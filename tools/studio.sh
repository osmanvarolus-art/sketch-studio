#!/usr/bin/env bash
# Sketch Studio: one command for the server, the background painter browser and canvases. One port (default 5191).
#   tools/studio.sh up                 start the server (systemd user unit sketch-to-build-v2 if present, else nohup)
#   tools/studio.sh new <name> [regions.json]   create a canvas
#   tools/studio.sh paint <name>       start a headless painter browser for that canvas (no window, no focus)
#   tools/studio.sh stop <name>        stop that canvas's painter browser
#   tools/studio.sh list               canvases with round counts
#   tools/studio.sh gallery            print the gallery address (the owner's one page)
# Env: PORT (5191), CHROME (auto: chromium, google-chrome-stable, chrome, brave), STUDIO_STATE (~/.local/state/sketch-studio)
set -euo pipefail
cd "$(dirname "$0")/.."
PORT=${PORT:-5191}; BASE="http://127.0.0.1:$PORT"
STATE=${STUDIO_STATE:-$HOME/.local/state/sketch-studio}; mkdir -p "$STATE"
NAME_RE='^[a-z0-9][a-z0-9-]{0,40}$'
chrome() { for b in "${CHROME:-}" chromium google-chrome-stable google-chrome chrome brave; do [ -n "$b" ] && command -v "$b" >/dev/null && { command -v "$b"; return; }; done
  for b in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Chromium.app/Contents/MacOS/Chromium"; do [ -x "$b" ] && { echo "$b"; return; }; done
  echo "no Chromium-family browser found; set CHROME=/path/to/browser" >&2; exit 1; }
alive() { curl -s -o /dev/null -m 2 "$BASE/api/canvases"; }
has_systemd() { command -v systemd-run >/dev/null && systemctl --user show-environment >/dev/null 2>&1; }
check_name() { [[ "$1" =~ $NAME_RE ]] || { echo "bad canvas name '$1' (a-z, 0-9, -)" >&2; exit 2; }; }

case "${1:-help}" in
  up)
    alive && { echo "server already up at $BASE"; exit 0; }
    if has_systemd && systemctl --user cat sketch-to-build-v2 >/dev/null 2>&1 && [ "$PORT" = 5191 ]; then systemctl --user start sketch-to-build-v2
    elif has_systemd; then systemd-run --user --unit="sketch-studio-$PORT" --collect -p WorkingDirectory="$PWD" -E PORT="$PORT" -- "$(command -v npm)" run dev >/dev/null
    else PORT=$PORT nohup npm run dev >"$STATE/server-$PORT.log" 2>&1 & echo $! >"$STATE/server-$PORT.pid"; fi
    for _ in $(seq 20); do alive && { echo "server up at $BASE"; exit 0; }; sleep 0.5; done
    echo "server did not answer at $BASE" >&2; exit 1 ;;
  new)
    check_name "${2:?name}"; data=$(python3 -c 'import json,sys; r=json.load(open(sys.argv[2])) if len(sys.argv)>2 and sys.argv[2] else None; print(json.dumps({"name":sys.argv[1],"regions":r}))' "$2" "${3:-}")
    curl -s -X POST --data-binary "$data" "$BASE/api/canvas-new"; echo ;;
  paint)
    check_name "${2:?name}"; c=$2; b=$(chrome); prof="$STATE/painter-$c"; mkdir -p "$prof"
    url="$BASE/?canvas=$c&painter=1"
    args=(--headless=new "--user-data-dir=$prof" --window-size=1600,1100 --no-first-run --disable-gpu --mute-audio "$url")
    if has_systemd; then systemctl --user is-active -q "studio-painter-$c" 2>/dev/null && { echo "painter for $c already running"; exit 0; }
      systemd-run --user --unit="studio-painter-$c" --collect -- "$b" "${args[@]}" >/dev/null
    else nohup "$b" "${args[@]}" >"$STATE/painter-$c.log" 2>&1 & echo $! >"$STATE/painter-$c.pid"; fi
    for _ in $(seq 30); do curl -s "$BASE/api/canvases" | python3 -c 'import json,sys; c=sys.argv[1]; sys.exit(0 if any(x["name"]==c and x["painter_online"] for x in json.load(sys.stdin)) else 1)' "$c" && { echo "painter online for $c (headless, no window)"; exit 0; }; sleep 0.5; done
    echo "painter did not connect for $c (does the canvas exist? tools/studio.sh new $c)" >&2; exit 1 ;;
  stop)
    check_name "${2:?name}"; c=$2
    if has_systemd; then systemctl --user stop "studio-painter-$c" 2>/dev/null || true
    elif [ -f "$STATE/painter-$c.pid" ]; then kill "$(cat "$STATE/painter-$c.pid")" 2>/dev/null || true; rm -f "$STATE/painter-$c.pid"; fi
    echo "painter for $c stopped" ;;
  list) curl -s "$BASE/api/canvases" | python3 -c 'import json,sys
for c in json.load(sys.stdin): print("%-20s rounds %3d  last %s  painter %s" % (c["name"], len(c["rounds"]), c["last_at"] or "-", "on" if c["painter_online"] else "off"))' ;;
  gallery) echo "$BASE/gallery.html" ;;
  *) sed -n '2,9p' "$0" ;;
esac
