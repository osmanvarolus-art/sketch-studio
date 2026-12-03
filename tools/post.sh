#!/usr/bin/env bash
# Painter's only way to draw. Usage: CANVAS=<name> tools/post.sh <round> <items.json> [preview]
# items.json = JSON array of shapes (each with z) and commands. Prints the gate's answer; exit 1 if rejected.
set -euo pipefail
round=$1; file=$2; ep=draw; [ "${3:-}" = preview ] && ep=preview
canvas=${CANVAS:-paris}
body=$(python3 -c 'import json,sys; print(json.dumps({"round": int(sys.argv[1]), "items": json.load(open(sys.argv[2]))}))' "$round" "$file")
out=$(curl -s -w '\n%{http_code}' -X POST --data-binary "$body" "http://127.0.0.1:${PORT:-5191}/api/$ep?canvas=$canvas")
code=${out##*$'\n'}; echo "${out%$'\n'*}"
[ "$code" = 200 ] || { echo "REJECTED (HTTP $code): fix the brief and post again" >&2; exit 1; }
