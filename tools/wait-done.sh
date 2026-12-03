#!/usr/bin/env bash
# Director waits for the page's receipt of round N. Usage: CANVAS=<name> tools/wait-done.sh <round> [timeout_s]
f="$(dirname "$0")/../canvases/${CANVAS:-paris}/rounds/round-$1.done.json"; t=${2:-120}
for ((i=0; i<t; i++)); do [ -f "$f" ] && { cat "$f"; exit 0; }; sleep 1; done
echo "no receipt for round $1 after ${t}s" >&2; exit 1
