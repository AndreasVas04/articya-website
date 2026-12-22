#!/bin/sh
# Renders the twine, the pegs, the hitch and their shadows, and packs them for the page. Under an hour on two cores.
# PY is a python with bpy in it (pip install bpy numpy pillow opencv-python).
#   sh props.sh <work folder> <folder for the files>
set -e
HERE=$(cd "$(dirname "$0")" && pwd); W=$1; OUT=$2; PY=${PY:-python3}; mkdir -p "$W" "$OUT"
for v in 0 1 2 3; do $PY "$HERE/peg.py" -- peg "$W/peg-$v.png" $v 12 260; done
for m in shade rope none; do $PY "$HERE/peg.py" -- $m "$W/sh-$m.png" 0 8 300; done
$PY "$HERE/twine.py" -- "$W/twine.png" 9.697 9.6 22 420
$PY "$HERE/knot.py" -- "$W/knot.png" 14 420
$PY "$HERE/pack.py" "$W" "$OUT"
