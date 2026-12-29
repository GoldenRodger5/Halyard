#!/bin/bash
# draw.sh TOYCAST_DIR WORK_DIR NAME... : draws each film from WORK_DIR/NAME.T.json into WORK_DIR/NAME.mp4 (pictures only, no sound).
# A film without a T.json there takes the one in timing/, so nobody has to record it again to draw it.
# Two browsers beside each other, one film after another. Run it again to go on where it stopped.
set -u; TOY=$1; W=$2; shift 2; cd "$TOY" || exit 1
export PATH="/opt/homebrew/bin:$HOME/.nvm/versions/node/v23.8.0/bin:$PATH"
# One heavy drawing at a time on this Mac: on_mac.sh of the other films takes the same turn
if [ -d /Volumes/T9/Developer ]; then
  turn=/Volumes/T9/Developer/halyard-draw/turn; mkdir -p "$(dirname "$turn")"
  until mkdir "$turn" 2>/dev/null; do
    p=$(cat "$turn/pid" 2>/dev/null); [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null && { echo "the turn was left behind by $p, which is gone"; rm -f "$turn/pid"; rmdir "$turn"; continue; }
    echo "waiting for the turn ($p)"; sleep 20
  done
  echo $$ > "$turn/pid"; trap 'rm -f "$turn/pid"; rmdir "$turn"' EXIT
fi
for n in "$@"; do
  f="$W/frames/$n"
  if [ -f "timing/$n.T.json" ] && ! cmp -s "timing/$n.T.json" "$W/$n.T.json"; then rm -rf "${f:?}"; cp "timing/$n.T.json" "$W/$n.T.json"; fi  # new voices: every picture is new
  mkdir -p "$f"; s=$(date +%s)
  for i in 0 1; do caffeinate -i node shoot.mjs "$f" --film "$n" --timing "$W/$n.T.json" --samples 16 --fine 1 --part $i/2 > "$W/$n.$i.log" 2>&1 & done; wait
  want=$(python3 -c "import json;print(round(json.load(open('$W/$n.T.json'))['T']*24))"); got=$(ls "$f" | grep -c 'jpg$')
  if [ "$want" != "$got" ]; then echo "FAILED $n: $got of $want pictures, see $W/$n.0.log"; continue; fi
  ffmpeg -y -loglevel error -framerate 24 -i "$f/%05d.jpg" -c:v libx264 -crf 15 -pix_fmt yuv420p "$W/$n.mp4" && echo "OK $n: $got pictures, $(( $(date +%s) - s )) s"
done
echo ALL DONE
