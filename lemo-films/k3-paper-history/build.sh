#!/bin/sh
# One command: events → picture → mix → master. Needs the Lemo-Opuscar library (LIB) with core + voice tiers.
set -e
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
cd "$HERE" && [ -d node_modules/world-atlas ] || npm i
[ -f "$HERE/map.json" ] || python3 "$HERE/tools/map_cut.py"
cd "$LIB"
[ -f "$HERE/vo/v1.wav" ] || { .venv/bin/python core/tts/tts.py "$HERE/vo/lines.json" "$HERE/vo"; .venv/bin/python core/tts/asr_check.py "$HERE/vo/lines.json" "$HERE/vo" --lang en; }
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --size 1080x1920 --workers 3 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/k3-paper-history.mp4" 24 1
