#!/usr/bin/env bash
# Read-only screen watcher: every N s, screenshot ONLY the Brave window showing "Sketch to Build", and only when it is
# actually on screen (its workspace is the active one on its monitor). Never touches input, focus or clipboard.
# Usage: tools/screen-watch.sh [interval_s] [count]   -> captures/screen.png + captures/screen-status.txt
cd "$(dirname "$0")/.."; iv=${1:-5}; n=${2:-0}; i=0
while :; do
  geo=$(hyprctl clients -j | python3 -c '
import json,subprocess,sys
act={m["id"]:m["activeWorkspace"]["id"] for m in json.loads(subprocess.check_output(["hyprctl","monitors","-j"]))}
for c in json.load(sys.stdin):
  if "Sketch to Build" in c["title"] and act.get(c["monitor"])==c["workspace"]["id"] and not c.get("hidden"):
    print("%d,%d %dx%d"%(c["at"][0],c["at"][1],c["size"][0],c["size"][1])); break')
  if [ -n "$geo" ]; then grim -g "$geo" captures/screen.png && echo "$(date +%T) visible $geo" > captures/screen-status.txt
  else echo "$(date +%T) canvas not visible on any screen (tab hidden, other workspace or not open)" > captures/screen-status.txt; fi
  i=$((i+1)); [ "$n" -gt 0 ] && [ "$i" -ge "$n" ] && break; sleep "$iv"
done
