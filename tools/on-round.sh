#!/usr/bin/env bash
# Called by the server after every drawn round: on-round.sh <canvas> <round> <verified> <count>
# Tells the owner without touching focus: desktop notification + one spoken sentence.
# Off switches: STUDIO_NOTIFY=0 (server env) | ~/.config/sketch-studio/quiet (no voice) 
c=$1; r=$2; v=$3; n=$4
port=${PORT:-5191}
msg="Round $r of ${c//-/ } is ready"; [ "$v" = true ] || msg="$msg, but the receipt is NOT verified"
url="http://127.0.0.1:$port/gallery.html#$c"
log="${STUDIO_STATE:-$HOME/.local/state/sketch-studio}/notify.log"; mkdir -p "$(dirname "$log")"; echo "$(date -Is) $c round $r verified=$v shapes=$n" >> "$log"
command -v notify-send >/dev/null && notify-send -a "Sketch Studio" -u low -t 8000 "Sketch Studio: $c" "$msg ($n shapes). $url"
[ -e "$HOME/.config/sketch-studio/quiet" ] && exit 0
if command -v claude-speak >/dev/null; then exec claude-speak say "$msg."
elif command -v spd-say >/dev/null; then exec spd-say "$msg"
elif command -v say >/dev/null; then exec say "$msg"   # macOS
fi
